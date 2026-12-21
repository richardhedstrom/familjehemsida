import { error } from '@sveltejs/kit';
import { entities, haFetch } from '$lib/server/ha.js';

// Kamerabild via HA. ?live=1 ger MJPEG-ström. Bara boende (styrs i hooks).
export async function GET({ params, url }) {
	const e = await entities();
	if (!e.cameras.some((c) => c.entity_id === params.entity)) error(404);
	const live = url.searchParams.has('live');
	const res = await haFetch(`/${live ? 'camera_proxy_stream' : 'camera_proxy'}/${params.entity}`, {
		signal: live ? AbortSignal.timeout(5 * 60000) : AbortSignal.timeout(15000)
	});
	return new Response(res.body, {
		headers: { 'Content-Type': res.headers.get('content-type') ?? 'image/jpeg', 'Cache-Control': 'no-store' }
	});
}
