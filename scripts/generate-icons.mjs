import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const outDir = path.resolve(process.cwd(), 'public', 'icons');
fs.mkdirSync(outDir, { recursive: true });

// Minimal SVG logo — sleek precision camera aperture on dark charcoal canvas
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#171a24"/>
      <stop offset="100%" stop-color="#0b0c10"/>
    </linearGradient>
    <linearGradient id="ring" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#7c9cff"/>
      <stop offset="55%" stop-color="#6b7bff"/>
      <stop offset="100%" stop-color="#9e7bff"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="108" fill="url(#bg)"/>
  <circle cx="256" cy="256" r="154" fill="none" stroke="url(#ring)" stroke-width="20"/>
  <circle cx="256" cy="256" r="96" fill="none" stroke="#2c3347" stroke-width="10"/>
  <g stroke="url(#ring)" stroke-width="12" stroke-linecap="round" opacity="0.92">
    <line x1="256" y1="112" x2="314" y2="206"/>
    <line x1="380" y1="184" x2="296" y2="256"/>
    <line x1="380" y1="328" x2="270" y2="306"/>
    <line x1="256" y1="400" x2="198" y2="306"/>
    <line x1="132" y1="328" x2="216" y2="256"/>
    <line x1="132" y1="184" x2="242" y2="206"/>
  </g>
  <circle cx="256" cy="256" r="34" fill="url(#ring)"/>
  <circle cx="246" cy="246" r="10" fill="#eef2ff" opacity="0.8"/>
</svg>
`;
fs.writeFileSync(path.join(outDir, 'favicon.svg'), svg, 'utf8');

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function renderIcon(size, maskable) {
  const buf = Buffer.alloc(size * size * 4);
  const cx = size / 2;
  const cy = size / 2;
  const scale = maskable ? 0.72 : 0.88;
  const outerR = size * 0.34 * scale;
  const outerW = size * 0.045 * scale;
  const innerR = size * 0.21 * scale;
  const innerW = size * 0.02 * scale;
  const dotR = size * 0.08 * scale;
  const cornerR = maskable ? 0 : size * 0.21;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const u = x / size;
      const v = y / size;
      const diag = (u + v) * 0.5;

      // Rounded rect alpha
      let bgAlpha = 1;
      if (cornerR > 0) {
        const dx = Math.max(Math.abs(x + 0.5 - cx) - (size / 2 - cornerR), 0);
        const dy = Math.max(Math.abs(y + 0.5 - cy) - (size / 2 - cornerR), 0);
        const distCorner = Math.hypot(dx, dy);
        bgAlpha = 1 - smoothstep(cornerR - 1.2, cornerR + 1.2, distCorner);
      }

      // Base dark charcoal gradient
      let r = lerp(23, 11, diag);
      let g = lerp(26, 12, diag);
      let b = lerp(36, 16, diag);

      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);

      // Subtle ambient radial halo
      const halo = Math.max(0, 1 - d / (size * 0.45));
      r += halo * 16;
      g += halo * 22;
      b += halo * 46;

      // Accent gradient (blue -> violet)
      const ar = lerp(124, 158, diag);
      const ag = lerp(156, 123, diag);
      const ab = lerp(255, 255, diag);

      // Inner muted ring
      const iMask = 1 - smoothstep(innerW * 0.5 - 1, innerW * 0.5 + 1, Math.abs(d - innerR));
      if (iMask > 0) {
        r = lerp(r, 52, iMask * 0.85);
        g = lerp(g, 60, iMask * 0.85);
        b = lerp(b, 86, iMask * 0.85);
      }

      // Outer gradient ring
      const oMask = 1 - smoothstep(outerW * 0.5 - 1.2, outerW * 0.5 + 1.2, Math.abs(d - outerR));
      if (oMask > 0) {
        r = lerp(r, ar, oMask);
        g = lerp(g, ag, oMask);
        b = lerp(b, ab, oMask);
      }

      // 6 aperture blade notches between inner and outer ring
      const angle = Math.atan2(y + 0.5 - cy, x + 0.5 - cx);
      if (d > innerR * 0.6 && d < outerR - outerW * 0.35) {
        for (let k = 0; k < 6; k++) {
          const theta = (k * Math.PI) / 3 + 0.35;
          const x1 = cx + Math.cos(theta) * (dotR * 1.1);
          const y1 = cy + Math.sin(theta) * (dotR * 1.1);
          const x2 = cx + Math.cos(theta + 0.62) * (outerR * 0.94);
          const y2 = cy + Math.sin(theta + 0.62) * (outerR * 0.94);
          const vx = x2 - x1;
          const vy = y2 - y1;
          const t = Math.max(0, Math.min(1, ((x - x1) * vx + (y - y1) * vy) / (vx * vx + vy * vy)));
          const segD = Math.hypot(x - (x1 + t * vx), y - (y1 + t * vy));
          const bMask = 1 - smoothstep(size * 0.011 * scale, size * 0.017 * scale, segD);
          if (bMask > 0) {
            r = lerp(r, ar, bMask * 0.9);
            g = lerp(g, ag, bMask * 0.9);
            b = lerp(b, ab, bMask * 0.9);
          }
        }
      }

      // Center core
      const cMask = 1 - smoothstep(dotR - 1.2, dotR + 1.2, d);
      if (cMask > 0) {
        r = lerp(r, ar, cMask);
        g = lerp(g, ag, cMask);
        b = lerp(b, ab, cMask);
        const glint = Math.hypot(x - (cx - dotR * 0.28), y - (cy - dotR * 0.28));
        const gMask = 1 - smoothstep(dotR * 0.2, dotR * 0.42, glint);
        if (gMask > 0) {
          r = lerp(r, 238, gMask * 0.72 * cMask);
          g = lerp(g, 242, gMask * 0.72 * cMask);
          b = lerp(b, 255, gMask * 0.72 * cMask);
        }
      }

      void angle;
      buf[idx] = Math.max(0, Math.min(255, Math.round(r)));
      buf[idx + 1] = Math.max(0, Math.min(255, Math.round(g)));
      buf[idx + 2] = Math.max(0, Math.min(255, Math.round(b)));
      buf[idx + 3] = Math.round(bgAlpha * 255);
    }
  }

  return encodePng(size, size, buf);
}

fs.writeFileSync(path.join(outDir, 'pwa-192x192.png'), renderIcon(192, false));
fs.writeFileSync(path.join(outDir, 'pwa-512x512.png'), renderIcon(512, false));
fs.writeFileSync(path.join(outDir, 'maskable-512x512.png'), renderIcon(512, true));
fs.writeFileSync(path.join(outDir, 'apple-touch-icon.png'), renderIcon(180, false));
console.log('Generated PWA icons in', outDir);
