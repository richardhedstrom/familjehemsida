import { redirect } from '@sveltejs/kit';
import { getSessionUser, SESSION_COOKIE, userCount } from '$lib/server/auth.js';

const PUBLIC = ['/login', '/setup', '/manifest.webmanifest', '/service-worker.js'];

export async function handle({ event, resolve }) {
	const sid = event.cookies.get(SESSION_COOKIE);
	event.locals.user = getSessionUser(sid);

	const p = event.url.pathname;
	const isPublic = PUBLIC.some((x) => p === x || p.startsWith(x + '/')) || p.startsWith('/_app/');

	if (!isPublic) {
		if (userCount() === 0) redirect(303, '/setup');
		if (!event.locals.user) {
			if (p.startsWith('/api/') || p.startsWith('/media/')) return new Response('Inte inloggad', { status: 401 });
			redirect(303, `/login?next=${encodeURIComponent(p + event.url.search)}`);
		}
	}

	const res = await resolve(event);
	res.headers.set('X-Frame-Options', 'SAMEORIGIN');
	res.headers.set('Referrer-Policy', 'same-origin');
	res.headers.set('X-Content-Type-Options', 'nosniff');
	return res;
}
