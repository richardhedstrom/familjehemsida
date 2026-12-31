import { error, redirect } from '@sveltejs/kit';

/** /visa-som?roll=gast|familj|av – boende ser sidan som en gäst eller som barnen. */
export function GET({ url, cookies, locals }) {
	const real = locals.user?.realRole ?? locals.user?.role;
	if (real !== 'admin' && real !== 'boende') error(403);
	const roll = url.searchParams.get('roll');
	if (['gast', 'nara', 'familj'].includes(roll)) cookies.set('visa_som', roll, { path: '/', httpOnly: true, sameSite: 'lax', secure: url.protocol === 'https:', maxAge: 60 * 60 * 4 });
	else cookies.delete('visa_som', { path: '/' });
	const t = url.searchParams.get('till') ?? '/';
	redirect(303, t.startsWith('/') && !t.startsWith('//') ? t : '/');
}
