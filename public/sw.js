/*
 * Service worker de Letra a Fuente: guarda la app, sus tipografías y las plantillas
 * para que funcione sin conexión. Nunca pide nada a otros sitios.
 * Al publicar, la lista PRECACHE se completa con todos los archivos de la versión.
 */
const PRECACHE = '__PRECACHE_MANIFEST__';
const VERSION = '__PRECACHE_VERSION__';
const CACHE_NAME = 'letra-a-fuente-' + VERSION;
const CORE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-512.png',
  './templates/template-en.pdf',
  './templates/template-es.pdf',
  './templates/template-pt.pdf',
  './templates/template-fr.pdf',
  './templates/template-de.pdf',
];

/**
 * Busca solo en la copia de esta versión: una copia vieja que todavía no se borró podría
 * mezclar partes de dos versiones de la app.
 */
function fromCurrentCache(request) {
  return caches.open(CACHE_NAME).then((cache) => cache.match(request));
}

function precacheList() {
  const extra = Array.isArray(PRECACHE) ? PRECACHE.map((p) => './' + p) : [];
  return Array.from(new Set(CORE.concat(extra)));
}

self.addEventListener('install', (event) => {
  // Primera visita: toma el control enseguida. Si es una versión nueva, espera a que se cierren
  // las pestañas abiertas: todavía pueden pedir partes de su propia versión (que siguen guardadas).
  const firstInstall = !self.registration.active;
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(precacheList()))
      .then(() => (firstInstall ? self.skipWaiting() : undefined)),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('letra-a-fuente-') && key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    // Primero la red (para recibir versiones nuevas); sin conexión, la copia guardada
    event.respondWith(
      fetch(req)
        .then((res) => {
          // Solo se guarda una página buena: un error del sitio no reemplaza la copia sin conexión
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', copy));
          }
          return res;
        })
        .catch(() =>
          fromCurrentCache('./index.html').then((res) => res || fromCurrentCache('./')),
        ),
    );
    return;
  }

  event.respondWith(
    fromCurrentCache(req).then(
      (cached) =>
        cached ||
        fetch(req).then((res) => {
          if (res.ok && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return res;
        }),
    ),
  );
});
