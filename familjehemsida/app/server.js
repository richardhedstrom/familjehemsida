// Startpunkt i produktion.
// - Läser tilläggets inställningar från /data/options.json (Home Assistant).
// - Sätter x-forwarded-proto=http om det saknas, så att både Cloudflare Tunnel
//   (https) och direkt åtkomst i hemnätet (http) fungerar.
import fs from 'node:fs';
import http from 'node:http';

const OPTIONS = process.env.OPTIONS_FILE ?? '/data/options.json';
if (fs.existsSync(OPTIONS)) {
	const o = JSON.parse(fs.readFileSync(OPTIONS, 'utf8'));
	const map = { public_url: 'SITE_URL', google_client_id: 'GOOGLE_CLIENT_ID', google_client_secret: 'GOOGLE_CLIENT_SECRET', gmail_address: 'GMAIL_ADDRESS', gmail_app_password: 'GMAIL_APP_PASSWORD' };
	for (const [k, env] of Object.entries(map)) if (o[k]) process.env[env] = String(o[k]).trim();
	if (o.reset_admin_password) await resetAdmin(String(o.reset_admin_password));
}

/** Nödläge: sätter nytt lösenord på alla administratörer. Töm fältet i HA efteråt. */
async function resetAdmin(password) {
	const Database = (await import('better-sqlite3')).default;
	const crypto = await import('node:crypto');
	const db = new Database(OPTIONS.replace('options.json', 'familj.db'));
	// Bara en gång per lösenord: annars nollställs lösenordet (och alla inloggningar) vid varje omstart
	const fp = crypto.createHash('sha256').update('reset:' + password).digest('hex');
	try {
		if (db.prepare("SELECT value FROM settings WHERE key = 'reset_done'").get()?.value === fp) {
			db.close();
			return;
		}
	} catch {}
	const salt = crypto.randomBytes(16);
	const hash = `scrypt$${salt.toString('hex')}$${crypto.scryptSync(password, salt, 64).toString('hex')}`;
	try {
		const admins = db.prepare("SELECT id, username FROM users WHERE role = 'admin' OR is_admin = 1").all();
		for (const a of admins) {
			db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hash, a.id);
			db.prepare('DELETE FROM sessions WHERE user_id = ?').run(a.id);
		}
		db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('reset_done', ?)").run(fp);
		console.log(`!! Lösenordet återställt för: ${admins.map((a) => a.username).join(', ')}. Töm fältet reset_admin_password och starta om appen.`);
	} catch (e) {
		console.log('Kunde inte återställa lösenord:', e.message);
	} finally {
		db.close();
	}
}

const { handler } = await import('./build/handler.js');
const port = Number(process.env.PORT ?? 3000);
const server = http
	.createServer((req, res) => {
		if (!req.headers['x-forwarded-proto']) req.headers['x-forwarded-proto'] = 'http';
		handler(req, res, () => {
			res.statusCode = 404;
			res.end('Not found');
		});
	})
	.listen(port, '0.0.0.0', () => console.log(`Familjehemsidan lyssnar på port ${port}`));

// Avsluta snyggt när Home Assistant stoppar appen (annars dödas den efter 10 s).
for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => server.close(() => process.exit(0)) && setTimeout(() => process.exit(0), 3000).unref());
