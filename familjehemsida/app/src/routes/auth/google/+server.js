import crypto from 'node:crypto';
import { error, redirect } from '@sveltejs/kit';
import { authorizeUrl, googleEnabled } from '$lib/server/google.js';

export function GET({ url, cookies }) {
	if (!googleEnabled(url)) error(404, 'Google-inloggning är inte konfigurerad');
	const state = crypto.randomBytes(16).toString('base64url');
	const verifier = crypto.randomBytes(32).toString('base64url');
	const invite = url.searchParams.get('invite') ?? '';
	const next = url.searchParams.get('next') ?? '';
	const link = url.searchParams.has('link');
	cookies.set('g_oauth', JSON.stringify({ state, verifier, invite, next, link }), {
		path: '/auth/google',
		httpOnly: true,
		sameSite: 'lax',
		secure: url.protocol === 'https:',
		maxAge: 600
	});
	redirect(303, authorizeUrl(url, state, verifier));
}
