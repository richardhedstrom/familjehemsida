// Uppladdning från mobilen som tål dåligt nät: krymper stora bilder först och försöker igen vid nätfel.
export const MAX_VIDEO = 100 * 1024 * 1024;
export const isVideoFile = (f) => f.type?.startsWith('video/') || /\.(mov|mp4|webm)$/i.test(f.name ?? '');

/** Permanent fel (fel format, för stor): ingen idé att försöka igen. */
export class UploadRejected extends Error {}

/** Tar en bildruta ur filmen i webbläsaren (slipper omkodning på Pi:n). Ger null om webbläsaren inte kan läsa formatet. */
export function grabPoster(file) {
	return new Promise((resolve) => {
		const v = document.createElement('video');
		const url = URL.createObjectURL(file);
		const done = (r) => {
			URL.revokeObjectURL(url);
			resolve(r);
		};
		const timer = setTimeout(() => done(null), 8000);
		v.muted = true;
		v.playsInline = true;
		v.preload = 'auto';
		v.onloadedmetadata = () => (v.currentTime = Math.min(0.5, (v.duration || 1) / 2));
		v.onseeked = () => {
			const c = document.createElement('canvas');
			c.width = v.videoWidth;
			c.height = v.videoHeight;
			c.getContext('2d').drawImage(v, 0, 0);
			c.toBlob((b) => {
				clearTimeout(timer);
				done(b ? { blob: b, width: v.videoWidth, height: v.videoHeight } : null);
			}, 'image/jpeg', 0.85);
		};
		v.onerror = () => {
			clearTimeout(timer);
			done(null);
		};
		v.src = url;
	});
}

/** Krymper stora bilder i telefonen (servern sparar ändå max 2000 px). Spar mycket tid på svagt nät. */
export async function shrink(file) {
	if (!file.type?.startsWith('image/') || file.type === 'image/gif' || file.size < 1.2 * 1024 * 1024) return file;
	try {
		const bmp = await createImageBitmap(file);
		const k = Math.min(1, 2400 / Math.max(bmp.width, bmp.height));
		const c = document.createElement('canvas');
		c.width = Math.round(bmp.width * k);
		c.height = Math.round(bmp.height * k);
		c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
		bmp.close?.();
		const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.86));
		return blob && blob.size < file.size ? new File([blob], (file.name || 'bild').replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) : file;
	} catch {
		return file;
	}
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const online = () => (navigator.onLine ? Promise.resolve() : new Promise((r) => addEventListener('online', r, { once: true })));

/**
 * Laddar upp en fil. Försöker igen vid nätfel eller serverfel (upp till `tries` gånger).
 * Ger { url, poster }. Kastar UploadRejected vid permanent fel, annars Error('offline') när försöken tar slut.
 */
export async function uploadFile(file, { tries = 3 } = {}) {
	const video = isVideoFile(file);
	if (video && file.size > MAX_VIDEO) throw new UploadRejected(`${file.name || 'Filmen'}: för stor (max 100 MB, ungefär 1–2 minuter). Korta filmen i telefonen först.`);
	const fd = new FormData();
	if (video) {
		fd.append('file', file, file.name || 'film.mp4');
		const p = await grabPoster(file);
		if (p) {
			fd.append('poster', p.blob, 'poster.jpg');
			fd.append('width', p.width);
			fd.append('height', p.height);
		}
	} else {
		const f = await shrink(file);
		fd.append('file', f, f.name || 'bild.jpg');
	}
	for (let i = 0; i < tries; i++) {
		if (i) await sleep(Math.min(30000, 2000 * 2 ** (i - 1)));
		if (!navigator.onLine) {
			if (tries <= 3) break;
			await online();
		}
		let res;
		try {
			// Svagt nät kan hänga utan att felet syns: ge upp efter rimlig tid (minst 50 kB/s) och försök igen
			const size = [...fd.values()].reduce((n, v) => n + (v.size ?? 0), 0);
			res = await fetch('/api/upload', { method: 'POST', body: fd, signal: AbortSignal.timeout(60000 + size / 50) });
		} catch {
			continue; // nätfel
		}
		if (res.ok) return res.json();
		if (res.status >= 400 && res.status < 500 && ![408, 429].includes(res.status))
			throw new UploadRejected((await res.json().catch(() => ({}))).message ?? 'Uppladdningen misslyckades');
	}
	throw new Error('offline');
}
