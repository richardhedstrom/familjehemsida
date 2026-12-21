import crypto from 'node:crypto';
import { db } from './db.js';

export function createInvite({ name, role, uses, days, userId }) {
	const token = crypto.randomBytes(18).toString('base64url');
	db.prepare('INSERT INTO invites (token, name, role, uses_left, created_by, expires_at) VALUES (?, ?, ?, ?, ?, unixepoch() + ?)').run(
		token, name || null, role, uses, userId, days * 86400
	);
	return token;
}

export function getInvite(token) {
	if (!token) return null;
	return (
		db
			.prepare(
				`SELECT i.*, u.name AS inviter FROM invites i LEFT JOIN users u ON u.id = i.created_by
				 WHERE i.token = ? AND i.uses_left > 0 AND i.expires_at > unixepoch()`
			)
			.get(token) ?? null
	);
}

export function consumeInvite(id) {
	db.prepare('UPDATE invites SET uses_left = uses_left - 1 WHERE id = ?').run(id);
}
