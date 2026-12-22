// Läser från Home Assistant via Supervisor-API:t (homeassistant_api: true i config.yaml).
// Vid utveckling: sätt HA_URL och HA_TOKEN (long-lived token).
import { env } from '$env/dynamic/private';

const base = () => (env.SUPERVISOR_TOKEN ? 'http://supervisor/core/api' : env.HA_URL ? `${env.HA_URL.replace(/\/$/, '')}/api` : null);
const token = () => env.SUPERVISOR_TOKEN || env.HA_TOKEN;
export const haAvailable = () => Boolean(base() && token());

export async function haFetch(path, init = {}) {
	if (!haAvailable()) throw new Error('Home Assistant är inte kopplat');
	const res = await fetch(base() + path, {
		...init,
		headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json', ...init.headers },
		signal: init.signal ?? AbortSignal.timeout(10000)
	});
	if (!res.ok) throw new Error(`HA svarade ${res.status} på ${path.split('?')[0]}`);
	return res;
}

let statesCache = { at: 0, data: [] };
export async function allStates() {
	if (Date.now() - statesCache.at < 20000) return statesCache.data;
	const data = await (await haFetch('/states')).json();
	statesCache = { at: Date.now(), data };
	return data;
}

/** Hittar entiteter efter mönster, så att inga entitets-id (t.ex. adressen) behöver ligga i koden. */
export async function entities() {
	const all = await allStates();
	const find = (re, extra = () => true) => all.find((s) => re.test(s.entity_id) && extra(s));
	const num = (s) => (s && !isNaN(parseFloat(s.state)) ? parseFloat(s.state) : null);
	const pump = (k) => find(new RegExp(`^sensor\\..*heat_pump_${k}$`));
	return {
		all,
		num,
		weather: find(/^weather\./),
		power: find(/^sensor\.tibber_pulse_.*_effekt$/, (s) => !/genomsnittlig|minimal|maximal/.test(s.entity_id)),
		today: find(/^sensor\.tibber_pulse_.*_ackumulerad_forbrukning$/),
		meter: find(/^sensor\.tibber_pulse_.*_mataravlasning_for_forbrukning$/),
		persons: all.filter((s) => s.entity_id.startsWith('person.')),
		cameras: all.filter((s) => s.entity_id.startsWith('camera.')),
		climate: find(/^climate\./),
		pump: {
			outdoor: pump('outdoor_temperature'),
			supply: pump('supply_temperature'),
			hotWater: pump('hot_water_temperature'),
			modulation: pump('compressor_modulation'),
			// Egen mallsensor i HA (t.ex. sensor.varmepump_drift = "Värme") – visar det HA visar
			drift: find(/^sensor\..*(varmepump|heat_pump).*_drift$/)
		},
		// UniFi-utrustning: enum-sensorn "Tillstånd"/"State" med connected/disconnected
		network: all.filter((s) => /^sensor\..*_(tillstand|state)(_\d+)?$/.test(s.entity_id) && Array.isArray(s.attributes.options) && s.attributes.options.includes('connected')),
		wifiClients: all.filter((s) => /^sensor\..*_(klienter|clients)(_\d+)?$/.test(s.entity_id) && !isNaN(parseFloat(s.state))),
		indoor: all.filter(
			(s) => s.entity_id.startsWith('sensor.') && s.attributes.device_class === 'temperature' && !/heat_pump/.test(s.entity_id) && !isNaN(parseFloat(s.state))
		)
	};
}

let fcCache = { at: 0, data: null };
export async function forecast(entityId) {
	if (fcCache.data && Date.now() - fcCache.at < 30 * 60000) return fcCache.data;
	const get = async (type) => {
		const r = await haFetch('/services/weather/get_forecasts?return_response', {
			method: 'POST',
			body: JSON.stringify({ entity_id: entityId, type })
		});
		const j = await r.json();
		return j.service_response?.[entityId]?.forecast ?? [];
	};
	const [daily, hourly] = await Promise.all([get('daily'), get('hourly').catch(() => [])]);
	fcCache = { at: Date.now(), data: { daily: daily.slice(0, 6), hourly: hourly.slice(0, 24) } };
	return fcCache.data;
}

/** Historik för en sensor, som [ts (sek), värde]. */
export async function history(entityId, start) {
	const r = await haFetch(
		`/history/period/${new Date(start * 1000).toISOString()}?filter_entity_id=${entityId}&minimal_response&no_attributes`,
		{ signal: AbortSignal.timeout(60000) }
	);
	const [points = []] = await r.json();
	return points
		.map((p) => [Math.floor(new Date(p.last_changed ?? p.last_updated).getTime() / 1000), parseFloat(p.state)])
		.filter(([, v]) => !isNaN(v));
}
