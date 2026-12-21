const key = 'sprechfaden-1-' + self.registration.scope;
const assets = [
  './',
  'index.html',
  'icon.svg',
  'style.css',
  'app.js',
  'core.js',
  'sound.js',
  'vendor/fflate.js',
  'vendor/vosk.js',
  'THIRD_PARTY.md',
  'vendor/NOTICE.txt',
  'vendor/Apache-2.0.txt',
  'vendor/fflate-LICENSE.txt',
];
self.addEventListener('install', (e) =>
  e.waitUntil(
    caches
      .open(key)
      .then((c) => c.addAll(assets))
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (
    e.request.method === 'GET' &&
    assets.some((path) => new URL(path, self.registration.scope).href === e.request.url)
  )
    e.respondWith(caches.open(key).then(async (c) => (await c.match(e.request)) || fetch(e.request)));
});
