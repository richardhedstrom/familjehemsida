import { json } from '@sveltejs/kit';
import { feed } from '$lib/server/feed.js';
import { int } from '$lib/server/util.js';

export function GET({ url, locals }) {
	return json(feed(locals.user, { before: int(url.searchParams.get('before')), album: int(url.searchParams.get('album')) || null }));
}
