// Procedural Japanese dark-leather coin tray icon (no external assets).
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function u32(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([u32(data.length), input, u32(crc32(input))]);
}

function clampByte(v) {
  return Math.max(0, Math.min(255, Math.round(v)));
}

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function roundedRectDist(px, py, cx, cy, hw, hh, r) {
  const dx = Math.abs(px - cx) - hw + r;
  const dy = Math.abs(py - cy) - hh + r;
  const ox = Math.max(dx, 0);
  const oy = Math.max(dy, 0);
  return Math.hypot(ox, oy) + Math.min(Math.max(dx, dy), 0) - r;
}

function blend(dst, src, a) {
  const k = clamp01(a);
  return [
    dst[0] * (1 - k) + src[0] * k,
    dst[1] * (1 - k) + src[1] * k,
    dst[2] * (1 - k) + src[2] * k
  ];
}

function drawIcon(n) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const cx = n / 2;
  const cy = n / 2;

  for (let y = 0; y < n; y++) {
    const row = y * (n * 3 + 1);
    data[row] = 0;
    for (let x = 0; x < n; x++) {
      const px = x + 0.5;
      const py = y + 0.5;
      const sheen = Math.max(0, 1 - Math.hypot((px - n * 0.25) / n, (py - n * 0.2) / n) * 1.1);
      let c = [29 + sheen * 16, 24 + sheen * 12, 20 + sheen * 9];

      const dOuter = roundedRectDist(px, py, cx, cy, n * 0.41, n * 0.31, n * 0.08);
      if (dOuter <= 0.8) {
        c = blend(c, [48, 39, 32], 0.5 - dOuter);
      }

      const dStitch = roundedRectDist(px, py, cx, cy, n * 0.365, n * 0.265, n * 0.06);
      if (Math.abs(dStitch) < n * 0.008) {
        const angle = Math.atan2(py - cy, px - cx);
        if (Math.sin(angle * 28 + (px + py) * 0.05) > 0) {
          c = blend(c, [196, 157, 86], 0.82);
        }
      }

      const dInner = roundedRectDist(px, py, cx, cy, n * 0.33, n * 0.23, n * 0.05);
      if (dInner <= 0.8) {
        const insetShade = dInner > -n * 0.025 ? -6 : 0;
        c = blend(c, [20 + insetShade, 16 + insetShade, 13 + insetShade], 0.5 - dInner);
      }

      const dBill = roundedRectDist(px, py, n * 0.38, n * 0.50, n * 0.145, n * 0.085, n * 0.015);
      if (dBill <= 0.8) {
        const a = clamp01(0.5 - dBill);
        c = blend(c, [152, 62, 60], a);
        const dBillLine = roundedRectDist(px, py, n * 0.38, n * 0.50, n * 0.115, n * 0.058, n * 0.008);
        if (Math.abs(dBillLine) < n * 0.007) {
          c = blend(c, [235, 214, 198], 0.65 * a);
        }
      }

      const dist50 = Math.hypot(px - n * 0.62, py - n * 0.44);
      const r50 = n * 0.098;
      if (dist50 <= r50 + 0.8) {
        const a = clamp01(r50 + 0.5 - dist50);
        const rim = dist50 > r50 * 0.82 ? [232, 201, 130] : [196, 157, 78];
        const gl = (1 - (py - (n * 0.44 - r50)) / (2 * r50)) * 18;
        c = blend(c, [rim[0] + gl, rim[1] + gl * 0.9, rim[2] + gl * 0.6], a);
      }

      const dist10 = Math.hypot(px - n * 0.66, py - n * 0.59);
      const r10 = n * 0.078;
      if (dist10 <= r10 + 0.8) {
        const a = clamp01(r10 + 0.5 - dist10);
        const rim = dist10 > r10 * 0.80 ? [224, 229, 235] : [170, 177, 186];
        c = blend(c, rim, a);
      }

      const off = row + 1 + x * 3;
      data[off] = clampByte(c[0]);
      data[off + 1] = clampByte(c[1]);
      data[off + 2] = clampByte(c[2]);
    }
  }

  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([u32(n), u32(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}

mkdirSync('icons', { recursive: true });
for (const size of [180, 192, 512]) drawIcon(size);
console.log('Generated icons/app-180.png, app-192.png, app-512.png');
