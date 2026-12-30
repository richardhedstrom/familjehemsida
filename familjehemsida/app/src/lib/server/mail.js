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

/** Kvällsmejl till den som följer en resa: dagens bilder i albumet. */
export async function mailDigest(user, album, posts) {
	if (!mailConfigured() || !user.email || !posts.length) return false;
	if (!mailOthers() && !isResident(user)) return false;
	const pics = [];
	for (const p of posts.filter((p) => p.cover).slice(0, 6)) {
		const jpeg = await coverJpeg(p.cover).catch(() => null);
		if (jpeg) pics.push({ p, jpeg, cid: `bild${pics.length}` });
	}
	const href = linkFor(user, `/resa/${album.id}`);
	const grid = pics
		.map(({ p, cid }) => `<a href="${esc(linkFor(user, `/berattelser/${p.id}`))}" style="display:block;margin:0 0 12px"><img src="cid:${cid}" alt="" style="display:block;width:100%;height:auto;border-radius:12px"><span style="display:block;margin-top:6px;font-family:Arial,sans-serif;font-size:14px;color:#2b2a26">${esc(p.title)}</span></a>`)
		.join('');
	const html = `<!doctype html><html><body style="margin:0;background:#f5f1ea;font-family:Georgia,serif;color:#2b2a26">
<div style="max-width:560px;margin:0 auto;padding:24px 16px">
<p style="margin:0 0 6px;font-size:13px;letter-spacing:.12em;text-transform:uppercase;color:#5b6b4f">Gundla mosse · ${esc(album.title)}</p>
<h1 style="margin:0 0 16px;font-size:24px">${esc(posts.length === 1 ? 'Nytt från resan i dag' : `${posts.length} nya inlägg från resan i dag`)}</h1>
${grid}
<a href="${esc(href)}" style="display:inline-block;background:#4f6a43;color:#fff;text-decoration:none;font-family:Arial,sans-serif;font-size:15px;padding:11px 20px;border-radius:999px">Följ resan live</a>
<p style="margin:16px 4px 0;font-family:Arial,sans-serif;font-size:12px;line-height:1.5;color:#8a857b">${isResident(user) ? '' : FOOTER_LINK}Du får det här för att du följer resan. Sluta följa under Följ på resans sida.</p>
</div></body></html>`;
	await tx().sendMail({
		from: { name: 'Gundla mosse', address: env.GMAIL_ADDRESS },
		to: user.email,
		subject: `${album.emoji ?? '✈️'} ${album.title}: nytt från i dag`,
		html,
		text: `Nytt från ${album.title} i dag: ${posts.map((p) => p.title).join(', ')}\n\n${href}`,
		attachments: pics.map(({ jpeg, cid }) => ({ filename: `${cid}.jpg`, content: jpeg, cid }))
	});
	return true;
}

/** Larm från borta-läget till de boende. Skickas oavsett nyhetsinställning. */
export async function mailAlert(users, subject, text) {
	if (!mailConfigured()) return 0;
	let n = 0;
	for (const u of users) {
		if (!u.email) continue;
		await send(
			u.email,
			subject,
			layout({ heading: subject, img: false, text, button: 'Öppna Hemma', href: site() + '/hemma', footer: 'Du får det här för att borta-läget är på. Det går att ändra under Hemma.' }),
			`${subject}\n\n${text}\n\n${site()}/hemma`
		);
		n++;
	}
	return n;
}
