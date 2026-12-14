const CACHE_NAME = 'yhc-pwa-v13';
const APP_SHELL = [
    './',
    './index.html',
    './manifest.json',
    './core/config.js',
    './core/storage.js',
    './core/camera.js',
    './core/router.js',
    './modules/travel-log/index.js'
];

// 安裝時預先將所有核心檔案快取進手機
self.addEventListener('install', (e) => {
    e.waitUntil(
        caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
    );
    self.skipWaiting();
});

// 啟動時清除舊版快取
self.addEventListener('activate', (e) => {
    e.waitUntil(
        caches.keys().then((keys) =>
            Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
        )
    );
    self.clients.claim();
});

// 連線時優先抓最新版並更新快取；離線時直接讀本機快取
self.addEventListener('fetch', (e) => {
    if (e.request.method !== 'GET') return;
    e.respondWith(
        fetch(e.request)
            .then((res) => {
                const copy = res.clone();
                caches.open(CACHE_NAME).then((cache) => cache.put(e.request, copy));
                return res;
            })
            .catch(() => caches.match(e.request))
    );
});
