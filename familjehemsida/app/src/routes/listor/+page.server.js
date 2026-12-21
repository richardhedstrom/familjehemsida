import { fail, redirect } from '@sveltejs/kit';
import { db } from '$lib/server/db.js';
import { str } from '$lib/server/util.js';

export function load() {
	const lists = db
		.prepare(
			`SELECT l.*, COUNT(i.id) AS total, COALESCE(SUM(i.done), 0) AS done
			 FROM lists l LEFT JOIN items i ON i.list_id = l.id
			 GROUP BY l.id ORDER BY l.created_at DESC`
		)
		.all();
	return { lists };
}

export const actions = {
	create: async ({ request, locals }) => {
		const f = await request.formData();
		const title = str(f, 'title', { required: true, max: 100 });
		if (!title) return fail(400, { error: 'Ge listan ett namn' });
		const emoji = str(f, 'emoji', { max: 8 }) || '📝';
		const kind = f.get('kind') === 'shopping' ? 'shopping' : 'todo';
		const r = db.prepare('INSERT INTO lists (title, emoji, created_by, kind) VALUES (?, ?, ?, ?)').run(title, emoji, locals.user.id, kind);
		redirect(303, `/listor/${r.lastInsertRowid}`);
	}
};
