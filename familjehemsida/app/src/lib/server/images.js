import sharp from 'sharp';
import crypto from 'node:crypto';
import path from 'node:path';
import { db, UPLOAD_DIR } from './db.js';

const MAX = 2000;
const THUMB = 640;

/** Skalar ner, roterar enligt EXIF, tar bort metadata och sparar som WebP (stor + tumnagel). */
export async function saveImage(buffer, userId) {
	const name = crypto.randomBytes(12).toString('hex');
	const base = sharp(buffer, { failOn: 'error' }).rotate();
	const info = await base
		.clone()
		.resize({ width: MAX, height: MAX, fit: 'inside', withoutEnlargement: true })
		.webp({ quality: 80 })
		.toFile(path.join(UPLOAD_DIR, `${name}.webp`));
	await base
		.clone()
		.resize({ width: THUMB, height: THUMB, fit: 'inside', withoutEnlargement: true })
		.webp({ quality: 72 })
		.toFile(path.join(UPLOAD_DIR, `${name}_t.webp`));
	db.prepare('INSERT INTO images (file, width, height, uploaded_by) VALUES (?, ?, ?, ?)').run(
		`${name}.webp`,
		info.width,
		info.height,
		userId
	);
	return { url: `/media/${name}.webp`, thumb: `/media/${name}_t.webp`, width: info.width, height: info.height };
}
