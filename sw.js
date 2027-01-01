/**
 * tilo | Service Worker آفلاین‌محور (GitHub Pages + نت ملی)
 * ---------------------------------------------------------------
 * - استراتژی Cache First برای index.html، tilo-ui.css، تمام tilo-*.js، Vue محلی و فونت/آیکن محلی
 * - سازگار با زیرمسیر GitHub Pages (استفاده از مسیرهای نسبی ./ بدون وابستگی به root)
 * - نصب مقاوم: در نبود فایل‌های اختیاری، کش اصلی بدون خطا کامل می‌شود
 * - عدم تداخل با Firebase و APIهای همگام‌سازی ابری
 */
'use strict';

const CACHE_VERSION = 'v1';
const SHELL_CACHE = `tilo-shell-${CACHE_VERSION}`;
const RUNTIME_CACHE = `tilo-runtime-${CACHE_VERSION}`;

const CORE_ASSETS = [
    './',
    './index.html',
    './manifest.webmanifest',
    './tilo-ui.css?v=21',
    './vue.global.prod.js?v=19',
    './vue.global.prod.js',
    './tilo-cloud.js?v=19',
    './tilo-upgrade.js?v=19',
    './tilo-extras.js?v=19',
    './tilo-notes.js?v=22',
    './tilo-martell.js?v=65',
    './tilo-notify.js?v=1',
    './tilo-habits.js?v=6',
    './tilo-martell-paste.js?v=19',
    './tilo-martell-bridge.js?v=19',
    './tilo-guide.js?v=2',
    './tilo-sync.js?v=4',
    './tilo-timer.js?v=4',
    './icon-192.png',
    './icon-512.png',
    './apple-touch-icon.png'
];

const OPTIONAL_LOCAL_ASSETS = [
    './tailwindcss.js',
    './fonts/Vazirmatn-font-face.css',
    './fonts/Vazirmatn-Regular.woff2',
    './fonts/Vazirmatn-Bold.woff2',
    './fonts/fontawesome.min.css',
    './Vazirmatn-font-face.css',
    './all.min.css'
];

const BYPASS_HOSTS = [
    'firestore.googleapis.com',
    'identitytoolkit.googleapis.com',
    'securetoken.googleapis.com',
    'www.googleapis.com',
    'accounts.google.com',
    'firebaseinstallations.googleapis.com',
    'firebaseio.com'
];

async function safePrecacheList(cache, urls) {
    await Promise.allSettled(
        urls.map(async (url) => {
            try {
                const req = new Request(url, { cache: 'reload' });
                const res = await fetch(req);
                if (res && (res.ok || res.type === 'opaque')) {
                    await cache.put(url, res.clone());
                }
            } catch (_) {
                // اگر فایلی هنوز در مخزن نباشد، نصب SW متوقف نمی‌شود
            }
        })
    );
}

self.addEventListener('install', (event) => {
    event.waitUntil((async () => {
        const cache = await caches.open(SHELL_CACHE);
        await safePrecacheList(cache, CORE_ASSETS);
        await safePrecacheList(cache, OPTIONAL_LOCAL_ASSETS);
        await self.skipWaiting();
    })());
});

self.addEventListener('activate', (event) => {
    event.waitUntil((async () => {
        const keys = await caches.keys();
        await Promise.all(
            keys
                .filter((k) => k !== SHELL_CACHE && k !== RUNTIME_CACHE)
                .map((k) => caches.delete(k))
        );
        await self.clients.claim();
    })());
});

self.addEventListener('message', (event) => {
    const data = event && event.data;
    if (!data) return;
    if (data.type === 'SKIP_WAITING') {
        self.skipWaiting();
    } else if (data.type === 'TILO_WARM_CACHE') {
        event.waitUntil(
            caches.open(SHELL_CACHE).then((cache) => safePrecacheList(cache, CORE_ASSETS))
        );
    }
});

async function fetchWithTimeout(request, timeoutMs) {
    if (typeof AbortController === 'undefined') {
        return fetch(request);
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
        return await fetch(request, { signal: ctrl.signal });
    } finally {
        clearTimeout(timer);
    }
}

async function matchFromCaches(request) {
    const exact = await caches.match(request);
    if (exact) return exact;
    return caches.match(request, { ignoreSearch: true });
}

function isBypassHost(hostname) {
    return BYPASS_HOSTS.some((h) => hostname === h || hostname.endsWith('.' + h));
}

function isStaticLocalAsset(pathname) {
    return /\.(?:html|css|js|mjs|json|webmanifest|woff2?|ttf|otf|eot|png|jpe?g|svg|webp|ico)$/i.test(pathname) || pathname.endsWith('/');
}

async function handleNavigateCacheFirst(request) {
    const cache = await caches.open(SHELL_CACHE);
    const cached =
        (await cache.match('./index.html')) ||
        (await cache.match('./')) ||
        (await matchFromCaches(request));

    // به‌روزرسانی آرام در پس‌زمینه بدون معطل کردن کاربر روی نت ملی
    const bgUpdate = fetchWithTimeout(new Request('./index.html', { cache: 'no-cache' }), 5000)
        .then((res) => {
            if (res && res.ok) {
                cache.put('./index.html', res.clone());
                cache.put('./', res.clone());
            }
            return res;
        })
        .catch(() => null);

    if (cached) {
        bgUpdate.catch(() => {});
        return cached;
    }

    const fresh = await bgUpdate;
    if (fresh && fresh.ok) return fresh;

    return new Response(
        '<!DOCTYPE html><html lang="fa" dir="rtl"><meta charset="utf-8"><title>tilo آفلاین</title><body style="background:#111916;color:#eef5f0;font-family:Tahoma,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;text-align:center;padding:20px;"><div><h2>حالت آفلاین tilo</h2><p>برای کش اولیه، یک‌بار با اینترنت صفحه را باز کنید.</p></div></body></html>',
        { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
    );
}

async function handleCacheFirst(request, cacheName, timeoutMs) {
    const cached = await matchFromCaches(request);
    if (cached) return cached;

    try {
        const res = await fetchWithTimeout(request, timeoutMs);
        if (res && (res.ok || res.type === 'opaque')) {
            const cache = await caches.open(cacheName);
            cache.put(request, res.clone()).catch(() => {});
        }
        return res;
    } catch (_) {
        const fallback = await matchFromCaches(request);
        if (fallback) return fallback;
        return new Response('', { status: 504, statusText: 'Offline' });
    }
}

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (!req || req.method !== 'GET') return;

    let url;
    try {
        url = new URL(req.url);
    } catch (_) {
        return;
    }

    if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
    if (isBypassHost(url.hostname)) return;

    const isSameOrigin = url.origin === self.location.origin;

    // ۱) ناوبری صفحه اصلی (Cache First برای باز شدن فوری بدون نت / نت ملی)
    if (req.mode === 'navigate') {
        event.respondWith(handleNavigateCacheFirst(req));
        return;
    }

    // ۲) تمام فایل‌های محلی سایت (index، CSS، tilo-*.js، Vue، فونت و آیکن محلی) -> Cache First
    if (isSameOrigin && isStaticLocalAsset(url.pathname)) {
        event.respondWith(handleCacheFirst(req, SHELL_CACHE, 6000));
        return;
    }

    // ۳) منابع جانبی CDN (فونت/آیکن/استایل در صورت آنلاین بودن) -> Cache First با تایم‌اوت کوتاه ۴ ثانیه‌ای
    if (!isSameOrigin && /\.(?:css|js|woff2?|ttf|png|svg)$/i.test(url.pathname)) {
        event.respondWith(handleCacheFirst(req, RUNTIME_CACHE, 4000));
    }
});

// اتصال دکمه‌های اعلان قفل صفحه tilo-timer.js (Pause / Resume / Open)
self.addEventListener('notificationclick', (event) => {
    const action = event.action || 'open';
    event.notification.close();

    event.waitUntil((async () => {
        const allClients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
        let client = allClients.find((c) => c.url && c.url.includes(self.registration.scope)) || allClients[0];

        if (action === 'pause' || action === 'resume') {
            if (client) {
                client.postMessage({ action });
                return;
            }
        }

        if (client && 'focus' in client) {
            await client.focus();
            if (action === 'pause' || action === 'resume') client.postMessage({ action });
        } else if (self.clients.openWindow) {
            await self.clients.openWindow('./');
        }
    })());
});
