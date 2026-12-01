const CACHE_NAME = "caramel-store-v20261130-01";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./style.css",
  "./01-config-theme-whatsapp.js",
  "./02-catalog-search-ranking.js",
  "./03-cart-orders-notifications.js",
  "./04-modals-merchant-init.js",
  "./manifest.json",
  "./compressed_1795766509611.jpeg"
];

async function cachePutSafe(cacheName, request, response) {
  if (!response || response.status !== 200 || response.type === "opaque") return;
  try {
    const cache = await caches.open(cacheName);
    await cache.put(request, response.clone());
  } catch (_) {}
}

self.addEventListener("install", event => {
  event.waitUntil(
    (async () => {
      try {
        const cache = await caches.open(CACHE_NAME);
        await Promise.allSettled(
          CORE_ASSETS.map(async asset => {
            try {
              const req = new Request(asset, { cache: "no-cache" });
              const res = await fetch(req);
              if (res && res.status === 200 && res.type !== "opaque") {
                await cache.put(asset, res);
              }
            } catch (_) {}
          })
        );
      } catch (_) {}
    })()
  );
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter(k => k !== CACHE_NAME && k.startsWith("caramel-store-"))
          .map(k => caches.delete(k))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener("message", event => {
  if (event && event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  // Always prefer fresh JSON catalog data with offline cache fallback
  if (url.pathname.endsWith(".json")) {
    event.respondWith(
      (async () => {
        try {
          const networkResponse = await fetch(event.request, { cache: "no-store" });
          await cachePutSafe(CACHE_NAME, event.request, networkResponse);
          return networkResponse;
        } catch (_) {
          const cached = await caches.match(event.request, { ignoreSearch: true });
          return cached || Response.error();
        }
      })()
    );
    return;
  }

  // Navigation requests (including shared links like ./?product=...)
  if (event.request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const networkResponse = await fetch(event.request);
          await cachePutSafe(CACHE_NAME, "./index.html", networkResponse);
          return networkResponse;
        } catch (_) {
          const cachedExact = await caches.match(event.request);
          if (cachedExact) return cachedExact;
          const cachedIndex = await caches.match("./index.html");
          return cachedIndex || Response.error();
        }
      })()
    );
    return;
  }

  // Cache First for images and icons, with background refresh
  if (/\.(jpe?g|png|webp|gif|svg|ico)$/i.test(url.pathname)) {
    event.respondWith(
      (async () => {
        const cached = await caches.match(event.request);
        const networkPromise = fetch(event.request)
          .then(async response => {
            await cachePutSafe(CACHE_NAME, event.request, response);
            return response;
          })
          .catch(() => null);

        if (cached) {
          event.waitUntil(networkPromise);
          return cached;
        }

        const fresh = await networkPromise;
        return fresh || Response.error();
      })()
    );
    return;
  }

  // Stale-While-Revalidate for HTML/CSS/JS/manifest
  event.respondWith(
    (async () => {
      const cached = await caches.match(event.request);
      const networkPromise = fetch(event.request)
        .then(async response => {
          await cachePutSafe(CACHE_NAME, event.request, response);
          return response;
        })
        .catch(() => null);

      if (cached) {
        event.waitUntil(networkPromise);
        return cached;
      }

      const fresh = await networkPromise;
      return fresh || Response.error();
    })()
  );
});
