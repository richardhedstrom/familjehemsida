import { redirect } from '@sveltejs/kit';
import { db } from '$lib/server/db.js';
import { parseStory, saveImages } from '$lib/server/stories.js';
import { notifyNewPost } from '$lib/server/push.js';

export const actions = {
	default: async ({ request, locals }) => {
		const s = parseStory(await request.formData());
		if (s.err) return s.err;
		const r = db
			.prepare('INSERT INTO stories (title, place, trip_date, body, cover, author_id) VALUES (?, ?, ?, ?, ?, ?)')
			.run(s.title, s.place, s.trip_date, s.body, s.cover, locals.user.id);
		const id = Number(r.lastInsertRowid);
		saveImages(id, s.images);
		notifyNewPost({ id, title: s.title, place: s.place, cover: s.cover }, locals.user)?.catch(() => {});
		redirect(303, `/berattelser/${id}`);
	}
};
