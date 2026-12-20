import { redirect } from '@sveltejs/kit';
import { db } from '$lib/server/db.js';
import { parseStory } from '$lib/server/stories.js';

export const actions = {
	default: async ({ request, locals }) => {
		const s = parseStory(await request.formData());
		if (s.err) return s.err;
		const r = db
			.prepare('INSERT INTO stories (title, place, trip_date, body, cover, author_id) VALUES (?, ?, ?, ?, ?, ?)')
			.run(s.title, s.place, s.trip_date, s.body, s.cover, locals.user.id);
		redirect(303, `/berattelser/${r.lastInsertRowid}`);
	}
};
