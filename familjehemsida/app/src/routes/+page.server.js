import { db } from '$lib/server/db.js';
import { housePhoto, housePhotos } from '$lib/server/house.js';
import { isResident, isHouse, HOUSE_ROLES } from '$lib/roles.js';
import { weather, house } from '$lib/server/home.js';
import { events } from '$lib/server/calendar.js';
import { trips } from '$lib/server/trips.js';
import { letter } from '$lib/server/weekly.js';
import { md } from '$lib/server/markdown.js';
import { newSince } from '$lib/server/notices.js';
import { visibleSql } from '$lib/server/albums.js';
import { refreshTrips, tripAlbums, status } from '$lib/server/triplive.js';

const storiesQ = (n, user) =>
	db
		.prepare(
			`SELECT s.id, s.title, s.place, s.trip_date, s.cover, s.created_at, substr(s.body,1,400) AS excerpt, u.name AS author_name,
			        CASE WHEN al.trip_cache IS NOT NULL THEN al.title END AS trip_title
			 FROM stories s LEFT JOIN users u ON u.id = s.author_id LEFT JOIN albums al ON al.id = s.album_id WHERE ${visibleSql(user)} ORDER BY s.created_at DESC LIMIT ?`
		)
		.all(n);

export async function load({ locals }) {
	// Vänner ser bara huset (boende + familj) och sig själva, aldrig vilka andra som har tillgång.
	const users = db
		.prepare("SELECT id, name, color, avatar_url, role FROM users WHERE status = 'active' ORDER BY role = 'gast', role = 'nara', role = 'familj', name")
		.all()
		.filter((u) => isResident(locals.user) || HOUSE_ROLES.includes(u.role) || u.id === locals.user.id);
	await refreshTrips().catch(() => {});
	const houseUser = isHouse(locals.user);
	const live = tripAlbums(locals.user)
		.map((a) => ({ id: a.id, title: a.title, emoji: a.emoji ?? a.trip.emoji, st: status(a.trip) }))
		.filter((a) => a.st.phase === 'pagar' || (houseUser && a.st.phase === 'fore' && a.st.daysLeft <= 30))
		.map((a) => ({ id: a.id, title: a.title, emoji: a.emoji, line: a.st.phase === 'pagar' ? `Dag ${a.st.day}${houseUser ? ` av ${a.st.total}` : ''}${a.st.now ? ` · ${a.st.now}` : ''}` : a.st.daysLeft === 1 ? 'Avresa i morgon' : `Avresa om ${a.st.daysLeft} dagar` }));
	const base = { photo: housePhoto(), users, weather: await weather(), news: newSince(locals.user), live };

	if (!isResident(locals.user)) {
		return { ...base, guest: true, stories: storiesQ(4, locals.user), house: housePhotos().slice(0, 8) };
	}

	const mine = db
		.prepare(
			`SELECT i.*, l.title AS list_title, l.emoji FROM items i JOIN lists l ON l.id = i.list_id
			 WHERE l.template = 0 AND i.done = 0 AND (i.assigned_to = ? OR (i.due_date IS NOT NULL AND i.due_date <= date('now', '+7 days')))
			 ORDER BY i.due_date IS NULL, i.due_date, i.created_at LIMIT 12`
		)
		.all(locals.user.id);
	const pinned = db.prepare('SELECT id, title FROM notes WHERE pinned = 1 ORDER BY updated_at DESC LIMIT 6').all();
	const lists = db
		.prepare(
			`SELECT l.id, l.title, l.emoji, COUNT(i.id) - COALESCE(SUM(i.done),0) AS open
			 FROM lists l LEFT JOIN items i ON i.list_id = l.id WHERE l.template = 0 GROUP BY l.id ORDER BY open DESC LIMIT 6`
		)
		.all();
	const from = new Date();
	from.setHours(0, 0, 0, 0);
	const [h, cal, tr, lt] = await Promise.all([
		house(),
		events(from, new Date(from.getTime() + 7 * 86400000)).catch(() => ({ events: [] })),
		trips().catch(() => []),
		letter().catch(() => null)
	]);
	const weekly = lt ? { ...lt, html: md(lt.body.replace(/!\[[^\]]*\]\([^)]*\)/g, '')) } : null;
	const home = h.available
		? { power: h.power, priceNow: h.energy.priceNow, todayKr: h.energy.today?.kr ?? null, netDown: h.network ? h.network.devices.filter((d) => !d.up).map((d) => d.name) : [], persons: h.persons }
		: null;
	return { ...base, guest: false, mine, stories: storiesQ(4, locals.user), pinned, lists, home, upcoming: cal.events.slice(0, 6), trips: tr.slice(0, 3).map((t) => ({ ...t, albumId: db.prepare('SELECT id FROM albums WHERE trip_uid = ?').get(t.id)?.id ?? null })), weekly };
}
