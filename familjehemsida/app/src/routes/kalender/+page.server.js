import { events } from '$lib/server/calendar.js';
import { db } from '$lib/server/db.js';
import { trips } from '$lib/server/trips.js';

export async function load({ url }) {
	const days = Math.min(90, Number(url.searchParams.get('dagar')) || 30);
	const from = new Date();
	from.setHours(0, 0, 0, 0);
	const to = new Date(from.getTime() + days * 86400000);
	const r = await events(from, to);
	const connected = db.prepare("SELECT name, color, avatar_url, EXISTS (SELECT 1 FROM calendars c WHERE c.user_id = users.id) AS on_ FROM users WHERE role != 'gast' AND status = 'active'").all();
	return { ...r, days, connected, trips: await trips().catch(() => []) };
}
