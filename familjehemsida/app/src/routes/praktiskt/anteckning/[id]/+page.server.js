import { error, redirect } from '@sveltejs/kit';
import { db } from '$lib/server/db.js';
import { str } from '$lib/server/util.js';

export function load({ params }) {
	const note = db.prepare('SELECT * FROM notes WHERE id = ?').get(params.id);
	if (!note) error(404, 'Anteckningen finns inte');
	return { note };
}

export const actions = {
	save: async ({ request, params }) => {
		const f = await request.formData();
		const title = str(f, 'title', { max: 200 });
		const body = str(f, 'body', { max: 100000 });
		if (!title && !body) {
			db.prepare('DELETE FROM notes WHERE id = ?').run(params.id);
		} else {
			db.prepare('UPDATE notes SET title = ?, body = ?, updated_at = unixepoch() WHERE id = ?').run(title || 'Namnlös', body, params.id);
		}
		redirect(303, '/praktiskt');
	},
	delete: async ({ params }) => {
		db.prepare('DELETE FROM notes WHERE id = ?').run(params.id);
		redirect(303, '/praktiskt');
	}
};
