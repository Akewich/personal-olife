const cacheName = 'olife-mvp-01-shell-v3';
const shell = ['./', './index.html', './styles.css', './app.js', './storage.js', './build/model.js', './manifest.webmanifest'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll(shell)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(serve(event.request));
});

async function serve(request) {
  const cache = await caches.open(cacheName);
  const target = request.mode === 'navigate' ? new URL('./', self.registration.scope) : request;
  const cached = await cache.match(target);
  if (cached) return cached;

  const response = await fetch(request);
  const relativePath = request.url.slice(self.registration.scope.length);
  if (response.ok && (relativePath.startsWith('models/') || relativePath.startsWith('node_modules/'))) {
    await cache.put(request, response);
    return cache.match(request);
  }
  return response;
}
