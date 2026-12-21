import { error } from '@sveltejs/kit';
import fs from 'node:fs';
import path from 'node:path';
import { db, UPLOAD_DIR } from '$lib/server/db.js';

// Husbilder är publika (visas på inbjudningar och ev. inloggningssidan). Inget annat serveras här.
export function GET({ params }) {
	const m = /^([a-f0-9]{24})(_t)?\.webp$/.exec(params.file);
	if (!m || !db.prepare('SELECT 1 FROM house_photos WHERE url = ?').get(`/media/${m[1]}.webp`)) error(404);
	return new Response(fs.readFileSync(path.join(UPLOAD_DIR, params.file)), {
		headers: { 'Content-Type': 'image/webp', 'Cache-Control': 'public, max-age=86400' }
	});
}
