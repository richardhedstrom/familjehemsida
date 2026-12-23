import { error, redirect } from '@sveltejs/kit';
import { db } from '$lib/server/db.js';
import { canEdit, parseStory, saveImages } from '$lib/server/stories.js';

function get(id, user) {
	const s = db.prepare('SELECT * FROM stories WHERE id = ?').get(id);
	if (!s) error(404, 'Inlägget finns inte');
	if (!canEdit(s, user)) error(403, 'Bara den som skrev inlägget, eller ni som bor här, kan ändra det');
	return s;
}

export function load({ params, locals }) {
	const story = get(params.id, locals.user);
	story.images = db.prepare('SELECT url, poster FROM story_images WHERE story_id = ? ORDER BY sort, id').all(story.id);
	return { story };
}

export const actions = {
	default: async ({ request, params, locals }) => {
		get(params.id, locals.user);
		const s = parseStory(await request.formData());
		if (s.err) return s.err;
		db.prepare('UPDATE stories SET title=?, place=?, trip_date=?, body=?, cover=?, updated_at=unixepoch() WHERE id=?').run(
			s.title, s.place, s.trip_date, s.body, s.cover, params.id
		);
		saveImages(Number(params.id), s.images);
		redirect(303, `/berattelser/${params.id}`);
	}
};
