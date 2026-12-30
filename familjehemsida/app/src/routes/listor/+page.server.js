import { fail, redirect } from '@sveltejs/kit';
import { db } from '$lib/server/db.js';
import { str } from '$lib/server/util.js';
import { importPackmall, ensurePersonalPacking } from '$lib/server/packing.js';

export async function load() {
	await importPackmall().catch((e) => console.error('Packmall:', e.message));
		ensurePersonalPacking();
	const lists = db
		.prepare(
			`SELECT l.*, COUNT(i.id) AS total, COALESCE(SUM(i.done), 0) AS done
			 FROM lists l LEFT JOIN items i ON i.list_id = l.id
			 GROUP BY l.id ORDER BY l.created_at DESC`
		)
		.all();
	return { lists: lists.filter((l) => !l.template), templates: lists.filter((l) => l.template) };
}

export const actions = {
	create: async ({ request, locals }) => {
		const f = await request.formData();
		const title = str(f, 'title', { required: true, max: 100 });
		if (!title) return fail(400, { error: 'Ge listan ett namn' });
		const emoji = str(f, 'emoji', { max: 8 }) || '📝';
		const kind = ['shopping', 'pack'].includes(f.get('kind')) ? f.get('kind') : 'todo';
		const template = f.get('template') === '1' ? 1 : 0;
		const r = db.prepare('INSERT INTO lists (title, emoji, created_by, kind, template) VALUES (?, ?, ?, ?, ?)').run(title, emoji, locals.user.id, kind, template);
		redirect(303, `/listor/${r.lastInsertRowid}`);
	}
};
