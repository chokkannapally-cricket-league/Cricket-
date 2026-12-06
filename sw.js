/* Village Cricket Score - lets the app open without internet.
   Put this file in the same folder as the app file on GitHub. */
const CACHE = 'vcs-cache-v1';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* Network first, so a new version of the app shows up as soon as there is internet.
   When there is no internet (or it is very slow), the saved copy is used. */
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== self.location.origin) return;   // Firebase and other sites are never touched
  const net = fetch(r);
  const withTimeout = r.mode === 'navigate'
    ? Promise.race([net, new Promise((_, rej) => setTimeout(() => rej(new Error('slow')), 4000))])
    : net;
  e.respondWith(
    withTimeout.then(res => {
      if (res && res.status === 200) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(r, copy)); }
      return res;
    }).catch(() =>
      caches.match(r).then(m => m || caches.match(r, { ignoreSearch: true })).then(m => m || net)
    )
  );
});
