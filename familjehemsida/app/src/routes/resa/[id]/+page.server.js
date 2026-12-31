import { error, fail } from '@sveltejs/kit';
import { db } from '$lib/server/db.js';
import { album } from '$lib/server/albums.js';
import { live, refreshTrips } from '$lib/server/triplive.js';
import { polls, createPoll, vote, reveal, pollAlbum } from '$lib/server/polls.js';
import { isHouse, isResident } from '$lib/roles.js';
import { tripLists, templates, createForTrip, importPackmall, ensurePersonalPacking } from '$lib/server/packing.js';
import { trips } from '$lib/server/trips.js';
import { int, str } from '$lib/server/util.js';

function guard(user, id) {
	if (!album(user, id)) error(404, 'Resan finns inte');
}

export async function load({ params, locals }) {
	const id = Number(params.id);
	guard(locals.user, id);
	await refreshTrips().catch(() => {});
	const l = live(locals.user, id);
	if (!l) error(404, 'Det här albumet är inte kopplat till någon resa');
	const follows = !!db.prepare('SELECT 1 FROM album_follows WHERE album_id = ? AND user_id = ?').get(id, locals.user.id);
	const hasEmail = !!db.prepare("SELECT 1 FROM users WHERE id = ? AND email IS NOT NULL AND email != ''").get(locals.user.id);
	const uid = db.prepare('SELECT trip_uid FROM albums WHERE id = ?').get(id)?.trip_uid;
	const resident = isResident(locals.user);
	if (resident) {
		await importPackmall().catch(() => {});
		ensurePersonalPacking();
	}
	const packLists = resident && uid ? tripLists(uid) : [];
	const plan = resident && uid ? ((await trips().catch(() => [])).find((t) => t.id === uid) ?? null) : null;
	return { ...l, polls: polls(locals.user, id), follows, hasEmail, canAsk: isHouse(locals.user), resident, packLists, plan, hasTemplates: resident && templates().length > 0, missingTemplates: resident && uid ? templates().filter((t) => !packLists.some((l) => l.from_template === t.id)).map((t) => t.title) : [] };
}

export const actions = {
	lists: async ({ params, locals }) => {
		if (!isResident(locals.user)) error(403);
		const uid = db.prepare('SELECT trip_uid FROM albums WHERE id = ?').get(Number(params.id))?.trip_uid;
		const trip = (await trips()).find((t) => t.id === uid);
		if (!trip) return fail(404, { listError: 'Resan finns inte längre i resplanen' });
		createForTrip(trip, locals.user.id);
	},
	visibility: async ({ request, params, locals }) => {
		if (!isResident(locals.user)) error(403);
		const raw = (await request.formData()).get('v');
		const v = ['alla', 'nara', 'huset', 'boende'].includes(raw) ? raw : 'boende';
		db.prepare('UPDATE albums SET visibility = ? WHERE id = ?').run(v, Number(params.id));
	},
	vote: async ({ request, params, locals }) => {
		const f = await request.formData();
		const pid = int(f.get('poll'));
		if (pollAlbum(pid) !== Number(params.id)) error(404);
		guard(locals.user, Number(params.id));
		vote(locals.user, pid, int(f.get('choice')));
	},
	reveal: async ({ request, params, locals }) => {
		const f = await request.formData();
		const pid = int(f.get('poll'));
		if (pollAlbum(pid) !== Number(params.id)) error(404);
		reveal(locals.user, pid, int(f.get('answer')));
	},
	ask: async ({ request, params, locals }) => {
		if (!isHouse(locals.user)) error(403);
		guard(locals.user, Number(params.id));
		const f = await request.formData();
		const question = str(f, 'question', { required: true, max: 200 });
		const options = f.getAll('option').map((o) => String(o).trim().slice(0, 80)).filter(Boolean).slice(0, 4);
		if (!question || options.length < 2) return fail(400, { askError: 'Skriv en fråga och minst två svar' });
		createPoll(locals.user, Number(params.id), question, options);
		return { asked: true };
	},
	follow: async ({ request, params, locals }) => {
		const id = Number(params.id);
		guard(locals.user, id);
		if ((await request.formData()).get('on')) db.prepare('INSERT OR IGNORE INTO album_follows (album_id, user_id) VALUES (?, ?)').run(id, locals.user.id);
		else db.prepare('DELETE FROM album_follows WHERE album_id = ? AND user_id = ?').run(id, locals.user.id);
	}
};
