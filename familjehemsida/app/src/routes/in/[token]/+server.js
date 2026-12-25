import { redirect } from '@sveltejs/kit';
import { consumeLink } from '$lib/server/links.js';
import { createSession, setSessionCookie } from '$lib/server/auth.js';
import { clientIp, isBlocked, registerFail } from '$lib/server/ratelimit.js';

/** /in/<token>?till=/berattelser/12 – loggar in med personlig länk. */
export function GET(event) {
	const { params, url, cookies, locals } = event;
	const t = url.searchParams.get('till') ?? '/';
	const to = t.startsWith('/') && !t.startsWith('//') ? t : '/';
	const ip = clientIp(event);
	if (isBlocked(ip)) redirect(303, '/login?fel=' + encodeURIComponent('För många försök, vänta en stund'));
	const userId = consumeLink(params.token);
	if (!userId) {
		registerFail(ip);
		if (locals.user) redirect(303, to);
		redirect(303, '/login?fel=' + encodeURIComponent('Länken gäller inte längre. Be om en ny, eller logga in med Google.'));
	}
	if (locals.user?.id !== userId) setSessionCookie(cookies, createSession(userId), url);
	redirect(303, to);
}
