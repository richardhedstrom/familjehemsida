// Resan live: ett album kopplat till en resa i HA-listan "Resor".
// Rutten (platser och datum) sparas i albumet, så att sidan fungerar även när resan är över
// eller HA inte svarar. Hotellnamn visas bara för huset; gäster ser platser och bilder.
import { db } from './db.js';
import { trips } from './trips.js';
import { isHouse } from '../roles.js';
import { visibleSql, albumVisibleSql } from './albums.js';

const today = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Stockholm' });
const D = (s) => new Date(s + 'T12:00:00Z');
const days = (a, b) => Math.round((D(b) - D(a)) / 86400000);
const placeOf = (stay) => (stay.detail?.includes(' · ') ? stay.detail.split(' · ')[0] : stay.detail && stay.detail.length < 30 ? stay.detail : stay.title).trim();
const route = (flight) => flight.title.replace(/^[A-Z0-9]{2}\s?\d+\s+/, '').replace(/\s*\([^)]*\)/g, '').trim();

/** Rutt ur en resa: avresa, boenden (samma plats i följd slås ihop), hemresa. */
export function buildRoute(t) {
	const stops = [];
	const flights = t.items.filter((i) => i.type === 'flight');
	if (flights[0] && flights[0].date <= (t.items.find((i) => i.type === 'stay')?.date ?? '9999'))
		stops.push({ kind: 'travel', place: route(flights[0]), from: flights[0].date, to: flights[0].date, stays: [] });
	for (const s of t.items.filter((i) => i.type === 'stay')) {
		const place = placeOf(s);
		const last = stops.at(-1);
		const stay = { title: s.title, detail: s.detail?.split(' · ').slice(1).join(' · ') || null };
		if (last?.kind === 'stay' && last.place === place && last.to === s.date) {
			last.to = s.end ?? s.date;
			last.stays.push(stay);
		} else stops.push({ kind: 'stay', place, from: s.date, to: s.end ?? s.date, stays: [stay] });
	}
	const home = flights.at(-1);
	if (home && home !== flights[0] && home.date >= (stops.at(-1)?.to ?? '')) stops.push({ kind: 'travel', place: route(home), from: home.date, to: home.date, stays: [], home: true });
	return { name: t.name, emoji: t.emoji, start: t.start, end: t.end, stops };
}

/** Kopplar album till resor: valt i albumet, annars samma namn. Uppdaterar sparad rutt. */
export async function refreshTrips() {
	const list = await trips().catch(() => []);
	if (!list.length) return;
	for (const a of db.prepare("SELECT id, title, trip_uid FROM albums WHERE trip_uid IS NOT '-'").all()) {
		const t = a.trip_uid ? list.find((x) => x.id === a.trip_uid) : list.find((x) => x.name.trim().toLowerCase() === a.title.trim().toLowerCase());
		if (!t) continue;
		db.prepare('UPDATE albums SET trip_uid = ?, trip_cache = ? WHERE id = ?').run(t.id, JSON.stringify(buildRoute(t)), a.id);
	}
}

/** Album som är resor och som användaren får se. */
export function tripAlbums(user) {
	return db
		.prepare(`SELECT id, title, emoji, visibility, trip_cache FROM albums a WHERE trip_cache IS NOT NULL AND ${albumVisibleSql(user)}`)
		.all()
		.map((a) => ({ ...a, trip: JSON.parse(a.trip_cache) }));
}

/** Var resan är just nu: dag n av m, aktuellt stopp. */
export function status(trip, t = today()) {
	const total = days(trip.start, trip.end) + 1;
	const day = days(trip.start, t) + 1;
	const phase = t < trip.start ? 'fore' : t > trip.end ? 'efter' : 'pagar';
	let nowIdx = -1;
	if (phase === 'pagar') {
		for (let i = trip.stops.length - 1; i >= 0; i--) {
			const s = trip.stops[i];
			if (s.from <= t && (s.to > t || (s.to === t && s.kind === 'travel'))) { nowIdx = i; break; }
		}
		if (nowIdx < 0) nowIdx = trip.stops.findLastIndex((s) => s.from <= t);
	}
	const now = trip.stops[nowIdx];
	return { total, day, phase, daysLeft: days(t, trip.start), now: now?.place ?? null, nowIdx };
}

/** Allt som sidan Resan live behöver, filtrerat efter vem som tittar. */
export function live(user, albumId) {
	const a = db.prepare('SELECT id, title, emoji, description, visibility, trip_cache FROM albums WHERE id = ?').get(albumId);
	if (!a?.trip_cache) return null;
	const trip = JSON.parse(a.trip_cache);
	const t = today();
	const st = status(trip, t);
	const house = isHouse(user);
	const posts = db
		.prepare(
			`SELECT s.id, s.title, s.cover, s.created_at, COALESCE(s.trip_date, date(s.created_at, 'unixepoch', 'localtime')) AS day,
			        u.name AS author, (SELECT COUNT(*) FROM likes l WHERE l.story_id = s.id) AS likes,
			        (SELECT COUNT(*) FROM comments c WHERE c.story_id = s.id) AS comments,
			        (SELECT COUNT(*) FROM story_images i WHERE i.story_id = s.id) AS n
			 FROM stories s LEFT JOIN users u ON u.id = s.author_id WHERE s.album_id = ? AND ${visibleSql(user)} ORDER BY s.id DESC`
		)
		.all(a.id);
	const stops = trip.stops.map((s, i) => {
		const state = i === st.nowIdx ? 'now' : t > s.to || (t === s.to && s.kind === 'stay') || (st.nowIdx >= 0 && i < st.nowIdx) ? 'done' : 'next';
		const here = posts.filter((p) => p.day >= s.from && (p.day < s.to || (s.kind === 'travel' && p.day === s.to)));
		const future = state === 'next';
		return {
			place: s.place,
			kind: s.kind,
			state,
			// Gäster ser inte datum framåt eller var ni bor
			from: house || !future ? s.from : null,
			to: house || !future ? s.to : null,
			stays: house ? s.stays : [],
			posts: here.slice(0, 9).map((p) => ({ id: p.id, cover: p.cover, title: p.title })),
			count: here.reduce((n, p) => n + Math.max(1, p.n), 0)
		};
	});
	const latestDay = posts[0]?.day ?? null;
	const photos = posts.reduce((n, p) => n + Math.max(1, p.n), 0);
	return {
		album: { id: a.id, title: a.title, emoji: a.emoji, visibility: a.visibility },
		trip: { name: trip.name, emoji: trip.emoji, start: house || st.phase !== 'fore' ? trip.start : null, end: house ? trip.end : null },
		status: st,
		stops,
		latestDay,
		today: posts.filter((p) => p.day === latestDay).slice(0, 12),
		hero: posts.find((p) => p.cover)?.cover ?? null,
		photos,
		house
	};
}
