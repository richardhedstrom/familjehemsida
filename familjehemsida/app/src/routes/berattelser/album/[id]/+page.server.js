import { error, fail, redirect } from '@sveltejs/kit';
import { db } from '$lib/server/db.js';
import { DEFAULT_ALBUM, VISIBILITY } from '$lib/server/albums.js';
import { isResident } from '$lib/roles.js';
import { str } from '$lib/server/util.js';
import { trips } from '$lib/server/trips.js';
import { refreshTrips } from '$lib/server/triplive.js';

function guard(locals) {
	if (!isResident(locals.user)) error(403, 'Bara ni som bor här kan ändra album');
}

export async function load({ params, locals }) {
	guard(locals);
	const tripList = (await trips().catch(() => [])).map((t) => ({ id: t.id, name: t.name, emoji: t.emoji }));
	if (params.id === 'ny') return { album: { id: null, title: '', emoji: '', description: '', visibility: 'alla', trip_uid: null }, visibility: VISIBILITY, count: 0, tripList };
	const album = db.prepare('SELECT * FROM albums WHERE id = ?').get(Number(params.id));
	if (!album) error(404, 'Albumet finns inte');
	const count = db.prepare('SELECT COUNT(*) n FROM stories WHERE album_id = ?').get(album.id).n;
	return { album: { ...album, trip_cache: undefined, tripName: album.trip_cache ? JSON.parse(album.trip_cache).name : null }, visibility: VISIBILITY, count, isDefault: album.id === DEFAULT_ALBUM, tripList };
}

export const actions = {
	save: async ({ request, params, locals }) => {
		guard(locals);
		const f = await request.formData();
		const title = str(f, 'title', { required: true, max: 80 });
		if (!title) return fail(400, { error: 'Albumet behöver ett namn' });
		const emoji = str(f, 'emoji', { max: 16 }) || null;
		const description = str(f, 'description', { max: 300 }) || null;
		const v = String(f.get('visibility'));
		const visibility = v in VISIBILITY ? v : 'alla';
		const tu = String(f.get('trip') ?? '');
		const trip_uid = tu === '' ? null : tu === '-' ? '-' : tu.slice(0, 64);
		let id = Number(params.id);
		if (params.id === 'ny') {
			id = Number(db.prepare('INSERT INTO albums (title, emoji, description, visibility, created_by, trip_uid) VALUES (?, ?, ?, ?, ?, ?)').run(title, emoji, description, visibility, locals.user.id, trip_uid).lastInsertRowid);
		} else {
			db.prepare('UPDATE albums SET title = ?, emoji = ?, description = ?, visibility = ?, trip_uid = ? WHERE id = ?').run(title, emoji, description, visibility, trip_uid, id);
		}
		if (trip_uid === '-' || trip_uid === null) db.prepare('UPDATE albums SET trip_cache = NULL WHERE id = ?').run(id);
		await refreshTrips().catch(() => {});
		redirect(303, `/berattelser?album=${id}`);
	},
	delete: async ({ params, locals }) => {
		guard(locals);
		const id = Number(params.id);
		if (id === DEFAULT_ALBUM) return fail(400, { error: 'Det här albumet kan inte tas bort' });
		const a = db.prepare('SELECT visibility FROM albums WHERE id = ?').get(id);
		const n = db.prepare('SELECT COUNT(*) n FROM stories WHERE album_id = ?').get(id).n;
		// Inlägg i ett internt album får inte bli synliga för gäster genom att flyttas till det öppna albumet
		if (a && a.visibility !== 'alla' && n) return fail(400, { error: 'Flytta eller ta bort inläggen först. De skulle annars bli synliga för alla.' });
		db.transaction(() => {
			db.prepare('UPDATE stories SET album_id = ? WHERE album_id = ?').run(DEFAULT_ALBUM, id);
			db.prepare('DELETE FROM albums WHERE id = ?').run(id);
		})();
		redirect(303, '/berattelser');
	}
};
