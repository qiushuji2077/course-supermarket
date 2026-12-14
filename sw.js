/* 课程超市 PWA：每次打开网络优先拉货架。 */
const SHELF_VERSION = '20261213-catalog-1266-v29';
const PRECACHE = 'cs-' + SHELF_VERSION;

// 完整缓存更新文件后再接管，避免离线用户缺少本次资料。
const APP_SHELL = [
  './', './index.html', './assets/design-catalog.js?v=20261213-catalog-1266-v29',
  './assets/catalog-overrides.js?v=20261213-catalog-1266-v29',
  './assets/forum-catalog.js?v=20261213-catalog-1266-v29', './assets/design-support.js',
  './assets/suggestion-catalog.js?v=20261213-catalog-1266-v29',
  './assets/outline-catalog.js?v=20261213-catalog-1266-v29',
  './assets/outlines/f1.js?v=20261213-catalog-1266-v29',
  './assets/outlines/f2.js?v=20261213-catalog-1266-v29',
  './assets/outlines/f3.js?v=20261213-catalog-1266-v29',
  './assets/outlines/f4.js?v=20261213-catalog-1266-v29',
  './assets/outlines/f5.js?v=20261213-catalog-1266-v29',
  './assets/outlines/f6.js?v=20261213-catalog-1266-v29',
  './assets/expansion/f1.js?v=20261213-catalog-1266-v29',
  './assets/expansion/f2.js?v=20261213-catalog-1266-v29',
  './assets/expansion/f3.js?v=20261213-catalog-1266-v29',
  './assets/expansion/f4.js?v=20261213-catalog-1266-v29',
  './assets/expansion/f5.js?v=20261213-catalog-1266-v29',
  './assets/expansion/f6.js?v=20261213-catalog-1266-v29',
  './assets/design-responsive.css?v=20261213-catalog-1266-v29',
  './assets/fusion-tags.js?v=20261213-catalog-1266-v29',
  './assets/fusion-tags/batch-01.js?v=20261213-catalog-1266-v29',
  './assets/fusion-tags/batch-02.js?v=20261213-catalog-1266-v29',
  './assets/fusion-tags/batch-03.js?v=20261213-catalog-1266-v29',
  './assets/fusion-tags/batch-04.js?v=20261213-catalog-1266-v29',
  './assets/fusion-tags/batch-05.js?v=20261213-catalog-1266-v29',
  './assets/fusion-tags/batch-06.js?v=20261213-catalog-1266-v29',
  './assets/fusion-tags/batch-07.js?v=20261213-catalog-1266-v29',
  './assets/fusion-tags/batch-08.js?v=20261213-catalog-1266-v29',
  './assets/fusion-tags/batch-09.js?v=20261213-catalog-1266-v29',
  './assets/fusion-tags/batch-10.js?v=20261213-catalog-1266-v29',
  './assets/fusion-tags/batch-11.js?v=20261213-catalog-1266-v29',
  './assets/fusion-tags/batch-12.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/batch-01.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-01.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-02.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-03.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-04.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-05.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/batch-02.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-06.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-07.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-08.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-09.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-10.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-11.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-12.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-13.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-14.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-15.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-16.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-17.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-18.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-19.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-20.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-21.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-22.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-23.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-24.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-25.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-26.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-27.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-28.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-29.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-30.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-31.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-32.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-33.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-34.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-35.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-36.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-37.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-38.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-39.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-40.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-41.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-42.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-43.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-44.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-45.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-46.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-47.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-48.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-49.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-50.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-51.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-52.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-53.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-54.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-55.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-56.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-57.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-58.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-59.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-60.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-61.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-62.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-63.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-64.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-65.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-66.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-67.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-68.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-69.js?v=20261213-catalog-1266-v29',
  './assets/fusion-pairs/pairs-70.js?v=20261213-catalog-1266-v29',
  './assets/rewrites/batch-p1.js?v=20261213-catalog-1266-v29',
  './assets/rewrites/batch-p2-f1.js?v=20261213-catalog-1266-v29',
  './assets/rewrites/batch-p2-f2.js?v=20261213-catalog-1266-v29',
  './assets/rewrites/batch-p2-f3.js?v=20261213-catalog-1266-v29',
  './assets/rewrites/batch-p2-f4.js?v=20261213-catalog-1266-v29',
  './assets/rewrites/batch-p2-f5.js?v=20261213-catalog-1266-v29',
  './assets/rewrites/batch-p2-f6.js?v=20261213-catalog-1266-v29',
  './assets/fusion-engine.js?v=20261213-catalog-1266-v29',
  './assets/vendor/react.js', './assets/vendor/react-dom.js', './manifest.webmanifest'
];
self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(PRECACHE);
    await cache.addAll(APP_SHELL.map((path) => new Request(new URL(path, self.location.href), { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith('cs-') && key !== PRECACHE).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

function isShelfRequest(request, url) {
  if (request.mode === 'navigate') return true;
  const path = url.pathname;
  if (path.endsWith('/') || /\/index\.html$/.test(path)) return true;
  if (/\/assets\/design-(catalog|support)\.js$/.test(path)) return true;
  if (path.endsWith('/assets/catalog-overrides.js')) return true;
  if (/\/assets\/rewrites\/batch-[a-z0-9-]+\.js$/.test(path)) return true;
  if (/\/assets\/(forum|suggestion|outline)-catalog\.js$/.test(path)) return true;
  if (/\/assets\/outlines\/f[1-6]\.js$/.test(path)) return true;
  if (/\/assets\/expansion\/f[1-6]\.js$/.test(path)) return true;
  if (/\/assets\/(design-responsive\.css|fusion-(?:engine|tags|pairs)\.js)$/.test(path)) return true;
  if (/\/assets\/fusion-(?:tags|pairs)\/batch-\d+\.js$/.test(path)) return true;
  if (/\/assets\/fusion-pairs\/pairs-(?:0[1-9]|[1-9]\d)\.js$/.test(path)) return true;
  if (/\/assets\/vendor\/react(-dom)?\.js$/.test(path)) return true;
  if (path.endsWith('/sw.js') || path.endsWith('manifest.webmanifest')) return true;
  return false;
}

async function networkFirst(request) {
  try {
    const fresh = await fetch(request, { cache: 'no-store' });
    if (fresh && fresh.ok) {
      const cache = await caches.open(PRECACHE);
      cache.put(request, fresh.clone());
    }
    return fresh;
  } catch (err) {
    const cached = request.mode === 'navigate'
      ? await caches.match(new URL('./index.html', self.location.href).href)
      : await caches.match(request);
    if (cached) return cached;
    throw err;
  }
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(PRECACHE);
  const cached = await cache.match(request);
  const network = fetch(request).then((response) => {
    if (response && response.ok) cache.put(request, response.clone());
    return response;
  }).catch(() => cached);
  return cached || network;
}

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  if (isShelfRequest(event.request, url)) {
    event.respondWith(networkFirst(event.request));
    return;
  }
  event.respondWith(staleWhileRevalidate(event.request));
});
