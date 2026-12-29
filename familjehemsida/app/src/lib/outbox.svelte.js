// Utkorg i telefonen: inlägg som inte kom fram sparas här (IndexedDB) och skickas när nätet finns.
// Bilderna ligger kvar i telefonen tills de är uppladdade, även om appen stängs.
import { invalidateAll } from '$app/navigation';
import { uploadFile, UploadRejected } from './upload.js';

export const outbox = $state({ pending: 0, files: 0, done: 0, busy: false, error: '' });

function db() {
	return new Promise((resolve, reject) => {
		const r = indexedDB.open('gundla', 1);
		r.onupgradeneeded = () => r.result.createObjectStore('outbox', { keyPath: 'id' });
		r.onsuccess = () => resolve(r.result);
		r.onerror = () => reject(r.error);
	});
}
async function tx(mode, fn) {
	const d = await db();
	return new Promise((resolve, reject) => {
		const t = d.transaction('outbox', mode);
		const out = fn(t.objectStore('outbox'));
		t.oncomplete = () => resolve(out?.result ?? out);
		t.onerror = () => reject(t.error);
	});
}
const all = () => tx('readonly', (s) => s.getAll());
const put = (e) => tx('readwrite', (s) => s.put(e));
const del = (id) => tx('readwrite', (s) => s.delete(id));

async function refresh() {
	const list = await all().catch(() => []);
	outbox.pending = list.length;
	outbox.files = list.reduce((n, e) => n + e.items.filter((i) => !i.url).length, 0);
}

/** Lägger ett inlägg i utkorgen. items: [{ url } | { blob, name, type }] */
export async function enqueue(fields, items) {
	const id = crypto.randomUUID();
	await put({ id, createdAt: Date.now(), fields, items: items.map((i) => (i.url ? { url: i.url } : { blob: i.blob, name: i.name, type: i.type })) });
	await refresh();
	return id;
}

let running = null;
/** Skickar det som ligger i utkorgen. Ger { [id]: storyId } för det som kom fram. */
export function processOutbox() {
	running ??= run().finally(() => (running = null));
	return running;
}
async function run() {
	const sent = {};
	const list = await all().catch(() => []);
	if (!list.length) return sent;
	outbox.busy = true;
	outbox.error = '';
	try {
		for (const e of list) {
			for (const it of e.items) {
				if (it.url) continue;
				try {
					const file = new File([it.blob], it.name || 'fil', { type: it.type || it.blob.type });
					const r = await uploadFile(file, { tries: 3 });
					it.url = r.url;
					delete it.blob;
					outbox.done++;
					await put(e);
				} catch (err) {
					if (err instanceof UploadRejected) {
						it.skip = err.message; // permanent fel: hoppa över just den filen
						delete it.blob;
						outbox.error = err.message;
						await put(e);
						continue;
					}
					return sent; // inget nät: försök igen senare
				}
			}
			let res;
			try {
				res = await fetch('/api/story', {
					method: 'POST',
					headers: { 'content-type': 'application/json' },
					body: JSON.stringify({ ...e.fields, images: e.items.filter((i) => i.url).map((i) => i.url), client_id: e.id })
				});
			} catch {
				return sent;
			}
			if (res.ok) {
				sent[e.id] = (await res.json()).id;
				await del(e.id);
			} else if (res.status >= 400 && res.status < 500) {
				outbox.error = (await res.json().catch(() => ({}))).message ?? 'Inlägget kunde inte sparas';
				await del(e.id);
			} else return sent;
		}
		return sent;
	} finally {
		outbox.busy = false;
		outbox.done = 0;
		await refresh();
		if (Object.keys(sent).length) invalidateAll();
	}
}

/** Startas en gång i layouten: försöker vid start, när nätet kommer tillbaka, när appen tas fram och var 30:e sekund. */
export function startOutbox() {
	if (typeof indexedDB === 'undefined') return () => {};
	refresh().then(() => outbox.pending && processOutbox());
	const go = () => outbox.pending && navigator.onLine && processOutbox();
	const vis = () => document.visibilityState === 'visible' && go();
	addEventListener('online', go);
	document.addEventListener('visibilitychange', vis);
	const t = setInterval(go, 30000);
	return () => {
		removeEventListener('online', go);
		document.removeEventListener('visibilitychange', vis);
		clearInterval(t);
	};
}
