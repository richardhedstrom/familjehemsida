import { entities, forecast, haAvailable } from './ha.js';
import { energySummary } from './energy.js';

const ok = (s) => s && s.state !== 'unavailable' && s.state !== 'unknown';

/** Väder – visas för alla. */
export async function weather() {
	if (!haAvailable()) return null;
	try {
		const e = await entities();
		if (!e.weather) return null;
		const fc = await forecast(e.weather.entity_id).catch(() => ({ daily: [], hourly: [] }));
		const a = e.weather.attributes;
		return {
			state: e.weather.state,
			temp: a.temperature,
			wind: a.wind_speed,
			humidity: a.humidity,
			outdoor: e.num(e.pump.outdoor),
			daily: fc.daily.map((d) => ({ dt: d.datetime, cond: d.condition, hi: d.temperature, lo: d.templow, rain: d.precipitation })),
			hourly: fc.hourly.map((h) => ({ dt: h.datetime, cond: h.condition, t: h.temperature, rain: h.precipitation }))
		};
	} catch (err) {
		console.log('Väder:', err.message);
		return null;
	}
}

/** Allt för boende. */
const NET_ORDER = (n) => (/router|gateway|udm|usg/i.test(n) ? 0 : /switch/i.test(n) ? 1 : 2);
function network(e) {
	if (!e.network.length) return null;
	const devices = e.network
		.map((s) => ({
			name: (s.attributes.friendly_name ?? s.entity_id).replace(/\s+(Tillstånd|State)$/i, ''),
			state: s.state,
			up: s.state === 'connected',
			since: Date.parse(s.last_changed)
		}))
		.sort((a, b) => NET_ORDER(a.name) - NET_ORDER(b.name) || a.name.localeCompare(b.name, 'sv'));
	return {
		devices,
		up: devices.filter((d) => d.up).length,
		clients: e.wifiClients.length ? e.wifiClients.reduce((n, s) => n + parseFloat(s.state), 0) : null
	};
}

// UniFi ger samma kamera i flera upplösningar: visa bara medium (eller den enda som finns).
function preferMedium(cams) {
	const base = (id) => id.replace(/_(high|medium|low)_resolution_channel(_insecure)?$/, '');
	const groups = new Map();
	for (const c of cams) groups.set(base(c.entity_id), [...(groups.get(base(c.entity_id)) ?? []), c]);
	return [...groups.values()].map((g) => g.find((c) => /_medium_resolution/.test(c.entity_id)) ?? g[0]);
}

export async function house() {
	if (!haAvailable()) return { available: false };
	try {
		const e = await entities();
		const c = e.climate;
		return {
			available: true,
			power: e.num(e.power),
			todayKwh: e.num(e.today),
			energy: energySummary(e.num(e.meter) != null),
			persons: e.persons.map((p) => ({ name: p.attributes.friendly_name, state: p.state, picture: p.attributes.entity_picture ? null : null })),
			cameras: preferMedium(e.cameras).map((s) => ({ id: s.entity_id, name: s.attributes.friendly_name.replace(/\s+(High|Medium|Low) resolution channel$/i, ''), state: s.state })),
			pump: c && {
				name: 'Värmepump',
				mode: c.state,
				action: c.attributes.hvac_action,
				setpoint: c.attributes.temperature ?? c.attributes.current_setpoint ?? null,
				outdoor: e.num(e.pump.outdoor),
				supply: e.num(e.pump.supply),
				hotWater: e.num(e.pump.hotWater),
				modulation: e.num(e.pump.modulation),
				drift: e.pump.drift && !['unavailable', 'unknown'].includes(e.pump.drift.state) ? e.pump.drift.state : null
			},
			network: network(e),
			indoor: e.indoor.filter(ok).map((s) => ({ name: s.attributes.friendly_name.replace(/ Temperatur$/i, ''), t: parseFloat(s.state) }))
		};
	} catch (err) {
		return { available: false, error: err.message };
	}
}
