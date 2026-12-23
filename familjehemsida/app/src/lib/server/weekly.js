// Veckobrev. Hemsidan lägger ett underlag (kommande veckans kalender, listor och resor) i HA-listan
// "Veckobrev" som raden "Underlag". En schemalagd Claude-körning på söndagar läser det, plus väder från HA,
// och skriver tillbaka raden "Brev" (JSON). Hemsidan visar brevet för boende.
// Jobbhändelser skickas bara som "upptagen"-tider, aldrig med rubrik eller plats.
import crypto from 'node:crypto';
import { db } from './db.js';
import { allStates, haAvailable, haFetch } from './ha.js';
import { events } from './calendar.js';
import { trips } from './trips.js';

const isJobb = (e) => e.gs?.some((g) => g.jobb) || e.cals?.every((c) => /jobb|arbete|work/i.test(c.name ?? ''));
const day = (d) => d.toLocaleDateString('sv-SE');
const hm = (ms) => new Date(ms).toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' });

/** Perioden brevet gäller: kommande måndag–söndag (på söndagar och måndagar: veckan som börjar). */
export function period(now = new Date()) {
	const d = new Date(now);
	d.setHours(0, 0, 0, 0);
	const wd = (d.getDay() + 6) % 7; // 0 = måndag
	const monday = new Date(d);
	monday.setDate(d.getDate() + (wd === 0 ? 0 : 7 - wd));
	const end = new Date(monday);
	end.setDate(monday.getDate() + 7);
	return { from: monday, to: end };
}

export async function buildUnderlag(now = new Date()) {
	const { from, to } = period(now);
	const { events: evs, errors } = await events(from, to);
	const busy = new Map(); // "namn|dag" -> { first, last, n }
	const happenings = [];
	for (const e of evs) {
		const who = e.whos.map((w) => w.name);
		if (isJobb(e)) {
			if (e.allDay) continue;
			for (const n of who) {
				const k = `${n}|${day(new Date(e.start))}`;
				const b = busy.get(k) ?? { person: n, date: day(new Date(e.start)), first: e.start, last: e.end, n: 0 };
				b.first = Math.min(b.first, e.start);
				b.last = Math.max(b.last, e.end);
				b.n++;
				busy.set(k, b);
			}
			continue;
		}
		const fromStr = day(from);
		const startDay = e.allDay ? e.start : day(new Date(e.start));
		const endDay = e.allDay ? day(new Date(new Date(e.end + 'T12:00:00').getTime() - 86400000)) : day(new Date(e.end - 1));
		const multiDay = endDay > startDay;
		happenings.push({
			date: startDay < fromStr ? fromStr : startDay,
			until: multiDay ? endDay : undefined, // sista dagen, för händelser över flera dagar
			ongoing: startDay < fromStr ? true : undefined,
			time: e.allDay ? 'heldag' : multiDay ? `från ${hm(e.start)} ${startDay} till ${hm(e.end)} ${endDay}` : `${hm(e.start)}–${hm(e.end)}`,
			title: e.title,
			place: e.location ? e.location.split(',')[0] : undefined,
			who
		});
	}
	const work = [...busy.values()].map((b) => ({ person: b.person, date: b.date, busy: `${hm(b.first)}–${hm(b.last)}`, meetings: b.n }));
	const toStr = day(new Date(to.getTime() - 1));
	const todos = db
		.prepare(
			`SELECT i.text, i.due_date, l.title AS list, l.kind, u.name AS who FROM items i JOIN lists l ON l.id = i.list_id
			 LEFT JOIN users u ON u.id = i.assigned_to WHERE i.done = 0 ORDER BY i.due_date IS NULL, i.due_date LIMIT 60`
		)
		.all();
	const tasks = todos.filter((t) => t.kind !== 'shopping').map((t) => ({ text: t.text, list: t.list, due: t.due_date ?? undefined, who: t.who ?? undefined, overdue: t.due_date && t.due_date < day(now) ? true : undefined }));
	const shopping = todos.filter((t) => t.kind === 'shopping').length;
	const soon = new Date(from.getTime() + 35 * 86400000);
	const tr = (await trips().catch(() => []))
		.filter((t) => t.start && t.start <= day(soon))
		.map((t) => ({ name: t.name, start: t.start, end: t.end, place: t.place, open: t.open?.length ? t.open : undefined }));
	const residents = db.prepare("SELECT name FROM users WHERE status = 'active' AND role IN ('admin','boende') ORDER BY name").all().map((r) => r.name);
	return {
		v: 1,
		week: { from: day(from), to: toStr, number: isoWeek(from) },
		residents,
		events: happenings,
		work,
		tasks,
		shopping_items: shopping,
		trips: tr,
		calendar_errors: errors.length ? errors.length : undefined
	};
}

function isoWeek(d) {
	const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
	const dn = t.getUTCDay() || 7;
	t.setUTCDate(t.getUTCDate() + 4 - dn);
	const y = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
	return Math.ceil(((t - y) / 86400000 + 1) / 7);
}

async function list() {
	const s = (await allStates()).find((x) => x.entity_id === 'todo.veckobrev' || (x.entity_id.startsWith('todo.') && /^veckobrev$/i.test(x.attributes.friendly_name ?? '')));
	return s?.entity_id ?? null;
}
async function items(entity) {
	const r = await haFetch('/services/todo/get_items?return_response', { method: 'POST', body: JSON.stringify({ entity_id: entity }) });
	return (await r.json()).service_response?.[entity]?.items ?? [];
}
const call = (svc, data) => haFetch(`/services/todo/${svc}`, { method: 'POST', body: JSON.stringify(data) });

let lastHash = '';
export async function pushUnderlag() {
	if (!haAvailable()) return;
	const entity = await list();
	if (!entity) return;
	const u = await buildUnderlag();
	const desc = JSON.stringify(u);
	const h = crypto.createHash('sha1').update(desc).digest('hex');
	if (h === lastHash) return;
	const existing = (await items(entity)).find((i) => i.summary === 'Underlag');
	if (existing) await call('update_item', { entity_id: entity, item: existing.uid, description: desc, due_date: u.week.from });
	else await call('add_item', { entity_id: entity, item: 'Underlag', description: desc, due_date: u.week.from });
	lastHash = h;
}

let letterCache = { at: 0, data: null };
/** Senaste brevet, eller null. { week, title, body (markdown), written } */
export async function letter() {
	if (!haAvailable()) return null;
	if (Date.now() - letterCache.at < 5 * 60000) return letterCache.data;
	let data = null;
	try {
		const entity = await list();
		const it = entity && (await items(entity)).find((i) => i.summary === 'Brev');
		if (it?.description) {
			const d = JSON.parse(it.description);
			if (d?.body) data = { week: d.week ?? null, title: d.title ?? 'Veckobrev', body: String(d.body), written: d.written ?? null, to: d.to ?? null };
		}
	} catch {}
	// Visa inte ett brev vars vecka är slut
	if (data?.to && data.to < day(new Date())) data = null;
	letterCache = { at: Date.now(), data };
	return data;
}

export function startWeekly() {
	const tick = () => pushUnderlag().catch((e) => console.log('Veckobrev-underlag:', e.message));
	setTimeout(tick, 30000).unref();
	setInterval(tick, 30 * 60000).unref();
}
