const CACHE_VERSION = "skillbarter-v1";
const STATIC_CACHE = `${CACHE_VERSION}-static`;
const PUBLIC_PAGE_CACHE = `${CACHE_VERSION}-public-pages`;

const PRECACHE_URLS = [
  "/offline",
  "/manifest.webmanifest",
  "/favicon.svg",
  "/icons/icon-192x192.png",
  "/icons/icon-512x512.png",
  "/apple-touch-icon.png",
];

// Only public informational routes may ever be cached for offline fallback.
const PUBLIC_CACHEABLE_PATHS = new Set([
  "/",
  "/about",
  "/offline",
  "/support/faq",
  "/support/support",
]);

// Authenticated, user-specific, and sensitive routes must NEVER be cached.
const NEVER_CACHE_PREFIXES = [
  "/api/",
  "/dashboard",
  "/discover",
  "/matches",
  "/exchanges",
  "/messages",
  "/notifications",
  "/profile",
  "/skills",
  "/connections",
  "/community",
  "/feed",
  "/safety",
  "/settings",
  "/admin",
  "/onboarding",
  "/trust",
  "/monetization",
  "/invite",
  "/feedback",
  "/workshops",
  "/login",
  "/register",
  "/signup",
  "/verify-email",
  "/forgot-password",
  "/reset-password",
];

function isNeverCachePath(pathname) {
  return NEVER_CACHE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(prefix + "/") || pathname.startsWith(prefix),
  );
}

function isStaticAsset(pathname) {
  return (
    pathname.startsWith("/_next/static/") ||
    pathname.startsWith("/icons/") ||
    pathname.startsWith("/images/") ||
    pathname === "/favicon.svg" ||
    pathname === "/apple-touch-icon.png" ||
    pathname === "/manifest.webmanifest"
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) =>
      Promise.allSettled(
        PRECACHE_URLS.map((url) =>
          fetch(new Request(url, { cache: "reload" })).then((response) => {
            if (response.ok) return cache.put(url, response);
            return undefined;
          }),
        ),
      ),
    ),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const cacheNames = await caches.keys();
      await Promise.all(
        cacheNames
          .filter((name) => name !== STATIC_CACHE && name !== PUBLIC_PAGE_CACHE)
          .map((name) => caches.delete(name)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Never cache or intercept API responses (auth, OTP, messages, profiles, admin, etc.)
  if (url.pathname.startsWith("/api/") || request.headers.has("Authorization")) {
    return;
  }

  // Cache-First for versioned public static assets
  if (isStaticAsset(url.pathname)) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response.ok && response.type === "basic") {
            const copy = response.clone();
            caches.open(STATIC_CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        });
      }),
    );
    return;
  }

  // Navigation requests
  if (request.mode === "navigate") {
    const canCachePublicPage =
      PUBLIC_CACHEABLE_PATHS.has(url.pathname) && !isNeverCachePath(url.pathname);

    event.respondWith(
      fetch(request)
        .then((response) => {
          if (canCachePublicPage && response.ok && response.type === "basic") {
            const copy = response.clone();
            caches.open(PUBLIC_PAGE_CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          if (canCachePublicPage) {
            const cachedPage = await caches.match(request);
            if (cachedPage) return cachedPage;
          }
          const offlineFallback = await caches.match("/offline");
          return (
            offlineFallback ||
            new Response("Offline — please reconnect to use SkillBarter.", {
              status: 503,
              headers: { "Content-Type": "text/plain; charset=utf-8" },
            })
          );
        }),
    );
  }
});
