"use strict";

/* Bump this version whenever a cached frontend asset changes. */
const CACHE_NAME = "mona-ai-studio-v38";
const APP_SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./styles-v2-dashboard.css",
  "./sakura-room-backgrounds.css",
  "./app.js",
  "./chat.js",
  "./engine-registry.js",
  "./config.js",
  "./core.js",
  "./admin.js",
  "./manifest.webmanifest",
  "./icon.svg",
  "./icon-192.png",
  "./icon-512.png",
  "./assets/rooms/chat.png",
  "./assets/rooms/image.png",
  "./assets/rooms/video.png",
  "./assets/rooms/audio.png",
  "./assets/rooms/story.png",
  "./assets/rooms/library.png",
  "./Studio%20AI%20Mona%20dengan%20Nuansa%20Sakura.png"
];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(APP_SHELL);
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(key => key.startsWith("mona-ai-studio-") && key !== CACHE_NAME)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.ok) {
          const cache = await caches.open(CACHE_NAME);
          cache.put(request, response.clone());
        }
        return response;
      } catch {
        return (await caches.match(request)) ||
          (await caches.match("./index.html")) ||
          new Response("Mona Studio belum tersedia di cache. Buka aplikasi sekali saat online.", {
            status: 503,
            headers: { "Content-Type": "text/plain; charset=utf-8" }
          });
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) return cached;

    try {
      const response = await fetch(request);
      if (response.ok && response.type === "basic") {
        const cache = await caches.open(CACHE_NAME);
        cache.put(request, response.clone());
      }
      return response;
    } catch {
      return new Response("Koneksi tidak tersedia.", {
        status: 503,
        headers: { "Content-Type": "text/plain; charset=utf-8" }
      });
    }
  })());
});

[executed on device: localhost (5bf4ba9e-a626-429c-9901-cb40daab3697)]
self.addEventListener("message", event => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});
