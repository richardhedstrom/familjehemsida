/// <reference types="@sveltejs/kit" />
import { build, files, version } from '$service-worker';

// Cachar bara appens statiska filer (JS/CSS/ikoner). Data hämtas alltid färskt.
const CACHE = `familj-${version}`;
const ASSETS = [...build, ...files];

self.addEventListener('install', (e) => {
	e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
	e.waitUntil(
		caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
	);
});

self.addEventListener('fetch', (e) => {
	if (e.request.method !== 'GET') return;
	const url = new URL(e.request.url);
	if (url.origin !== location.origin) return;
	if (ASSETS.includes(url.pathname)) {
		e.respondWith(caches.match(url.pathname).then((r) => r ?? fetch(e.request)));
	}
});

// Push-notiser
self.addEventListener('push', (e) => {
	let d = {};
	try {
		d = e.data?.json() ?? {};
	} catch {
		d = { title: e.data?.text() };
	}
	e.waitUntil(
		self.registration.showNotification(d.title ?? 'Gundla mosse', {
			body: d.body,
			icon: '/ikon-hus-192.png',
			badge: '/ikon-hus-192.png',
			image: d.image,
			data: { url: d.url ?? '/' },
			tag: d.url
		})
	);
});

self.addEventListener('notificationclick', (e) => {
	e.notification.close();
	const url = new URL(e.notification.data?.url ?? '/', self.location.origin).href;
	e.waitUntil(
		self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
			for (const c of list) if ('focus' in c) return c.navigate(url).then((w) => w?.focus());
			return self.clients.openWindow(url);
		})
	);
});
