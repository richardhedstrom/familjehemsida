import { fail } from '@sveltejs/kit';
import { str } from './util.js';

const date = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v ?? '') ? v : null);
const media = (v) => (/^\/media\/[a-f0-9]{24}\.webp$/.test(v ?? '') ? v : null);

export function parseStory(f) {
	const title = str(f, 'title', { required: true, max: 200 });
	if (!title) return { err: fail(400, { error: 'Berättelsen behöver en rubrik' }) };
	return {
		title,
		place: str(f, 'place', { max: 200 }) || null,
		trip_date: date(f.get('trip_date')),
		body: str(f, 'body', { max: 200000 }),
		cover: media(f.get('cover'))
	};
}
