import { db, getSetting } from '$lib/server/db.js';

export function load({ locals }) {
	const pending = locals.user?.isAdmin ? db.prepare("SELECT COUNT(*) AS n FROM users WHERE status = 'pending'").get().n : 0;
	return { user: locals.user, pending, tema: locals.tema ?? 'mossa', temaAlla: getSetting('tema', 'mossa') };
}
