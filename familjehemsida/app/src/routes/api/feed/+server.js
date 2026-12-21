import { json } from '@sveltejs/kit';
import { feed } from '$lib/server/feed.js';
import { int } from '$lib/server/util.js';

export function GET({ url, locals }) {
	return json(feed(locals.user.id, { before: int(url.searchParams.get('before')) }));
}
