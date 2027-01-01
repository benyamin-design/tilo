/* tilo sw.js v3 — آفلاین‌محور برای GitHub Pages (زیرمسیر /tilo/) */
'use strict';

const CACHE_VERSION = 'v3';
const CACHE_PREFIX = 'tilo-';
const SHELL_CACHE = CACHE_PREFIX + 'shell-' + CACHE_VERSION;
const RUNTIME_CACHE = CACHE_PREFIX + 'runtime-' + CACHE_VERSION;

const CORE_ASSETS = [
  './', './index.html', './manifest.webmanifest',
  './tilo-ui.css?v=21', './tilo-ui.css',
  './vue.global.prod.js?v=19', './vue.global.prod.js',
  './icon-192.png', './icon-512.png', './apple-touch-icon.png'
];

const CDN_ASSETS = [
  'https://cdn.tailwindcss.com',
  'https://cdn.jsdelivr.net/npm/vazirmatn@33.0.3/Vazirmatn-font-face.css',
  'https://cdn.jsdelivr.net/npm/vazirmatn@33.0.3/fonts/webfonts/Vazirmatn-Regular.woff2',
  'https://cdn.jsdelivr.net/npm/vazirmatn@33.0.3/fonts/webfonts/Vazirmatn-Medium.woff2',
  'https://cdn.jsdelivr.net/npm/vazirmatn@33.0.3/fonts/webfonts/Vazirmatn-SemiBold.woff2',
  'https://cdn.jsdelivr.net/npm/vazirmatn@33.0.3/fonts/webfonts/Vazirmatn-Bold.woff2',
  'https://cdn.jsdelivr.net/npm/vazirmatn@33.0.3/fonts/webfonts/Vazirmatn-ExtraBold.woff2',
  'https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.5.2/css/all.min.css',
  'https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.5.2/webfonts/fa-solid-900.woff2',
  'https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.5.2/webfonts/fa-regular-400.woff2',
  'https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.5.2/webfonts/fa-brands-400.woff2'
];

const BYPASS_HOSTS = [
  'firestore.googleapis.com', 'identitytoolkit.googleapis.com', 'securetoken.googleapis.com',
  'www.googleapis.com', 'accounts.google.com', 'firebaseinstallations.googleapis.com', 'firebaseio.com',
  'api.github.com', 'gist.githubusercontent.com',
  'generativelanguage.googleapis.com', 'openrouter.ai', 'api.groq.com'
];

function isBypass(host) { return BYPASS_HOSTS.some(h => host === h || host.endsWith('.' + h)); }
function isStaticLocal(p) { return /\.(?:html|css|js|mjs|json|webmanifest|woff2?|ttf|otf|png|jpe?g|svg|webp|ico)$/i.test(p) || p.endsWith('/'); }
function isCdnAsset(u) { return u.hostname === 'cdn.tailwindcss.com' || /\.(?:css|js|mjs|woff2?|ttf|otf|png|jpe?g|svg|webp|ico)$/i.test(u.pathname); }

async function fetchAsset(url) {
  const abs = new URL(url, self.location.href).href;
  const cross = new URL(abs).origin !== self.location.origin;
  if (!cross) {
    try { const r = await fetch(abs, { cache: 'reload' }); if (r && r.ok) return r; } catch (_) {}
    return null;
  }
  try { const r = await fetch(abs, { mode: 'cors', cache: 'reload' }); if (r && r.ok) return r; } catch (_) {}
  try { const r = await fetch(abs, { mode: 'no-cors', cache: 'reload' }); if (r && (r.ok || r.type === 'opaque')) return r; } catch (_) {}
  return null;
}

async function precache(cache, urls) {
  await Promise.allSettled(urls.map(async (u) => {
    const res = await fetchAsset(u);
    if (res) await cache.put(u, res);
  }));
}

function discoverFromIndex(html) {
  const tags = html.match(/<(?:link|script)\b[^>]*>/gi) || [];
  const found = new Set();
  for (const tag of tags) {
    if (/^<script/i.test(tag)) {
      const m = tag.match(/\bsrc\s*=\s*["']([^"']+)["']/i);
      if (m) found.add(m[1].trim());
      continue;
    }
    const rel = (tag.match(/\brel\s*=\s*["']([^"']+)["']/i) || [])[1] || '';
    if (!/(stylesheet|icon|manifest|preload|modulepreload)/i.test(rel)) continue;
    const m = tag.match(/\bhref\s*=\s*["']([^"']+)["']/i);
    if (m) found.add(m[1].trim());
  }
  const out = new Set();
  for (let u of found) {
    if (!u || /^(?:data:|blob:|mailto:|tel:|javascript:)/i.test(u)) continue;
    if (/^https?:\/\//i.test(u)) continue;
    if (u.startsWith('/tilo/')) u = '.' + u.slice(5);
    else if (u.startsWith('/')) continue;
    else if (!u.startsWith('./')) u = './' + u;
    out.add(u);
  }
  return [...out];
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL_CACHE);
    let discovered = [];
    try {
      const res = await fetch('./index.html', { cache: 'reload' });
      if (res && res.ok) {
        const html = await res.text();
        const headers = { 'Content-Type': 'text/html; charset=utf-8' };
        await cache.put('./index.html', new Response(html, { headers }));
        await cache.put('./', new Response(html, { headers }));
        discovered = discoverFromIndex(html);
      }
    } catch (_) {}
    await precache(cache, [...new Set([...CORE_ASSETS, ...discovered])]);
    await precache(cache, CDN_ASSETS);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(k => k.startsWith(CACHE_PREFIX) && k !== SHELL_CACHE && k !== RUNTIME_CACHE)
      .map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  const data = event && event.data;
  if (!data) return;
  if (data.type === 'SKIP_WAITING') self.skipWaiting();
  if (data.type === 'TILO_WARM_CACHE') {
    event.waitUntil((async () => {
      const cache = await caches.open(SHELL_CACHE);
      await precache(cache, CORE_ASSETS);
      await precache(cache, CDN_ASSETS);
    })());
  }
});

async function fetchWithTimeout(request, timeoutMs) {
  if (typeof AbortController === 'undefined') return fetch(request);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try { return await fetch(request, { signal: ctrl.signal }); }
  finally { clearTimeout(timer); }
}

async function cacheFirst(request, cacheName, timeoutMs) {
  const cache = await caches.open(cacheName);
  const hit = (await cache.match(request)) || (await caches.match(request));
  if (hit) return hit;
  try {
    const res = await fetchWithTimeout(request, timeoutMs);
    if (res && (res.ok || res.type === 'opaque')) cache.put(request, res.clone()).catch(() => {});
    return res;
  } catch (_) {
    const loose = await caches.match(request, { ignoreSearch: true });
    if (loose) return loose;
    return new Response('', { status: 504, statusText: 'Offline' });
  }
}

async function handleNavigate() {
  const cache = await caches.open(SHELL_CACHE);
  const cached = (await cache.match('./index.html')) || (await cache.match('./'));
  const update = fetchWithTimeout(new Request('./index.html', { cache: 'no-cache' }), 5000)
    .then(async (res) => {
      if (res && res.ok) {
        const copy = res.clone();
        await cache.put('./index.html', res.clone());
        await cache.put('./', copy);
      }
      return res;
    }).catch(() => null);
  if (cached) { update.catch(() => {}); return cached; }
  const fresh = await update;
  if (fresh && fresh.ok) return fresh;
  return new Response(
    '<!DOCTYPE html><html lang="fa" dir="rtl"><meta charset="utf-8"><title>tilo آفلاین</title><body style="background:#111916;color:#eef5f0;font-family:Tahoma,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;text-align:center;padding:20px"><div><h2>حالت آفلاین tilo</h2><p>برای کش اولیه یک‌بار با اینترنت باز کن.</p></div></body></html>',
    { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
  );
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (!req || req.method !== 'GET') return;
  let url; try { url = new URL(req.url); } catch (_) { return; }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
  if (isBypass(url.hostname)) return;
  if (req.mode === 'navigate') { event.respondWith(handleNavigate()); return; }
  const sameOrigin = url.origin === self.location.origin;
  if (sameOrigin && isStaticLocal(url.pathname)) { event.respondWith(cacheFirst(req, SHELL_CACHE, 6000)); return; }
  if (!sameOrigin && isCdnAsset(url)) { event.respondWith(cacheFirst(req, RUNTIME_CACHE, 4000)); }
});

self.addEventListener('notificationclick', (event) => {
  const action = event.action || 'open';
  event.notification.close();
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const client = all.find(c => c.url && c.url.includes(self.registration.scope)) || all[0];
    if ((action === 'pause' || action === 'resume') && client) { client.postMessage({ action }); return; }
    if (client && 'focus' in client) await client.focus();
    else if (self.clients.openWindow) await self.clients.openWindow('./');
  })());
});
