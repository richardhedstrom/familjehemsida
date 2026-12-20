import { error, fail } from '@sveltejs/kit';
import { db } from '$lib/server/db.js';
import { hashPassword, verifyPassword } from '$lib/server/auth.js';
import { int, str } from '$lib/server/util.js';

const COLOR = /^#[0-9a-f]{6}$/i;

export function load() {
	return { members: db.prepare('SELECT id, username, name, color, is_admin FROM users ORDER BY name').all() };
}

const admin = (locals) => {
	if (!locals.user.isAdmin) error(403, 'Bara administratörer');
};

export const actions = {
	addMember: async ({ request, locals }) => {
		admin(locals);
		const f = await request.formData();
		const name = str(f, 'name', { required: true, max: 60 });
		const username = str(f, 'username', { max: 32 })?.toLowerCase();
		const password = (f.get('password') ?? '').toString();
		const color = COLOR.test(f.get('color')) ? f.get('color') : '#467659';
		if (!name || !/^[a-z0-9._-]{2,32}$/.test(username ?? '')) return fail(400, { memberError: 'Namn och användarnamn (a–z, 0–9) krävs' });
		if (password.length < 8) return fail(400, { memberError: 'Lösenordet måste vara minst 8 tecken' });
		if (db.prepare('SELECT 1 FROM users WHERE username = ?').get(username)) return fail(400, { memberError: 'Användarnamnet är upptaget' });
		db.prepare('INSERT INTO users (username, name, password_hash, color, is_admin) VALUES (?, ?, ?, ?, ?)').run(
			username, name, hashPassword(password), color, f.get('is_admin') ? 1 : 0
		);
		return { memberOk: `${name} är tillagd. Användarnamn: ${username}` };
	},
	removeMember: async ({ request, locals }) => {
		admin(locals);
		const id = int((await request.formData()).get('id'));
		if (id === locals.user.id) return fail(400, { memberError: 'Du kan inte ta bort dig själv' });
		db.prepare('DELETE FROM users WHERE id = ?').run(id);
	},
	resetPassword: async ({ request, locals }) => {
		admin(locals);
		const f = await request.formData();
		const password = (f.get('password') ?? '').toString();
		if (password.length < 8) return fail(400, { memberError: 'Lösenordet måste vara minst 8 tecken' });
		const id = int(f.get('id'));
		db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(password), id);
		db.prepare('DELETE FROM sessions WHERE user_id = ?').run(id);
		return { memberOk: 'Lösenordet är bytt' };
	},
	profile: async ({ request, locals }) => {
		const f = await request.formData();
		const name = str(f, 'name', { required: true, max: 60 });
		const color = COLOR.test(f.get('color')) ? f.get('color') : null;
		if (!name) return fail(400, { profileError: 'Namn krävs' });
		db.prepare('UPDATE users SET name = ?, color = COALESCE(?, color) WHERE id = ?').run(name, color, locals.user.id);
		return { profileOk: 'Sparat' };
	},
	password: async ({ request, locals }) => {
		const f = await request.formData();
		const cur = (f.get('current') ?? '').toString();
		const next = (f.get('next') ?? '').toString();
		const u = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(locals.user.id);
		if (!verifyPassword(cur, u.password_hash)) return fail(400, { pwError: 'Nuvarande lösenord stämmer inte' });
		if (next.length < 8) return fail(400, { pwError: 'Nytt lösenord måste vara minst 8 tecken' });
		db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(next), locals.user.id);
		return { pwOk: 'Lösenordet är bytt' };
	}
};
