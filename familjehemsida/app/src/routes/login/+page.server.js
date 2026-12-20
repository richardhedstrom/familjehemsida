import { fail, redirect } from '@sveltejs/kit';
import { db } from '$lib/server/db.js';
import { createSession, setSessionCookie, verifyPassword } from '$lib/server/auth.js';
import { clearFails, clientIp, isBlocked, registerFail } from '$lib/server/ratelimit.js';

export function load({ locals }) {
	if (locals.user) redirect(303, '/');
}

export const actions = {
	default: async (event) => {
		const { request, cookies, url } = event;
		const ip = clientIp(event);
		if (isBlocked(ip)) return fail(429, { error: 'För många försök. Vänta en stund och försök igen.' });
		const f = await request.formData();
		const username = (f.get('username') ?? '').toString().trim();
		const password = (f.get('password') ?? '').toString();
		const user = db.prepare('SELECT id, password_hash FROM users WHERE username = ?').get(username);
		if (!user || !verifyPassword(password, user.password_hash)) {
			registerFail(ip);
			return fail(400, { username, error: 'Fel användarnamn eller lösenord' });
		}
		clearFails(ip);
		setSessionCookie(cookies, createSession(user.id), url);
		const next = url.searchParams.get('next');
		redirect(303, next?.startsWith('/') && !next.startsWith('//') ? next : '/');
	}
};
