// Album och vem som får se dem. All spärr sker här, på servern.
import { db } from './db.js';
import { isResident } from '../roles.js';

export const DEFAULT_ALBUM = 1;
export const VISIBILITY = {
	alla: 'Alla, även gäster',
	huset: 'Huset (ni och barnen)',
	boende: 'Bara ni som bor här'
};

/** Synlighetsnivåer en användare får se. */
export function levels(user) {
	if (isResident(user)) return ['alla', 'huset', 'boende'];
	if (user?.role === 'familj') return ['alla', 'huset'];
	return ['alla'];
}
const inList = (user) => levels(user).map((l) => `'${l}'`).join(',');
/** SQL-villkor för inlägg (alias s) som användaren får se. */
export const visibleSql = (user, alias = 's') => `${alias}.album_id IN (SELECT id FROM albums WHERE visibility IN (${inList(user)}))`;

export function albums(user) {
	return db
		.prepare(
			`SELECT a.id, a.title, a.emoji, a.description, a.visibility, a.trip_cache IS NOT NULL AS isTrip,
			        (SELECT COUNT(*) FROM stories s WHERE s.album_id = a.id) AS count,
			        (SELECT s.cover FROM stories s WHERE s.album_id = a.id AND s.cover IS NOT NULL ORDER BY s.id DESC LIMIT 1) AS cover,
			        (SELECT MAX(s.created_at) FROM stories s WHERE s.album_id = a.id) AS latest
			 FROM albums a WHERE a.visibility IN (${inList(user)})
			 ORDER BY a.id = ${DEFAULT_ALBUM} DESC, COALESCE(latest, a.created_at) DESC`
		)
		.all();
}

export function album(user, id) {
	return db.prepare(`SELECT * FROM albums WHERE id = ? AND visibility IN (${inList(user)})`).get(id) ?? null;
}

export function canSeeStory(user, storyId) {
	return !!db.prepare(`SELECT 1 FROM stories s WHERE s.id = ? AND ${visibleSql(user)}`).get(storyId);
}

/** Albumet ett nytt/ändrat inlägg ska ligga i: måste vara synligt för användaren. */
export function pickAlbum(user, value) {
	const id = Number(value) || DEFAULT_ALBUM;
	return album(user, id) ? id : DEFAULT_ALBUM;
}

/** Får användaren hämta den här mediefilen? Filer som hör till inlägg följer albumets synlighet. */
const mediaQ = db.prepare(
	`SELECT DISTINCT s.album_id FROM stories s
	 WHERE s.cover = @u OR s.id IN (SELECT story_id FROM story_images WHERE url = @u OR poster = @u) OR instr(s.body, @f) > 0`
);
const visQ = db.prepare('SELECT visibility FROM albums WHERE id = ?');
export function canSeeMedia(user, file) {
	if (isResident(user)) return true;
	const base = file.replace('_t.webp', '.webp');
	const albumIds = mediaQ.all({ u: `/media/${base}`, f: base.replace(/\.\w+$/, '') }).map((r) => r.album_id);
	if (!albumIds.length) return true; // husbilder, uppladdning som inte publicerats än
	const ok = levels(user);
	return albumIds.some((id) => ok.includes(visQ.get(id)?.visibility));
}

/** Användare som får se ett inlägg (för notiser och mejl). */
export function canSeeStoryUser(storyId) {
	const v = db.prepare('SELECT a.visibility FROM stories s JOIN albums a ON a.id = s.album_id WHERE s.id = ?').get(storyId)?.visibility ?? 'alla';
	return (u) => levels(u).includes(v);
}
