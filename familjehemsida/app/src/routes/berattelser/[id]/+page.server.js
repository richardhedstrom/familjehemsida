import { error, fail, redirect } from '@sveltejs/kit';
import { db } from '$lib/server/db.js';
import { post } from '$lib/server/feed.js';
import { canEdit } from '$lib/server/stories.js';
import { isResident } from '$lib/roles.js';
import { notifyComment } from '$lib/server/push.js';
import { int, str } from '$lib/server/util.js';
import { canSeeStory } from '$lib/server/albums.js';

export function load({ params, locals }) {
	const p = post(locals.user, Number(params.id));
	if (!p) error(404, 'Inlägget finns inte');
	return { post: p };
}

export const actions = {
	comment: async ({ request, params, locals }) => {
		const body = str(await request.formData(), 'body', { required: true, max: 2000 });
		if (!body) return fail(400);
		if (!canSeeStory(locals.user, Number(params.id))) error(404, 'Inlägget finns inte');
		db.prepare('INSERT INTO comments (story_id, user_id, body) VALUES (?, ?, ?)').run(params.id, locals.user.id, body);
		notifyComment(Number(params.id), locals.user, body)?.catch(() => {});
	},
	deleteComment: async ({ request, locals }) => {
		const id = int((await request.formData()).get('id'));
		const c = db.prepare('SELECT user_id FROM comments WHERE id = ?').get(id);
		if (c && (c.user_id === locals.user.id || isResident(locals.user))) db.prepare('DELETE FROM comments WHERE id = ?').run(id);
	},
	delete: async ({ params, locals }) => {
		const s = db.prepare('SELECT author_id FROM stories WHERE id = ?').get(params.id);
		if (canEdit(s, locals.user)) db.prepare('DELETE FROM stories WHERE id = ?').run(params.id);
		redirect(303, '/berattelser');
	}
};
