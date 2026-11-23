// Uso: node tools/chibi-vistas.js salida.png [zoom] [aspecto JSON]  -> por escuela: frente, costado, espalda, paso 1, paso 2, lanzar
const fs = require("fs"), zlib = require("zlib"), C = require("../client/chibi.js");
const zoom = +process.argv[3] || 8, look = process.argv[4] ? JSON.parse(process.argv[4]) : {};
const cols = [["front", 0, 0], ["side", 0, 0], ["back", 0, 0], ["front", 1, 0], ["side", 2, 0], ["side", 0, 1]];
const W = C.PW * cols.length * zoom, H = C.PH * C.SCHOOLS.length * zoom, px = Buffer.alloc(W * H * 4);
for (let i = 0; i < px.length; i += 4) { px[i] = 122; px[i + 1] = 154; px[i + 2] = 90; px[i + 3] = 255; }
C.SCHOOLS.forEach((s, r) => cols.forEach(([v, st, ca], c) => {
  const d = C.frameData(s, look, v, st, ca);
  for (let y = 0; y < C.PH; y++) for (let x = 0; x < C.PW; x++) { const a = d.slice((y * C.PW + x) * 4, (y * C.PW + x) * 4 + 4); if (!a[3]) continue;
    for (let dy = 0; dy < zoom; dy++) for (let dx = 0; dx < zoom; dx++) px.set(a, (((r * C.PH + y) * zoom + dy) * W + (c * C.PW + x) * zoom + dx) * 4); }
}));
const crcT = new Int32Array(256).map((_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; });
const crc = b => { let c = -1; for (const v of b) c = crcT[(c ^ v) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]), cr = Buffer.alloc(4); cr.writeUInt32BE(crc(td)); return Buffer.concat([l, td, cr]); };
const raw = Buffer.alloc((W * 4 + 1) * H); for (let y = 0; y < H; y++) { raw[y * (W * 4 + 1)] = 0; px.copy(raw, y * (W * 4 + 1) + 1, y * W * 4, (y + 1) * W * 4); }
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 6;
fs.writeFileSync(process.argv[2], Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]));
