import { db } from './db.js';

const COLORS = ['#2f5741', '#2563eb', '#7c3aed', '#db2777', '#dc2626', '#d97836', '#ca8a04', '#0d9488', '#475569'];
export const randomColor = () => COLORS[Math.floor(Math.random() * COLORS.length)];

export function uniqueUsername(base) {
	const clean = (base || 'gast').toLowerCase().normalize('NFD').replace(/[^a-z0-9._-]/g, '').slice(0, 24) || 'gast';
	let name = clean.length >= 2 ? clean : clean + '1';
	for (let i = 2; db.prepare('SELECT 1 FROM users WHERE username = ?').get(name); i++) name = `${clean}${i}`;
	return name;
}

// Slår ihop två konton: allt som hör till `fromId` flyttas till `intoId`, sedan tas `fromId` bort.
// Rollen på `intoId` behålls. Google-kopplingen flyttas om `intoId` saknar en.
export function mergeUsers(fromId, intoId) {
	if (fromId === intoId) throw new Error('Samma konto');
	const from = db.prepare('SELECT * FROM users WHERE id = ?').get(fromId);
	const into = db.prepare('SELECT * FROM users WHERE id = ?').get(intoId);
	if (!from || !into) throw new Error('Kontot finns inte');
	db.transaction(() => {
		const move = [
			['lists', 'created_by'], ['items', 'done_by'], ['items', 'assigned_to'], ['items', 'created_by'],
			['stories', 'author_id'], ['images', 'uploaded_by'], ['notes', 'author_id'], ['links', 'added_by'],
			['invites', 'created_by'], ['comments', 'user_id'], ['calendars', 'user_id'], ['push_subs', 'user_id']
		];
		for (const [t, c] of move) db.prepare(`UPDATE ${t} SET ${c} = ? WHERE ${c} = ?`).run(intoId, fromId);
		// Reaktioner: en per inlägg och person. Behåll den som redan finns på kontot man behåller.
		const cols = db.prepare('PRAGMA table_info(likes)').all().map((c) => c.name);
		const sel = cols.map((c) => (c === 'user_id' ? '?' : c)).join(', ');
		db.prepare(`INSERT OR IGNORE INTO likes (${cols.join(', ')}) SELECT ${sel} FROM likes WHERE user_id = ?`).run(intoId, fromId);
		db.prepare('DELETE FROM likes WHERE user_id = ?').run(fromId);
		db.prepare('DELETE FROM sessions WHERE user_id = ?').run(fromId);
		const sub = from.google_sub;
		db.prepare('UPDATE users SET google_sub = NULL WHERE id = ?').run(fromId);
		if (sub && !into.google_sub) {
			db.prepare('UPDATE users SET google_sub = ?, email = COALESCE(email, ?), avatar_url = COALESCE(avatar_url, ?) WHERE id = ?').run(
				sub, from.email, from.avatar_url, intoId
			);
		}
		db.prepare('DELETE FROM users WHERE id = ?').run(fromId);
	})();
}
