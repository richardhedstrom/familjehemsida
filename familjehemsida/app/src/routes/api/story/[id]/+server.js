import { error, json } from '@sveltejs/kit';
import { db } from '$lib/server/db.js';
import { canEdit } from '$lib/server/stories.js';

/** Tar bort ett helt inlägg (bilder, filmer, kommentarer och reaktioner följer med). */
export function DELETE({ params, locals }) {
	const s = db.prepare('SELECT id, author_id FROM stories WHERE id = ?').get(Number(params.id));
	if (!s) error(404, 'Inlägget finns inte');
	if (!canEdit(s, locals.user)) error(403, 'Du får inte ta bort det här inlägget');
	db.prepare('DELETE FROM stories WHERE id = ?').run(s.id);
	return json({ ok: true });
}
