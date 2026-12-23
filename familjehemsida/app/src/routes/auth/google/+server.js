import crypto from 'node:crypto';
import { error, redirect } from '@sveltejs/kit';
import { authorizeUrl, googleEnabled } from '$lib/server/google.js';
import { GCAL_SCOPES } from '$lib/server/gcal.js';
import { isResident } from '$lib/roles.js';

export function GET({ url, cookies, locals }) {
	if (!googleEnabled(url)) error(404, 'Google-inloggning är inte konfigurerad');
	const state = crypto.randomBytes(16).toString('base64url');
	const verifier = crypto.randomBytes(32).toString('base64url');
	const invite = url.searchParams.get('invite') ?? '';
	const next = url.searchParams.get('next') ?? '';
	const link = url.searchParams.has('link');
	const gcal = url.searchParams.has('kalender');
	if (gcal && !isResident(locals.user)) error(403, 'Bara för er som bor här');
	cookies.set('g_oauth', JSON.stringify({ state, verifier, invite, next, link, gcal }), {
		path: '/auth/google',
		httpOnly: true,
		sameSite: 'lax',
		secure: url.protocol === 'https:',
		maxAge: 600
	});
	const to = authorizeUrl(url, state, verifier, gcal ? { scopes: GCAL_SCOPES, hint: locals.user.email } : null);
	console.log(`Google-inloggning startad från ${url.origin}, redirect_uri=${new URL(to).searchParams.get('redirect_uri')}, client_id=${new URL(to).searchParams.get('client_id')?.slice(0, 12)}…`);
	redirect(303, to);
}
