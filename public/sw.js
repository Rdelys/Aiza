/* Service worker AIZA ?
 * - Pages : toujours le réseau ; si hors connexion, page /offline.html
 * - Fichiers statiques (css, js, images, polices) : réseau d'abord, cache en secours
 * - Appels de l'application (amis, position, connexion…) : jamais interceptés
 * Changez VERSION à chaque déploiement pour vider l'ancien cache.
 */
const VERSION = 'aiza-v1';
const CACHE = VERSION + '-static';

const PRECACHE = [
    '/offline.html',
    '/icon.png',
    '/icons/icon-192.png',
    '/icons/icon-512.png',
    '/icons/apple-touch-icon.png',
    '/css/base.css',
    '/css/modal.css',
    '/css/hero.css',
    '/css/header.css',
    '/css/menu.css',
    '/css/map.css',
    '/css/friends.css',
    '/css/pwa.css',
    '/js/ui.js',
    '/js/auth.js',
    '/js/profile.js',
    '/js/map.js',
    '/js/friends.js',
    '/js/pwa.js',
    '/hero.png'
];

// Chemins qui ne doivent JAMAIS passer par le cache
const NEVER_CACHE = [
    '/amis',
    '/position',
    '/partage',
    '/profil',
    '/connexion',
    '/inscription',
    '/otp',
    '/deconnexion',
    '/storage'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE).then((cache) =>
            // Un fichier manquant ne doit pas bloquer l'installation
            Promise.allSettled(PRECACHE.map((url) => cache.add(url)))
        ).then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(
                keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))
            ))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const request = event.request;

    if (request.method !== 'GET') return;

    const url = new URL(request.url);
    if (url.origin !== self.location.origin) return;

    // Pages : réseau, sinon page hors connexion
    if (request.mode === 'navigate') {
        event.respondWith(
            fetch(request).catch(() => caches.match('/offline.html'))
        );
        return;
    }

    if (NEVER_CACHE.some((p) => url.pathname === p || url.pathname.startsWith(p + '/'))) {
        return;
    }

    // Fichiers statiques : réseau d'abord, cache en secours
    if (['style', 'script', 'image', 'font'].includes(request.destination)) {
        event.respondWith(
            fetch(request)
                .then((response) => {
                    if (response && response.ok) {
                        const copy = response.clone();
                        caches.open(CACHE).then((cache) => cache.put(request, copy));
                    }
                    return response;
                })
                .catch(() => caches.match(request))
        );
    }
});