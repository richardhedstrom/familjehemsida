// Meddela om ett inlägg: push + mejl, högst en gång per inlägg.
import { db } from './db.js';
import { notifyNewPost } from './push.js';
import { mailStory } from './mail.js';
import { visibleSql } from './albums.js';

/** Returnerar false om inlägget redan har meddelats. */
export function announceStory(storyId, author) {
	const r = db.prepare('UPDATE stories SET notified_at = unixepoch() WHERE id = ? AND notified_at IS NULL').run(storyId);
	if (!r.changes) return false;
	const s = db.prepare('SELECT id, title, place, body AS text, cover FROM stories WHERE id = ?').get(storyId);
	const a = db.prepare('SELECT id, name FROM users WHERE id = ?').get(author.id) ?? author;
	notifyNewPost(s, a)?.catch(() => {});
	mailStory(s, a).catch((e) => console.log('Mejlutskick misslyckades:', e.message));
	return true;
}

/** "Nytt sedan sist": anropas när flödet visas. Ett nytt besök räknas efter 30 min borta. */
export function markFeedSeen(user) {
	const u = db.prepare('SELECT seen_feed_at, seen_prev_at FROM users WHERE id = ?').get(user.id);
	const now = Math.floor(Date.now() / 1000);
	let prev = u?.seen_prev_at ?? now;
	if (!u?.seen_feed_at || now - u.seen_feed_at > 1800) prev = u?.seen_feed_at ?? now;
	db.prepare('UPDATE users SET seen_feed_at = ?, seen_prev_at = ? WHERE id = ?').run(now, prev, user.id);
	return prev;
}

/** Vad som hänt sedan jag senast tittade i flödet (för startsidan). */
export function newSince(user) {
	const since = db.prepare('SELECT seen_feed_at FROM users WHERE id = ?').get(user.id)?.seen_feed_at;
	if (!since) return null;
	const posts = db.prepare(`SELECT COUNT(*) n FROM stories s WHERE s.created_at > ? AND s.author_id IS NOT ? AND ${visibleSql(user)}`).get(since, user.id).n;
	const comments = db.prepare(`SELECT COUNT(*) n FROM comments c JOIN stories s ON s.id = c.story_id WHERE c.created_at > ? AND c.user_id IS NOT ? AND ${visibleSql(user)}`).get(since, user.id).n;
	const replies = db
		.prepare(
			`SELECT COUNT(*) n FROM comments c WHERE c.created_at > ? AND c.user_id IS NOT ? AND c.story_id IN
			 (SELECT story_id FROM comments WHERE user_id = ? UNION SELECT id FROM stories WHERE author_id = ?)`
		)
		.get(since, user.id, user.id, user.id).n;
	return posts || comments ? { posts, comments, replies } : null;
}
