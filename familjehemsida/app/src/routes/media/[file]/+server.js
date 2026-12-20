import { error } from '@sveltejs/kit';
import fs from 'node:fs';
import path from 'node:path';
import { UPLOAD_DIR } from '$lib/server/db.js';

export function GET({ params }) {
	if (!/^[a-f0-9]{24}(_t)?\.webp$/.test(params.file)) error(404);
	const p = path.join(UPLOAD_DIR, params.file);
	if (!fs.existsSync(p)) error(404);
	return new Response(fs.readFileSync(p), {
		headers: { 'Content-Type': 'image/webp', 'Cache-Control': 'private, max-age=31536000, immutable' }
	});
}
