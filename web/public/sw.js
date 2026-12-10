/*
 * Trunçgil İSG service worker (implementation plan, section 11.2).
 * - Built JS and CSS (/_next/static, hashed and immutable): cache first.
 * - Pages: network first; the last copy of each visited page opens when offline, so the report
 *   form can be filled without a connection and its report waits in IndexedDB.
 * - Catalog (sites, categories): network first with a cached copy for offline use.
 * - Every other API call, sign-in route and upload: network only, never cached.
 */
const VERSION = "v1";
const STATIC_CACHE = `isg-static-${VERSION}`;
const PAGE_CACHE = `isg-pages-${VERSION}`;
const DATA_CACHE = `isg-data-${VERSION}`;
const OFFLINE_PAGES = ["/bildirimler/yeni", "/bildirimlerim"];

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("isg-") && !key.endsWith(VERSION))
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) {
    const cache = await caches.open(STATIC_CACHE);
    cache.put(request, response.clone());
  }
  return response;
}

async function networkFirst(request, cacheName, fallbacks = []) {
  try {
    const response = await fetch(request);
    if (response.ok && response.type === "basic" && !response.redirected) {
      const cache = await caches.open(cacheName);
      cache.put(request, response.clone());
    }
    return response;
  } catch (error) {
    // Next varies pages on its router headers; a full page load matches any stored copy.
    const navigate = request.mode === "navigate";
    const cached = await caches.match(request, { ignoreSearch: navigate, ignoreVary: navigate });
    if (cached) return cached;
    for (const url of fallbacks) {
      const fallback = await caches.match(url, { ignoreVary: true });
      if (fallback) return fallback;
    }
    throw error;
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (["/_next/static/", "/icons/", "/maplibre/"].some((p) => url.pathname.startsWith(p))) {
    event.respondWith(cacheFirst(request));
    return;
  }
  if (url.pathname.startsWith("/api/bff/catalog/")) {
    event.respondWith(networkFirst(request, DATA_CACHE));
    return;
  }
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/_next/")) return;

  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request, PAGE_CACHE, [...OFFLINE_PAGES, "/"]));
    // While signed in and online, keep the report form and the list ready for offline use.
    if (!url.pathname.startsWith("/giris")) event.waitUntil(warmPages());
  }
});

let lastWarm = 0;

async function warmPages() {
  if (Date.now() - lastWarm < 10 * 60 * 1000) return;
  lastWarm = Date.now();
  const cache = await caches.open(PAGE_CACHE);
  await Promise.all(
    OFFLINE_PAGES.map(async (path) => {
      try {
        const response = await fetch(path, { credentials: "same-origin" });
        // A redirect means the session is over (login page): keep the previous copy.
        if (response.ok && !response.redirected) await cache.put(path, response);
      } catch {
        // Offline right now; the next visit tries again.
      }
    }),
  );
}

self.addEventListener("message", (event) => {
  if (event.data === "clear-pages") {
    // Sent on sign-out: pages of the previous user must not open offline for the next one.
    lastWarm = 0;
    event.waitUntil(Promise.all([caches.delete(PAGE_CACHE), caches.delete(DATA_CACHE)]));
  }
});
