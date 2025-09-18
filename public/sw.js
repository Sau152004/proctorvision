// Name of the cache
const CACHE_NAME = "app-cache-v1";

// Files to cache (add your important files here)
const urlsToCache = [
  "/",
  "/index.html",
  "/styles.css",
  "/script.js",
  "/favicon.ico"
];

// Install service worker and cache files
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(urlsToCache);
    })
  );
});

// Activate service worker and clean old caches
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((name) => {
          if (name !== CACHE_NAME) {
            return caches.delete(name);
          }
        })
      );
    })
  );
});

// Fetch requests and serve from cache first
self.addEventListener("fetch", (event) => {
  event.respondWith(
    caches.match(event.request).then((response) => {
      // Return cached response OR fetch from network
      return response || fetch(event.request);
    })
  );
});
