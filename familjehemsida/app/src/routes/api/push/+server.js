import { json } from '@sveltejs/kit';
import { vapidPublicKey } from '$lib/server/push.js';

export function GET() {
	return json({ key: vapidPublicKey() });
}
