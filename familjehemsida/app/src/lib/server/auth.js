import crypto from 'node:crypto';
import { db } from './db.js';

const SESSION_DAYS = 60;
export const SESSION_COOKIE = 'familj_session';

export function hashPassword(password) {
	const salt = crypto.randomBytes(16);
	const hash = crypto.scryptSync(password, salt, 64);
	return `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`;
}

export function verifyPassword(password, stored) {
	if (!stored?.startsWith('scrypt$')) return false;
	const [, saltHex, hashHex] = stored.split('$');
	const hash = crypto.scryptSync(password, Buffer.from(saltHex, 'hex'), 64);
	return crypto.timingSafeEqual(hash, Buffer.from(hashHex, 'hex'));
}

export function createSession(userId) {
	const id = crypto.randomBytes(32).toString('base64url');
	const expires = Math.floor(Date.now() / 1000) + SESSION_DAYS * 86400;
	db.prepare('INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)').run(id, userId, expires);
	return { id, expires: new Date(expires * 1000) };
}

export function getSessionUser(sessionId) {
	if (!sessionId) return null;
	return (
		db
			.prepare(
				`SELECT u.id, u.username, u.name, u.color, u.role, u.status, u.email, u.avatar_url,
				        u.role = 'admin' AS isAdmin, u.password_hash != '' AS hasPassword
				 FROM sessions s JOIN users u ON u.id = s.user_id
				 WHERE s.id = ? AND s.expires_at > unixepoch()`
			)
			.get(sessionId) ?? null
	);
}

export function deleteSession(sessionId) {
	db.prepare('DELETE FROM sessions WHERE id = ?').run(sessionId);
}

export function touchUser(id) {
	db.prepare('UPDATE users SET last_seen = unixepoch() WHERE id = ? AND COALESCE(last_seen, 0) < unixepoch() - 300').run(id);
}

export function userCount() {
	return db.prepare('SELECT COUNT(*) AS n FROM users').get().n;
}

export function setSessionCookie(cookies, session, url) {
	cookies.set(SESSION_COOKIE, session.id, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure: url.protocol === 'https:',
		expires: session.expires
	});
}

// Städa gamla sessioner vid start
db.prepare('DELETE FROM sessions WHERE expires_at < unixepoch()').run();
