import { error, fail } from '@sveltejs/kit';
import { db, getSetting, setSetting } from '$lib/server/db.js';
import { hashPassword, verifyPassword } from '$lib/server/auth.js';
import { createInvite } from '$lib/server/invites.js';
import { housePhotos, loginPhotoEnabled } from '$lib/server/house.js';
import { baseUrl, googleEnabled } from '$lib/server/google.js';
import { int, str } from '$lib/server/util.js';
import { testCalendar } from '$lib/server/calendar.js';
import { ROLES, HOUSE_ROLES } from '$lib/roles.js';
import { mergeUsers } from '$lib/server/users.js';
import { getLink, ownedCalendars, chooseCalendar, unlink } from '$lib/server/gcal.js';
import { isResident } from '$lib/roles.js';
import { createLink, linkFor, revokeLinks, LINK_ROLES } from '$lib/server/links.js';
import { mailConfigured, mailOthers, mailTest, recipients } from '$lib/server/mail.js';

const COLOR = /^#[0-9a-f]{6}$/i;
const role = (v) => (v in ROLES ? v : 'gast');

export async function load({ locals, url }) {
	const members = db
		.prepare("SELECT id, username, name, color, role, email, avatar_url, last_seen, password_hash != '' AS hasPassword FROM users WHERE status = 'active' ORDER BY role = 'gast', role = 'nara', role = 'familj', name")
		.all()
		// Bara ni två ser alla som har tillgång. Övriga ser huset och sig själva.
		.filter((m) => isResident(locals.user) || HOUSE_ROLES.includes(m.role) || m.id === locals.user.id)
		.map((m) => (isResident(locals.user) ? m : { id: m.id, name: m.name, color: m.color, role: m.role, avatar_url: m.avatar_url, username: m.id === locals.user.id ? m.username : undefined, email: m.id === locals.user.id ? m.email : undefined }));
	const prefs = db.prepare('SELECT notify_posts, notify_comments, notify_email FROM users WHERE id = ?').get(locals.user.id);
	const calendars = db.prepare('SELECT id, name, color, url FROM calendars WHERE user_id = ? ORDER BY id').all(locals.user.id).map((c) => ({ ...c, url: c.url.replace(/(private-)[^/]+/, '$1…') }));
	let gcal = null;
	if (isResident(locals.user)) {
		const l = getLink(locals.user.id);
		if (l) {
			gcal = { email: l.account_email, calendarId: l.calendar_id, calendarName: l.calendar_name, options: [], error: null };
			try {
				gcal.options = await ownedCalendars(locals.user.id);
			} catch (e) {
				gcal.error = e.message;
			}
		}
	}
	const common = { members, prefs, calendars, gcal, google: googleEnabled(url), linkError: url.searchParams.get('fel'), gcalJustLinked: url.searchParams.get('kalender') === 'kopplad' };
	if (!locals.user.isAdmin) return common;
	return {
		...common,
		members: members.map((m) => (LINK_ROLES.includes(m.role) ? { ...m, link: linkFor(m.id) } : m)),
		mail: { configured: mailConfigured(), others: mailOthers(), from: process.env.GMAIL_ADDRESS ?? '', count: mailConfigured() ? recipients(locals.user.id).length : 0, allCount: db.prepare("SELECT COUNT(*) n FROM users WHERE status = 'active' AND notify_email = 1 AND email IS NOT NULL AND email != ''").get().n },
		pendingUsers: db.prepare("SELECT id, name, email, avatar_url, color, created_at FROM users WHERE status = 'pending' ORDER BY created_at").all(),
		invites: db
			.prepare('SELECT id, token, name, role, uses_left, expires_at FROM invites WHERE uses_left > 0 AND expires_at > unixepoch() ORDER BY created_at DESC')
			.all(),
		base: baseUrl(url),
		house: housePhotos(),
		loginPhoto: loginPhotoEnabled(),
		priceArea: getSetting('price_area', 'SE3'),
		priceExtra: getSetting('price_extra_ore', '0')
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
		if (!LINK_ROLES.includes(role(f.get('role')))) revokeLinks(id);
	},
	makeLink: async ({ request, locals }) => {
		admin(locals);
		try {
			createLink(int((await request.formData()).get('id')));
		} catch (e) {
			return fail(400, { memberError: e.message });
		}
	},
	revokeLink: async ({ request, locals }) => {
		admin(locals);
		revokeLinks(int((await request.formData()).get('id')));
	},
	mailOthers: async ({ request, locals }) => {
		admin(locals);
		setSetting('mail_others', (await request.formData()).get('on') ? '1' : '0');
	},
	mailTest: async ({ locals }) => {
		admin(locals);
		try {
			await mailTest(db.prepare('SELECT id, name, email, role FROM users WHERE id = ?').get(locals.user.id));
			return { mailOk: `Testmejl skickat till ${locals.user.email}` };
		} catch (e) {
			return fail(400, { mailError: e.message });
		}
	},
	removeMember: async ({ request, locals }) => {
		admin(locals);
		const id = int((await request.formData()).get('id'));
		if (id === locals.user.id) return fail(400, { memberError: 'Du kan inte ta bort dig själv' });
		db.prepare('DELETE FROM users WHERE id = ?').run(id);
	},
	mergeMember: async ({ request, locals }) => {
		admin(locals);
		const fd = await request.formData();
		const from = int(fd.get('id')), into = int(fd.get('into'));
		if (from === locals.user.id) return fail(400, { memberError: 'Välj det andra kontot och slå ihop det med ditt.' });
		try {
			mergeUsers(from, into);
		} catch (e) {
			return fail(400, { memberError: e.message });
		}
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
	gcalChoose: async ({ request, locals }) => {
		if (!isResident(locals.user)) error(403);
		const id = (await request.formData()).get('calendar');
		const c = (await ownedCalendars(locals.user.id).catch(() => [])).find((x) => x.id === id);
		if (!c) return fail(400, { gcalError: 'Kalendern hittades inte' });
		chooseCalendar(locals.user.id, c.id, c.name, c.color);
		return { gcalOk: `Nya händelser hamnar i ${c.name}` };
	},
	gcalUnlink: async ({ locals }) => {
		if (!isResident(locals.user)) error(403);
		await unlink(locals.user.id);
	},
	addCalendar: async ({ request, locals }) => {
		if (!isResident(locals.user)) error(403);
		const f = await request.formData();
		const url = str(f, 'url', { max: 1000 }).replace(/\s+/g, '');
		const name = str(f, 'name', { max: 40 }) || 'Kalender';
		const color = COLOR.test(f.get('color') ?? '') ? f.get('color') : locals.user.color;
		if (!/^(https?|webcal):\/\/\S+$/i.test(url)) return fail(400, { calError: 'Adressen ska börja med https:// och sluta på .ics' });
		try {
			await testCalendar(url);
		} catch (e) {
			return fail(400, { calError: e.message });
		}
		db.prepare('INSERT INTO calendars (user_id, name, url, color) VALUES (?, ?, ?, ?)').run(locals.user.id, name, url, color);
		return { calOk: `${name} är kopplad` };
	},
	deleteCalendar: async ({ request, locals }) => {
		const id = int((await request.formData()).get('id'));
		db.prepare('DELETE FROM calendars WHERE id = ? AND user_id = ?').run(id, locals.user.id);
		return { calOk: 'Kalendern är bortkopplad' };
	},
	price: async ({ request, locals }) => {
		admin(locals);
		const f = await request.formData();
		const area = ['SE1', 'SE2', 'SE3', 'SE4'].includes(f.get('area')) ? f.get('area') : 'SE3';
		const extra = Math.max(0, Math.min(500, parseFloat(String(f.get('extra')).replace(',', '.')) || 0));
		setSetting('price_area', area);
		setSetting('price_extra_ore', String(extra));
		if (area !== getSetting('price_area_loaded', area)) db.prepare('DELETE FROM spot_prices').run();
		setSetting('price_area_loaded', area);
	},
	notify: async ({ request, locals }) => {
		const f = await request.formData();
		db.prepare('UPDATE users SET notify_posts = ?, notify_comments = ?, notify_email = ? WHERE id = ?').run(f.get('posts') ? 1 : 0, f.get('comments') ? 1 : 0, f.get('email') ? 1 : 0, locals.user.id);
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
