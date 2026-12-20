import { fail, redirect } from '@sveltejs/kit';
import { db } from '$lib/server/db.js';
import { md } from '$lib/server/markdown.js';
import { int, str } from '$lib/server/util.js';

export function load() {
	const notes = db
		.prepare(
			`SELECT n.*, u.name AS author_name FROM notes n LEFT JOIN users u ON u.id = n.author_id
			 ORDER BY n.pinned DESC, n.updated_at DESC`
		)
		.all()
		.map((n) => ({ ...n, html: md(n.body) }));
	const links = db.prepare('SELECT * FROM links ORDER BY category, title').all();
	const categories = [...new Set(links.map((l) => l.category))];
	return { notes, links, categories };
}

export const actions = {
	addLink: async ({ request, locals }) => {
		const f = await request.formData();
		let url = str(f, 'url', { required: true, max: 2000 });
		if (!url) return fail(400, { linkError: 'Ange en adress' });
		if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
		try {
			new URL(url);
		} catch {
			return fail(400, { linkError: 'Ogiltig adress' });
		}
		const title = str(f, 'title', { max: 200 }) || new URL(url).hostname.replace(/^www\./, '');
		const category = str(f, 'category', { max: 60 }) || 'Övrigt';
		db.prepare('INSERT INTO links (title, url, category, description, added_by) VALUES (?, ?, ?, ?, ?)').run(
			title, url, category, str(f, 'description', { max: 300 }) || null, locals.user.id
		);
	},
	removeLink: async ({ request }) => {
		const f = await request.formData();
		db.prepare('DELETE FROM links WHERE id = ?').run(int(f.get('id')));
	},
	pin: async ({ request }) => {
		const f = await request.formData();
		db.prepare('UPDATE notes SET pinned = NOT pinned WHERE id = ?').run(int(f.get('id')));
	},
	newNote: async ({ locals }) => {
		const r = db.prepare("INSERT INTO notes (title, author_id) VALUES ('', ?)").run(locals.user.id);
		redirect(303, `/praktiskt/anteckning/${r.lastInsertRowid}?ny=1`);
	}
};
