import { fail } from '@sveltejs/kit';
import { db } from './db.js';
import { str } from './util.js';

const date = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v ?? '') ? v : null);
const MEDIA = /^\/media\/[a-f0-9]{24}\.webp$/;

export function parseStory(f) {
	const images = f.getAll('images').map(String).filter((u) => MEDIA.test(u)).slice(0, 30);
	const body = str(f, 'body', { max: 200000 });
	let title = str(f, 'title', { max: 200 });
	if (!title) title = body.split('\n')[0].replace(/[#*_>!\[\]()]/g, '').trim().slice(0, 80);
	if (!title && !images.length) return { err: fail(400, { error: 'Lägg till bilder eller skriv något' }) };
	return {
		title: title || 'Bilder',
		place: str(f, 'place', { max: 200 }) || null,
		trip_date: date(f.get('trip_date')),
		body,
		images,
		cover: images[0] ?? (body.match(/\/media\/[a-f0-9]{24}\.webp/)?.[0] || null)
	};
}

export function saveImages(storyId, images) {
	db.prepare('DELETE FROM story_images WHERE story_id = ?').run(storyId);
	const ins = db.prepare(
		`INSERT INTO story_images (story_id, url, width, height, sort)
		 SELECT ?, ?, width, height, ? FROM images WHERE file = ? UNION ALL SELECT ?, ?, NULL, NULL, ? WHERE NOT EXISTS (SELECT 1 FROM images WHERE file = ?)`
	);
	images.forEach((url, i) => {
		const file = url.replace('/media/', '');
		ins.run(storyId, url, i, file, storyId, url, i, file);
	});
}

export const canEdit = (story, user) => story && (story.author_id === user.id || user.isAdmin);
