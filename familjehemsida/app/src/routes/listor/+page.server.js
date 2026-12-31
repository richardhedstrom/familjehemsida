import { fail, redirect } from '@sveltejs/kit';
import { db } from '$lib/server/db.js';
import { str } from '$lib/server/util.js';
import { isResident } from '$lib/roles.js';
import { listVisibleSql } from '$lib/server/lists.js';
import { importPackmall, ensurePersonalPacking } from '$lib/server/packing.js';

// Barnen (Huset) ser bara listor som är delade med huset. Ni två ser allt.
export async function load({ locals }) {
	const resident = isResident(locals.user);
	if (resident) {
		await importPackmall().catch((e) => console.error('Packmall:', e.message));
		ensurePersonalPacking();
	}
	const lists = db
		.prepare(
			`SELECT l.*, COUNT(i.id) AS total, COALESCE(SUM(i.done), 0) AS done
			 FROM lists l LEFT JOIN items i ON i.list_id = l.id
			 WHERE ${resident ? '1' : listVisibleSql}
			 GROUP BY l.id ORDER BY l.created_at DESC`
		)
		.all();
	return { lists: lists.filter((l) => !l.template), templates: resident ? lists.filter((l) => l.template) : [], resident };
}

export const actions = {
	create: async ({ request, locals }) => {
		const f = await request.formData();
		const title = str(f, 'title', { required: true, max: 100 });
		if (!title) return fail(400, { error: 'Ge listan ett namn' });
		const emoji = str(f, 'emoji', { max: 8 }) || '📝';
		const kind = ['shopping', 'pack'].includes(f.get('kind')) ? f.get('kind') : 'todo';
		const resident = isResident(locals.user);
		const template = resident && f.get('template') === '1' ? 1 : 0;
		// Listor som barnen skapar delas med huset. Era egna är "Vi två" tills ni delar dem.
		const visibility = !resident || (!template && f.get('visibility') === 'huset') ? 'huset' : 'boende';
		const r = db.prepare('INSERT INTO lists (title, emoji, created_by, kind, template, visibility) VALUES (?, ?, ?, ?, ?, ?)').run(title, emoji, locals.user.id, kind, template, visibility);
		redirect(303, `/listor/${r.lastInsertRowid}`);
	}
};
