// Paisaje detallado: arboles, rocas y cactus altos (tapan al que pasa por detras), detalles del suelo, adornos de la base,
// el mercader, las monedas, las luces y el clima de cada zona. Todo dibujado por codigo, al doble de resolucion.
(function () {
  "use strict";
  const D = ArcData, TS = D.TS, cache = {}, H = (a, b, s) => D.hash2(a, b, s);
  const mk = (w, h, fn) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); fn(g); return c; };
  const E = (g, c, x, y, rx, ry) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
  const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const P = (g, c, pts) => { g.fillStyle = c; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill(); };
  const L = (g, c, x1, y1, x2, y2, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = "round"; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };

  // bordes nitidos y contorno oscuro, como el resto del arte
  function pixel(cv, outline) {
    const g = cv.getContext("2d"), w = cv.width, h = cv.height, id = g.getImageData(0, 0, w, h), d = id.data;
    for (let i = 3; i < d.length; i += 4) d[i] = d[i] < 110 ? 0 : 255;
    if (outline) { const a = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) a[i] = d[i * 4 + 3];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (a[i]) continue; if ((x && a[i - 1]) || (x < w - 1 && a[i + 1]) || (y && a[i - w]) || (y < h - 1 && a[i + w])) d.set([24, 16, 24, 255], i * 4); } }
    g.putImageData(id, 0, 0); return cv;
  }
  // copa de hojas: muchos racimos con tres tonos, luz arriba a la izquierda
  function foliage(g, cx, cy, rx, ry, pal, seed, n) {
    E(g, pal[0], cx, cy, rx, ry);
    for (let i = 0; i < n; i++) { const a = H(i, seed, 3) * 6.283, k = Math.sqrt(H(i, seed, 5)), x = cx + Math.cos(a) * k * rx * 0.92, y = cy + Math.sin(a) * k * ry * 0.92, light = -(x - cx) / rx - (y - cy) / ry * 1.4 + (H(i, seed, 7) - 0.5);
      const c = light > 0.7 ? pal[3] : light > 0 ? pal[2] : light > -0.7 ? pal[1] : pal[0]; E(g, c, x, y, 3.4, 2.8); if (light > 0.9) R(g, pal[4] || pal[3], x - 1, y - 2, 2, 1); }
  }
  const trunk = (g, x, y, w, h, c, l) => { P(g, c, [[x - w / 2, y - h], [x + w / 2, y - h], [x + w * 0.75, y], [x - w * 0.75, y]]); R(g, l, x - w / 2 + 1, y - h, 2, h - 2); for (let i = 3; i < h; i += 5) R(g, "rgba(0,0,0,.3)", x - 1, y - i, 3, 2); };

  // cada obstaculo alto: ancho y alto en pixeles dobles (el pie queda en el borde de abajo del casillero)
  const TALL = {
    1: [48, 64, 4, (g, v) => {
      if (v === 1) { trunk(g, 24, 62, 7, 16, "#4a3018", "#6a4826"); for (let i = 0; i < 4; i++) { const y = 14 + i * 12, w = 11 + i * 3.6; P(g, "#1e4a2a", [[24, y - 14], [24 + w, y + 6], [24 - w, y + 6]]); P(g, "#2f6e38", [[24, y - 14], [24 + 2, y + 4], [24 - w + 2, y + 5]]); for (let k = 0; k < 8; k++) R(g, k % 2 ? "#4a9448" : "#184024", 24 - w + 3 + H(k, i, 9) * w * 1.8, y - 3 + H(k, i, 11) * 8, 3, 2); } }
      else { trunk(g, 24, 62, 8, 24, "#5a3a1e", "#7a5430"); L(g, "#5a3a1e", 24, 46, 14, 36, 3); L(g, "#5a3a1e", 24, 44, 34, 34, 3);
        const pal = v === 3 ? ["#7a3a1a", "#a85a22", "#d08a2a", "#eab648", "#ffe08a"] : ["#1e4a1c", "#2f6a28", "#468a34", "#68ac42", "#9ad060"];
        foliage(g, 14, 32, 12, 11, pal, v * 3 + 1, 26); foliage(g, 34, 30, 12, 11, pal, v * 3 + 2, 26); foliage(g, 24, 19, 16, 15, pal, v * 3 + 3, 46);
        if (v === 2) for (let i = 0; i < 9; i++) { const x = 10 + H(i, 2, 13) * 28, y = 12 + H(i, 2, 15) * 26; E(g, "#c8303a", x, y, 2, 2); R(g, "#ff9a9a", x - 1, y - 1, 1, 1); } } }],
    13: [44, 56, 3, (g, v) => { trunk(g, 22, 54, 8, 34, "#2e2429", "#4e3e47"); for (const [x1, y1, x2, y2, w] of [[22, 32, 8, 18, 4], [8, 18, 6, 6, 2], [8, 18, 2, 20, 2], [22, 24, 36, 12, 4], [36, 12, 40, 2, 2], [36, 12, 42, 16, 2], [22, 20, 20, 4, 3], [22, 40, 34, 32, 2]]) L(g, "#2e2429", x1, y1 - v, x2, y2 + v, w); if (v === 1) { E(g, "#14101a", 22, 40, 3, 4); R(g, "#ff6a1a", 21, 39, 2, 2); } }],
    15: [40, 34, 3, (g, v) => { P(g, "#4a4450", [[3, 32], [5, 16 + v * 2], [15, 6], [27, 8 + v], [36, 18], [38, 32]]); P(g, "#6a6474", [[6, 28], [8, 17 + v * 2], [15, 8], [22, 10], [20, 22], [12, 28]]); P(g, "#8a8498", [[9, 18], [15, 9], [20, 11], [14, 18]]); L(g, "#2e2a36", 24, 10, 22, 22, 2); L(g, "#2e2a36", 22, 22, 28, 30, 2); if (v === 2) { E(g, "#5a7a3a", 11, 27, 6, 3); E(g, "#7a9a4a", 10, 26, 3, 2); } }],
    17: [48, 66, 3, (g, v) => { trunk(g, 24, 64, 7, 14, "#4a3424", "#6a4c34"); for (let i = 0; i < 4; i++) { const y = 14 + i * 12 + v, w = 11 + i * 3.8; P(g, "#1c4440", [[24, y - 14], [24 + w, y + 7], [24 - w, y + 7]]); P(g, "#2e6258", [[24, y - 14], [26, y + 5], [24 - w + 2, y + 6]]); P(g, "#f4fbff", [[24, y - 15], [24 + w * 0.5, y - 3], [24 + 3, y - 5], [24, y - 1], [24 - 4, y - 5], [24 - w * 0.55, y - 2]]); for (const s of [-1, 1]) E(g, "#e4f2ff", 24 + s * (w - 3), y + 5, 4, 2); } }],
    20: [52, 62, 3, (g, v) => { trunk(g, 26, 60, 11, 28, "#33261a", "#54402a"); L(g, "#33261a", 24, 58, 12, 61, 4); L(g, "#33261a", 28, 58, 41, 61, 4); const pal = ["#16261a", "#22381f", "#385428", "#54762f", "#7a9a3e"]; foliage(g, 26, 20, 23, 16, pal, v + 20, 56);
      for (let i = 0; i < 11; i++) { const x = 5 + i * 4.2 + H(i, v, 21) * 3, y = 28 + H(i, v, 23) * 5, l = 9 + H(i, v, 25) * 16; L(g, i % 2 ? "#385428" : "#54762f", x, y, x + Math.sin(i) * 3, y + l, 2); } if (v === 2) { R(g, "#a8ff8a", 22, 38, 2, 2); R(g, "#a8ff8a", 29, 38, 2, 2); } }],
    23: [40, 54, 3, (g, v) => { const arm = (x, y, dx, h) => { L(g, "#2a6a3a", x, y, x + dx, y, 8); L(g, "#2a6a3a", x + dx, y, x + dx, y - h, 8); L(g, "#52a85a", x + dx - 2, y - 1, x + dx - 2, y - h, 2); };
      L(g, "#2a6a3a", 20, 50, 20, 10 + v * 4, 11); L(g, "#52a85a", 17, 50, 17, 11 + v * 4, 3); L(g, "#1c4a28", 23, 50, 23, 12 + v * 4, 2); arm(20, 32, -11, 12 + v * 2); if (v !== 2) arm(20, 38, 11, 18 - v * 4);
      for (let i = 0; i < 12; i++) R(g, "#e8f0c0", 14 + H(i, v, 31) * 12, 14 + v * 4 + H(i, v, 33) * 32, 1, 1); if (v !== 1) { E(g, "#ff6a8a", 20, 8 + v * 4, 4, 3); R(g, "#ffd84a", 19, 7 + v * 4, 2, 2); } }],
    26: [44, 52, 3, (g, v) => { const shard = (x, y, w, h, tilt, c, l) => { P(g, c, [[x - w, y], [x - w * 0.7 + tilt, y - h * 0.75], [x + tilt, y - h], [x + w * 0.8 + tilt, y - h * 0.7], [x + w, y]]); P(g, l, [[x - w, y], [x - w * 0.7 + tilt, y - h * 0.75], [x + tilt, y - h], [x, y]]); L(g, "#ffffff", x + tilt - 1, y - h + 3, x - 2, y - 6, 1); };
      E(g, "#2e2a44", 22, 48, 18, 4); const c = v === 1 ? ["#2a7a90", "#6ad8e8"] : ["#5a3a9a", "#a878f0"]; shard(10, 48, 5, 20, -4, c[0], c[1]); shard(34, 48, 5, 24 + v * 2, 4, c[0], c[1]); shard(22, 49, 8, 40 - v * 3, v - 1, c[0], c[1]); shard(17, 50, 3, 12, -2, "#2a7a90", "#8af0ff"); shard(29, 50, 3, 10, 2, "#5a3a9a", "#c8a0ff"); }],
    29: [36, 42, 4, (g, v) => { E(g, "#2a3428", 18, 38, 15, 4);
      if (v === 0) { R(g, "#6a7078", 9, 14, 18, 24); E(g, "#6a7078", 18, 14, 9, 8); R(g, "#9aa0a8", 9, 14, 4, 22); R(g, "#3a4048", 16, 14, 4, 16); R(g, "#3a4048", 12, 18, 12, 4); }
      else if (v === 1) { R(g, "#6a7078", 14, 6, 8, 32); R(g, "#6a7078", 6, 13, 24, 8); R(g, "#9aa0a8", 14, 6, 3, 30); R(g, "#9aa0a8", 6, 13, 22, 2); }
      else { P(g, "#5a6068", [[8, 38], [11, 12], [16, 9], [19, 15], [25, 11], [28, 38]]); P(g, "#868c94", [[9, 36], [12, 13], [16, 11], [17, 36]]); L(g, "#2e3238", 20, 16, 17, 30, 2); }
      E(g, "#4a6a3a", 10, 36, 5, 3); if (v === 3) { E(g, "#e8e4d0", 27, 33, 5, 5); R(g, "#1a1420", 24, 32, 2, 2); R(g, "#1a1420", 28, 32, 2, 2); R(g, "#ffd24a", 5, 28, 3, 8); R(g, "#ff8a2a", 5, 24, 3, 4); } else R(g, "#6a7a4a", 9, 28, 4, 2); }],
    32: [40, 52, 3, (g, v) => { P(g, "#1c1216", [[3, 50], [11, 22], [15, 28], [20, 4 + v * 4], [26, 26], [31, 18 + v], [38, 50]]); P(g, "#46303c", [[6, 48], [11, 24], [15, 31], [20, 7 + v * 4], [20, 48]]); L(g, "#ff6a1a", 22, 48, 20, 34, 2); L(g, "#ff6a1a", 20, 34, 24, 24, 2); R(g, "#ffd24a", 21, 40, 2, 4); L(g, "#ff6a1a", 11, 48, 12, 38, 1); }],
    35: [40, 56, 3, (g, v) => { E(g, "#1a0c2c", 20, 52, 17, 4); P(g, "#12081f", [[8, 52], [15, 18], [20, 2 + v * 3], [25, 20], [32, 52]]); P(g, "#4a2088", [[10, 50], [15, 20], [20, 4 + v * 3], [20, 50]]); P(g, "#8a4ae0", [[14, 30], [20, 5 + v * 3], [20, 24]]); E(g, "#f0b8ff", 20, 24 + v * 3, 3, 5); R(g, "#ffffff", 19, 22 + v * 3, 2, 3); for (let i = 0; i < 3; i++) { const x = 5 + i * 14, y = 14 + H(i, v, 41) * 20; P(g, "#6a30b0", [[x, y - 5], [x + 3, y], [x, y + 4], [x - 3, y]]); } }],
    7: [40, 66, 1, g => { R(g, "#6e6a60", 4, 50, 32, 12); R(g, "#a8a296", 4, 50, 32, 3); R(g, "#8a8478", 8, 44, 24, 8); P(g, "#8a8478", [[11, 44], [14, 24], [26, 24], [29, 44]]); P(g, "#b8b2a6", [[12, 42], [15, 25], [20, 25], [19, 42]]); E(g, "#a8a296", 20, 19, 7, 7); P(g, "#6e6a60", [[9, 16], [31, 16], [24, 13], [20, 0], [15, 13]]); P(g, "#8a8478", [[11, 15], [16, 13], [20, 2], [20, 15]]); R(g, "#a8a296", 15, 22, 10, 10); L(g, "#6e6a60", 31, 18, 32, 46, 3); E(g, "#8ad8ff", 31, 14, 4, 5); R(g, "#e8fbff", 29, 11, 2, 3); R(g, "#8ad8ff", 17, 54, 6, 5); }]
  };
  const FLOOR = { 1: "grass", 7: "base", 13: "ash", 15: "ash", 17: "snow", 20: "swamp", 23: 0, 26: 1, 29: 2, 32: 3, 35: 4 };
  const LIGHT = { 7: ["#8ad8ff", 16, -26], 26: ["#b890ff", 17, -12], 32: ["#ff7a2a", 13, -8], 35: ["#c070ff", 15, -16] };
  const SWAY = { 1: 1.2, 17: 0.9, 20: 1.3 };               // arboles que se mecen y cuanto
  const SEE = { 1: 1, 13: 1, 17: 1, 20: 1, 23: 1, 7: 1, 26: 1, 35: 1, 32: 1 };

  function sprite(v, variant) {
    const key = v + ":" + variant; if (cache[key]) return cache[key];
    const [w, h, , fn] = TALL[v];
    return (cache[key] = pixel(mk(w, h, g => fn(g, variant)), true));
  }
  const tall = v => !!TALL[v];
  function floorFor(T, v, tx, ty) {
    const f = FLOOR[v], i = Math.floor(H(tx, ty, 6) * 3);
    return f === "grass" ? T.grass[i] : f === "base" ? T.floor[i] : f === "ash" ? T.ash[i] : f === "snow" ? T.snow[i] : f === "swamp" ? T.swamp[i] : T.themes[f].floor[i];
  }

  let glows = {};
  function glow(color) {
    return glows[color] || (glows[color] = mk(64, 64, g => { const gr = g.createRadialGradient(32, 32, 2, 32, 32, 32); gr.addColorStop(0, color); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }));
  }
  function light(g, color, x, y, r, a) { g.save(); g.globalCompositeOperation = "lighter"; g.globalAlpha = a; g.drawImage(glow(color), x - r, y - r, r * 2, r * 2); g.restore(); }

  // un obstaculo alto en el casillero (tx, ty); se vuelve transparente si tapa a "me"
  function obstacle(g, v, tx, ty, cam, t, me) {
    const variant = Math.floor(H(tx, ty, 9) * TALL[v][2]), im = sprite(v, variant), w = im.width / 2, h = im.height / 2;
    const jx = Math.round((H(tx, ty, 27) - 0.5) * 4), fx = tx * TS + TS / 2 + jx, fy = (ty + 1) * TS, x = Math.round(fx - w / 2 - cam.x), y = Math.round(fy - h - cam.y);
    g.fillStyle = "rgba(0,0,0,.28)"; g.beginPath(); g.ellipse(fx - cam.x + 2, fy - cam.y - 2, w * 0.36, 3.4, 0, 0, 7); g.fill();
    const hides = SEE[v] && me && me.y < fy - 4 && me.y > fy - h - 4 && Math.abs(me.x - fx) < w / 2 + 2;
    if (hides) g.globalAlpha = 0.45;
    if (SWAY[v]) {                                           // viento: la copa se mece en tres franjas (ola que cruza el mapa)
      const s = Math.sin(t / 900 + tx * 0.55 + ty * 0.3) * (0.6 + 0.4 * Math.sin(t / 3100 + tx * 0.11)), a = Math.round(s * 2 * SWAY[v]) / 2, b = Math.round(s * SWAY[v]) / 2, ih = im.height, h1 = Math.round(ih * 0.34), h2 = Math.round(ih * 0.66);
      g.drawImage(im, 0, 0, im.width, h1, x + a, y, w, h1 / 2);
      g.drawImage(im, 0, h1, im.width, h2 - h1, x + b, y + h1 / 2, w, (h2 - h1) / 2);
      g.drawImage(im, 0, h2, im.width, ih - h2, x, y + h2 / 2, w, (ih - h2) / 2);
    } else g.drawImage(im, x, y, w, h);
    g.globalAlpha = 1;
    if (LIGHT[v]) { const [c, r, dy] = LIGHT[v]; light(g, c, fx - cam.x, fy - cam.y + dy, r, 0.2 + 0.08 * Math.sin(t / 420 + tx * 3 + ty)); }
  }

  // ---- detalles planos sobre el piso (sin colision) ----
  const DECALS = {};
  function decal(kind, i) {
    const key = kind + i; if (DECALS[key]) return DECALS[key];
    const rock = (g, c, l, x, y, rx) => { E(g, "rgba(0,0,0,.3)", x + 1, y + 2, rx, rx * 0.5); E(g, c, x, y, rx, rx * 0.65); E(g, l, x - rx * 0.3, y - rx * 0.2, rx * 0.45, rx * 0.25); };
    const blade = (g, c, x, y, n, h) => { for (let k = 0; k < n; k++) L(g, c, x + k * 3, y, x + k * 3 + (k - n / 2) * 1.6, y - h + (k % 2) * 3, 1.4); };
    const bank = {
      grass: [g => blade(g, "#2f6e2a", 8, 24, 5, 12), g => { for (const [x, y, c] of [[8, 10, "#fff"], [20, 18, "#ffd84a"], [14, 24, "#f2a3b8"], [24, 8, "#c8b8ff"]]) { L(g, "#3a7a2c", x, y + 5, x, y, 1); E(g, c, x, y, 2.2, 2.2); R(g, "#e8a020", x - 0.5, y - 0.5, 1.5, 1.5); } }, g => { rock(g, "#8a8a94", "#c0c0c8", 12, 18, 5); rock(g, "#7a7a84", "#a8a8b2", 21, 22, 3); }, g => { blade(g, "#559a40", 4, 14, 3, 8); blade(g, "#3f8434", 18, 27, 4, 9); }],
      path: [g => { rock(g, "#9a7c46", "#dcc486", 9, 11, 3); rock(g, "#8a6c38", "#cdb06c", 22, 20, 2.4); }, g => { L(g, "#9a7c46", 4, 24, 14, 20, 1.4); L(g, "#9a7c46", 14, 20, 20, 23, 1.4); }],
      snow: [g => { E(g, "#c2d4ea", 16, 18, 10, 4); E(g, "#ffffff", 14, 16, 8, 3); }, g => { for (const [x, y] of [[8, 8], [14, 14], [18, 22], [24, 27]]) E(g, "#b4c8e0", x, y, 2.4, 1.6); }, g => rock(g, "#8a9ab0", "#f4fbff", 16, 19, 5), g => blade(g, "#8a8a6a", 12, 22, 4, 8)],
      swamp: [g => { E(g, "#2e4a40", 16, 18, 11, 6); E(g, "#4a8a3a", 12, 17, 4, 2.4); R(g, "#2e4a40", 12, 15, 2, 2); E(g, "#ff9ac0", 20, 19, 2, 1.6); }, g => { for (const x of [9, 14, 20]) { L(g, "#7a8a3a", x, 28, x + 1, 8, 1.6); E(g, "#6a4420", x + 1, 8, 1.8, 4); } }, g => { E(g, "#c8302c", 11, 17, 5, 3); R(g, "#e8d8b8", 10, 18, 3, 6); R(g, "#fff", 9, 15, 2, 2); E(g, "#c8782e", 21, 22, 3, 2); R(g, "#e8d8b8", 20, 22, 2, 4); }, g => blade(g, "#8aa04a", 6, 24, 6, 11)],
      ash: [g => { L(g, "#e8e0c8", 8, 20, 22, 14, 2.4); for (const [x, y] of [[8, 20], [22, 14]]) E(g, "#e8e0c8", x, y, 2.6, 2); }, g => rock(g, "#4a424c", "#7a707c", 15, 20, 5), g => { for (const [x, y] of [[8, 12], [18, 22], [25, 9]]) { E(g, "#3a2c30", x, y, 4, 2); R(g, "#ff6a1a", x - 1, y - 1, 2, 2); } }],
      desert: [g => { for (let k = 0; k < 3; k++) L(g, "#c8a458", 4 + k * 2, 10 + k * 7, 24 + k, 12 + k * 7, 1.4); }, g => { E(g, "#e8dcc0", 12, 18, 5, 4); R(g, "#6a5030", 9, 17, 2, 2); R(g, "#6a5030", 13, 17, 2, 2); L(g, "#e8dcc0", 17, 20, 26, 23, 2); }, g => { rock(g, "#b8904c", "#f0d898", 10, 21, 4); rock(g, "#a87c3c", "#dcbc70", 22, 14, 2.6); }, g => blade(g, "#8a7a3a", 10, 22, 5, 9)],
      cave: [g => { for (const [x, y, h, c] of [[10, 22, 10, "#8ae8f0"], [15, 24, 14, "#b890ff"], [20, 22, 7, "#8ae8f0"]]) P(g, c, [[x, y - h], [x + 2.4, y], [x - 2.4, y]]); }, g => rock(g, "#34304a", "#6a6684", 16, 19, 6), g => { L(g, "#2c2840", 5, 8, 15, 16, 1.4); L(g, "#2c2840", 15, 16, 13, 27, 1.4); }],
      grave: [g => { E(g, "#d8d4c0", 13, 18, 5, 4.4); R(g, "#1a1420", 10, 17, 2, 2); R(g, "#1a1420", 14, 17, 2, 2); L(g, "#c8c4b0", 18, 23, 27, 19, 1.8); }, g => { R(g, "#e8dcc0", 12, 16, 4, 8); R(g, "#e8dcc0", 19, 19, 3, 6); E(g, "#ffb030", 14, 13, 2, 3); E(g, "#ffb030", 20.5, 16.5, 1.6, 2.4); }, g => { L(g, "#26302a", 8, 24, 12, 12, 2); L(g, "#26302a", 12, 12, 18, 8, 1.4); L(g, "#26302a", 12, 16, 22, 14, 1.4); }],
      volcano: [g => { L(g, "#ff6a1a", 3, 8, 14, 15, 2); L(g, "#ff6a1a", 14, 15, 12, 28, 2); L(g, "#ff6a1a", 14, 15, 28, 18, 1.4); R(g, "#ffd24a", 13, 14, 2, 3); }, g => rock(g, "#1c1216", "#5a3a44", 17, 20, 5), g => { E(g, "#2a1a1c", 16, 18, 8, 5); E(g, "#ff5a10", 16, 18, 4, 2.4); E(g, "#ffd24a", 15, 17, 1.6, 1); }],
      abyss: [g => { g.strokeStyle = "#9a60e0"; g.lineWidth = 1.4; g.beginPath(); g.arc(16, 16, 10, 0, 7); g.stroke(); L(g, "#c090ff", 16, 8, 22, 22, 1); L(g, "#c090ff", 22, 22, 9, 13, 1); L(g, "#c090ff", 9, 13, 23, 13, 1); }, g => { P(g, "#8a4ae0", [[16, 8], [20, 17], [16, 24], [12, 17]]); P(g, "#e0b8ff", [[16, 9], [16, 22], [13, 17]]); }, g => { for (const [x, y] of [[8, 9], [22, 14], [13, 24]]) { R(g, "#ffffff", x, y - 2, 1.4, 5); R(g, "#ffffff", x - 2, y, 5, 1.4); } }]
    };
    const list = bank[kind]; if (!list) return null;
    return (DECALS[key] = { n: list.length, im: pixel(mk(32, 32, list[i % list.length]), kind !== "path" && kind !== "volcano" && kind !== "abyss") });
  }
  const DECAL_KIND = { 0: "grass", 3: "path", 12: "ash", 16: "snow", 19: "swamp", 22: "desert", 25: "cave", 28: "grave", 31: "volcano", 34: "abyss" };
  const COUNT = { grass: 4, path: 2, snow: 4, swamp: 4, ash: 3, desert: 4, cave: 3, grave: 3, volcano: 3, abyss: 3 };
  const LIQUID = { 2: "#e8f6ff", 14: "#ffd24a", 18: "#f4fbff", 21: "#8aaa4a", 24: "#d8f8f4", 27: "#6ac8e8", 30: "#6a9a8a", 33: "#ffe27a", 36: "#9a60e0" };
  // brillos que titilan en el agua, burbujas que revientan en la lava y el pantano (solo unos pocos pixeles por casillero)
  function shimmer(g, v, tx, ty, px, py, t) {
    const lava = v === 14 || v === 33, bog = v === 21;
    if (H(tx, ty, 81) > (lava ? 0.45 : 0.6)) return;
    const per = lava ? 2400 : bog ? 3000 : 2000, k = ((t + H(tx, ty, 83) * per) % per) / per, x = px + 2 + Math.floor(H(tx, ty, 85) * 11), y = py + 3 + Math.floor(H(tx, ty, 87) * 10);
    if (lava || bog) {
      if (k > 0.5) return; const u = k / 0.5, r = 1 + u * 2.4; g.globalAlpha = 1 - u * u;
      g.strokeStyle = lava ? "#ffd24a" : "#b8e87a"; g.lineWidth = 1; g.beginPath(); g.arc(x + 0.5, y + 0.5, r, 0, 7); g.stroke();
      if (u < 0.4) { g.fillStyle = lava ? "#fff3a0" : "#e8ffc0"; g.fillRect(x, y, 1, 1); }
      g.globalAlpha = 1; return;
    }
    if (k > 0.3) return; const u = k / 0.3, a = Math.sin(u * Math.PI);                  // destello: punto, luego cruz chica
    g.globalAlpha = 0.35 + 0.65 * a; g.fillStyle = "#ffffff"; g.fillRect(x, y, 1, 1);
    if (a > 0.6) { g.fillStyle = "#cdeeff"; g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); g.fillStyle = "#fff"; g.fillRect(x, y, 1, 1); }
    g.globalAlpha = 1;
  }
  function ground(g, v, tx, ty, px, py, t, at) {
    const kind = DECAL_KIND[v];
    if (kind && H(tx, ty, 61) < (kind === "path" ? 0.14 : 0.055)) {
      const d = decal(kind, Math.floor(H(tx, ty, 63) * COUNT[kind]));
      if (d) { const size = TS * (0.75 + H(tx, ty, 67) * 0.4); g.save(); g.translate(px + TS / 2 + (H(tx, ty, 69) - 0.5) * 10, py + TS / 2 + (H(tx, ty, 75) - 0.5) * 10); if (H(tx, ty, 77) > 0.5) g.scale(-1, 1); g.drawImage(d.im, -size / 2, -size / 2, size, size); g.restore(); }
    }
    if (v === 2 || v === 14 || v === 21 || v === 33) shimmer(g, v, tx, ty, px, py, t);
    if (v >= 14 && LIQUID[v]) {                              // orilla de lagos, pantanos y lava
      g.fillStyle = LIQUID[v];
      for (const [dx, dy, x, y, w, h] of [[0, -1, 0, 0, 1, 0], [0, 1, 0, 14.5, 1, 0], [-1, 0, 0, 0, 0, 1], [1, 0, 14.5, 0, 0, 1]]) {
        const o = at(tx + dx, ty + dy); if (o === v) continue;
        for (let k = 0; k < 16; k += 2) { const j = H(tx * 16 + k, ty, 65) > 0.5 ? 1 : 0; g.fillRect(px + (w ? k : x - j * (dx > 0 ? 1 : 0)), py + (w ? y - j * (dy > 0 ? 1 : 0) : k), w ? 2 : 1.5 + j, w ? 1.5 + j : 2); }
      }
      if (v === 14 || v === 33) light(g, "#ff6a1a", px + 8, py + 8, 15, 0.1 + 0.06 * Math.sin(t / 500 + tx + ty * 2));
    }
  }

  // ---- adornos de la base (solo dibujo) y mercader ----
  function prop(name) {
    if (cache[name]) return cache[name];
    const barrel = (g, x) => { E(g, "#5a3a1e", x, 36, 8, 4); R(g, "#8a5a2c", x - 8, 20, 16, 16); E(g, "#a8743a", x, 20, 8, 4); R(g, "#c89050", x - 6, 21, 3, 14); R(g, "#4a4a54", x - 8, 24, 16, 2); R(g, "#4a4a54", x - 8, 32, 16, 2); };
    const P2 = {
      barrels: [44, 42, g => { barrel(g, 12); barrel(g, 30); E(g, "#c8302c", 28, 17, 3, 3); E(g, "#e8a020", 33, 18, 3, 3); }],
      lamp: [20, 58, g => { R(g, "#3a3440", 8, 14, 4, 40); E(g, "#5a5060", 10, 54, 7, 3); R(g, "#2a2430", 3, 2, 14, 3); R(g, "#ffd24a", 5, 5, 10, 10); R(g, "#fff3b8", 7, 6, 4, 7); R(g, "#2a2430", 3, 15, 14, 2); R(g, "#2a2430", 4, 5, 2, 10); R(g, "#2a2430", 14, 5, 2, 10); }],
      banner: [24, 62, g => { R(g, "#6a4a2a", 3, 4, 3, 56); E(g, "#ffd84a", 4.5, 4, 3, 3); P(g, "#5a2a9a", [[6, 8], [22, 8], [22, 38], [14, 32], [6, 38]]); P(g, "#7a46c8", [[7, 9], [13, 9], [13, 31], [7, 35]]); P(g, "#ffd84a", [[14, 12], [16, 18], [21, 18], [17, 22], [19, 28], [14, 24], [9, 28], [11, 22], [8, 18], [13, 18]]); }],
      fire: [32, 26, g => { E(g, "#6a6a74", 16, 21, 14, 5); for (let i = 0; i < 7; i++) E(g, "#9a9aa4", 4 + i * 4, 21 + (i % 2) * 2, 3, 2); L(g, "#5a3a1e", 8, 21, 24, 15, 4); L(g, "#6a4a2a", 9, 15, 24, 21, 4); }],
      stall: [96, 84, g => {
        for (const x of [8, 84]) { R(g, "#5a3a1e", x, 18, 5, 62); R(g, "#8a5a2c", x, 18, 2, 62); }
        // mercader: capucha verde, barba larga y mochila
        E(g, "#6a4420", 66, 46, 9, 13); P(g, "#2c6a4a", [[34, 66], [38, 38], [48, 30], [60, 38], [64, 66]]); P(g, "#44906a", [[37, 62], [40, 40], [47, 34], [47, 62]]);
        E(g, "#f0c090", 49, 34, 9, 8); P(g, "#2c6a4a", [[36, 34], [40, 20], [50, 15], [60, 21], [62, 34], [58, 27], [49, 25], [41, 28]]); P(g, "#44906a", [[39, 30], [42, 21], [50, 17], [50, 24], [43, 27]]);
        R(g, "#2a1c14", 44, 32, 3, 3); R(g, "#2a1c14", 52, 32, 3, 3); E(g, "#e8a080", 49.5, 37, 2.4, 2); P(g, "#e8e0d0", [[40, 38], [47, 40], [49, 39], [52, 40], [59, 38], [55, 52], [49, 58], [44, 51]]); R(g, "#ffd84a", 46, 56, 7, 5);
        // mostrador con mantel, bless y monedas
        R(g, "#6a4420", 6, 58, 84, 22); R(g, "#a8743a", 4, 55, 88, 6); R(g, "#c89050", 4, 55, 88, 2); for (let x = 14; x < 88; x += 14) R(g, "#4a2e14", x, 61, 2, 19);
        P(g, "#7a2a8a", [[28, 61], [68, 61], [68, 72], [58, 68], [48, 74], [38, 68], [28, 72]]); R(g, "#ffd84a", 28, 61, 40, 2);
        for (const [x, y] of [[17, 49], [25, 51], [72, 50]]) { P(g, "#2a8ac8", [[x, y - 8], [x + 5, y], [x, y + 6], [x - 5, y]]); P(g, "#8ae0ff", [[x, y - 7], [x, y + 4], [x - 4, y]]); R(g, "#fff", x - 2, y - 3, 2, 2); }
        for (const [x, y] of [[80, 53], [85, 54], [82, 50], [10, 54]]) { E(g, "#b8841a", x, y, 4, 2.4); E(g, "#ffd84a", x, y - 1, 3, 1.8); }
        // toldo a rayas
        for (let i = 0; i < 8; i++) { const x = 2 + i * 11.5, c = i % 2 ? "#e8e0d0" : "#c8342c"; P(g, c, [[x + 6, 4], [x + 15, 4], [x + 11.5, 20], [x, 20]]); E(g, c, x + 5.8, 20, 5.8, 4.4); }
        R(g, "#5a3a1e", 6, 2, 86, 3); }]
    };
    const [w, h, fn] = P2[name];
    return (cache[name] = pixel(mk(w, h, fn), true));
  }
  function baseProps(map) {                                 // [nombre, x, y del pie] en el mundo
    if (!map.base) return [];
    const b = map.base, at = (n, tx, ty) => [n, (b.x + tx) * TS, (b.y + ty) * TS], list = [at("banner", 1.9, 2.2), at("banner", b.w - 1.8, b.h - 1.2), at("lamp", 5.5, 8.6), at("lamp", 9.5, 8.6), at("barrels", 12, 2.6), at("fire", 4, 9.8)];
    if (map.vendor) list.push(["stall", map.vendor.x, map.vendor.y + 4]);
    return list;
  }
  function drawProp(g, name, x, y, cam, t) {
    const im = prop(name), w = im.width / 2, h = im.height / 2, px = Math.round(x - cam.x), py = Math.round(y - cam.y);
    g.fillStyle = "rgba(0,0,0,.26)"; g.beginPath(); g.ellipse(px, py - 1, w * 0.46, 3.4, 0, 0, 7); g.fill();
    g.drawImage(im, px - w / 2, py - h, w, h);
    if (name === "lamp") light(g, "#ffc84a", px, py - 24, 24, 0.22 + 0.05 * Math.sin(t / 200 + x));
    if (name === "fire") { const f = Math.floor(t / 110 + x) % 3; for (const [c, ww, hh] of [["#ff5a10", 9, 12], ["#ffb030", 6, 9], ["#fff3a0", 3, 5]]) { g.fillStyle = c; g.beginPath(); g.moveTo(px - ww / 2, py - 6); g.lineTo(px + (f - 1) * 1.5, py - 6 - hh - f); g.lineTo(px + ww / 2, py - 6); g.fill(); } light(g, "#ff8a2a", px, py - 9, 28, 0.24 + 0.06 * Math.sin(t / 90)); }
    if (name === "stall") { const k = (t / 1400) % 1; g.globalAlpha = Math.sin(k * Math.PI); g.fillStyle = "#e0f8ff"; g.fillRect(px - 15, py - 22 - k * 8, 1, 3); g.fillRect(px - 16, py - 21 - k * 8, 3, 1); g.globalAlpha = 1; }
  }

  // ---- monedas en el suelo ----
  function coins(g, d, px, py, t, hover) {
    const n = d.gold < 20 ? 1 : d.gold < 60 ? 3 : d.gold < 150 ? 5 : 8, spots = [[0, 0], [-4, 1], [4, 1], [-2, -2], [3, -2], [-6, -1], [6, -1], [0, -4]], bob = hover ? -1.5 : 0;
    g.fillStyle = "rgba(0,0,0,.32)"; g.beginPath(); g.ellipse(px, py + 1.5, 3 + n, 2.4, 0, 0, 7); g.fill();
    light(g, "#ffc82a", px, py, hover ? 18 : 12, hover ? 0.45 : 0.18 + 0.07 * Math.sin(t / 260 + d.x));
    for (let i = n - 1; i >= 0; i--) { const [dx, dy] = spots[i], x = px + dx, y = py + dy + bob;
      for (const [c, rx, ry, oy] of [["#3a2404", 3.6, 2.7, 0.3], ["#b8801a", 3, 2.1, 0.2], ["#ffce2a", 2.8, 1.8, -0.4], ["#fff09a", 1.2, 0.7, -0.8]]) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y + oy, rx, ry, 0, 0, 7); g.fill(); } }
    const k = (t / 900 + (d.x % 7) / 7) % 1; if (k < 0.35) { g.fillStyle = "#fff"; const x = px + 2, y = py - 4 + bob; g.fillRect(x, y - 2, 1, 5); g.fillRect(x - 2, y, 5, 1); }
  }

  // ---- clima y particulas de cada zona (en pantalla, sin guardar estado) ----
  const AIR = { over: ["leaf", 16], base: ["leaf", 10], snow: ["snow", 90], swamp: ["fly", 30], wild: ["ember", 30], desert: ["sand", 50], cave: ["mote", 36], grave: ["fly", 22], volcano: ["ember", 70], abyss: ["mote", 60], dun: ["mote", 16] };
  const TINT = { fly: ["#d8ff7a", "#9ae8c8"], ember: ["#ffb030", "#ff5a10"], mote: ["#c8a0ff", "#8ae8f0"], leaf: ["#8ac050", "#d8a040"], snow: ["#ffffff", "#d8ecff"], sand: ["#f0d898", "#c8a458"] };
  function weather(g, kind, cam, t, W, Hh) {
    const [type, n] = AIR[kind] || AIR.over, cols = TINT[type];
    const wrap = (v, m) => ((v % m) + m) % m;
    for (let i = 0; i < n; i++) {
      const a = H(i, 1, 71), b = H(i, 2, 73), c = cols[i & 1];
      let x = a * (W + 40) - cam.x * 0.9, y = b * (Hh + 40) - cam.y * 0.9, w = 1, h = 1, al = 0.8;
      if (type === "snow") { y += t * (0.018 + a * 0.02); x += Math.sin(t / 900 + i) * 8; w = h = i % 5 ? 1 : 2; }
      else if (type === "leaf") { y += t * 0.012; x += t * 0.008 + Math.sin(t / 500 + i) * 10; w = 2; h = 1 + (Math.floor(t / 200 + i) & 1); al = 0.7; }
      else if (type === "ember") { y -= t * (0.015 + a * 0.02); x += Math.sin(t / 600 + i) * 6; al = 0.5 + 0.5 * Math.sin(t / 120 + i); }
      else if (type === "sand") { x += t * (0.09 + b * 0.06); y += Math.sin(t / 700 + i) * 3; w = 3; al = 0.45; }
      else { x += Math.sin(t / 1300 + i) * 16; y += Math.cos(t / 1700 + i * 2) * 12; al = Math.max(0, Math.sin(t / 600 + i * 1.7)); }
      x = wrap(x, W + 40) - 20; y = wrap(y, Hh + 40) - 20;
      g.globalAlpha = al; g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h);
      if (type === "fly" && al > 0.5) light(g, c, x, y, 6, al * 0.35);
    }
    g.globalAlpha = 1;
  }

  // cursores con palabra: "Recoger" y "Comprar"
  const cursors = {};
  // mano abierta que se cierra para agarrar (dedos curvados), con manga violeta y la palabra al lado
  function hand(g, grab) {
    const fingers = grab ? [[6.5, 9], [10.5, 7], [14.5, 8], [18.5, 10.5]] : [[6.5, 6], [10.5, 3.5], [14.5, 4.5], [18.5, 8]];
    const shape = c => {
      c.beginPath(); c.roundRect(5, 13, 18, 15, 6);
      for (const [x, y] of fingers) c.roundRect(x - 0.5, y, 4, 19 - y, 2);
      c.save(); c.translate(7, 22); c.rotate(grab ? -0.35 : -0.75); c.roundRect(-10, -2.3, 11, 4.6, 2.3); c.restore();
    };
    g.lineJoin = "round"; shape(g); g.lineWidth = 3.4; g.strokeStyle = "#2a1808"; g.stroke();
    const gr = g.createLinearGradient(4, 4, 22, 28); gr.addColorStop(0, "#fff0d8"); gr.addColorStop(1, "#f0c090"); shape(g); g.fillStyle = gr; g.fill();
    g.strokeStyle = "rgba(150,90,50,.75)"; g.lineWidth = 0.9; g.beginPath();
    for (const [x, y] of fingers.slice(0, 3)) { g.moveTo(x + 3.7, y + 3); g.lineTo(x + 3.7, 17); }           // separacion entre dedos
    for (const [x, y] of fingers) { g.moveTo(x + 0.4, y + (grab ? 3 : 4.5)); g.lineTo(x + 3, y + (grab ? 3 : 4.5)); } // nudillos
    g.stroke(); g.fillStyle = "rgba(255,255,255,.6)"; for (const [x, y] of fingers) g.fillRect(x + 0.6, y + 1, 1, 2);
    g.fillStyle = "#2a1808"; g.fillRect(4, 27, 20, 8); g.fillStyle = "#7a46c8"; g.fillRect(5, 28, 18, 6); g.fillStyle = "#a878f0"; g.fillRect(5, 28, 18, 1.5); g.fillStyle = "#ffe27a"; g.fillRect(5, 32.5, 18, 1);
  }
  function cursor(word, color) {
    const key = word + (color || "");
    if (cursors[key]) return cursors[key];
    const mg = document.createElement("canvas").getContext("2d"); let fs = 13; mg.font = "bold 13px Georgia, serif";
    while (fs > 9 && 30 + mg.measureText(word).width > 126) { fs--; mg.font = "bold " + fs + "px Georgia, serif"; }   // los cursores no pueden pasar de 128 px
    const c = mk(Math.min(128, Math.ceil(32 + mg.measureText(word).width)), 42, g => {
      g.translate(1, 3); hand(g, word === "Recoger" || !!color); g.setTransform(1, 0, 0, 1, 0, 0);
      g.font = "bold " + fs + "px Georgia, serif"; g.lineWidth = 4; g.strokeStyle = "#1a0e04"; g.strokeText(word, 29, 33); g.fillStyle = color || "#ffe27a"; g.fillText(word, 29, 33);
    });
    return (cursors[key] = "url(" + c.toDataURL() + ") 14 8, grab");
  }
  window.ArcScenery = { tall, floorFor, obstacle, ground, baseProps, drawProp, coins, weather, light, cursor };
})();
