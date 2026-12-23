// Håller öppna sidor aktuella utan att störa: hämtar nytt när appen blir synlig
// igen och med jämna mellanrum, och laddar om tyst när en ny version finns.
// Inget görs medan någon skriver, laddar upp eller tittar på film.
import { invalidateAll, beforeNavigate } from '$app/navigation';
import { updated } from '$app/state';

let uploads = 0;
export const uploadStarted = () => uploads++;
export const uploadDone = () => (uploads = Math.max(0, uploads - 1));

// Sidor där innehållet är något man redigerar: hämta aldrig om automatiskt.
const EDIT_PATHS = [/\/ny\b/, /\/redigera\b/, /^\/familj/, /^\/setup/, /^\/login/, /^\/praktiskt\/anteckning/];
// Sidor som hämtar om på intervall (Hemma har en egen, tätare).
const POLL_PATHS = [/^\/$/, /^\/berattelser/, /^\/listor/, /^\/kalender/, /^\/resor/];
const POLL_MS = 60000;
const RESUME_MS = 15000; // hämta om vid återkomst om appen varit borta minst så här länge

export function isBusy() {
	if (uploads > 0) return true;
	const a = document.activeElement;
	if (a && (a.isContentEditable || a.tagName === 'SELECT')) return true; // tomma fält med fokus går bra, ifyllda fångas nedan
	for (const el of document.querySelectorAll('textarea, input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=submit]):not([type=button])')) {
		if (el.type === 'file' ? el.files?.length : el.value?.trim()) return true;
	}
	for (const v of document.querySelectorAll('video')) if (!v.paused && !v.ended) return true;
	if (document.querySelector('dialog[open], [data-keep-open]')) return true;
	return false;
}

export function setupAutoRefresh(getPath) {
	let hiddenAt = 0;
	let refreshing = false;

	const editing = () => EDIT_PATHS.some((r) => r.test(getPath()));

	async function refresh() {
		if (refreshing || document.visibilityState !== 'visible' || editing() || isBusy()) return;
		if (updated.current) return location.reload();
		refreshing = true;
		try {
			await invalidateAll();
		} finally {
			refreshing = false;
		}
	}

	const onVis = () => {
		if (document.visibilityState === 'hidden') hiddenAt = Date.now();
		else if (hiddenAt && Date.now() - hiddenAt > RESUME_MS) refresh();
	};
	document.addEventListener('visibilitychange', onVis);
	window.addEventListener('pageshow', (e) => e.persisted && refresh());
	const timer = setInterval(() => POLL_PATHS.some((r) => r.test(getPath())) && refresh(), POLL_MS);

	// Ny version ute: gör nästa sidbyte till en riktig sidladdning.
	beforeNavigate(({ willUnload, to }) => {
		if (updated.current && !willUnload && to?.url) location.href = to.url.href;
	});

	return () => {
		document.removeEventListener('visibilitychange', onVis);
		clearInterval(timer);
	};
}
