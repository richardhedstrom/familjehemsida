import { error } from '@sveltejs/kit';
import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { UPLOAD_DIR } from '$lib/server/db.js';
import { canSeeMedia } from '$lib/server/albums.js';

const TYPES = { webp: 'image/webp', mp4: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm' };
const CACHE = 'private, max-age=31536000, immutable';

export function GET({ params, request, locals }) {
	const m = /^[a-f0-9]{24}(?:_t)?\.(webp|mp4|mov|webm)$/.exec(params.file);
	if (!m) error(404);
	if (!canSeeMedia(locals.user, params.file)) error(404);
	const p = path.join(UPLOAD_DIR, params.file);
	if (!fs.existsSync(p)) error(404);
	const type = TYPES[m[1]];
	if (m[1] === 'webp') return new Response(fs.readFileSync(p), { headers: { 'Content-Type': type, 'Cache-Control': CACHE } });

	// Film: strömma med stöd för Range, så att man kan spola och Safari kan spela upp
	const size = fs.statSync(p).size;
	const range = /bytes=(\d*)-(\d*)/.exec(request.headers.get('range') ?? '');
	if (!range) {
		return new Response(Readable.toWeb(fs.createReadStream(p)), {
			headers: { 'Content-Type': type, 'Content-Length': String(size), 'Accept-Ranges': 'bytes', 'Cache-Control': CACHE }
		});
	}
	let start = range[1] ? Number(range[1]) : size - Number(range[2]);
	let end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
	if (!range[1]) end = size - 1;
	if (start >= size || start > end) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
	return new Response(Readable.toWeb(fs.createReadStream(p, { start, end })), {
		status: 206,
		headers: {
			'Content-Type': type,
			'Content-Length': String(end - start + 1),
			'Content-Range': `bytes ${start}-${end}/${size}`,
			'Accept-Ranges': 'bytes',
			'Cache-Control': CACHE
		}
	});
}
