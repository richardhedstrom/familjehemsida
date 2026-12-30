import { error, json } from '@sveltejs/kit';
import { db } from '$lib/server/db.js';
import { parseStory, saveImages } from '$lib/server/stories.js';
import { announceStory } from '$lib/server/notices.js';
import { pickAlbum, pickVisibility } from '$lib/server/albums.js';

/** Skapar ett inlägg från telefonens utkorg. Samma client_id två gånger ger samma inlägg. */
export async function POST({ request, locals }) {
	const b = await request.json().catch(() => null);
	if (!b) error(400, 'Felaktig begäran');
	const clientId = /^[0-9a-f-]{36}$/i.test(b.client_id ?? '') ? b.client_id : null;
	if (clientId) {
		const old = db.prepare('SELECT id FROM stories WHERE client_id = ?').get(clientId);
		if (old) return json({ id: old.id, album_id: pickAlbum(locals.user, b.album_id) });
	}
	const f = new FormData();
	for (const k of ['title', 'body', 'place', 'trip_date']) if (b[k]) f.set(k, String(b[k]));
	for (const u of Array.isArray(b.images) ? b.images : []) f.append('images', String(u));
	const s = parseStory(f);
	if (s.err) error(400, s.err.data?.error ?? 'Lägg till bilder eller skriv något');
	const album = pickAlbum(locals.user, b.album_id);
	const id = Number(
		db
			.prepare('INSERT INTO stories (title, place, trip_date, body, cover, author_id, notified_at, album_id, client_id, visibility) VALUES (?, ?, ?, ?, ?, ?, NULL, ?, ?, ?)')
			.run(s.title, s.place, s.trip_date, s.body, s.cover, locals.user.id, album, clientId, pickVisibility(locals.user, b.visibility)).lastInsertRowid
	);
	saveImages(id, s.images);
	if (b.notify) announceStory(id, locals.user);
	return json({ id, album_id: album });
}
