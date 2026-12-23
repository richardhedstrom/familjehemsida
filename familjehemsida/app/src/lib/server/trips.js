// Kommande resor från HA-listan "Resor" (local_todo). Fylls i dagligen av en schemalagd genomgång av mejlen,
// så att Pi:n aldrig behöver komma åt mejlen. Varje rad: rubrik = resans namn, förfallodatum = startdatum,
// beskrivning = JSON ({ start, end, place, emoji, items: [{ type, date, time, end, title, detail }], notes, open }).
// En rad med vanlig text som beskrivning fungerar också (då visas texten som den är).
import { allStates, haAvailable, haFetch } from './ha.js';

let cache = { at: 0, data: null };

const today = () => new Date().toLocaleDateString('sv-SE');

function parse(item) {
	let d = null;
	try {
		d = item.description ? JSON.parse(item.description) : null;
	} catch {}
	const start = d?.start ?? item.due ?? null;
	return {
		id: item.uid,
		name: item.summary,
		start,
		end: d?.end ?? start,
		place: d?.place ?? null,
		emoji: d?.emoji ?? '✈️',
		who: d?.who ?? [],
		items: Array.isArray(d?.items) ? d.items.filter((i) => i && i.title).sort((a, b) => `${a.date}${a.time ?? ''}`.localeCompare(`${b.date}${b.time ?? ''}`)) : [],
		notes: Array.isArray(d?.notes) ? d.notes : [],
		open: Array.isArray(d?.open) ? d.open.filter((x) => typeof x === 'string' && x.trim()) : [],
		text: d ? null : (item.description ?? null)
	};
}

/** Resor som inte är slut, sorterade på startdatum. */
export async function trips() {
	if (!haAvailable()) return [];
	if (cache.data && Date.now() - cache.at < 5 * 60000) return cache.data;
	const list = (await allStates()).find((s) => s.entity_id === 'todo.resor' || (s.entity_id.startsWith('todo.') && /^resor$/i.test(s.attributes.friendly_name ?? '')));
	if (!list) return [];
	const r = await haFetch('/services/todo/get_items?return_response', { method: 'POST', body: JSON.stringify({ entity_id: list.entity_id, status: ['needs_action'] }) });
	const items = (await r.json()).service_response?.[list.entity_id]?.items ?? [];
	const t = today();
	const data = items
		.map(parse)
		.filter((x) => !x.end || x.end >= t)
		.sort((a, b) => (a.start ?? '9999').localeCompare(b.start ?? '9999'));
	cache = { at: Date.now(), data };
	return data;
}
