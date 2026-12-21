import { house, weather } from '$lib/server/home.js';

export async function load() {
	const [w, h] = await Promise.all([weather(), house()]);
	return { weather: w, house: h };
}
