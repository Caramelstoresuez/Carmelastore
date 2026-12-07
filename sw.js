const CACHE_NAME = "caramel-store-v20261207-03";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./style.css",
  "./01-config-theme-whatsapp.js",
  "./02-catalog-search-ranking.js",
  "./03a-feed-search-catalog.js",
  "./03b-pricing-cart-orders.js",
  "./03c-modals-navigation-push-sync.js",
  "./04-modals-merchant-init.js",
  "./05-smart-rotation-recommendations.js",
  "./06-real-ratings.js",
  "./store-enhancements.js",
  "./caramel-analytics.js",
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

async function precacheCoreAssets(cacheName, assets) {
  const cache = await caches.open(cacheName);
  await Promise.allSettled(
    assets.map(async asset => {
      try {
        const req = new Request(asset, { cache: "reload" });
        const res = await fetch(req);
        if (res && res.status === 200 && res.type !== "opaque") {
          await cache.put(asset, res);
        }
      } catch (_) {}
    })
  );
}

self.addEventListener("install", event => {
  event.waitUntil(precacheCoreAssets(CACHE_NAME, CORE_ASSETS));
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
  if (url.pathname.includes("OneSignal")) return;

  const isNetworkFirstAsset =
    event.request.mode === "navigate" ||
    url.pathname.endsWith(".html") ||
    url.pathname.endsWith(".json") ||
    url.pathname.endsWith(".js") ||
    url.pathname.endsWith(".css");

  if (isNetworkFirstAsset) {
    event.respondWith(
      (async () => {
        try {
          const networkResponse = await fetch(event.request);
          await cachePutSafe(CACHE_NAME, event.request, networkResponse);
          return networkResponse;
        } catch (_) {
          const cached =
            (await caches.match(event.request, { ignoreSearch: true })) ||
            (await caches.match("./index.html", { ignoreSearch: true })) ||
            (await caches.match("./", { ignoreSearch: true }));
          if (cached) return cached;
          if (event.request.mode === "navigate" || (event.request.headers.get("accept") || "").includes("text/html")) {
            return new Response(
              "<!DOCTYPE html><html lang='ar' dir='rtl'><head><meta charset='UTF-8'><meta name='viewport' content='width=device-width,initial-scale=1.0'><title>متجر كارامل - وضع عدم الاتصال</title></head><body style='font-family:sans-serif;text-align:center;padding:40px;background:#110f0d;color:#fff;'><h2>أنت غير متصل بالإنترنت حالياً</h2><p>يرجى التحقق من الاتصال والمحاولة مرة أخرى.</p><button onclick='location.reload()' style='padding:10px 20px;border-radius:8px;border:0;cursor:pointer;font-weight:bold;'>إعادة المحاولة</button></body></html>",
              { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } }
            );
          }
          return new Response(JSON.stringify({ offline: true }), {
            status: 503,
            headers: { "Content-Type": "application/json; charset=utf-8" }
          });
        }
      })()
    );
    return;
  }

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
