import { house, weather } from '$lib/server/home.js';
import { entities } from '$lib/server/ha.js';
import { awaySummary, setAway, testAlert, checkAway } from '$lib/server/away.js';

export async function load() {
	const [w, h, e] = await Promise.all([weather(), house(), entities().catch(() => null)]);
	return { weather: w, house: h, away: await awaySummary(e) };
}

export const actions = {
	away: async ({ request }) => {
		const f = await request.formData();
		setAway(f.get('mode'), f.get('cold'));
		await checkAway().catch(() => {});
	},
	test: async () => {
		await testAlert();
		return { tested: true };
	}
};
