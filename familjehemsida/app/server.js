// Startpunkt i produktion.
// - Läser tilläggets inställningar från /data/options.json (Home Assistant).
// - Sätter x-forwarded-proto=http om det saknas, så att både Cloudflare Tunnel
//   (https) och direkt åtkomst i hemnätet (http) fungerar.
import fs from 'node:fs';
import http from 'node:http';

const OPTIONS = '/data/options.json';
if (fs.existsSync(OPTIONS)) {
	const o = JSON.parse(fs.readFileSync(OPTIONS, 'utf8'));
	const map = { public_url: 'PUBLIC_URL', google_client_id: 'GOOGLE_CLIENT_ID', google_client_secret: 'GOOGLE_CLIENT_SECRET' };
	for (const [k, env] of Object.entries(map)) if (o[k]) process.env[env] = String(o[k]).trim();
}

const { handler } = await import('./build/handler.js');
const port = Number(process.env.PORT ?? 3000);
http
	.createServer((req, res) => {
		if (!req.headers['x-forwarded-proto']) req.headers['x-forwarded-proto'] = 'http';
		handler(req, res, () => {
			res.statusCode = 404;
			res.end('Not found');
		});
	})
	.listen(port, '0.0.0.0', () => console.log(`Familjehemsidan lyssnar på port ${port}`));
