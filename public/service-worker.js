// Only fall back to explicitly saved articles and their local assets.
// Prefer the network so online readers always get the current edition.
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  const article = /^\/blog\/[^/]+\/?$/.test(url.pathname);
  if (!article && !/^\/(?:_astro|fonts)\//.test(url.pathname) && request.destination !== "image") return;
  event.respondWith(fetch(request).catch(async (error) => {
    const key = article ? url.pathname.replace(/\/?$/, "/") : url.href;
    for (const name of await caches.keys()) {
      if (!name.startsWith("di:offline:/blog/")) continue;
      const response = await caches.match(key, { cacheName: name });
      if (response) return response;
    }
    throw error;
  }));
});
