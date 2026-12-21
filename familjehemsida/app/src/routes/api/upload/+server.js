import { error, json } from '@sveltejs/kit';
import { saveImage, saveVideo, VIDEO_TYPES } from '$lib/server/images.js';
import { int } from '$lib/server/util.js';

const MAX_VIDEO = 100 * 1024 * 1024; // Cloudflare (gratis) släpper inte igenom mer per anrop

export async function POST({ request, locals }) {
	const f = await request.formData();
	const file = f.get('file');
	if (!(file instanceof File) || file.size === 0) error(400, 'Ingen fil');
	if (file.type.startsWith('video/') || /\.(mov|mp4|webm)$/i.test(file.name)) {
		if (!VIDEO_TYPES[file.type] && !/\.(mov|mp4)$/i.test(file.name)) error(415, 'Filmformatet stöds inte. Använd MP4 eller MOV.');
		if (file.size > MAX_VIDEO) error(413, 'Filmen är för stor (max 100 MB, ungefär 1–2 minuter). Korta den i telefonen först.');
		const poster = f.get('poster');
		return json(await saveVideo(file, poster instanceof File && poster.size ? poster : null, int(f.get('width')), int(f.get('height')), locals.user.id));
	}
	if (file.size > 40 * 1024 * 1024) error(413, 'Filen är för stor (max 40 MB)');
	try {
		return json(await saveImage(Buffer.from(await file.arrayBuffer()), locals.user.id));
	} catch {
		error(415, 'Kunde inte läsa bilden. Prova JPEG eller PNG.');
	}
}
