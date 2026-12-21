import { redirect } from '@sveltejs/kit';
import { db } from '$lib/server/db.js';
import { exchangeCode } from '$lib/server/google.js';
import { createSession, setSessionCookie } from '$lib/server/auth.js';
import { consumeInvite, getInvite } from '$lib/server/invites.js';
import { randomColor, uniqueUsername } from '$lib/server/users.js';

const fail = (msg) => redirect(303, `/login?fel=${encodeURIComponent(msg)}`);

export async function GET({ url, cookies }) {
	let saved;
	try {
		saved = JSON.parse(cookies.get('g_oauth') ?? '');
	} catch {
		fail('Inloggningen tog för lång tid, försök igen');
	}
	cookies.delete('g_oauth', { path: '/auth/google' });
	if (url.searchParams.get('error')) fail('Inloggningen avbröts');
	if (!saved || url.searchParams.get('state') !== saved.state) fail('Ogiltig inloggning, försök igen');

	let claims;
	try {
		claims = await exchangeCode(url, url.searchParams.get('code'), saved.verifier);
	} catch (e) {
		fail(e.message);
	}

	const email = claims.email.toLowerCase();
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
