import { error, json } from '@sveltejs/kit';
import { db } from '$lib/server/db.js';
import { reactions } from '$lib/server/feed.js';
import { REACTIONS } from '$lib/reactions.js';
import { canSeeStory } from '$lib/server/albums.js';

/** Sätter, byter eller tar bort min reaktion. Samma smiley igen (eller emoji: null) tar bort den. */
export async function POST({ params, locals, request }) {
	const id = Number(params.id);
	if (!canSeeStory(locals.user, id)) error(404);
	const body = await request.json().catch(() => ({}));
	const emoji = body.emoji === null ? null : REACTIONS.includes(body.emoji) ? body.emoji : REACTIONS[0];
	const cur = db.prepare('SELECT emoji FROM likes WHERE story_id = ? AND user_id = ?').get(id, locals.user.id)?.emoji;
	if (emoji === null || (cur === emoji && !body.keep)) db.prepare('DELETE FROM likes WHERE story_id = ? AND user_id = ?').run(id, locals.user.id);
	else if (cur !== emoji)
		db.prepare('INSERT INTO likes (story_id, user_id, emoji) VALUES (?, ?, ?) ON CONFLICT(story_id, user_id) DO UPDATE SET emoji = excluded.emoji, created_at = unixepoch()').run(id, locals.user.id, emoji);
	return json(reactions(id, locals.user.id));
}
