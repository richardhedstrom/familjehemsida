import { error, fail } from '@sveltejs/kit';
import { db, setSetting } from '$lib/server/db.js';
import { hashPassword, verifyPassword } from '$lib/server/auth.js';
import { createInvite } from '$lib/server/invites.js';
import { housePhotos, loginPhotoEnabled } from '$lib/server/house.js';
import { baseUrl, googleEnabled } from '$lib/server/google.js';
import { int, str } from '$lib/server/util.js';
import { ROLES } from '$lib/roles.js';

const COLOR = /^#[0-9a-f]{6}$/i;
const role = (v) => (v in ROLES ? v : 'gast');

export function load({ locals, url }) {
	const members = db
		.prepare("SELECT id, username, name, color, role, email, avatar_url, last_seen, password_hash != '' AS hasPassword FROM users WHERE status = 'active' ORDER BY role = 'gast', name")
		.all();
	const prefs = db.prepare('SELECT notify_posts, notify_comments FROM users WHERE id = ?').get(locals.user.id);
	const common = { members, prefs, google: googleEnabled(url), linkError: url.searchParams.get('fel') };
	if (!locals.user.isAdmin) return common;
	return {
		...common,
		pendingUsers: db.prepare("SELECT id, name, email, avatar_url, color, created_at FROM users WHERE status = 'pending' ORDER BY created_at").all(),
		invites: db
			.prepare('SELECT id, token, name, role, uses_left, expires_at FROM invites WHERE uses_left > 0 AND expires_at > unixepoch() ORDER BY created_at DESC')
			.all(),
		base: baseUrl(url),
		house: housePhotos(),
		loginPhoto: loginPhotoEnabled()
	};
}

const admin = (locals) => {
	if (!locals.user.isAdmin) error(403, 'Bara administratörer');
};

export const actions = {
	approve: async ({ request, locals }) => {
		admin(locals);
		const f = await request.formData();
		db.prepare("UPDATE users SET status = 'active', role = ? WHERE id = ? AND status = 'pending'").run(role(f.get('role')), int(f.get('id')));
	},
	reject: async ({ request, locals }) => {
		admin(locals);
		db.prepare("DELETE FROM users WHERE id = ? AND status = 'pending'").run(int((await request.formData()).get('id')));
	},
	invite: async ({ request, locals, url }) => {
		admin(locals);
		const f = await request.formData();
		const many = Boolean(f.get('many'));
		const token = createInvite({
			name: str(f, 'name', { max: 60 }),
			role: role(f.get('role')),
			uses: many ? 25 : 1,
			days: many ? 7 : 30,
			userId: locals.user.id
		});
		return { inviteLink: `${baseUrl(url)}/inbjudan/${token}`, inviteName: str(f, 'name', { max: 60 }) };
	},
	revokeInvite: async ({ request, locals }) => {
		admin(locals);
		db.prepare('DELETE FROM invites WHERE id = ?').run(int((await request.formData()).get('id')));
	},
	setRole: async ({ request, locals }) => {
		admin(locals);
		const f = await request.formData();
		const id = int(f.get('id'));
		if (id === locals.user.id) return fail(400, { memberError: 'Du kan inte ändra din egen roll' });
		db.prepare('UPDATE users SET role = ?, is_admin = ? WHERE id = ?').run(role(f.get('role')), f.get('role') === 'admin' ? 1 : 0, id);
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
	addHouse: async ({ request, locals }) => {
		admin(locals);
		const url = (await request.formData()).get('url');
		if (/^\/media\/[a-f0-9]{24}\.webp$/.test(url ?? '')) db.prepare('INSERT INTO house_photos (url) VALUES (?)').run(url);
	},
	removeHouse: async ({ request, locals }) => {
		admin(locals);
		db.prepare('DELETE FROM house_photos WHERE id = ?').run(int((await request.formData()).get('id')));
	},
	loginPhoto: async ({ request, locals }) => {
		admin(locals);
		setSetting('login_photo', (await request.formData()).get('on') ? '1' : '0');
	},
	notify: async ({ request, locals }) => {
		const f = await request.formData();
		db.prepare('UPDATE users SET notify_posts = ?, notify_comments = ? WHERE id = ?').run(f.get('posts') ? 1 : 0, f.get('comments') ? 1 : 0, locals.user.id);
	},
	profile: async ({ request, locals }) => {
		const f = await request.formData();
		const name = str(f, 'name', { required: true, max: 60 });
		const color = COLOR.test(f.get('color')) ? f.get('color') : null;
		if (!name) return fail(400, { profileError: 'Namn krävs' });
		db.prepare('UPDATE users SET name = ?, color = COALESCE(?, color) WHERE id = ?').run(name, color, locals.user.id);
		if (f.get('remove_photo')) db.prepare('UPDATE users SET avatar_url = NULL WHERE id = ?').run(locals.user.id);
		return { profileOk: 'Sparat' };
	},
	password: async ({ request, locals }) => {
		const f = await request.formData();
		const cur = (f.get('current') ?? '').toString();
		const next = (f.get('next') ?? '').toString();
		const u = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(locals.user.id);
		if (u.password_hash && !verifyPassword(cur, u.password_hash)) return fail(400, { pwError: 'Nuvarande lösenord stämmer inte' });
		if (next.length < 8) return fail(400, { pwError: 'Nytt lösenord måste vara minst 8 tecken' });
		db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(next), locals.user.id);
		return { pwOk: 'Lösenordet är sparat' };
	}
};
