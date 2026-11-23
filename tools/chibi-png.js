// Uso: node tools/chibi-png.js salida.png [zoom]  -> hoja de prueba con las 5 escuelas y varios aspectos
const fs = require("fs"), zlib = require("zlib"), C = require("../client/chibi.js");
const zoom = +process.argv[3] || 10, looks = [
  {}, { b: 0, hs: 0, s: 2, es: 1, sk: 0 }, { b: 2, hs: 2, hc: 3, s: 4, es: 2, e: 1 }, { b: 0, hs: 2, hc: 5, s: 1, es: 3, e: 2 }
];
const cw = C.W + 2, ch = C.H + 2, W = cw * C.SCHOOLS.length * zoom, H = ch * looks.length * zoom, px = Buffer.alloc(W * H * 4);
for (let i = 0; i < px.length; i += 4) { px[i] = 122; px[i + 1] = 154; px[i + 2] = 90; px[i + 3] = 255; }
looks.forEach((look, r) => C.SCHOOLS.forEach((s, c) => {
  const im = C.make(s, look);
  for (let y = 0; y < im.h; y++) for (let x = 0; x < im.w; x++) { const a = im.data.slice((y * im.w + x) * 4, (y * im.w + x) * 4 + 4); if (!a[3]) continue;
    for (let dy = 0; dy < zoom; dy++) for (let dx = 0; dx < zoom; dx++) px.set(a, (((r * ch + y + 1) * zoom + dy) * W + (c * cw + x + 1) * zoom + dx) * 4); }
}));
const crcT = new Int32Array(256).map((_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; });
const crc = b => { let c = -1; for (const v of b) c = crcT[(c ^ v) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]), cr = Buffer.alloc(4); cr.writeUInt32BE(crc(td)); return Buffer.concat([l, td, cr]); };
const raw = Buffer.alloc((W * 4 + 1) * H); for (let y = 0; y < H; y++) { raw[y * (W * 4 + 1)] = 0; px.copy(raw, y * (W * 4 + 1) + 1, y * W * 4, (y + 1) * W * 4); }
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 6;
fs.writeFileSync(process.argv[2], Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]));
