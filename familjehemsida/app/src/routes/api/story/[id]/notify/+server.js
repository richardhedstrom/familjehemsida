import { error, json } from '@sveltejs/kit';
import { db } from '$lib/server/db.js';
import { canEdit } from '$lib/server/stories.js';
import { announceStory } from '$lib/server/notices.js';
import { canSeeStory } from '$lib/server/albums.js';

/** Meddela alla om ett inlägg i efterhand. Bara en gång per inlägg. */
export function POST({ params, locals }) {
	const s = db.prepare('SELECT id, author_id, notified_at FROM stories WHERE id = ?').get(Number(params.id));
	if (!s || !canSeeStory(locals.user, s.id)) error(404, 'Inlägget finns inte');
	if (!canEdit(s, locals.user)) error(403, 'Bara den som lagt upp inlägget kan meddela');
	if (s.notified_at || !announceStory(s.id, { id: s.author_id ?? locals.user.id, name: locals.user.name })) error(409, 'Det här inlägget har redan meddelats');
	return json({ ok: true, notified_at: Math.floor(Date.now() / 1000) });
}
