// Génère les icônes PWA (PNG) sans dépendance : fond bleu, bonnet de diplômé blanc.
import zlib from 'node:zlib';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const out = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');
const crcT = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc = (b) => { let c = -1; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
function png(size) {
  const px = Buffer.alloc(size * size * 3);
  const inTri = (x, y, a, b, c) => { const s = (p, q, r) => (p[0] - r[0]) * (q[1] - r[1]) - (q[0] - r[0]) * (p[1] - r[1]); const P = [x, y]; const d1 = s(P, a, b), d2 = s(P, b, c), d3 = s(P, c, a); return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0)); };
  const u = size / 100;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const X = x / u, Y = y / u; let white = false;
    // losange du bonnet
    if (inTri(X, Y, [50, 24], [90, 44], [50, 64]) || inTri(X, Y, [50, 24], [10, 44], [50, 64])) white = true;
    // base du bonnet
    if (X > 28 && X < 72 && Y > 54 && Y < 74 && Math.abs(X - 50) < 22 - (Y - 54) * 0.2 && Y > 52) white = white || (Y > 56);
    // gland
    if (X > 84 && X < 87 && Y > 44 && Y < 66) white = true;
    const i = (y * size + x) * 3;
    const col = white ? [255, 255, 255] : [47, 91, 234];
    px[i] = col[0]; px[i + 1] = col[1]; px[i + 2] = col[2];
  }
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) { raw[y * (size * 3 + 1)] = 0; px.copy(raw, y * (size * 3 + 1) + 1, y * size * 3, (y + 1) * size * 3); }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
for (const s of [180, 192, 512]) fs.writeFileSync(path.join(out, `icon-${s}.png`), png(s));
console.log('icônes générées');
