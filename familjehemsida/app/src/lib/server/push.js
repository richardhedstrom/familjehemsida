import * as webpush from 'web-push';
import { env } from '$env/dynamic/private';
import { db, getSetting, setSetting } from './db.js';

let ready = false;
export function vapidPublicKey() {
	let pub = getSetting('vapid_public');
	let priv = getSetting('vapid_private');
	if (!pub || !priv) {
		const k = webpush.generateVAPIDKeys();
		setSetting('vapid_public', (pub = k.publicKey));
		setSetting('vapid_private', (priv = k.privateKey));
	}
	if (!ready) {
		webpush.setVapidDetails(env.PUBLIC_URL || 'https://gundlamosse.se', pub, priv);
		ready = true;
	}
	return pub;
}

export function saveSubscription(userId, sub) {
	db.prepare(
		`INSERT INTO push_subs (user_id, endpoint, p256dh, auth) VALUES (?, ?, ?, ?)
		 ON CONFLICT(endpoint) DO UPDATE SET user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth`
	).run(userId, sub.endpoint, sub.keys.p256dh, sub.keys.auth);
}

export function removeSubscription(endpoint) {
	db.prepare('DELETE FROM push_subs WHERE endpoint = ?').run(endpoint);
}

/** Skickar till alla enheter för de angivna användarna. Fel loggas, döda prenumerationer rensas. */
export async function notify(userIds, payload) {
	if (!userIds.length) return;
	vapidPublicKey();
	const subs = db
		.prepare(`SELECT * FROM push_subs WHERE user_id IN (${userIds.map(() => '?').join(',')})`)
		.all(...userIds);
	const body = JSON.stringify(payload);
	await Promise.all(
		subs.map((s) =>
			webpush
				.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, body, { TTL: 86400 })
				.catch((e) => {
					if (e.statusCode === 404 || e.statusCode === 410) removeSubscription(s.endpoint);
					else console.log('Push misslyckades:', e.statusCode ?? e.message);
				})
		)
	);
}

export function notifyNewPost(story, author) {
	const ids = db
		.prepare("SELECT id FROM users WHERE status = 'active' AND notify_posts = 1 AND id != ?")
		.all(author.id)
		.map((r) => r.id);
	return notify(ids, {
		title: `${author.name.split(' ')[0]} lade upp: ${story.title}`,
		body: story.place ? `📍 ${story.place}` : 'Nytt inlägg på Gundla mosse',
		url: `/berattelser/${story.id}`,
		image: story.cover?.replace('.webp', '_t.webp')
	});
}

export function notifyComment(storyId, commenter, text) {
	const s = db.prepare('SELECT s.title, s.author_id, u.notify_comments FROM stories s JOIN users u ON u.id = s.author_id WHERE s.id = ?').get(storyId);
	if (!s || s.author_id === commenter.id || !s.notify_comments) return;
	return notify([s.author_id], {
		title: `${commenter.name.split(' ')[0]} kommenterade ${s.title}`,
		body: text.slice(0, 140),
		url: `/berattelser/${storyId}#kommentarer`
	});
}
