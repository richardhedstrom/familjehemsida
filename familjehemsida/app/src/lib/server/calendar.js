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
	if (res.status === 404) throw new Error('Google svarar 404. Adressen är fel eller har bytts ut. Kopiera den hemliga iCal-adressen igen.');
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
	const users = db.prepare("SELECT id, name, color, avatar_url, ical_url FROM users WHERE ical_url IS NOT NULL AND ical_url != '' AND status = 'active'").all();
	const out = [];
	const errors = [];
	await Promise.all(
		users.map(async (u) => {
			try {
				const data = await load(u.ical_url);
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
							who: { id: u.id, name: u.name, color: u.color, avatar_url: u.avatar_url }
						});
					}
				}
			} catch (e) {
				errors.push(`${u.name}: ${e.message}`);
			}
		})
	);
	// Samma händelse i båda kalendrarna (t.ex. inbjudan) visas en gång med båda personerna
	const merged = new Map();
	for (const e of out) {
		const k = `${e.title}|${e.start}`;
		if (merged.has(k)) {
			const m = merged.get(k);
			if (!m.whos.some((w) => w.id === e.who.id)) m.whos.push(e.who);
		} else merged.set(k, { ...e, whos: [e.who] });
	}
	const key = (e) => (e.allDay ? new Date(e.start + 'T00:00:00').getTime() - 1 : e.start);
	return { events: [...merged.values()].sort((a, b) => key(a) - key(b)), errors };
}
