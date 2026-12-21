import { feed } from '$lib/server/feed.js';

export function load({ locals }) {
	return feed(locals.user.id);
}
