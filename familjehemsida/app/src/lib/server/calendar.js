import { listEvents, sameCalendar } from './gcal.js';
// Läser in de boendes kalendrar via hemlig iCal-adress och slår ihop dem.
import ical from 'node-ical';
import { db } from './db.js';

const cache = new Map(); // url -> { at, events }
const TTL = 10 * 60000;

const normalize = (url) => url.replace(/\s+/g, '').replace(/^webcal:/i, 'https:');

/** Hämtar och kontrollerar en adress direkt när den sparas. Kastar ett begripligt fel. */
export async function testCalendar(url) {
	cache.delete(url);
	let res;
	try {
		res = await fetch(normalize(url), { signal: AbortSignal.timeout(15000) });
	} catch {
		throw new Error('Kunde inte nå adressen. Kontrollera att hela adressen kom med.');
	}
	if (res.status === 404 && /\/public\//.test(url))
		throw new Error('Google svarar 404. Det är den publika adressen. Använd "Hemlig adress i iCal-format" (innehåller /private-).');
	if (res.status === 404) throw new Error('Kalendern svarar 404 (finns inte). Adressen är fel eller har bytts ut. Kopiera den hemliga iCal-adressen igen.');
	if (!res.ok) throw new Error(`Kalendern svarade ${res.status}`);
	const text = await res.text();
	if (!text.includes('BEGIN:VCALENDAR')) throw new Error('Adressen gav inte en kalender. Använd adressen som slutar på .ics.');
	return Object.values(ical.sync.parseICS(text)).filter((e) => e.type === 'VEVENT').length;
}

async function load(url) {
	const c = cache.get(url);
	if (c && Date.now() - c.at < TTL) return c.data;
	const res = await fetch(normalize(url), { signal: AbortSignal.timeout(15000) });
	if (!res.ok) throw new Error(`Kalendern svarade ${res.status}`);
	const data = ical.sync.parseICS(await res.text());
	cache.set(url, { at: Date.now(), data });
	return data;
}

/** Alla händelser i intervallet, sorterade. Heldagshändelser har `allDay` och datum som 'YYYY-MM-DD'. */
export async function events(from, to) {
	const cals = db
		.prepare("SELECT c.id AS cid, c.name AS cname, c.url, c.color AS ccolor, u.id, u.name, u.color, u.avatar_url FROM calendars c JOIN users u ON u.id = c.user_id WHERE u.status = 'active'")
		.all();
	const out = [];
	const errors = [];
	// Kopplade Google-kalendrar läses via API:t (direkt uppdaterade, och händelserna går att ta bort).
	const links = db
		.prepare("SELECT g.*, u.name, u.color AS ucolor, u.avatar_url FROM google_cal g JOIN users u ON u.id = g.user_id WHERE u.status = 'active' AND u.role IN ('admin','boende') AND g.calendar_id IS NOT NULL")
		.all();
	const viaApi = new Set();
	for (const l of links) {
		l.twin = cals.find((c) => c.id === l.user_id && sameCalendar(c.url, l.calendar_id));
		l.cal = { name: l.twin?.cname ?? l.calendar_name ?? 'Google', color: l.twin?.ccolor ?? l.color ?? l.ucolor };
	}
	// API först. Lyckas det hoppas samma kalenders iCal-adress över; misslyckas det används iCal som reserv.
	await Promise.all(
		links.map(async (l) => {
			try {
				const items = await listEvents(l, from, to);
				for (const e of items) out.push({ ...e, who: { id: l.user_id, name: l.name, color: l.ucolor, avatar_url: l.avatar_url }, cal: l.cal });
				if (l.twin) viaApi.add(l.twin.cid);
			} catch (e) {
				errors.push(`${l.name} (${l.cal.name}): ${e.message}${l.twin ? ' Visar iCal-kopian i stället, utan möjlighet att ta bort.' : ''}`);
			}
		})
	);
	await Promise.all([
		...cals.filter((c) => !viaApi.has(c.cid)).map(async (u) => {
			try {
				const data = await load(u.url);
				for (const ev of Object.values(data)) {
					if (ev.type !== 'VEVENT' || ev.status === 'CANCELLED') continue;
					let inst;
					try {
						inst = ical.expandRecurringEvent(ev, { from, to, expandOngoing: true });
					} catch {
						continue;
					}
					for (const i of inst) {
						const allDay = i.isFullDay;
						const day = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
						out.push({
							title: String(i.summary?.val ?? i.summary ?? 'Upptagen'),
							location: typeof ev.location === 'string' ? ev.location : (ev.location?.val ?? null),
							allDay,
							start: allDay ? day(i.start) : i.start.getTime(),
							end: allDay ? day(i.end ?? i.start) : (i.end ?? i.start).getTime(),
							who: { id: u.id, name: u.name, color: u.color, avatar_url: u.avatar_url },
							cal: { name: u.cname, color: u.ccolor }
						});
					}
				}
			} catch (e) {
				errors.push(`${u.name} (${u.cname}): ${e.message}`);
			}
		})
	]);
	// Samma händelse i båda kalendrarna (t.ex. inbjudan) visas en gång med båda personerna
	const merged = new Map();
	for (const e of out) {
		const k = `${e.title}|${e.start}`;
		if (merged.has(k)) {
			const m = merged.get(k);
			if (!m.whos.some((w) => w.id === e.who.id)) m.whos.push(e.who);
			if (!m.cals.some((c) => c.name === e.cal.name)) m.cals.push(e.cal);
			if (e.g) m.gs.push(e.g);
		} else merged.set(k, { ...e, whos: [e.who], cals: [e.cal], gs: e.g ? [e.g] : [] });
	}
	const key = (e) => (e.allDay ? new Date(e.start + 'T00:00:00').getTime() - 1 : e.start);
	const multi = cals.length + links.filter((l) => ![...viaApi].some((cid) => cals.find((c) => c.cid === cid)?.id === l.user_id)).length > new Set([...cals.map((c) => c.id), ...links.map((l) => l.user_id)]).size; // någon har fler än en kalender
	return { events: [...merged.values()].sort((a, b) => key(a) - key(b)), errors, multi };
}
