import sharp from 'sharp';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { db, UPLOAD_DIR } from './db.js';

export const VIDEO_TYPES = { 'video/mp4': 'mp4', 'video/quicktime': 'mov', 'video/webm': 'webm' };

/** Sparar filmen som den är (ingen omkodning – Pi:n är för långsam för det) och ev. förhandsbild från webbläsaren. */
export async function saveVideo(file, poster, width, height, userId) {
	const ext = VIDEO_TYPES[file.type] ?? (/\.mov$/i.test(file.name) ? 'mov' : 'mp4');
	const name = crypto.randomBytes(12).toString('hex');
	await pipeline(Readable.fromWeb(file.stream()), fs.createWriteStream(path.join(UPLOAD_DIR, `${name}.${ext}`)));
	let posterUrl = null;
	if (poster) {
		try {
			const p = await saveImage(Buffer.from(await poster.arrayBuffer()), userId);
			posterUrl = p.url;
			width ||= p.width;
			height ||= p.height;
		} catch {}
	}
	db.prepare('INSERT INTO images (file, width, height, uploaded_by, poster) VALUES (?, ?, ?, ?, ?)').run(`${name}.${ext}`, width || null, height || null, userId, posterUrl);
	return { url: `/media/${name}.${ext}`, poster: posterUrl, width, height, video: true };
}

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
