import { fail } from '@sveltejs/kit';
import { events } from '$lib/server/calendar.js';
import { db } from '$lib/server/db.js';
import { trips } from '$lib/server/trips.js';
import { getLink, createEvent, deleteEvent } from '$lib/server/gcal.js';
import { str } from '$lib/server/util.js';

export async function load({ url, locals }) {
	const days = Math.min(90, Number(url.searchParams.get('dagar')) || 30);
	const from = new Date();
	from.setHours(0, 0, 0, 0);
	const to = new Date(from.getTime() + days * 86400000);
	const r = await events(from, to);
	const connected = db
		.prepare(
			"SELECT name, color, avatar_url, (EXISTS (SELECT 1 FROM calendars c WHERE c.user_id = users.id) OR EXISTS (SELECT 1 FROM google_cal g WHERE g.user_id = users.id AND g.calendar_id IS NOT NULL)) AS on_ FROM users WHERE role IN ('admin','boende') AND status = 'active'"
		)
		.all();
	const l = getLink(locals.user.id);
	return { ...r, days, connected, trips: await trips().catch(() => []), myCal: l?.calendar_id ? l.calendar_name : null, gcalLinked: !!l, me: locals.user.id };
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^\d{2}:\d{2}$/;
const addDays = (d, n) => {
	const x = new Date(d + 'T12:00:00Z');
	x.setUTCDate(x.getUTCDate() + n);
	return x.toISOString().slice(0, 10);
};

export const actions = {
	create: async ({ request, locals }) => {
		const f = await request.formData();
		const title = str(f, 'title', { max: 200 });
		const location = str(f, 'location', { max: 200 });
		const allDay = !!f.get('allDay');
		const date = f.get('date'), endDate = f.get('endDate') || date;
		const t1 = f.get('start'), t2 = f.get('end');
		const freq = f.get('repeat');
		if (!title) return fail(400, { createError: 'Skriv vad det gäller' });
		if (!DATE.test(date) || !DATE.test(endDate) || endDate < date) return fail(400, { createError: 'Kontrollera datumen' });
		let start, end;
		if (allDay) {
			start = date;
			end = addDays(endDate, 1); // Google: slutdatum är exklusivt
		} else {
			if (!TIME.test(t1)) return fail(400, { createError: 'Ange starttid' });
			start = `${date}T${t1}`;
			end = TIME.test(t2) ? `${endDate}T${t2}` : null;
			if (!end) {
				const d = new Date(`${date}T${t1}:00`);
				d.setHours(d.getHours() + 1);
				end = `${d.toLocaleDateString('sv-SE')}T${d.toTimeString().slice(0, 5)}`;
			}
			if (end <= start) return fail(400, { createError: 'Sluttiden måste vara efter starttiden' });
		}
		const recur = ['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'].includes(freq) ? { freq } : null;
		try {
			await createEvent(locals.user.id, { title, location, allDay, start, end, recur });
		} catch (e) {
			return fail(400, { createError: e.message });
		}
		return { created: title };
	},
	delete: async ({ request, locals }) => {
		const f = await request.formData();
		const id = str(f, 'id', { max: 300 });
		const series = str(f, 'series', { max: 300 }) || null;
		const whole = f.get('whole') === '1';
		if (!id) return fail(400, { deleteError: 'Saknar händelse' });
		try {
			await deleteEvent(locals.user.id, { id, series, whole });
		} catch (e) {
			return fail(400, { deleteError: e.message });
		}
		return { deleted: true };
	}
};
