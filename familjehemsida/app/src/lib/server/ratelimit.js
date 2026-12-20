const hits = new Map();
const WINDOW = 15 * 60 * 1000;
const MAX = 10;

export function clientIp(event) {
	return event.request.headers.get('cf-connecting-ip') ?? event.getClientAddress();
}
export function isBlocked(ip) {
	const h = hits.get(ip);
	if (!h || Date.now() - h.first > WINDOW) return false;
	return h.n >= MAX;
}
export function registerFail(ip) {
	const h = hits.get(ip);
	if (!h || Date.now() - h.first > WINDOW) hits.set(ip, { n: 1, first: Date.now() });
	else h.n++;
}
export function clearFails(ip) {
	hits.delete(ip);
}
