import { error, json } from '@sveltejs/kit';
import { removeSubscription, saveSubscription } from '$lib/server/push.js';

export async function POST({ request, locals }) {
	const sub = await request.json();
	if (!sub?.endpoint?.startsWith('https://') || !sub.keys?.p256dh || !sub.keys?.auth) error(400);
	saveSubscription(locals.user.id, sub);
	return json({ ok: true });
}

export async function DELETE({ request }) {
	const { endpoint } = await request.json();
	if (endpoint) removeSubscription(endpoint);
	return json({ ok: true });
}
