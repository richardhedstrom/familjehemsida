// "Följ resan": varje kväll kl 20 ett mejl till följarna med det som lagts upp i albumet sedan förra mejlet.
import { db, getSetting, setSetting } from './db.js';
import { levels } from './albums.js';
import { mailDigest } from './mail.js';

const stockholm = () => {
	const d = new Date();
	return { day: d.toLocaleDateString('sv-SE', { timeZone: 'Europe/Stockholm' }), hour: Number(d.toLocaleString('sv-SE', { timeZone: 'Europe/Stockholm', hour: '2-digit', hourCycle: 'h23' })) };
};

export async function runDigest() {
	const follows = db
		.prepare(
			`SELECT f.album_id, f.last_mailed_at, u.id, u.name, u.email, u.role, a.title, a.emoji, a.visibility
			 FROM album_follows f JOIN users u ON u.id = f.user_id JOIN albums a ON a.id = f.album_id WHERE u.status = 'active'`
		)
		.all();
	let sent = 0;
	for (const f of follows) {
		if (!levels(f).includes(f.visibility)) continue;
		const posts = db.prepare('SELECT id, title, cover FROM stories WHERE album_id = ? AND created_at > ? AND author_id IS NOT ? ORDER BY id').all(f.album_id, f.last_mailed_at, f.id);
		if (!posts.length) continue;
		try {
			if (await mailDigest(f, { id: f.album_id, title: f.title, emoji: f.emoji }, posts)) sent++;
			db.prepare('UPDATE album_follows SET last_mailed_at = unixepoch() WHERE album_id = ? AND user_id = ?').run(f.album_id, f.id);
		} catch (e) {
			console.log('Resemejl misslyckades:', e.message);
		}
	}
	return sent;
}

export function startDigest() {
	const tick = () => {
		const { day, hour } = stockholm();
		if (hour >= Number(process.env.DIGEST_HOUR ?? 20) && getSetting('digest_day') !== day) {
			setSetting('digest_day', day);
			runDigest().catch((e) => console.log('Resemejl:', e.message));
		}
	};
	setTimeout(tick, process.env.DIGEST_HOUR ? 5000 : 60000);
	setInterval(tick, 10 * 60000);
}
