import { error, json } from '@sveltejs/kit';
import { saveImage } from '$lib/server/images.js';

export async function POST({ request, locals }) {
	const f = await request.formData();
	const file = f.get('file');
	if (!(file instanceof File) || file.size === 0) error(400, 'Ingen fil');
	if (file.size > 40 * 1024 * 1024) error(413, 'Filen är för stor (max 40 MB)');
	try {
		return json(await saveImage(Buffer.from(await file.arrayBuffer()), locals.user.id));
	} catch {
		error(415, 'Kunde inte läsa bilden. Prova JPEG eller PNG.');
	}
}
