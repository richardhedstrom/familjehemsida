import { error, redirect } from '@sveltejs/kit';
import { db } from '$lib/server/db.js';
import { parseStory } from '$lib/server/stories.js';

function get(id, user) {
	const s = db.prepare('SELECT * FROM stories WHERE id = ?').get(id);
	if (!s) error(404, 'Berättelsen finns inte');
	if (s.author_id !== user.id && !user.isAdmin) error(403, 'Bara författaren kan redigera');
	return s;
}

export function load({ params, locals }) {
	return { story: get(params.id, locals.user) };
}

export const actions = {
	default: async ({ request, params, locals }) => {
		get(params.id, locals.user);
		const s = parseStory(await request.formData());
		if (s.err) return s.err;
		db.prepare('UPDATE stories SET title=?, place=?, trip_date=?, body=?, cover=?, updated_at=unixepoch() WHERE id=?').run(
			s.title, s.place, s.trip_date, s.body, s.cover, params.id
		);
		redirect(303, `/berattelser/${params.id}`);
	}
};
