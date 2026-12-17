import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ASSETS_DIR = path.resolve(process.cwd(), 'apps/mobile/assets');
fs.mkdirSync(ASSETS_DIR, { recursive: true });

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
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
    raw[y * (stride + 1)] = 0; // filter None
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }

  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    sig,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function blendPixel(rgba, idx, r, g, b, a) {
  if (a <= 0) return;
  const alpha = Math.min(1, a);
  const dstA = rgba[idx + 3] / 255;
  const outA = alpha + dstA * (1 - alpha);
  if (outA <= 0) return;
  rgba[idx] = Math.round((r * alpha + rgba[idx] * dstA * (1 - alpha)) / outA);
  rgba[idx + 1] = Math.round((g * alpha + rgba[idx + 1] * dstA * (1 - alpha)) / outA);
  rgba[idx + 2] = Math.round((b * alpha + rgba[idx + 2] * dstA * (1 - alpha)) / outA);
  rgba[idx + 3] = Math.round(outA * 255);
}

/**
 * Signed distance to an axis-aligned square centered at (0,0) of half-size h.
 */
function sdSquare(x, y, h) {
  const dx = Math.abs(x) - h;
  const dy = Math.abs(y) - h;
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0);
}

/**
 * Signed distance to Rub el Hizb (8-pointed Islamic star: union of square + 45-deg rotated square).
 */
function sdRubElHizb(x, y, h) {
  const d1 = sdSquare(x, y, h);
  const rx = (x + y) * Math.SQRT1_2;
  const ry = (y - x) * Math.SQRT1_2;
  const d2 = sdSquare(rx, ry, h);
  return Math.min(d1, d2);
}

/**
 * Renders the WIRD brand emblem (Rub el Hizb geometric frame + golden crescent & star).
 */
function renderWirdAsset({
  size,
  transparentBg,
  monochromeWhite = false,
  scale = 1.0,
}) {
  const rgba = Buffer.alloc(size * size * 4);
  const cx = size / 2;
  const cy = size / 2;
  const unit = (size / 2) * scale;
  const aa = 1.5;

  // Official WIRD Brand Colors
  const bgDark = [11, 33, 27]; // #0B211B
  const bgMid = [21, 59, 48]; // #153B30
  const gold = monochromeWhite ? [255, 255, 255] : [199, 164, 91]; // #C7A45B
  const goldSoft = monochromeWhite ? [255, 255, 255] : [216, 190, 131]; // #D8BE83
  const ivory = monochromeWhite ? [255, 255, 255] : [245, 240, 229]; // #F5F0E5

  const starHalf = unit * 0.56;
  const ringThickness = Math.max(2, unit * 0.055);
  const innerStarHalf = unit * 0.44;
  const innerThickness = Math.max(1.5, unit * 0.022);

  // Crescent geometry centered slightly left so it opens gracefully toward top-right
  const cOuterR = unit * 0.25;
  const cCutR = unit * 0.21;
  const cCutDx = unit * 0.095;
  const cCutDy = -unit * 0.045;

  // Small 8-point star jewel nestled in the crescent opening
  const jewelX = unit * 0.135;
  const jewelY = -unit * 0.06;
  const jewelH = unit * 0.052;

  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const idx = (py * size + px) * 4;
      const x = px + 0.5 - cx;
      const y = py + 0.5 - cy;
      const dist = Math.hypot(x, y);

      if (!transparentBg) {
        // Subtle radial emerald vignette (#153B30 center -> #0B211B edges)
        const t = Math.min(1, dist / (size * 0.62));
        const r = Math.round(bgMid[0] * (1 - t) + bgDark[0] * t);
        const g = Math.round(bgMid[1] * (1 - t) + bgDark[1] * t);
        const b = Math.round(bgMid[2] * (1 - t) + bgDark[2] * t);
        rgba[idx] = r;
        rgba[idx + 1] = g;
        rgba[idx + 2] = b;
        rgba[idx + 3] = 255;
      }

      // Outer Rub el Hizb stroke
      const dOuter = Math.abs(sdRubElHizb(x, y, starHalf)) - ringThickness / 2;
      if (dOuter < aa) {
        const alpha = Math.max(0, Math.min(1, (aa - dOuter) / (2 * aa)));
        blendPixel(rgba, idx, gold[0], gold[1], gold[2], alpha);
      }

      // Inner delicate Rub el Hizb hairline
      const dInner = Math.abs(sdRubElHizb(x, y, innerStarHalf)) - innerThickness / 2;
      if (dInner < aa) {
        const alpha = Math.max(0, Math.min(1, (aa - dInner) / (2 * aa))) * 0.68;
        blendPixel(rgba, idx, goldSoft[0], goldSoft[1], goldSoft[2], alpha);
      }

      // Crescent fill (outer circle minus offset inner circle)
      const dC1 = dist - cOuterR;
      const dC2 = Math.hypot(x - cCutDx, y - cCutDy) - cCutR;
      const dCrescent = Math.max(dC1, -dC2);
      if (dCrescent < aa) {
        const alpha = Math.max(0, Math.min(1, (aa - dCrescent) / (2 * aa)));
        blendPixel(rgba, idx, ivory[0], ivory[1], ivory[2], alpha);
      }

      // Jewel star
      const dJewel = sdRubElHizb(x - jewelX, y - jewelY, jewelH);
      if (dJewel < aa) {
        const alpha = Math.max(0, Math.min(1, (aa - dJewel) / (2 * aa)));
        blendPixel(rgba, idx, goldSoft[0], goldSoft[1], goldSoft[2], alpha);
      }
    }
  }

  return encodePng(size, size, rgba);
}

const files = [
  {
    name: 'icon.png',
    opts: { size: 1024, transparentBg: false, scale: 0.92 },
  },
  {
    name: 'adaptive-icon.png',
    opts: { size: 1024, transparentBg: true, scale: 0.68 },
  },
  {
    name: 'splash-icon.png',
    opts: { size: 1024, transparentBg: true, scale: 0.78 },
  },
  {
    name: 'notification-icon.png',
    opts: { size: 96, transparentBg: true, monochromeWhite: true, scale: 0.92 },
  },
];

for (const f of files) {
  const png = renderWirdAsset(f.opts);
  const outPath = path.join(ASSETS_DIR, f.name);
  fs.writeFileSync(outPath, png);
  console.log(`Generated ${f.name} (${f.opts.size}x${f.opts.size}, ${(png.length / 1024).toFixed(1)} KB)`);
}
