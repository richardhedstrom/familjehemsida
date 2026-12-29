import * as webpush from 'web-push';
import { env } from '$env/dynamic/private';
import { db, getSetting, setSetting } from './db.js';
import { canSeeStoryUser } from './albums.js';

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
		webpush.setVapidDetails(env.SITE_URL || 'https://gundlamosse.se', pub, priv);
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
	const sees = canSeeStoryUser(story.id);
	const ids = db
		.prepare("SELECT id, role FROM users WHERE status = 'active' AND notify_posts = 1 AND id != ?")
		.all(author.id)
		.filter(sees)
		.map((r) => r.id);
	return notify(ids, {
		title: `${author.name.split(' ')[0]} lade upp: ${story.title}`,
		body: story.place ? `📍 ${story.place}` : 'Nytt inlägg på Gundla mosse',
		url: `/berattelser/${story.id}`,
		image: story.cover?.replace('.webp', '_t.webp')
	});
}

export async function notifyComment(storyId, commenter, text) {
	const s = db.prepare('SELECT s.title, s.author_id, u.notify_comments, u.role FROM stories s JOIN users u ON u.id = s.author_id WHERE s.id = ?').get(storyId);
	if (!s) return;
	const first = commenter.name.split(' ')[0];
	const url = `/berattelser/${storyId}#kommentarer`;
	const sees = canSeeStoryUser(storyId);
	if (s.author_id !== commenter.id && s.notify_comments && sees(s))
		await notify([s.author_id], { title: `${first} kommenterade ${s.title}`, body: text.slice(0, 140), url });
	// Alla som har kommenterat tidigare får veta att någon svarat
	const others = db
		.prepare(
			`SELECT DISTINCT c.user_id AS id, u.role FROM comments c JOIN users u ON u.id = c.user_id
			 WHERE c.story_id = ? AND c.user_id NOT IN (?, ?) AND u.notify_comments = 1 AND u.status = 'active'`
		)
		.all(storyId, commenter.id, s.author_id ?? 0)
		.filter(sees)
		.map((r) => r.id);
	if (others.length) await notify(others, { title: `${first} svarade i ${s.title}`, body: text.slice(0, 140), url });
}
