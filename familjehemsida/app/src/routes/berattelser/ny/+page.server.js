import { redirect } from '@sveltejs/kit';
import { db } from '$lib/server/db.js';
import { parseStory, saveImages } from '$lib/server/stories.js';
import { announceStory } from '$lib/server/notices.js';

export const actions = {
	default: async ({ request, locals }) => {
		const f = await request.formData();
		const s = parseStory(f);
		if (s.err) return s.err;
		const r = db
			.prepare('INSERT INTO stories (title, place, trip_date, body, cover, author_id, notified_at) VALUES (?, ?, ?, ?, ?, ?, NULL)')
			.run(s.title, s.place, s.trip_date, s.body, s.cover, locals.user.id);
		const id = Number(r.lastInsertRowid);
		saveImages(id, s.images);
		if (f.get('notify') === 'on') announceStory(id, locals.user);
		redirect(303, `/berattelser/${id}`);
	}
};
