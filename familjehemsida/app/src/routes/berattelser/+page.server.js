import { db } from '$lib/server/db.js';

export function load() {
	const stories = db
		.prepare(
			`SELECT s.id, s.title, s.place, s.trip_date, s.cover, s.created_at, substr(s.body, 1, 400) AS excerpt,
			        u.name AS author_name, u.color AS author_color
			 FROM stories s LEFT JOIN users u ON u.id = s.author_id
			 ORDER BY COALESCE(s.trip_date, date(s.created_at, 'unixepoch')) DESC, s.created_at DESC`
		)
		.all();
	return { stories };
}
