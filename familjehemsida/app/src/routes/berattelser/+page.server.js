import { error } from '@sveltejs/kit';
import { feed } from '$lib/server/feed.js';
import { markFeedSeen } from '$lib/server/notices.js';
import { albums, album } from '$lib/server/albums.js';
import { int } from '$lib/server/util.js';
import { refreshTrips } from '$lib/server/triplive.js';

export async function load({ locals, url }) {
	await refreshTrips().catch(() => {});
	const id = int(url.searchParams.get('album')) || null;
	const a = id ? album(locals.user, id) : null;
	if (id && !a) error(404, 'Albumet finns inte');
	// Bara det sidan behöver: resans rutt (med hotell) skickas aldrig hit
	const current = a && { id: a.id, title: a.title, emoji: a.emoji, description: a.description, visibility: a.visibility, isTrip: !!a.trip_cache };
	const since = markFeedSeen(locals.user);
	return { ...feed(locals.user, { album: id }), since, albums: albums(locals.user), album: current };
}
