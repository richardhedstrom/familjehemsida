import { trips } from '$lib/server/trips.js';
import { isResident } from '$lib/roles.js';
import { albums, pickAlbum } from '$lib/server/albums.js';
import { tripAlbums, status } from '$lib/server/triplive.js';

/** Föreslår platsen från en pågående resa (bara för boende, resplanen är deras). */
export async function load({ locals, url }) {
	let place = '';
	if (isResident(locals.user)) {
		const t = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Stockholm' });
		const now = (await trips().catch(() => [])).find((x) => x.start && x.start <= t && (!x.end || x.end >= t));
		place = now?.place ?? '';
	}
	// Under en resa hamnar dagens bild i resan, annars i vardagens Bilder
	const ongoing = tripAlbums(locals.user).find((a) => a.visibility !== 'boende' && status(a.trip).phase === 'pagar');
	const albumId = pickAlbum(locals.user, url.searchParams.get('album') ?? ongoing?.id);
	return { place, albums: albums(locals.user), albumId };
}
