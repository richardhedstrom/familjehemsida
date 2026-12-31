// Personliga länkar: ett tryck och man är inloggad, utan lösenord.
// - Bara för rollerna Familj och Gäst, aldrig Boende eller Admin (kontrolleras både när
//   länken skapas och varje gång den används, så en rolländring stänger länken direkt).
// - Giltig i 180 dagar. En ny länk ersätter den gamla. Admin kan återkalla.
// - En vidarebefordrad länk ger samma åtkomst som personen själv har, inget mer.
import crypto from 'node:crypto';
import { db } from './db.js';

const DAYS = 180;
export const LINK_ROLES = ['familj', 'nara', 'gast'];

const linkRole = (userId) => {
	const u = db.prepare("SELECT role FROM users WHERE id = ? AND status = 'active'").get(userId);
	return u && LINK_ROLES.includes(u.role);
};

export function createLink(userId) {
	if (!linkRole(userId)) throw new Error('Personliga länkar finns bara för familj och gäster');
	const token = crypto.randomBytes(18).toString('base64url');
	db.transaction(() => {
		db.prepare('DELETE FROM login_links WHERE user_id = ?').run(userId);
		db.prepare('INSERT INTO login_links (user_id, token, expires_at) VALUES (?, ?, unixepoch() + ?)').run(userId, token, DAYS * 86400);
	})();
	return token;
}

/** Gällande länk för en användare, eller null. */
export const linkFor = (userId) =>
	db.prepare('SELECT token, created_at, expires_at, last_used, uses FROM login_links WHERE user_id = ? AND expires_at > unixepoch()').get(userId) ?? null;

export const revokeLinks = (userId) => db.prepare('DELETE FROM login_links WHERE user_id = ?').run(userId);

/** Token till mejl: befintlig länk, annars en ny. null för boende/admin. */
export function tokenForMail(userId) {
	if (!linkRole(userId)) return null;
	return linkFor(userId)?.token ?? createLink(userId);
}

/** Användaren bakom en länk, eller null om den är ogiltig, utgången eller rollen inte tillåter länkar. */
export function consumeLink(token) {
	if (!token || token.length < 20) return null;
	const row = db
		.prepare(
			`SELECT l.id, u.id AS user_id, u.role, u.status FROM login_links l JOIN users u ON u.id = l.user_id
			 WHERE l.token = ? AND l.expires_at > unixepoch()`
		)
		.get(token);
	if (!row || row.status !== 'active' || !LINK_ROLES.includes(row.role)) return null;
	db.prepare('UPDATE login_links SET last_used = unixepoch(), uses = uses + 1 WHERE id = ?').run(row.id);
	return row.user_id;
}
