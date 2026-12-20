import { error, redirect } from '@sveltejs/kit';
import { db } from '$lib/server/db.js';
import { md } from '$lib/server/markdown.js';

export function load({ params }) {
	const s = db
		.prepare(
			`SELECT s.*, u.name AS author_name, u.color AS author_color
			 FROM stories s LEFT JOIN users u ON u.id = s.author_id WHERE s.id = ?`
		)
		.get(params.id);
	if (!s) error(404, 'Berättelsen finns inte');
	return { story: s, html: md(s.body) };
}

export const actions = {
	delete: async ({ params, locals }) => {
		const s = db.prepare('SELECT author_id FROM stories WHERE id = ?').get(params.id);
		if (s && (s.author_id === locals.user.id || locals.user.isAdmin)) {
			db.prepare('DELETE FROM stories WHERE id = ?').run(params.id);
		}
		redirect(303, '/berattelser');
	}
};
