import { fail, redirect } from '@sveltejs/kit';
import { db } from '$lib/server/db.js';
import { createSession, hashPassword, setSessionCookie, userCount } from '$lib/server/auth.js';

export function load() {
	if (userCount() > 0) redirect(303, '/login');
}

export const actions = {
	default: async ({ request, cookies, url }) => {
		if (userCount() > 0) redirect(303, '/login');
		const f = await request.formData();
		const name = (f.get('name') ?? '').toString().trim();
		const username = (f.get('username') ?? '').toString().trim().toLowerCase();
		const password = (f.get('password') ?? '').toString();
		if (!name || !/^[a-z0-9._-]{2,32}$/.test(username)) return fail(400, { error: 'Fyll i namn och ett giltigt användarnamn (a–z, 0–9).' });
		if (password.length < 8) return fail(400, { error: 'Lösenordet måste vara minst 8 tecken.' });
		const r = db
			.prepare('INSERT INTO users (username, name, password_hash, color, is_admin) VALUES (?, ?, ?, ?, 1)')
			.run(username, name, hashPassword(password), '#2f5741');
		// Exempeldata så att sidan inte är tom
		const list = db.prepare("INSERT INTO lists (title, emoji, created_by) VALUES ('Att göra hemma', '🏡', ?)").run(r.lastInsertRowid);
		db.prepare('INSERT INTO items (list_id, text, created_by) VALUES (?, ?, ?)').run(list.lastInsertRowid, 'Bjud in resten av familjen', r.lastInsertRowid);
		setSessionCookie(cookies, createSession(r.lastInsertRowid), url);
		redirect(303, '/familj');
	}
};
