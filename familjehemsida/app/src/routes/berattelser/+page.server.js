import { error } from '@sveltejs/kit';
import { feed } from '$lib/server/feed.js';
import { markFeedSeen } from '$lib/server/notices.js';
import { albums, album } from '$lib/server/albums.js';
import { int } from '$lib/server/util.js';

export function load({ locals, url }) {
	const id = int(url.searchParams.get('album')) || null;
	const current = id ? album(locals.user, id) : null;
	if (id && !current) error(404, 'Albumet finns inte');
	const since = markFeedSeen(locals.user);
	return { ...feed(locals.user, { album: id }), since, albums: albums(locals.user), album: current };
}
