import { error, json } from '@sveltejs/kit';
import { db } from '$lib/server/db.js';
import { canEdit } from '$lib/server/stories.js';

/** Tar bort en bild eller film ur ett inlägg. Själva filen ligger kvar (den kan vara inlänkad i texten). */
export async function DELETE({ params, locals, request }) {
	const s = db.prepare('SELECT id, author_id, cover FROM stories WHERE id = ?').get(Number(params.id));
	if (!s) error(404, 'Inlägget finns inte');
	if (!canEdit(s, locals.user)) error(403, 'Du får inte ändra det här inlägget');
	const { url } = await request.json().catch(() => ({}));
	const r = db.prepare('DELETE FROM story_images WHERE id = (SELECT id FROM story_images WHERE story_id = ? AND url = ? ORDER BY sort LIMIT 1)').run(s.id, url ?? '');
	if (!r.changes) error(404, 'Bilden finns inte i inlägget');
	const first = db.prepare('SELECT url, poster FROM story_images WHERE story_id = ? ORDER BY sort, id LIMIT 1').get(s.id);
	if (s.cover === url || !first) {
		const isVideo = /\.(mp4|mov|webm)$/i.test(first?.url ?? '');
		db.prepare('UPDATE stories SET cover = ?, updated_at = unixepoch() WHERE id = ?').run(first ? (isVideo ? first.poster : first.url) : null, s.id);
	}
	const images = db.prepare('SELECT url, width, height, poster FROM story_images WHERE story_id = ? ORDER BY sort, id').all(s.id);
	return json({ images });
}
