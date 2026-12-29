import { fail } from '@sveltejs/kit';
import { trips } from '$lib/server/trips.js';
import { templates, tripLists, createForTrip, importPackmall } from '$lib/server/packing.js';

export async function load() {
	await importPackmall().catch((e) => console.error('Packmall:', e.message));
	try {
		const all = await trips();
		return { trips: all.map((t) => ({ ...t, lists: tripLists(t.id) })), hasTemplates: templates().length > 0, error: null };
	} catch (e) {
		return { trips: [], hasTemplates: false, error: e.message };
	}
}

export const actions = {
	lists: async ({ request, locals }) => {
		const uid = (await request.formData()).get('uid');
		const trip = (await trips()).find((t) => t.id === uid);
		if (!trip) return fail(404, { error: 'Resan finns inte längre' });
		createForTrip(trip, locals.user.id);
	}
};
