/* Opt-in NecrotixLab service worker. Registered only from NativePwaLayer
   when Admin → PWA App enables it. Never caches /admin or /api.
   APP_VERSION must match package.json so a release always produces a new worker. */
const APP_VERSION = '1.3.129';
const VERSION = `necrotix-pwa-v${APP_VERSION}`;
const OFFLINE_URL = '/offline.html';
const enableOffline = new URL(self.location.href).searchParams.get('offline') === '1';
const PRECACHE = [
    OFFLINE_URL,
    '/',
    '/projects',
    '/gallery',
    '/contact',
    '/pwa/icon-192.png',
    '/pwa/icon-512.png',
];

self.addEventListener('install', (event) => {
    event.waitUntil((async () => {
        const cache = await caches.open(VERSION);
        if (enableOffline) {
            // Keep the fallback even when optional entries are unavailable.
            await cache.add(OFFLINE_URL);
            await Promise.allSettled(PRECACHE.filter((url) => url !== OFFLINE_URL).map(async (url) => {
                const fresh = await fetch(url, { credentials: 'omit' });
                await storeResponse(cache, url, fresh);
            }));
        }
    })());
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) => Promise.all(keys.filter((key) => key.startsWith('necrotix-pwa-') && key !== VERSION).map((key) => caches.delete(key)))).then(() => self.clients.claim()),
    );
});

self.addEventListener('message', (event) => {
    if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

function isPrivatePath(pathname) {
    return pathname.startsWith('/booking/calendar/') || pathname.startsWith('/admin') || pathname.startsWith('/api') || pathname === '/pwa-sw.js' || pathname === '/manifest.webmanifest' || (pathname === '/favicon.ico' || pathname === '/browser-icon.png') || pathname.startsWith('/pwa/icon/') || pathname.startsWith('/pwa/apple-splash/');
}

function isReadingPath(pathname) {
    return /^\/(?:blog|wiki)(?:\/|$)/.test(pathname);
}

function isPodcastPath(pathname) {
    return /^\/podcast(?:\/|$)/.test(pathname);
}

function isStaticAsset(pathname) {
    return pathname.startsWith('/_next/static/')
        || pathname.startsWith('/pwa/')
        || pathname.startsWith('/uploads/')
        || /\.(?:png|jpe?g|webp|gif|svg|ico|woff2?|css)$/i.test(pathname);
}

async function storeResponse(cache, request, response, explicitlyPublic = false) {
    const policy = response.headers.get('cache-control') || '';
    try {
        if (!response.ok || response.redirected || /no-store|private|no-cache/i.test(policy)
            || (explicitlyPublic && (!/(?:^|,)\s*public(?:\s*,|\s*$)/i.test(policy)
                || !response.headers.get('content-type')?.includes('text/html')))) {
            await cache.delete(request);
            return;
        }
        await cache.put(request, response.clone());
        const keys = await cache.keys();
        const removable = keys.filter((key) => new URL(key.url).pathname !== OFFLINE_URL);
        for (const key of removable.slice(0, Math.max(0, keys.length - 120))) await cache.delete(key);
    } catch {
        // Storage exhaustion must not break an otherwise successful network response.
    }
}

self.addEventListener('fetch', (event) => {
    if (!enableOffline) return;
    const request = event.request;
    if (request.method !== 'GET') return;
    const url = new URL(request.url);
    if (url.origin !== self.location.origin) return;
    if (isPrivatePath(url.pathname) || isPodcastPath(url.pathname)) return;
    if (request.destination === 'audio' || request.destination === 'video' || request.headers?.has('range')) return;

    if (request.mode === 'navigate') {
        event.respondWith((async () => {
            const cache = await caches.open(VERSION);
            try {
                const fresh = await fetch(request);
                // Managed reading routes may render an authenticated preview. Only an
                // explicitly public HTML response may replace a saved reader page.
                await storeResponse(cache, request, fresh, isReadingPath(url.pathname));
                return fresh;
            } catch {
                const cached = await cache.match(request);
                return cached || (await cache.match(OFFLINE_URL)) || Response.error();
            }
        })());
        return;
    }

    if (!isStaticAsset(url.pathname)) return;

    event.respondWith((async () => {
        const cache = await caches.open(VERSION);
        const cached = await cache.match(request);
        const network = fetch(request).then(async (fresh) => {
            await storeResponse(cache, request, fresh);
            return fresh;
        }).catch(() => undefined);
        event.waitUntil(network);
        return cached || (await network) || Response.error();
    })());
});
