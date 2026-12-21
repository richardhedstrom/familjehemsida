// Spotpris (elprisetjustnu.se) + mätarställning från HA → kostnad per dag och månad.
import { db, getSetting } from './db.js';
import { entities, haAvailable, history } from './ha.js';

const AREA = () => getSetting('price_area', 'SE3');
/** Tillägg i öre/kWh inkl. moms (elhandelspåslag, energiskatt, elnät). 0 = bara spotpris inkl. moms. */
const EXTRA = () => parseFloat(getSetting('price_extra_ore', '0')) || 0;

const fmtDay = (d) => `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

async function fetchPrices(day) {
	const url = `https://www.elprisetjustnu.se/api/v1/prices/${fmtDay(day)}_${AREA()}.json`;
	const r = await fetch(url, { signal: AbortSignal.timeout(15000) });
	if (r.status === 404) return 0; // morgondagens priser publiceras ca 13:00
	if (!r.ok) throw new Error(`Elpris ${r.status}`);
	const rows = await r.json();
	const ins = db.prepare('INSERT OR REPLACE INTO spot_prices (ts, dur, sek) VALUES (?, ?, ?)');
	db.transaction(() => {
		for (const p of rows) {
			const s = Date.parse(p.time_start) / 1000;
			ins.run(s, Date.parse(p.time_end) / 1000 - s, p.SEK_per_kWh);
		}
	})();
	return rows.length;
}

const startOfDay = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const startOfMonth = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), 1);

async function ensurePrices(from, to) {
	for (let d = startOfDay(from); d <= to; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) {
		const s = d.getTime() / 1000;
		const have = db.prepare('SELECT COUNT(*) AS n FROM spot_prices WHERE ts >= ? AND ts < ?').get(s, s + 86400).n;
		if (have < 20) {
			try {
				await fetchPrices(d);
			} catch (e) {
				console.log('Kunde inte hämta elpris:', e.message);
				return; // försök igen vid nästa varv
			}
		}
	}
}

async function recordMeter() {
	const e = await entities();
	const v = e.num(e.meter);
	if (v != null) db.prepare('INSERT OR REPLACE INTO energy_readings (ts, kwh) VALUES (?, ?)').run(Math.floor(Date.now() / 1000), v);
}

/** Fyller på mätarhistorik från HA för perioden där vi saknar data. */
async function backfill() {
	const e = await entities();
	if (!e.meter) return;
	if (e.num(e.meter) == null) return; // mätaren saknas eller är otillgänglig
	const monthStart = Math.max(startOfMonth().getTime() / 1000, parseInt(getSetting('meter_since', '0')) || 0);
	const first = db.prepare('SELECT MIN(ts) AS t FROM energy_readings').get().t;
	if (first && first <= monthStart + 3600) return;
	const pts = (await history(e.meter.entity_id, monthStart)).filter(([t]) => t >= monthStart);
	const ins = db.prepare('INSERT OR IGNORE INTO energy_readings (ts, kwh) VALUES (?, ?)');
	db.transaction(() => pts.forEach(([t, v]) => ins.run(t, v)))();
}

let started = false;
export function startEnergyTracking() {
	if (started || !haAvailable()) return;
	started = true;
	const tick = async () => {
		try {
			await recordMeter();
			const now = new Date();
			await ensurePrices(startOfMonth(now), new Date(now.getTime() + 86400000));
		} catch (e) {
			console.log('Energi:', e.message);
		}
	};
	backfill()
		.catch((e) => console.log('Backfill:', e.message))
		.finally(tick);
	setInterval(tick, 5 * 60000).unref();
}

const priceAt = db.prepare('SELECT sek FROM spot_prices WHERE ts <= ? AND ts + dur > ?');
const total = (sek) => sek * 1.25 + EXTRA() / 100;

/** Kostnad (kr) och förbrukning (kWh) mellan två tidpunkter. */
export function costBetween(from, to) {
	const rows = db.prepare('SELECT ts, kwh FROM energy_readings WHERE ts >= ? AND ts <= ? ORDER BY ts').all(from, to);
	let kr = 0, kwh = 0, missing = 0;
	for (let i = 1; i < rows.length; i++) {
		const d = rows[i].kwh - rows[i - 1].kwh;
		if (d < 0 || d > 100) continue; // mätarbyte/glitch
		const mid = Math.floor((rows[i].ts + rows[i - 1].ts) / 2);
		const p = priceAt.get(mid, mid);
		kwh += d;
		if (p) kr += d * total(p.sek);
		else missing += d;
	}
	return { kr, kwh, complete: missing < 0.5 };
}

export function energySummary(hasMeter = true) {
	const now = Math.floor(Date.now() / 1000);
	const today = startOfDay().getTime() / 1000;
	const prices = db
		.prepare('SELECT ts, dur, sek FROM spot_prices WHERE ts >= ? AND ts < ? ORDER BY ts')
		.all(today, today + 2 * 86400)
		.map((p) => ({ ts: p.ts, dur: p.dur, kr: total(p.sek) }));
	const cur = prices.find((p) => p.ts <= now && p.ts + p.dur > now);
	return {
		priceNow: cur?.kr ?? null,
		prices,
		hasMeter,
		today: hasMeter ? costBetween(today, now) : null,
		month: hasMeter ? costBetween(startOfMonth().getTime() / 1000, now) : null,
		extra: EXTRA(),
		area: AREA()
	};
}
