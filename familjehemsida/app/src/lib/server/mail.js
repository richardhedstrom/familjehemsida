// Mejl via Gmail (SMTP med applösenord). Inställningarna gmail_address och
// gmail_app_password i appens Konfiguration i HA.
// Utskick till andra än boende är AVSTÄNGT tills admin slår på det (setting mail_others).
import fs from 'node:fs';
import path from 'node:path';
import nodemailer from 'nodemailer';
import sharp from 'sharp';
import { env } from '$env/dynamic/private';
import { db, getSetting, UPLOAD_DIR } from './db.js';
import { tokenForMail } from './links.js';
import { isResident } from '../roles.js';
import { canSeeStoryUser } from './albums.js';

export const mailConfigured = () => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(env.GMAIL_ADDRESS ?? '') && !!env.GMAIL_APP_PASSWORD;
export const mailOthers = () => getSetting('mail_others', '0') === '1';
const site = () => (env.SITE_URL || 'https://gundlamosse.se').replace(/\/$/, '');

let transport;
function tx() {
	// Test: MAIL_TEST_DIR sparar mejlen som .eml i stället för att skicka
	if (env.MAIL_TEST_DIR) {
		transport ??= {
			sendMail: async (m) => {
				const info = await nodemailer.createTransport({ streamTransport: true, buffer: true }).sendMail(m);
				fs.writeFileSync(path.join(env.MAIL_TEST_DIR, `${Date.now()}-${m.to}.eml`), info.message);
			}
		};
		return transport;
	}
	transport ??= nodemailer.createTransport({
		host: 'smtp.gmail.com',
		port: 465,
		secure: true,
		auth: { user: env.GMAIL_ADDRESS, pass: env.GMAIL_APP_PASSWORD.replace(/\s/g, '') }
	});
	return transport;
}

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Länk som loggar in familj/gäster direkt; boende får en vanlig länk. */
function linkFor(user, to) {
	const t = isResident(user) ? null : tokenForMail(user.id);
	return t ? `${site()}/in/${t}?till=${encodeURIComponent(to)}` : site() + to;
}

async function coverJpeg(cover) {
	const m = /^\/media\/([a-f0-9]{24})\.webp$/.exec(cover ?? '');
	if (!m) return null;
	const f = path.join(UPLOAD_DIR, `${m[1]}.webp`);
	if (!fs.existsSync(f)) return null;
	return sharp(f).resize({ width: 1200, height: 1200, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 78 }).toBuffer();
}

function layout({ heading, img, text, button, href, footer }) {
	return `<!doctype html><html><body style="margin:0;background:#f5f1ea;font-family:Georgia,serif;color:#2b2a26">
<div style="max-width:560px;margin:0 auto;padding:24px 16px">
<p style="margin:0 0 12px;font-size:13px;letter-spacing:.12em;text-transform:uppercase;color:#5b6b4f">Gundla mosse</p>
<div style="background:#fff;border-radius:16px;overflow:hidden">
${img ? `<a href="${esc(href)}"><img src="cid:bild" alt="" style="display:block;width:100%;height:auto"></a>` : ''}
<div style="padding:20px 22px 24px">
<h1 style="margin:0 0 8px;font-size:22px;line-height:1.3">${esc(heading)}</h1>
${text ? `<p style="margin:0 0 18px;font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#55524b">${esc(text).replace(/\n/g, '<br>')}</p>` : ''}
<a href="${esc(href)}" style="display:inline-block;background:#4f6a43;color:#fff;text-decoration:none;font-family:Arial,sans-serif;font-size:15px;padding:11px 20px;border-radius:999px">${esc(button)}</a>
</div></div>
<p style="margin:16px 4px 0;font-family:Arial,sans-serif;font-size:12px;line-height:1.5;color:#8a857b">${footer}</p>
</div></body></html>`;
}

const FOOTER_LINK = 'Knappen loggar in dig direkt, så skicka inte vidare mejlet. ';
const FOOTER_OFF = 'Vill du inte få mejl? Stäng av det under Familjen → Mitt konto.';

async function send(to, subject, html, text, jpeg) {
	await tx().sendMail({
		from: { name: 'Gundla mosse', address: env.GMAIL_ADDRESS },
		to,
		subject,
		html,
		text,
		attachments: jpeg ? [{ filename: 'bild.jpg', content: jpeg, cid: 'bild' }] : []
	});
}

/** Mottagare av nyhetsmejl. Utan huvudbrytaren: bara boende (provläge). */
export function recipients(excludeId, storyId = null) {
	const rows = db
		.prepare("SELECT id, name, email, role FROM users WHERE status = 'active' AND notify_email = 1 AND email IS NOT NULL AND email != '' AND id != ?")
		.all(excludeId ?? 0);
	const sees = storyId ? canSeeStoryUser(storyId) : () => true;
	return (mailOthers() ? rows : rows.filter(isResident)).filter(sees);
}

/** Mejlar ett nytt inlägg. Körs i bakgrunden; fel loggas. */
export async function mailStory(story, author) {
	if (!mailConfigured()) return { sent: 0 };
	const jpeg = await coverJpeg(story.cover).catch(() => null);
	const first = author.name.split(' ')[0];
	const body = (story.text ?? '').replace(/!\[[^\]]*\]\([^)]*\)/g, '').trim();
	const short = body.length > 300 ? body.slice(0, 300).replace(/\s\S*$/, '') + '…' : body;
	let sent = 0;
	for (const r of recipients(author.id, story.id)) {
		const href = linkFor(r, `/berattelser/${story.id}`);
		const heading = story.title;
		const html = layout({
			heading,
			img: !!jpeg,
			text: [story.place ? `📍 ${story.place}` : '', short].filter(Boolean).join('\n\n'),
			button: 'Titta och kommentera',
			href,
			footer: `${esc(first)} lade upp det här. ${isResident(r) ? '' : FOOTER_LINK}${FOOTER_OFF}`
		});
		try {
			await send(r.email, `${first}: ${story.title}`, html, `${first} lade upp: ${story.title}\n\n${short}\n\n${href}`, jpeg);
			sent++;
		} catch (e) {
			console.log('Mejl misslyckades:', e.message);
		}
		await new Promise((res) => setTimeout(res, 400));
	}
	return { sent };
}

/** Testmejl till en person (oavsett huvudbrytare). */
export async function mailTest(user) {
	if (!mailConfigured()) throw new Error('Mejl är inte inställt i appens Konfiguration');
	if (!user.email) throw new Error('Ditt konto saknar e-postadress');
	const last = db.prepare("SELECT id, title, place, body AS text, cover FROM stories WHERE cover IS NOT NULL ORDER BY id DESC LIMIT 1").get();
	const jpeg = last ? await coverJpeg(last.cover).catch(() => null) : null;
	const href = linkFor(user, last ? `/berattelser/${last.id}` : '/');
	await send(
		user.email,
		'Test: så här ser ett mejl från Gundla mosse ut',
		layout({
			heading: last?.title ?? 'Testmejl',
			img: !!jpeg,
			text: 'Det här är ett testmejl. Så här kommer det att se ut när någon lägger upp något och kryssar i "Meddela alla".',
			button: 'Titta och kommentera',
			href,
			footer: FOOTER_OFF
		}),
		`Testmejl från Gundla mosse\n\n${href}`,
		jpeg
	);
}
