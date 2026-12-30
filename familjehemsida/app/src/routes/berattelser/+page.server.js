import { error } from '@sveltejs/kit';
import { feed } from '$lib/server/feed.js';
import { markFeedSeen } from '$lib/server/notices.js';
import { album } from '$lib/server/albums.js';
import { int } from '$lib/server/util.js';
import { refreshTrips } from '$lib/server/triplive.js';

// Bilder: vardagens flöde. Med ?album= visas ett enskilt album (t.ex. alla bilder från en resa).
export async function load({ locals, url }) {
	await refreshTrips().catch(() => {});
	const id = int(url.searchParams.get('album')) || null;
	const a = id ? album(locals.user, id) : null;
	if (id && !a) error(404, 'Albumet finns inte');
	const current = a && { id: a.id, title: a.title, emoji: a.emoji, isTrip: !!a.trip_cache };
	const since = markFeedSeen(locals.user);
	return { ...feed(locals.user, { album: id }), since, album: current };
}
