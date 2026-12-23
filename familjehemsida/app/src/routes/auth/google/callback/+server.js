import { redirect } from '@sveltejs/kit';
import { db } from '$lib/server/db.js';
import { exchangeCode } from '$lib/server/google.js';
import { createSession, setSessionCookie } from '$lib/server/auth.js';
import { consumeInvite, getInvite } from '$lib/server/invites.js';
import { randomColor, uniqueUsername } from '$lib/server/users.js';
import { GCAL_SCOPES, saveLink } from '$lib/server/gcal.js';
import { isResident } from '$lib/roles.js';

const fail = (msg) => {
	console.log('Google-inloggning misslyckades:', msg);
	redirect(303, `/login?fel=${encodeURIComponent(msg)}`);
};

export async function GET({ url, cookies, locals }) {
	let saved;
	try {
		saved = JSON.parse(cookies.get('g_oauth') ?? '');
	} catch {
		fail('Inloggningen tog för lång tid, försök igen');
	}
	cookies.delete('g_oauth', { path: '/auth/google' });
	if (url.searchParams.get('error')) fail(`Inloggningen avbröts (${url.searchParams.get('error')})`);
	if (!saved || url.searchParams.get('state') !== saved.state) fail('Ogiltig inloggning, försök igen');

	let claims;
	try {
		claims = await exchangeCode(url, url.searchParams.get('code'), saved.verifier);
	} catch (e) {
		fail(e.message);
	}

	const email = claims.email.toLowerCase();

	// Koppla Google Kalender (skrivrätt) till inloggad boende
	if (saved.gcal) {
		const back = (q) => redirect(303, `/familj?${q}#kalender`);
		if (!isResident(locals.user)) back(`fel=${encodeURIComponent('Bara för er som bor här')}`);
		const t = claims.tokens;
		const granted = (t.scope ?? '').split(' ');
		if (!GCAL_SCOPES.every((s) => granted.includes(s))) back(`fel=${encodeURIComponent('Du behöver kryssa i kalenderbehörigheterna hos Google. Försök igen.')}`);
		if (!t.refresh_token) back(`fel=${encodeURIComponent('Google skickade ingen nyckel. Ta bort Gundla mosse under myaccount.google.com → Säkerhet → Appar från tredje part och försök igen.')}`);
		saveLink(locals.user.id, t, email);
		console.log(`Google Kalender kopplad för användare ${locals.user.id}`);
		back('kalender=kopplad');
	}

	// Koppla Google till det konto man redan är inloggad på
	if (saved.link && locals.user) {
		const other = db.prepare('SELECT id FROM users WHERE google_sub = ? AND id != ?').get(claims.sub, locals.user.id);
		if (other) redirect(303, `/familj?fel=${encodeURIComponent('Det Google-kontot hör redan till en annan användare')}`);
		db.prepare('UPDATE users SET google_sub = ?, email = ?, avatar_url = COALESCE(avatar_url, ?) WHERE id = ?').run(
			claims.sub, email, claims.picture ?? null, locals.user.id
		);
		redirect(303, '/familj');
	}

	let user =
		db.prepare('SELECT id FROM users WHERE google_sub = ?').get(claims.sub) ??
		db.prepare('SELECT id FROM users WHERE email = ? AND google_sub IS NULL').get(email);
	const invite = getInvite(saved.invite);

	if (user) {
		db.prepare('UPDATE users SET google_sub = ?, email = ?, avatar_url = COALESCE(?, avatar_url) WHERE id = ?').run(
			claims.sub, email, claims.picture ?? null, user.id
		);
		if (invite) {
			// En väntande användare som får en inbjudan blir godkänd direkt
			db.prepare("UPDATE users SET status = 'active', role = CASE WHEN status = 'pending' THEN ? ELSE role END WHERE id = ?").run(invite.role, user.id);
			consumeInvite(invite.id);
		}
	} else {
		const r = db
			.prepare(
				`INSERT INTO users (username, name, password_hash, color, role, status, email, google_sub, avatar_url)
				 VALUES (?, ?, '', ?, ?, ?, ?, ?, ?)`
			)
			.run(
				uniqueUsername(email.split('@')[0]),
				invite?.name || claims.name || email.split('@')[0],
				randomColor(),
				invite?.role ?? 'gast',
				invite ? 'active' : 'pending',
				email,
				claims.sub,
				claims.picture ?? null
			);
		user = { id: r.lastInsertRowid };
		if (invite) consumeInvite(invite.id);
	}

	setSessionCookie(cookies, createSession(user.id), url);
	const next = saved.next?.startsWith('/') && !saved.next.startsWith('//') ? saved.next : '/';
	redirect(303, next);
}
