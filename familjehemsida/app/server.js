// Startpunkt i produktion. Sätter x-forwarded-proto=http om det saknas, så att
// både Cloudflare Tunnel (https) och direkt åtkomst i hemnätet (http) fungerar.
import http from 'node:http';
import { handler } from './build/handler.js';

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
