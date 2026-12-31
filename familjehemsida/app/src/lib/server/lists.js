// Vem som får se en lista. Ni två ser allt; barnen (Huset) bara listor som delats med huset
// (aldrig mallar eller resornas packlistor).
import { error } from '@sveltejs/kit';
import { db } from './db.js';
import { isResident, isHouse } from '../roles.js';

export const listVisibleSql = "(l.visibility = 'huset' AND l.template = 0 AND l.trip_uid IS NULL)";

export function canSeeList(user, list) {
	if (!list) return false;
	if (isResident(user)) return true;
	return isHouse(user) && list.visibility === 'huset' && !list.template && !list.trip_uid;
}

/** Hämtar listan eller kastar 404 om användaren inte får se den. */
export function guardList(user, id) {
	const list = db.prepare('SELECT * FROM lists WHERE id = ?').get(id);
	if (!canSeeList(user, list)) error(404, 'Listan finns inte');
	return list;
}
