import { error, json } from '@sveltejs/kit';
import { db } from '$lib/server/db.js';

export function POST({ params, locals }) {
	const id = Number(params.id);
	if (!db.prepare('SELECT 1 FROM stories WHERE id = ?').get(id)) error(404);
	const del = db.prepare('DELETE FROM likes WHERE story_id = ? AND user_id = ?').run(id, locals.user.id);
	if (!del.changes) db.prepare('INSERT INTO likes (story_id, user_id) VALUES (?, ?)').run(id, locals.user.id);
	const likes = db.prepare('SELECT COUNT(*) AS n FROM likes WHERE story_id = ?').get(id).n;
	return json({ liked: !del.changes, likes });
}
