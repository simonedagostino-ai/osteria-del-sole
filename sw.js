/* =========================================================
   OSTERIA DEL SOLE — service worker
   - HTML: network first, fallback alla copia in cache / offline.html
   - contenuti (/assets/data/content.json): network first, mai una versione vecchia
   - asset statici: stale-while-revalidate
   - immagini locali (/images/): stale-while-revalidate
  - immagini esterne: cache-first in una cache dedicata
   - dati e sessioni di servizi esterni: mai in cache
   - aggiornamento: il nuovo worker attende, la pagina mostra un avviso
     discreto e invia SKIP_WAITING solo su conferma dell'utente
   ========================================================= */

/* Il build sostituisce 'dev' con l'impronta dei file: ogni pubblicazione
 * cambia sw.js, quindi il browser installa il nuovo worker e aggiorna la
 * shell. La cache delle fotografie resta stabile tra una versione e l'altra. */
const BUILD = '20261229d';
const VERSION = 'osteria-v1-' + BUILD;
const SHELL_CACHE = VERSION + '-shell';
const MEDIA_CACHE = 'osteria-media-v1';
const MEDIA_LIMIT = 160;
const NETWORK_TIMEOUT = 4000;

const SHELL_ASSETS = [
  '/',
  '/index.html',
  '/offline.html',
  '/manifest.webmanifest',
  '/assets/css/site.css',
  '/assets/js/app.js',
  '/assets/js/content.js',
  '/assets/js/email.js',
  '/assets/js/drink-model.js',
  '/assets/js/pwa.js',
  '/assets/js/chatbot-config.js',
  '/assets/js/chatbot.js',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-512.png',
  '/icons/apple-touch-icon.png'
];

/*
 * Alcuni hosting servono gli asset con "Cache-Control: no-store": la Cache API
 * rifiuterebbe di salvarli e la shell non sarebbe più disponibile offline.
 * Qui l'header viene normalizzato prima di scrivere la copia della shell.
 * Le pagine HTML restano comunque network-first, quindi non si serve mai
 * una versione vecchia quando la rete risponde.
 */
async function storeShellAsset(cache, url) {
  const response = await fetch(new Request(url, { cache: 'reload' }));
  if (!response || !response.ok) { return; }
  const cc = (response.headers.get('cache-control') || '').toLowerCase();
  if (!cc.includes('no-store')) {
    await cache.put(new Request(url), response.clone());
    return;
  }
  const headers = new Headers(response.headers);
  headers.set('cache-control', 'max-age=0');
  const copy = new Response(await response.clone().blob(), {
    status: response.status,
    statusText: response.statusText,
    headers
  });
  await cache.put(new Request(url), copy);
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      .then((cache) => Promise.allSettled(
        SHELL_ASSETS.map((url) => storeShellAsset(cache, url))
      ))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys
        .filter((key) => key.startsWith('osteria-') && key !== SHELL_CACHE && key !== MEDIA_CACHE)
        .map((key) => caches.delete(key))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type === 'SKIP_WAITING') { self.skipWaiting(); }
  if (data.type === 'CLEAR_MEDIA') {
    event.waitUntil(caches.delete(MEDIA_CACHE));
  }
});

function isCacheable(response) {
  if (!response) { return false; }
  // Le immagini cross-origin (Storage Supabase, Unsplash) sono risposte
  // "opaque": non leggibili ma memorizzabili nella Cache API.
  if (response.type === 'opaque') { return true; }
  if (!response.ok) { return false; }
  const cc = (response.headers.get('cache-control') || '').toLowerCase();
  return !cc.includes('no-store');
}

async function trimMediaCache() {
  const cache = await caches.open(MEDIA_CACHE);
  const keys = await cache.keys();
  if (keys.length <= MEDIA_LIMIT) { return; }
  await Promise.all(keys.slice(0, keys.length - MEDIA_LIMIT).map((key) => cache.delete(key)));
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request, { ignoreSearch: false });
  if (hit) { return hit; }
  const response = await fetch(request);
  if (isCacheable(response)) {
    await cache.put(request, response.clone());
    if (cacheName === MEDIA_CACHE) { trimMediaCache(); }
  }
  return response;
}

async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  const network = fetch(request)
    .then(async (response) => {
      if (isCacheable(response)) { await cache.put(request, response.clone()); }
      return response;
    })
    .catch(() => null);
  return cached || (await network) || Response.error();
}

async function networkFirst(request, cacheName, fallbackUrl) {
  const cache = await caches.open(cacheName);
  try {
    const response = await Promise.race([
      fetch(request),
      new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), NETWORK_TIMEOUT))
    ]);
    if (response && response.ok) {
      await cache.put(request, response.clone());
      return response;
    }
    throw new Error('HTTP ' + (response ? response.status : 'error'));
  } catch (error) {
    const cached = await cache.match(request);
    if (cached) { return cached; }
    if (fallbackUrl) {
      const fallback = await cache.match(fallbackUrl);
      if (fallback) { return fallback; }
    }
    return fetch(request).catch(() => Response.error());
  }
}

function isImageRequest(url) {
  return url.pathname.startsWith('/assets/media/') ||
    url.hostname === 'images.unsplash.com' ||
    /\.(png|jpe?g|webp|avif|gif|svg)$/i.test(url.pathname);
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') { return; }
  const url = new URL(request.url);

  // I contenuti del ristorante cambiano senza un nuovo deploy: sempre rete.
  if (url.origin === self.location.origin && url.pathname === '/assets/data/content.json') {
    event.respondWith(networkFirst(request, SHELL_CACHE));
    return;
  }

  // Modelli 3D: nomi versionati, restano in cache.
  if (url.origin === self.location.origin && url.pathname.startsWith('/models/')) {
    event.respondWith(cacheFirst(request, MEDIA_CACHE));
    return;
  }

  // Fotografie locali del sito: si aggiornano in background.
  if (url.origin === self.location.origin && url.pathname.startsWith('/images/')) {
    event.respondWith(staleWhileRevalidate(request, SHELL_CACHE));
    return;
  }
  if (url.origin === self.location.origin && url.pathname.startsWith('/icons/')) {
    event.respondWith(staleWhileRevalidate(request, SHELL_CACHE));
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request, SHELL_CACHE, '/offline.html'));
    return;
  }

  if (url.origin === self.location.origin && url.pathname === '/config.js') {
    event.respondWith(networkFirst(request, SHELL_CACHE));
    return;
  }

  if (url.origin === self.location.origin) {
    event.respondWith(staleWhileRevalidate(request, SHELL_CACHE));
    return;
  }

  if (isImageRequest(url)) {
    event.respondWith(cacheFirst(request, MEDIA_CACHE));
    return;
  }

  if (/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    event.respondWith(staleWhileRevalidate(request, SHELL_CACHE));
  }
});
