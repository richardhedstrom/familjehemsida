import { feed } from '$lib/server/feed.js';
import { markFeedSeen } from '$lib/server/notices.js';

export function load({ locals }) {
	const since = markFeedSeen(locals.user);
	return { ...feed(locals.user.id), since };
}
