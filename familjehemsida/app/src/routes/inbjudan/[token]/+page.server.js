import { fail, redirect } from '@sveltejs/kit';
import { db } from '$lib/server/db.js';
import { createSession, hashPassword, setSessionCookie } from '$lib/server/auth.js';
import { consumeInvite, getInvite } from '$lib/server/invites.js';
import { googleEnabled } from '$lib/server/google.js';
import { randomColor } from '$lib/server/users.js';
import { publicHousePhoto } from '$lib/server/house.js';

export function load({ params, locals, url }) {
	const invite = getInvite(params.token);
	return {
		invite: invite && { name: invite.name, inviter: invite.inviter, role: invite.role },
		google: googleEnabled(url),
		photo: invite ? publicHousePhoto() : null,
		loggedIn: Boolean(locals.user)
	};
}

export const actions = {
	default: async ({ request, params, cookies, url }) => {
		const invite = getInvite(params.token);
		if (!invite) return fail(400, { error: 'Inbjudan är inte längre giltig' });
		const f = await request.formData();
		const name = (f.get('name') ?? '').toString().trim().slice(0, 60);
		const username = (f.get('username') ?? '').toString().trim().toLowerCase();
		const password = (f.get('password') ?? '').toString();
		if (!name || !/^[a-z0-9._-]{2,32}$/.test(username)) return fail(400, { error: 'Fyll i namn och användarnamn (a–z, 0–9)' });
		if (password.length < 8) return fail(400, { error: 'Lösenordet måste vara minst 8 tecken' });
		if (db.prepare('SELECT 1 FROM users WHERE username = ?').get(username)) return fail(400, { error: 'Användarnamnet är upptaget' });
		const r = db
			.prepare("INSERT INTO users (username, name, password_hash, color, role, status) VALUES (?, ?, ?, ?, ?, 'active')")
			.run(username, name, hashPassword(password), randomColor(), invite.role);
		consumeInvite(invite.id);
		setSessionCookie(cookies, createSession(r.lastInsertRowid), url);
		redirect(303, '/');
	}
};
