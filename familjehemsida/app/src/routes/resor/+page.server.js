import { trips } from '$lib/server/trips.js';

export async function load() {
	try {
		return { trips: await trips(), error: null };
	} catch (e) {
		return { trips: [], error: e.message };
	}
}
