import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const dist = "dist";
const prefix = "/today-study-pwa/";
const required = [
  "index.html",
  "manifest.webmanifest",
  "sw.js",
  "assets/index.js",
  "assets/icons/icon-192.png",
  "assets/icons/icon-512.png",
  "assets/icons/apple-touch-icon.png"
];

for (const path of required) {
  assertExists(path);
}

const html = readFileSync(join(dist, "index.html"), "utf8");
const manifest = JSON.parse(readFileSync(join(dist, "manifest.webmanifest"), "utf8"));
const worker = readFileSync(join(dist, "sw.js"), "utf8");

for (const path of [
  "manifest.webmanifest",
  "assets/icons/apple-touch-icon.png"
]) {
  if (!html.includes(`${prefix}${path}`)) {
    fail(`index.html does not reference ${prefix}${path}`);
  }
}

const assetMatches = [...html.matchAll(/(?:src|href)="\/today-study-pwa\/(assets\/[^"]+)"/g)].map((match) => match[1]);
if (!assetMatches.some((path) => path.endsWith(".js"))) {
  fail("index.html does not reference a built JS asset");
}
if (!assetMatches.some((path) => path.endsWith(".css"))) {
  fail("index.html does not reference a built CSS asset");
}
for (const path of assetMatches) {
  assertExists(path);
}

if (manifest.start_url !== prefix || manifest.scope !== prefix) {
  fail("manifest start_url/scope must match /today-study-pwa/");
}

for (const path of ["manifest.webmanifest", ...assetMatches, "assets/icons/icon-192.png", "assets/icons/icon-512.png", "assets/icons/apple-touch-icon.png"]) {
  if (!worker.includes(`${prefix}${path}`)) {
    fail(`sw.js does not cache ${prefix}${path}`);
  }
}

console.log("dist static paths verified");

function assertExists(path) {
  if (!existsSync(join(dist, path))) {
    fail(`${path} is missing from dist`);
  }
}

function fail(message) {
  console.error(message);
  process.exit(1);
}
