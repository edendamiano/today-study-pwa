import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("index exposes PWA metadata and registers the service worker", async () => {
  const html = await readFile("index.html", "utf8");
  const main = await readFile("src/main.jsx", "utf8");

  assert.match(html, /<link rel="manifest" href="%BASE_URL%manifest\.webmanifest">/);
  assert.match(html, /<meta name="theme-color" content="#fa244f">/);
  assert.match(html, /<meta name="apple-mobile-web-app-capable" content="yes">/);
  assert.match(html, /<meta name="apple-mobile-web-app-title" content="今天做什么">/);
  assert.match(html, /<link rel="apple-touch-icon" href="%BASE_URL%assets\/icons\/apple-touch-icon\.png">/);
  assert.match(main, /navigator\.serviceWorker\.register\(`\$\{import\.meta\.env\.BASE_URL\}sw\.js`\)/);
});

test("manifest is installable and uses relative icon paths for GitHub Pages", async () => {
  const manifest = JSON.parse(await readFile("public/manifest.webmanifest", "utf8"));

  assert.equal(manifest.name, "今天做什么");
  assert.equal(manifest.short_name, "今天做什么");
  assert.equal(manifest.start_url, "/today-study-pwa/");
  assert.equal(manifest.scope, "/today-study-pwa/");
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.background_color, "#121113");
  assert.equal(manifest.theme_color, "#fa244f");
  assert.ok(manifest.icons.some((icon) => icon.src === "/today-study-pwa/assets/icons/icon-192.png" && icon.sizes === "192x192"));
  assert.ok(manifest.icons.some((icon) => icon.src === "/today-study-pwa/assets/icons/icon-512.png" && icon.sizes === "512x512"));
});

test("service worker caches the app shell needed for offline launch", async () => {
  const worker = await readFile("public/sw.js", "utf8");
  const requiredAssets = [
    "${BASE_PATH}index.html",
    "${BASE_PATH}manifest.webmanifest",
    "${BASE_PATH}assets/index.js",
    "${BASE_PATH}assets/index.css",
    "${BASE_PATH}assets/icons/icon-192.png",
    "${BASE_PATH}assets/icons/icon-512.png",
    "${BASE_PATH}assets/icons/apple-touch-icon.png"
  ];

  for (const asset of requiredAssets) {
    assert.ok(worker.includes(`\`${asset}\``), `${asset} is missing from the precache list`);
  }

  assert.match(worker, /self\.addEventListener\("install"/);
  assert.match(worker, /self\.addEventListener\("fetch"/);
});
