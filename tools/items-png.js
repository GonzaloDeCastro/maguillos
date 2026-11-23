// Uso: node tools/items-png.js salida.png [zoom] -> los 4 objetos en comun / raro / epico, con 2 colores
const fs = require("fs"), zlib = require("zlib"), A = require("../client/itemart.js");
const zoom = +process.argv[3] || 8, slots = ["head", "body", "weapon", "ring"], rars = [[0, "#d8d8d8"], [1, "#6ec8ff"], [2, "#d070ff"]], cols = ["#c0392b", "#2c58b8"];
const S = 16, cw = S + 2, W = cw * slots.length * cols.length * zoom, H = cw * rars.length * zoom, px = Buffer.alloc(W * H * 4);
for (let i = 0; i < px.length; i += 4) { px[i] = 59; px[i + 1] = 110; px[i + 2] = 44; px[i + 3] = 255; }
const hx = s => { const n = parseInt(s.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255, 255]; };
cols.forEach((col, ci) => slots.forEach((sl, si) => rars.forEach(([r, rc], ri) => {
  const buf = new Map(), g = { fillStyle: "#000", fillRect(x, y, w, h) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) buf.set((y + j) * 100 + x + i, this.fillStyle); } };
  A.paint(g, sl, col, r, rc);
  const set = (x, y, c) => { for (let dy = 0; dy < zoom; dy++) for (let dx = 0; dx < zoom; dx++) px.set(c, ((ri * cw * zoom + (y + 1) * zoom + dy) * W + ((ci * slots.length + si) * cw * zoom + (x + 1) * zoom + dx)) * 4); };
  for (const [k, c] of buf) { const x = k % 100, y = Math.floor(k / 100); if (x >= 0 && x < S && y >= 0 && y < S) { for (const [ox, oy] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) if (!buf.has((y + oy) * 100 + x + ox)) set(x + ox, y + oy, hx(rc)); } }
  for (const [k, c] of buf) { const x = k % 100, y = Math.floor(k / 100); if (x >= 0 && x < S && y >= 0 && y < S) set(x, y, hx(c)); }
})));
const crcT = new Int32Array(256).map((_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; });
const crc = b => { let c = -1; for (const v of b) c = crcT[(c ^ v) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]), cr = Buffer.alloc(4); cr.writeUInt32BE(crc(td)); return Buffer.concat([l, td, cr]); };
const raw = Buffer.alloc((W * 4 + 1) * H); for (let y = 0; y < H; y++) { raw[y * (W * 4 + 1)] = 0; px.copy(raw, y * (W * 4 + 1) + 1, y * W * 4, (y + 1) * W * 4); }
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 6;
fs.writeFileSync(process.argv[2], Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]));
