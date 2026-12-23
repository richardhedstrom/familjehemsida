import crypto from 'node:crypto';
import { env } from '$env/dynamic/private';

/** Google-inloggning fungerar bara på den publika adressen (redirect-URI:n är registrerad där). */
export function googleEnabled(url) {
	if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) return false;
	try {
		if (env.SITE_URL) return new URL(env.SITE_URL).origin === url.origin;
		// Utan public_url: bara via https och ett riktigt domännamn (Google godtar inte IP-adresser i hemnätet)
		return url.protocol === 'https:' && !/^[\d.]+$|^\[/.test(url.hostname);
	} catch {
		return false;
	}
}

export function baseUrl(url) {
	return (env.SITE_URL || url.origin).replace(/\/$/, '');
}

const b64url = (buf) => buf.toString('base64url');

export function authorizeUrl(url, state, verifier, extra = null) {
	const challenge = b64url(crypto.createHash('sha256').update(verifier).digest());
	const p = new URLSearchParams({
		client_id: env.GOOGLE_CLIENT_ID,
		redirect_uri: `${baseUrl(url)}/auth/google/callback`,
		response_type: 'code',
		scope: 'openid email profile',
		state,
		code_challenge: challenge,
		code_challenge_method: 'S256',
		prompt: 'select_account'
	});
	if (extra) {
		// Kalenderkoppling: be om skrivbehörighet och en refresh-token som håller
		p.set('scope', ['openid', 'email', ...extra.scopes].join(' '));
		p.set('access_type', 'offline');
		p.set('prompt', 'consent select_account');
		p.set('include_granted_scopes', 'true');
		if (extra.hint) p.set('login_hint', extra.hint);
	}
	return `https://accounts.google.com/o/oauth2/v2/auth?${p}`;
}

/** Byter kod mot id_token. Token hämtas direkt från Google över TLS, så signaturkontroll behövs inte (OIDC 3.1.3.7). */
export async function exchangeCode(url, code, verifier) {
	const res = await fetch('https://oauth2.googleapis.com/token', {
		method: 'POST',
		headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
		body: new URLSearchParams({
			code,
			client_id: env.GOOGLE_CLIENT_ID,
			client_secret: env.GOOGLE_CLIENT_SECRET,
			redirect_uri: `${baseUrl(url)}/auth/google/callback`,
			grant_type: 'authorization_code',
			code_verifier: verifier
		})
	});
	if (!res.ok) throw new Error(`Google svarade ${res.status}`);
	const tokens = await res.json();
	const { id_token } = tokens;
	const claims = JSON.parse(Buffer.from(id_token.split('.')[1], 'base64url').toString());
	if (claims.aud !== env.GOOGLE_CLIENT_ID) throw new Error('Fel mottagare i token');
	if (!['https://accounts.google.com', 'accounts.google.com'].includes(claims.iss)) throw new Error('Fel utfärdare');
	if (!claims.email_verified) throw new Error('E-postadressen är inte verifierad hos Google');
	Object.defineProperty(claims, 'tokens', { value: tokens, enumerable: false });
	return claims;
}
