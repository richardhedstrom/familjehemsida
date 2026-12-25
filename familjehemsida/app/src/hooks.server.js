import { error, redirect } from '@sveltejs/kit';
import { getSessionUser, SESSION_COOKIE, touchUser, userCount } from '$lib/server/auth.js';
import { residentOnly, isResident } from '$lib/roles.js';
import { startEnergyTracking } from '$lib/server/energy.js';
import { startWeekly } from '$lib/server/weekly.js';
import { env } from '$env/dynamic/private';

export function init() {
	startEnergyTracking();
	startWeekly();
}

const PUBLIC = ['/login', '/in', '/setup', '/inbjudan', '/auth', '/hus', '/manifest.webmanifest', '/service-worker.js'];
const PENDING_OK = ['/vantar', '/logout'];
const match = (p, list) => list.some((x) => p === x || p.startsWith(x + '/'));

export async function handle({ event, resolve }) {
	// www.gundlamosse.se → gundlamosse.se (Google-inloggning fungerar bara på den publika adressen)
	if (env.SITE_URL) {
		const pub = new URL(env.SITE_URL);
		const host = (event.request.headers.get('host') ?? event.url.host).split(':')[0];
		if (host === `www.${pub.hostname}`) redirect(301, pub.origin + event.url.pathname + event.url.search);
	}
	const user = getSessionUser(event.cookies.get(SESSION_COOKIE));
	event.locals.user = user;
	const p = event.url.pathname;

	if (!match(p, PUBLIC) && !p.startsWith('/_app/')) {
		if (userCount() === 0) redirect(303, '/setup');
		if (!user) {
			if (p.startsWith('/api/') || p.startsWith('/media/')) return new Response('Inte inloggad', { status: 401 });
			redirect(303, `/login?next=${encodeURIComponent(p + event.url.search)}`);
		}
		if (user.status !== 'active') {
			if (!match(p, PENDING_OK)) redirect(303, '/vantar');
		} else {
			touchUser(user.id);
			if (residentOnly(p) && !isResident(user)) {
				if (event.request.method === 'GET' && !p.startsWith('/api/')) redirect(303, '/');
				error(403, 'Bara för oss som bor här');
			}
		}
	}

	const res = await resolve(event);
	res.headers.set('X-Frame-Options', 'SAMEORIGIN');
	res.headers.set('Referrer-Policy', 'same-origin');
	res.headers.set('X-Content-Type-Options', 'nosniff');
	return res;
}
