import { error, fail } from '@sveltejs/kit';

export function str(form, key, { required = false, max = 10000 } = {}) {
	const v = (form.get(key) ?? '').toString().trim().slice(0, max);
	return required && !v ? null : v;
}

export function int(v) {
	const n = Number.parseInt(v ?? '', 10);
	return Number.isFinite(n) ? n : null;
}

export function requireUser(locals) {
	if (!locals.user) error(401, 'Inte inloggad');
	return locals.user;
}

export { fail };
