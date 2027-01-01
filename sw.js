/**
 * 离线缓存 Service Worker（PWA）
 *
 * - 应用外壳（HTML/CSS/JS/Leaflet/图标）：缓存优先，保证弱网或无网秒开
 * - 行程数据 data/trip.json：优先缓存并后台更新（stale-while-revalidate）
 * - 高德公开瓦片：访问过的区域自动留存（上限 240 张），离线未命中时静默失败交由 SVG 简图接管
 */
const CACHE_VERSION = 'cz-trip-v5';
const TILE_CACHE = 'cz-tiles-v1';
const MAX_TILES = 240;

const APP_SHELL = [
  './',
  './index.html',
  './config.js',
  './manifest.webmanifest',
  './styles/main.css',
  './icons/icon.svg',
  './vendor/leaflet/leaflet.css',
  './vendor/leaflet/leaflet.js',
  './js/app.js',
  './js/coord.js',
  './js/map-adapter.js',
  './js/nav-links.js',
  './js/offline-map.js',
  './js/pixel-icons.js',
  './data/trip.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k !== CACHE_VERSION && k !== TILE_CACHE)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

async function trimTileCache() {
  const cache = await caches.open(TILE_CACHE);
  const keys = await cache.keys();
  if (keys.length > MAX_TILES) {
    const deleteCount = keys.length - MAX_TILES;
    for (let i = 0; i < deleteCount; i++) {
      await cache.delete(keys[i]);
    }
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // 高德公开瓦片：缓存优先 + 后台写入
  if (url.hostname.endsWith('.autonavi.com')) {
    event.respondWith(
      caches.open(TILE_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        try {
          const response = await fetch(request);
          if (response.ok) {
            cache.put(request, response.clone()).then(trimTileCache).catch(() => {});
          }
          return response;
        } catch {
          return new Response('', { status: 504, statusText: 'Offline tile miss' });
        }
      })
    );
    return;
  }

  // 同源请求
  if (url.origin !== self.location.origin) return;

  // 页面导航：网络优先，离线回退缓存首页，避免用户卡在旧版外壳
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_VERSION).then((c) => c.put('./index.html', copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // 应用资源与 trip.json：stale-while-revalidate（弱网秒开，联网自动刷新到新版）
  event.respondWith(
    caches.open(CACHE_VERSION).then(async (cache) => {
      const cached = await cache.match(request);
      const networkPromise = fetch(request)
        .then((res) => {
          if (res.ok) {
            cache.put(request, res.clone()).catch(() => {});
          }
          return res;
        })
        .catch(() => null);
      return cached || (await networkPromise) || new Response('', { status: 503 });
    })
  );
});
