import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const dist = "dist";
const prefix = "/today-study-pwa/";
const html = readFileSync(join(dist, "index.html"), "utf8");
const assets = new Set([
  prefix,
  `${prefix}index.html`,
  `${prefix}manifest.webmanifest`,
  `${prefix}assets/icons/icon-192.png`,
  `${prefix}assets/icons/icon-512.png`,
  `${prefix}assets/icons/apple-touch-icon.png`
]);

for (const match of html.matchAll(/(?:src|href)="(\/today-study-pwa\/assets\/[^"]+)"/g)) {
  assets.add(match[1]);
}

const worker = `const CACHE_NAME = "today-study-pwa-v${Date.now()}";
const BASE_PATH = "/today-study-pwa/";
const APP_SHELL = ${JSON.stringify([...assets], null, 2)};

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") {
    return;
  }

  const requestUrl = new URL(request.url);
  if (requestUrl.origin !== self.location.origin || !requestUrl.pathname.startsWith(BASE_PATH)) {
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) {
        return cached;
      }

      return fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(request, copy);
          });
          return response;
        })
        .catch(() => caches.match(BASE_PATH).then((fallback) => fallback || caches.match(\`\${BASE_PATH}index.html\`)));
    })
  );
});
`;

writeFileSync(join(dist, "sw.js"), worker);
console.log("dist service worker updated");
