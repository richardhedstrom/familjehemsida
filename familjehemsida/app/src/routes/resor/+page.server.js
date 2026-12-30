import { db } from '$lib/server/db.js';
import { trips } from '$lib/server/trips.js';
import { refreshTrips, tripAlbums, status } from '$lib/server/triplive.js';
import { tripLists, importPackmall, ensurePersonalPacking } from '$lib/server/packing.js';
import { isResident } from '$lib/roles.js';

// Resor: alla reseberättelser. Varje resa är ett album. Boende får automatiskt ett album
// (först utan berättelse) för varje ny resa i HA, så att den syns här direkt.
export async function load({ locals }) {
	const resident = isResident(locals.user);
	let error = null;
	if (resident) {
		await importPackmall().catch((e) => console.error('Packmall:', e.message));
		ensurePersonalPacking();
		try {
			const linked = new Set(db.prepare('SELECT trip_uid FROM albums WHERE trip_uid IS NOT NULL').all().map((r) => r.trip_uid));
			const titles = new Set(db.prepare('SELECT lower(trim(title)) AS t FROM albums').all().map((r) => r.t));
			for (const t of await trips()) {
				if (linked.has(t.id) || titles.has(t.name.trim().toLowerCase())) continue;
				db.prepare("INSERT INTO albums (title, emoji, visibility, trip_uid, created_by) VALUES (?, ?, 'boende', ?, ?)").run(t.name, t.emoji, t.id, locals.user.id);
			}
		} catch (e) {
			error = e.message;
		}
	}
	await refreshTrips().catch(() => {});
	const haTrips = resident ? await trips().catch(() => []) : [];
	const list = tripAlbums(locals.user).map((a) => {
		const st = status(a.trip);
		const stats = db
			.prepare("SELECT COUNT(*) AS posts, (SELECT cover FROM stories WHERE album_id = ? AND cover IS NOT NULL ORDER BY id DESC LIMIT 1) AS cover FROM stories WHERE album_id = ?")
			.get(a.id, a.id);
		const uid = db.prepare('SELECT trip_uid FROM albums WHERE id = ?').get(a.id)?.trip_uid;
		const ha = haTrips.find((t) => t.id === uid);
		return {
			id: a.id,
			title: a.title,
			emoji: a.emoji ?? a.trip.emoji,
			visibility: a.visibility,
			start: resident || st.phase !== 'fore' ? a.trip.start : null,
			end: resident || st.phase !== 'fore' ? a.trip.end : null,
			phase: st.phase,
			day: st.day,
			total: st.total,
			daysLeft: st.daysLeft,
			now: st.now,
			posts: stats.posts,
			cover: stats.cover,
			open: resident ? (ha?.open.length ?? 0) : 0,
			lists: resident && uid ? tripLists(uid) : []
		};
	});
	const by = (p) => list.filter((t) => t.phase === p);
	return {
		now: by('pagar'),
		coming: by('fore').sort((a, b) => (a.start ?? '').localeCompare(b.start ?? '')),
		past: by('efter').sort((a, b) => (b.end ?? '').localeCompare(a.end ?? '')),
		resident,
		error
	};
}
