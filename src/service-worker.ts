/// <reference lib="webworker" />

import { build, files, prerendered, version } from '$service-worker';

const worker = self as unknown as ServiceWorkerGlobalScope;
const prefix = `opess:${worker.registration.scope}:`;
const cacheName = prefix + version;
const paths = new Set([...prerendered, ...build, ...files]);

worker.addEventListener('install', (event) => {
	// Revalidate unversioned HTML and icons along with each new build.
	const requests = Array.from(paths, (path) => new Request(path, { cache: 'reload' }));
	event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll(requests)));
});

// Let open practice sessions finish before replacing their cached build.
worker.addEventListener('activate', (event) => {
	event.waitUntil(clearOldBuilds());
});

async function clearOldBuilds() {
	const names = await caches.keys();

	await Promise.all(
		names
			.filter((name) => name.startsWith(prefix) && name !== cacheName)
			.map((name) => caches.delete(name))
	);
}

worker.addEventListener('fetch', (event) => {
	const { request } = event;
	const url = new URL(request.url);
	if (
		request.method !== 'GET' ||
		url.origin !== worker.location.origin ||
		!paths.has(url.pathname)
	) {
		return;
	}

	event.respondWith(
		caches.match(url.pathname, { cacheName }).then((response) => response ?? fetch(request))
	);
});
