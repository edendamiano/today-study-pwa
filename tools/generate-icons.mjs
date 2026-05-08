import { mkdir, writeFile } from "node:fs/promises";
import { deflateSync } from "node:zlib";

const outputDir = new URL("../public/assets/icons/", import.meta.url);

await mkdir(outputDir, { recursive: true });
await Promise.all([
  writeIcon("icon-192.png", 192),
  writeIcon("icon-512.png", 512),
  writeIcon("apple-touch-icon.png", 180)
]);

async function writeIcon(name, size) {
  const png = createPng(size, size, (x, y) => drawPixel(x, y, size));
  await writeFile(new URL(name, outputDir), png);
}

function drawPixel(x, y, size) {
  const padding = size * 0.08;
  const radius = size * 0.22;
  const base = roundedRectMask(x, y, padding, padding, size - padding * 2, size - padding * 2, radius);
  if (base === 0) {
    return [0, 0, 0, 0];
  }

  const gx = x / Math.max(1, size - 1);
  const gy = y / Math.max(1, size - 1);
  let color = lerpColor([250, 36, 79], [18, 17, 19], (gx + gy) / 1.7);

  const cyanCard = rotatedRectMask(x, y, size * 0.63, size * 0.57, size * 0.45, size * 0.34, 0.2, size * 0.05);
  const purpleCard = rotatedRectMask(x, y, size * 0.38, size * 0.52, size * 0.36, size * 0.48, -0.24, size * 0.06);
  const pinkCard = rotatedRectMask(x, y, size * 0.52, size * 0.43, size * 0.44, size * 0.54, 0.12, size * 0.07);

  if (purpleCard > 0) {
    color = mix(color, lerpColor([124, 44, 255], [38, 98, 255], gy), purpleCard * 0.9);
  }
  if (pinkCard > 0) {
    color = mix(color, lerpColor([255, 122, 89], [250, 36, 79], gy), pinkCard * 0.94);
  }
  if (cyanCard > 0) {
    color = mix(color, lerpColor([45, 212, 191], [37, 99, 235], gy), cyanCard * 0.96);
  }

  const shine = Math.max(0, 1 - distance(x, y, size * 0.53, size * 0.29) / (size * 0.18));
  color = mix(color, [255, 255, 255], shine * 0.2);

  return [Math.round(color[0]), Math.round(color[1]), Math.round(color[2]), 255];
}

function createPng(width, height, pixel) {
  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);

  for (let y = 0; y < height; y += 1) {
    raw[y * stride] = 0;
    for (let x = 0; x < width; x += 1) {
      const [r, g, b, a] = pixel(x, y);
      const index = y * stride + 1 + x * 4;
      raw[index] = r;
      raw[index + 1] = g;
      raw[index + 2] = b;
      raw[index + 3] = a;
    }
  }

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", Buffer.concat([
      uint32(width),
      uint32(height),
      Buffer.from([8, 6, 0, 0, 0])
    ])),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0))
  ]);
}

function chunk(type, data) {
  const typeBuffer = Buffer.from(type);
  return Buffer.concat([
    uint32(data.length),
    typeBuffer,
    data,
    uint32(crc32(Buffer.concat([typeBuffer, data])))
  ]);
}

function uint32(value) {
  const buffer = Buffer.alloc(4);
  buffer.writeUInt32BE(value >>> 0);
  return buffer;
}

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let i = 0; i < 8; i += 1) {
      crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function roundedRectMask(x, y, left, top, width, height, radius) {
  const right = left + width;
  const bottom = top + height;
  if (x < left || x > right || y < top || y > bottom) {
    return 0;
  }

  const cx = Math.max(left + radius, Math.min(x, right - radius));
  const cy = Math.max(top + radius, Math.min(y, bottom - radius));
  const edge = distance(x, y, cx, cy) - radius;
  return clamp(1 - edge, 0, 1);
}

function rotatedRectMask(x, y, cx, cy, width, height, angle, radius) {
  const dx = x - cx;
  const dy = y - cy;
  const cos = Math.cos(-angle);
  const sin = Math.sin(-angle);
  const rx = dx * cos - dy * sin + width / 2;
  const ry = dx * sin + dy * cos + height / 2;
  return roundedRectMask(rx, ry, 0, 0, width, height, radius);
}

function lerpColor(a, b, t) {
  return a.map((value, index) => value + (b[index] - value) * clamp(t, 0, 1));
}

function mix(a, b, amount) {
  return a.map((value, index) => value + (b[index] - value) * clamp(amount, 0, 1));
}

function distance(x1, y1, x2, y2) {
  return Math.hypot(x1 - x2, y1 - y2);
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}
