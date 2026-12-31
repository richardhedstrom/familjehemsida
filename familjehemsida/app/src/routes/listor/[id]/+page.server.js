import { error, fail, redirect } from '@sveltejs/kit';
import { db } from '$lib/server/db.js';
import { int, str } from '$lib/server/util.js';
import { sectionsFor } from '$lib/sections.js';
import { guardList } from '$lib/server/lists.js';
import { isResident } from '$lib/roles.js';

export function load({ params, locals }) {
	const list = guardList(locals.user, params.id);
	const items = db
		.prepare(
			`SELECT * FROM items WHERE list_id = ?
			 ORDER BY done, CASE WHEN done THEN -done_at END, due_date IS NULL, due_date, created_at`
		)
		.all(list.id);
	const users = db.prepare("SELECT id, name, color FROM users WHERE status = 'active' AND role IN ('admin','boende','familj') ORDER BY name").all();
	return { list, items, users, resident: isResident(locals.user), canDelete: isResident(locals.user) || list.created_by === locals.user.id };
}

const kindOf = (id) => db.prepare('SELECT kind, template FROM lists WHERE id = ?').get(id) ?? {};
const section = (id, v) => (sectionsFor(kindOf(id).kind)?.includes(v) ? v : null);
const offset = (v) => {
	if (v == null || v === '') return null;
	const n = Number(v);
	return Number.isInteger(n) && Math.abs(n) <= 365 ? -n : null; // formuläret anger "dagar före"
};
const date = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v ?? '') ? v : null);
const userId = (v) => {
	const n = int(v);
	return n && db.prepare('SELECT 1 FROM users WHERE id = ?').get(n) ? n : null;
};

const raw = {
	add: async ({ request, params, locals }) => {
		const f = await request.formData();
		const text = str(f, 'text', { required: true, max: 500 });
		if (!text) return fail(400);
		db.prepare('INSERT INTO items (list_id, text, assigned_to, due_date, created_by, section, due_offset) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
			params.id,
			text,
			userId(f.get('assigned_to')),
			date(f.get('due_date')),
			locals.user.id,
			section(params.id, f.get('section')),
			offset(f.get('days_before'))
		);
	},
	toggle: async ({ request, params, locals }) => {
		const f = await request.formData();
		db.prepare(
			`UPDATE items SET done = NOT done,
			   done_by = CASE WHEN done THEN NULL ELSE ? END,
			   done_at = CASE WHEN done THEN NULL ELSE unixepoch() END
			 WHERE id = ? AND list_id = ?`
		).run(locals.user.id, int(f.get('id')), params.id);
	},
	edit: async ({ request, params }) => {
		const f = await request.formData();
		const text = str(f, 'text', { required: true, max: 500 });
		if (!text) return fail(400);
		db.prepare('UPDATE items SET text = ?, assigned_to = ?, due_date = ?, section = COALESCE(?, section), due_offset = ? WHERE id = ? AND list_id = ?').run(
			text,
			userId(f.get('assigned_to')),
			date(f.get('due_date')),
			section(params.id, f.get('section')),
			offset(f.get('days_before')),
			int(f.get('id')),
			params.id
		);
	},
	remove: async ({ request, params }) => {
		const f = await request.formData();
		db.prepare('DELETE FROM items WHERE id = ? AND list_id = ?').run(int(f.get('id')), params.id);
	},
	clearDone: async ({ params }) => {
		db.prepare('DELETE FROM items WHERE list_id = ? AND done = 1').run(params.id);
	},
	rename: async ({ request, params }) => {
		const f = await request.formData();
		const title = str(f, 'title', { required: true, max: 100 });
		if (title) db.prepare('UPDATE lists SET title = ? WHERE id = ?').run(title, params.id);
	},
	setKind: async ({ params, request }) => {
		const v = (await request.formData()).get('kind');
		const k = ['shopping', 'pack'].includes(v) ? v : 'todo';
		db.prepare('UPDATE lists SET kind = ? WHERE id = ?').run(k, params.id);
	},
	share: async ({ params, request, locals }) => {
		if (!isResident(locals.user)) error(403);
		const v = (await request.formData()).get('v') === 'huset' ? 'huset' : 'boende';
		db.prepare('UPDATE lists SET visibility = ? WHERE id = ? AND template = 0').run(v, params.id);
	},
	deleteList: async ({ params, locals }) => {
		const l = db.prepare('SELECT created_by FROM lists WHERE id = ?').get(params.id);
		if (!isResident(locals.user) && l?.created_by !== locals.user.id) error(403);
		db.prepare('DELETE FROM lists WHERE id = ?').run(params.id);
		redirect(303, '/listor');
	}
};

// Varje åtgärd kontrollerar först att användaren får se listan.
export const actions = Object.fromEntries(
	Object.entries(raw).map(([k, fn]) => [k, (event) => (guardList(event.locals.user, event.params.id), fn(event))])
);
