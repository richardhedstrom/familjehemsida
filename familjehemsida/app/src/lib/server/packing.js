import { db, getSetting, setSetting } from './db.js';
import { allStates, haAvailable, haFetch } from './ha.js';
import { PACK_SECTIONS } from '../sections.js';

const addDays = (iso, n) => {
	const d = new Date(iso + 'T12:00:00Z');
	d.setUTCDate(d.getUTCDate() + n);
	return d.toISOString().slice(0, 10);
};

const progress = `SELECT l.id, l.title, l.emoji, l.kind, l.from_template, l.owner_id, COUNT(i.id) AS total, COALESCE(SUM(i.done), 0) AS done
	FROM lists l LEFT JOIN items i ON i.list_id = l.id`;

export const templates = () => db.prepare(`${progress} WHERE l.template = 1 GROUP BY l.id ORDER BY l.kind != 'pack', l.owner_id IS NULL, l.id`).all();
export const tripLists = (uid) => db.prepare(`${progress} WHERE l.trip_uid = ? GROUP BY l.id ORDER BY l.kind != 'pack', l.owner_id IS NULL, l.id`).all(uid);

// Kopierar varje mall som resan inte redan har. Datum räknas från avresan.
export function createForTrip(trip, userId) {
	const have = new Set(tripLists(trip.id).map((l) => l.from_template));
	const ins = db.prepare('INSERT INTO lists (title, emoji, kind, trip_uid, from_template, owner_id, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)');
	const items = db.prepare('SELECT text, section, due_offset FROM items WHERE list_id = ? ORDER BY id');
	const add = db.prepare('INSERT INTO items (list_id, text, section, due_date, created_by) VALUES (?, ?, ?, ?, ?)');
	db.transaction(() => {
		for (const t of templates()) {
			if (have.has(t.id)) continue;
			const id = ins.run(`${t.title} · ${trip.name}`, t.emoji, t.kind, trip.id, t.id, t.owner_id, userId).lastInsertRowid;
			for (const i of items.all(t.id)) {
				const due = trip.start && i.due_offset != null ? addDays(trip.start, i.due_offset) : null;
				add.run(id, i.text, i.section, due, userId);
			}
		}
	})();
}

// Engångsimport: finns HA-listan "Packmall" fylls packmallen därifrån (rubrik = sak, beskrivning = kategori).
export async function importPackmall() {
	if (getSetting('packmall_imported') || !haAvailable()) return ensurePersonalPacking();
	const tmpl = db.prepare("SELECT id FROM lists WHERE template = 1 AND kind = 'pack' ORDER BY id LIMIT 1").get();
	if (!tmpl) return;
	const list = (await allStates()).find((s) => s.entity_id.startsWith('todo.') && /^packmall$/i.test(s.attributes.friendly_name ?? ''));
	if (!list) return;
	const r = await haFetch('/services/todo/get_items?return_response', { method: 'POST', body: JSON.stringify({ entity_id: list.entity_id }) });
	const items = (await r.json()).service_response?.[list.entity_id]?.items ?? [];
	if (!items.length) return;
	const have = new Set(db.prepare('SELECT lower(text) AS t FROM items WHERE list_id = ?').all(tmpl.id).map((x) => x.t));
	const add = db.prepare('INSERT INTO items (list_id, text, section) VALUES (?, ?, ?)');
	db.transaction(() => {
		for (const i of items) {
			const text = (i.summary ?? '').trim();
			if (!text || have.has(text.toLowerCase())) continue;
			have.add(text.toLowerCase());
			add.run(tmpl.id, text, PACK_SECTIONS.includes(i.description?.trim()) ? i.description.trim() : 'Övrigt');
		}
		setSetting('packmall_imported', String(Date.now()));
	})();
	ensurePersonalPacking();
}

const genitive = (name) => (/[sxz]$/i.test(name) ? name : name + 's');

/**
 * Engångs: varsin packlista. Den gamla gemensamma mallen (och listor som skapats från den)
 * blir den första adminens, varje annan boende får en egen tom mall, och "Gemensamt att packa"
 * är för sådant som bara en behöver ta med.
 */
export function ensurePersonalPacking() {
	if (getSetting('pack_personal')) return;
	const residents = db.prepare("SELECT id, name FROM users WHERE status = 'active' AND role IN ('admin','boende') ORDER BY role != 'admin', id").all();
	if (!residents.length) return;
	db.transaction(() => {
		const orig = db.prepare("SELECT id FROM lists WHERE template = 1 AND kind = 'pack' AND owner_id IS NULL ORDER BY id LIMIT 1").get();
		const first = residents[0];
		const title = (u) => `${genitive(u.name.split(' ')[0])} packlista`;
		if (orig) {
			db.prepare('UPDATE lists SET owner_id = ?, title = ? WHERE id = ?').run(first.id, title(first), orig.id);
			for (const l of db.prepare('SELECT id, title FROM lists WHERE from_template = ?').all(orig.id))
				db.prepare('UPDATE lists SET owner_id = ?, title = ? WHERE id = ?').run(first.id, l.title.replace(/^Packlista/, title(first)), l.id);
		}
		const ins = db.prepare("INSERT INTO lists (title, emoji, kind, template, owner_id) VALUES (?, ?, 'pack', 1, ?)");
		for (const u of residents) {
			if (db.prepare("SELECT 1 FROM lists WHERE template = 1 AND kind = 'pack' AND owner_id = ?").get(u.id)) continue;
			ins.run(title(u), '🧳', u.id);
		}
		if (!db.prepare("SELECT 1 FROM lists WHERE template = 1 AND kind = 'pack' AND owner_id IS NULL").get()) ins.run('Gemensamt att packa', '👜', null);
		setSetting('pack_personal', String(Date.now()));
	})();
}
