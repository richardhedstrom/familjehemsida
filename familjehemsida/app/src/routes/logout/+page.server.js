import { redirect } from '@sveltejs/kit';
import { deleteSession, SESSION_COOKIE } from '$lib/server/auth.js';

export const actions = {
	default: ({ cookies }) => {
		const sid = cookies.get(SESSION_COOKIE);
		if (sid) deleteSession(sid);
		cookies.delete(SESSION_COOKIE, { path: '/' });
		redirect(303, '/login');
	}
};
