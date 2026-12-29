// Gissa och rösta: en fråga med 2–4 svar i ett album. Resultatet visas när man har svarat;
// den som frågade kan avslöja rätt svar.
import { db } from './db.js';

export function polls(user, albumId) {
	const rows = db.prepare('SELECT p.*, u.name AS author FROM polls p LEFT JOIN users u ON u.id = p.created_by WHERE album_id = ? ORDER BY id DESC LIMIT 10').all(albumId);
	return rows.map((p) => {
		const options = JSON.parse(p.options);
		const votes = db.prepare('SELECT v.choice, v.user_id, u.name FROM poll_votes v JOIN users u ON u.id = v.user_id WHERE poll_id = ?').all(p.id);
		const mine = votes.find((v) => v.user_id === user.id)?.choice ?? null;
		const show = mine !== null || p.answer !== null || p.created_by === user.id;
		return {
			id: p.id,
			question: p.question,
			author: p.author?.split(' ')[0] ?? null,
			mine,
			answer: p.answer,
			canReveal: p.created_by === user.id && p.answer === null,
			total: votes.length,
			options: options.map((label, i) => {
				const n = votes.filter((v) => v.choice === i).length;
				return {
					label,
					n: show ? n : null,
					pct: show && votes.length ? Math.round((n / votes.length) * 100) : null,
					// Vilka som gissade rätt visas när svaret är avslöjat
					who: p.answer === i ? votes.filter((v) => v.choice === i).map((v) => v.name.split(' ')[0]) : []
				};
			})
		};
	});
}

export function createPoll(user, albumId, question, options) {
	return db.prepare('INSERT INTO polls (album_id, question, options, created_by) VALUES (?, ?, ?, ?)').run(albumId, question, JSON.stringify(options), user.id).lastInsertRowid;
}

export function vote(user, pollId, choice) {
	const p = db.prepare('SELECT options, answer FROM polls WHERE id = ?').get(pollId);
	if (!p || p.answer !== null || !(choice >= 0 && choice < JSON.parse(p.options).length)) return false;
	db.prepare('INSERT INTO poll_votes (poll_id, user_id, choice) VALUES (?, ?, ?) ON CONFLICT(poll_id, user_id) DO UPDATE SET choice = excluded.choice').run(pollId, user.id, choice);
	return true;
}

export function reveal(user, pollId, answer) {
	const p = db.prepare('SELECT created_by, options FROM polls WHERE id = ?').get(pollId);
	if (!p || p.created_by !== user.id || !(answer >= 0 && answer < JSON.parse(p.options).length)) return false;
	db.prepare('UPDATE polls SET answer = ? WHERE id = ?').run(answer, pollId);
	return true;
}

export const pollAlbum = (pollId) => db.prepare('SELECT album_id FROM polls WHERE id = ?').get(pollId)?.album_id ?? null;
