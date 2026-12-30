// Borta-läge: när ingen är hemma kollar sajten huset var 5:e minut och larmar de boende
// (push + mejl) om värmepumpen får problem, nätverket strular eller det blir kallt inne.
// Ett larm skickas en gång per problem, och ett "nu är det bra igen" när det har löst sig.
import { db, getSetting, setSetting } from './db.js';
import { entities, haAvailable } from './ha.js';
import { trips } from './trips.js';
import { notify } from './push.js';
import { mailAlert } from './mail.js';

const MODES = ['auto', 'on', 'off'];
export const awayMode = () => (MODES.includes(getSetting('away_mode')) ? getSetting('away_mode') : 'auto');
export const coldLimit = () => Number(getSetting('away_cold', '15')) || 15;
export function setAway(mode, cold) {
	if (MODES.includes(mode)) setSetting('away_mode', mode);
	const c = Number(cold);
	if (Number.isFinite(c) && c >= 5 && c <= 22) setSetting('away_cold', String(c));
}

const residents = () => db.prepare("SELECT id, name, email FROM users WHERE status = 'active' AND role IN ('admin', 'boende')").all();
const first = (s) => String(s ?? '').trim().split(/\s+/)[0].toLowerCase();
const today = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Stockholm' });
const BAD = ['unavailable', 'unknown'];
const STOPPED = /^(av|off|avstängd|stopp|stoppad|larm|fel|error)/i;
// Innegivare: hoppa över stekgivare, varmvatten m.m.
const NOT_ROOM = /meater|uttag|topp|kärn|mål|varmvatten|frys|kyl/i;

/** Är borta-läget på just nu, och varför? */
export async function awayStatus(e) {
	const mode = awayMode();
	if (mode === 'on') return { on: true, reason: 'Påslaget för hand' };
	if (mode === 'off') return { on: false, reason: 'Avstängt' };
	const t = today();
	const trip = (await trips().catch(() => [])).find((x) => x.start && x.start <= t && (x.end ?? x.start) >= t);
	if (trip) return { on: true, reason: `Ni är på resan ${trip.name}` };
	const names = new Set(residents().map((u) => first(u.name)));
	const ours = (e?.persons ?? []).filter((p) => names.has(first(p.attributes.friendly_name)));
	if (ours.length && ours.every((p) => p.state !== 'home' && Date.now() - Date.parse(p.last_changed) > 12 * 3600e3))
		return { on: true, reason: 'Ingen har varit hemma på 12 timmar' };
	return { on: false, reason: ours.some((p) => p.state === 'home') ? 'Någon är hemma' : 'Slås på under resor eller när ingen varit hemma på 12 timmar' };
}

/** Problem i huset just nu: [{ key, text }]. */
export function problems(e) {
	const out = [];
	const problem = e.all.find((s) => /^binary_sensor\..*heat_pump.*_problem$/.test(s.entity_id));
	if (problem?.state === 'on') out.push({ key: 'pump_problem', text: 'Värmepumpen rapporterar ett fel' });
	const drift = e.pump.drift;
	if (!e.climate || BAD.includes(e.climate.state) || (drift && BAD.includes(drift.state))) out.push({ key: 'pump_offline', text: 'Värmepumpen svarar inte' });
	else if (drift && STOPPED.test(drift.state)) out.push({ key: 'pump_off', text: `Värmepumpen står på "${drift.state}"` });
	const rooms = e.indoor
		.filter((s) => !NOT_ROOM.test(s.attributes.friendly_name ?? s.entity_id))
		.map((s) => ({ name: (s.attributes.friendly_name ?? '').replace(/ Temperatur$/i, ''), t: parseFloat(s.state) }))
		.filter((r) => r.t > -30 && r.t < 40);
	const cold = rooms.filter((r) => r.t < coldLimit());
	if (cold.length) out.push({ key: 'cold', text: `Kallt inne: ${cold.map((r) => `${r.name} ${r.t.toLocaleString('sv-SE')}°`).join(', ')}` });
	for (const n of e.network) {
		if (n.state === 'connected') continue;
		const name = (n.attributes.friendly_name ?? n.entity_id).replace(/\s+(Tillstånd|State)$/i, '');
		out.push({ key: `net:${n.entity_id}`, text: `${name} är nere` });
	}
	return out;
}

const loadState = () => {
	try {
		return JSON.parse(getSetting('away_state', '{}'));
	} catch {
		return {};
	}
};

async function alert(title, text) {
	const users = residents();
	await notify(users.map((u) => u.id), { title, body: text, url: '/hemma', tag: 'borta' }).catch((e) => console.log('Larm push:', e.message));
	await mailAlert(users, title, text).catch((e) => console.log('Larm mejl:', e.message));
}

// Ett problem ska synas två kollar i rad (10 min) innan det larmar, så att en kort blinkning inte väcker någon.
const CONFIRM = 2;

export async function checkAway() {
	if (!haAvailable()) return;
	let e;
	try {
		e = await entities();
	} catch (err) {
		e = null;
	}
	const st = await awayStatus(e);
	const state = loadState();
	if (!st.on) {
		if (Object.keys(state).length) setSetting('away_state', '{}');
		return;
	}
	const now = e ? problems(e) : [{ key: 'ha', text: 'Sajten når inte Home Assistant' }];
	const next = {};
	const fresh = [];
	for (const p of now) {
		const prev = state[p.key] ?? { seen: 0, since: Date.now(), alerted: false };
		const s = { ...prev, seen: prev.seen + 1, text: p.text };
		if (!s.alerted && (s.seen >= CONFIRM || p.key === 'pump_problem')) {
			s.alerted = true;
			fresh.push(p.text);
		}
		next[p.key] = s;
	}
	const solved = Object.entries(state)
		.filter(([k, v]) => v.alerted && !next[k])
		.map(([, v]) => v.text);
	setSetting('away_state', JSON.stringify(next));
	if (fresh.length) await alert(fresh.length === 1 ? `⚠️ ${fresh[0]}` : `⚠️ ${fresh.length} problem hemma`, fresh.join('\n'));
	if (solved.length) await alert('✅ Det är bra igen hemma', `Löst: ${solved.join(', ')}`);
}

/** Det som Hemma visar om borta-läget. */
export async function awaySummary(e) {
	const st = await awayStatus(e);
	const state = loadState();
	return {
		mode: awayMode(),
		cold: coldLimit(),
		on: st.on,
		reason: st.reason,
		active: Object.values(state)
			.filter((v) => v.alerted)
			.map((v) => ({ text: v.text, since: v.since }))
	};
}

export async function testAlert() {
	await alert('🔔 Test från borta-läget', 'Så här ser ett larm ut. Det kommer bara när borta-läget är på och något är fel hemma.');
}

let timer;
export function startAway() {
	if (timer) return;
	timer = setInterval(() => checkAway().catch((e) => console.log('Borta-läge:', e.message)), 5 * 60e3);
	setTimeout(() => checkAway().catch(() => {}), 30e3);
}
