import { error, redirect } from '@sveltejs/kit';
import { THEMES } from '$lib/themes.js';
import { setSetting } from '$lib/server/db.js';

/** /tema?val=<tema>[&alla=1] – prova ett tema (bara du), eller gör det till allas (admin). */
export function GET({ url, cookies, locals }) {
	if (!locals.user) error(401);
	const val = url.searchParams.get('val');
	if (!THEMES[val]) error(400, 'Okänt tema');
	if (url.searchParams.get('alla')) {
		if (!locals.user.isAdmin) error(403);
		setSetting('tema', val);
		cookies.delete('tema2', { path: '/' });
	} else {
		cookies.set('tema2', val, { path: '/', httpOnly: true, sameSite: 'lax', secure: url.protocol === 'https:', maxAge: 60 * 60 * 24 * 365 });
	}
	const t = url.searchParams.get('till') ?? '/';
	redirect(303, t.startsWith('/') && !t.startsWith('//') ? t : '/');
}
