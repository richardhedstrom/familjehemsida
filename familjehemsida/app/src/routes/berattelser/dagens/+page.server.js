import { trips } from '$lib/server/trips.js';
import { isResident } from '$lib/roles.js';

/** Föreslår platsen från en pågående resa (bara för boende, resplanen är deras). */
export async function load({ locals }) {
	let place = '';
	if (isResident(locals.user)) {
		const t = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Stockholm' });
		const now = (await trips().catch(() => [])).find((x) => x.start && x.start <= t && (!x.end || x.end >= t));
		place = now?.place ?? '';
	}
	return { place };
}
