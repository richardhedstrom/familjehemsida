import { db } from './db.js';
import { md } from './markdown.js';
import { visibleSql } from './albums.js';

const imagesQ = db.prepare('SELECT url, width, height, poster FROM story_images WHERE story_id = ? ORDER BY sort, id');
const reactionsQ = db.prepare('SELECT emoji, COUNT(*) AS n FROM likes WHERE story_id = ? GROUP BY emoji ORDER BY n DESC, MIN(created_at)');
const reactorsQ = db.prepare('SELECT u.id, u.name, u.role, l.emoji FROM likes l JOIN users u ON u.id = l.user_id WHERE l.story_id = ? ORDER BY l.created_at DESC');

/** Reaktioner på ett inlägg: antal per smiley, vilka som reagerat och min egen. */
export function reactions(storyId, me) {
	const all = reactorsQ.all(storyId);
	// Den som reagerar syns med namn för alla som ser inlägget (som en kommentar).
	const who = all;
	return {
		likes: all.length,
		reactions: reactionsQ.all(storyId),
		reactors: who.map((r) => ({ name: r.name.split(' ')[0], emoji: r.emoji })),
		others: all.length - who.length,
		my: db.prepare('SELECT emoji FROM likes WHERE story_id = ? AND user_id = ?').get(storyId, me)?.emoji ?? null
	};
}
const commentsQ = db.prepare(
	`SELECT c.id, c.body, c.created_at, c.user_id, u.name, u.color, u.avatar_url
	 FROM comments c LEFT JOIN users u ON u.id = c.user_id WHERE c.story_id = ? ORDER BY c.created_at`
);

const base = `
	SELECT s.id, s.title, s.place, s.trip_date, s.body, s.cover, s.created_at, s.author_id, s.notified_at,
	       s.album_id, s.visibility, al.title AS album_title, al.emoji AS album_emoji, al.visibility AS album_visibility, al.trip_cache IS NOT NULL AS album_is_trip,
	       u.name AS author_name, u.color AS author_color, u.avatar_url AS author_avatar,
	       (SELECT COUNT(*) FROM comments c WHERE c.story_id = s.id) AS comment_count
	FROM stories s LEFT JOIN users u ON u.id = s.author_id LEFT JOIN albums al ON al.id = s.album_id`;

function images(s) {
	const imgs = imagesQ.all(s.id);
	return imgs.length ? imgs : s.cover ? [{ url: s.cover }] : [];
}

const stripImages = (body) => (body ?? '').replace(/!\[[^\]]*\]\([^)]*\)\s*/g, '').trim();

/** Utan album: vardagens Bilder, alltså allt utom resorna (de har egna sidor under Resor). */
export function feed(user, { before = null, limit = 8, album = null } = {}) {
	const me = user.id;
	const rows = db
		.prepare(
			`${base} WHERE ${visibleSql(user)} AND (@before IS NULL OR s.id < @before)
			 AND (CASE WHEN @album IS NULL THEN al.trip_cache IS NULL ELSE s.album_id = @album END) ORDER BY s.id DESC LIMIT @limit`
		)
		.all({ before, album, limit: limit + 1 });
	const more = rows.length > limit;
	return {
		more,
		posts: rows.slice(0, limit).map((s) => {
			const comments = commentsQ.all(s.id);
			const text = stripImages(s.body);
			return {
				...s,
				...reactions(s.id, me),
				body: undefined,
				images: images(s),
				text: text.length > 600 ? text.slice(0, 600).replace(/\s\S*$/, '') + '…' : text,
				long: text.length > 600,
				comments: comments.slice(-2)
			};
		})
	};
}

export function post(user, id) {
	const me = user.id;
	const s = db.prepare(`${base} WHERE s.id = @id AND ${visibleSql(user)}`).get({ id });
	if (!s) return null;
	const imgs = imagesQ.all(s.id);
	// Äldre berättelser har bilderna i texten; nya har dem i karusellen.
	return { ...s, ...reactions(s.id, me), images: imgs.length ? imgs : [], html: md(s.body), comments: commentsQ.all(s.id) };
}
