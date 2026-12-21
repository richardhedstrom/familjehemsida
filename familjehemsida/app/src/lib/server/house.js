import { db, getSetting } from './db.js';

export const housePhotos = () => db.prepare('SELECT id, url, caption FROM house_photos ORDER BY sort, id').all();

/** Ett husfoto, växlar per dag. */
export function housePhoto() {
	const all = housePhotos();
	if (!all.length) return null;
	return all[Math.floor(Date.now() / 86400000) % all.length].url;
}

/** Publik URL (utan inloggning) till dagens husfoto. */
export const publicHousePhoto = () => housePhoto()?.replace('/media/', '/hus/') ?? null;

export const loginPhotoEnabled = () => getSetting('login_photo', '0') === '1';
