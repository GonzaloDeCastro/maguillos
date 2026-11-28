// Arte por codigo de monstruos, esbirros y formas animales del druida (estilo pixel, con volumen y animacion de 2 cuadros).
// Todo se dibuja mirando a la derecha; el juego lo espeja hacia la izquierda. Se usa ArcMon.mob(tipo, cuadro) y ArcMon.beast(forma, cuadro).
(function () {
  "use strict";
  const D = ArcData, cache = {};
  const mk = (w, h, fn) => { const c = document.createElement("canvas"); c.width = w; c.height = h; fn(c.getContext("2d")); return c; };
  const sh = (hex, k) => ArcRender.shade(hex, k);
  const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const E = (g, c, x, y, rx, ry) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
  const P = (g, c, pts) => { g.fillStyle = c; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill(); };
  const L = (g, c, x1, y1, x2, y2, w) => { g.strokeStyle = c; g.lineWidth = w || 1; g.lineCap = "round"; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
  // esfera con volumen: borde oscuro, color, brillo arriba a la izquierda
  function ball(g, c, x, y, rx, ry) { E(g, sh(c, -60), x, y + 0.6, rx, ry); E(g, c, x - 0.3, y - 0.3, rx - 0.8, ry - 0.8); E(g, sh(c, 38), x - rx * 0.3, y - ry * 0.35, rx * 0.45, ry * 0.4); }
  function crisp(cv) {                                      // pixeles nitidos: sin bordes semitransparentes
    try { const g = cv.getContext("2d"), id = g.getImageData(0, 0, cv.width, cv.height), q = id.data; for (let i = 3; i < q.length; i += 4) q[i] = q[i] < 100 ? 0 : 255; g.putImageData(id, 0, 0); } catch (e) {}
    return cv;
  }

  // textura automatica para el arte por codigo: ruido fino, luz arriba/izquierda en los bordes, sombra abajo/derecha y degradado vertical
  function texturize(cv, seed) {
    try {
      const w = cv.width, h = cv.height, g = cv.getContext("2d"), id = g.getImageData(0, 0, w, h), d = id.data, o = new Uint8ClampedArray(d);
      const A = (x, y) => (x < 0 || y < 0 || x >= w || y >= h) ? 0 : d[(y * w + x) * 4 + 3];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4; if (d[i + 3] < 128) continue;
        const lum = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; if (lum > 215) continue;           // brillos y ojos no se tocan
        let k = (D.hash2(x, y, seed) - 0.5) * 16 + (0.5 - y / h) * 18;
        if (!A(x - 1, y) || !A(x, y - 1)) k += 22; else if (!A(x + 1, y) || !A(x, y + 1)) k -= 24;
        else if (!A(x - 2, y - 1) || !A(x - 1, y - 2)) k += 9; else if (!A(x + 2, y + 1) || !A(x + 1, y + 2)) k -= 10;
        o[i] = d[i] + k; o[i + 1] = d[i + 1] + k; o[i + 2] = d[i + 2] + k;
      }
      g.putImageData(new ImageData(o, w, h), 0, 0);
    } catch (e) { /* sin getImageData (file://): queda como estaba */ }
    return cv;
  }
  const seedOf = str => { let h = 7; for (const ch of str) h = (h * 31 + ch.charCodeAt(0)) | 0; return Math.abs(h) % 997; };

  const SIZE = { escorpion: [34, 28], momia: [27, 34], murcielago: [36, 26], golem: [38, 42], fantasma: [28, 32], dragon: [48, 42], ojo: [32, 32], slime: [26, 22], lobo: [38, 24], esqueleto: [26, 34], zombi: [27, 34], arana: [34, 22], gargola: [34, 35], ogro: [38, 42], caballero: [30, 38], fuegoel: [26, 30], hieloel: [26, 30], sombra: [28, 30], raiz: [30, 32], esbirro: [24, 30] };

  const ART = {
    escorpion(g, fr, c) {                                   // escorpion con pinzas y cola con aguijon
      const f = fr ? 1 : 0, d = sh(c, -50), l = sh(c, 35);
      for (let i = 0; i < 3; i++) { L(g, d, 10 + i * 5, 21, 7 + i * 6 + (i % 2 ? f : -f) * 2, 27, 1.8); L(g, c, 10 + i * 5, 21, 9 + i * 5, 23, 2); }
      for (const [x, y, r] of [[8, 18, 3.8], [5, 13, 3.4], [5.5, 8, 3], [9, 4.5 - f, 2.8]]) ball(g, c, x, y, r, r);
      P(g, d, [[11, 3 - f], [17, 6 - f], [12, 7 - f]]); P(g, "#8aff5a", [[15, 5.2 - f], [18, 7.4 - f], [14.5, 7 - f]]);
      ball(g, c, 16, 20, 9.5, 5.5); for (const x of [12, 16, 20]) R(g, d, x, 16, 1, 6);
      ball(g, sh(c, 10), 24, 19, 4.6, 4.2); R(g, "#1a0c04", 25, 16.5, 1.6, 1.8); R(g, "#1a0c04", 27.6, 17, 1.4, 1.6); R(g, "#fff", 25, 16.5, 0.8, 0.8);
      L(g, d, 23, 22, 29, 24 - f, 3); ball(g, c, 30, 23 - f, 3.8, 3); P(g, "#2a1408", [[31, 22 - f], [34, 21.4 - f], [34, 23 - f]]);
      L(g, d, 22, 17, 27, 12 + f, 2.8); ball(g, l, 29, 11 + f, 4, 3.2); P(g, "#2a1408", [[30, 10.4 + f], [34, 8.6 + f], [33.6, 11.4 + f]]);
    },
    momia(g, fr, c) {                                       // vendas, un ojo verde y brazos al frente
      const f = fr ? 1 : 0, d = sh(c, -55), band = (x, y, w, h) => { R(g, c, x, y, w, h); for (let i = 1.5; i < h; i += 2.6) R(g, d, x, y + i, w, 0.8); R(g, sh(c, 25), x, y, 1.4, h); };
      band(8, 24, 4, 9 - f); band(14, 24, 4, 8 + f); R(g, d, 7, 32 - f, 6, 2); R(g, d, 14, 31 + f, 6, 2);
      band(7, 13, 12, 12); ball(g, c, 13, 8, 6, 6.4); for (let y = 4; y < 13; y += 2.4) L(g, d, 7.6, y + 1, 18.4, y, 0.8);
      R(g, "#1a1008", 12, 7, 6, 2.4); E(g, "#6aff8a", 15.6, 8.2, 1.3, 1.1); R(g, "#fff", 15.2, 7.6, 0.8, 0.8);
      band(17, 15 + f, 9, 3.4); R(g, d, 25, 15 + f, 2, 3.4); band(15, 19 - f, 8, 3); R(g, d, 22, 19 - f, 2, 3);
      L(g, c, 8, 24, 5, 29 + f, 1.4); L(g, c, 18, 24, 21, 28, 1.2);
    },
    murcielago(g, fr, c) {                                  // alas que baten y colmillos
      const y = fr ? 7 : 0, d = sh(c, -45), l = sh(c, 30);
      for (const s of [-1, 1]) { const X = x => 18 + s * x; P(g, d, [[X(4), 11], [X(10), 4 + y], [X(17), 5 + y * 1.6], [X(15), 13 + y], [X(12), 11 + y * 0.7], [X(10), 17 + y * 0.4], [X(7), 14], [X(4), 18]]); L(g, l, X(4), 11, X(17), 5 + y * 1.6, 1); L(g, l, X(10), 4 + y, X(12), 11 + y * 0.7, 0.8); }
      ball(g, c, 18, 15, 5.6, 7); P(g, d, [[13.6, 10], [12.6, 2], [17, 8]]); P(g, d, [[22.4, 10], [23.4, 2], [19, 8]]); P(g, "#c86a8a", [[14.4, 8.6], [13.8, 4.4], [16, 7.8]]); P(g, "#c86a8a", [[21.6, 8.6], [22.2, 4.4], [20, 7.8]]);
      E(g, "#ffe040", 16, 12.6, 1.4, 1.5); E(g, "#ffe040", 20.4, 12.6, 1.4, 1.5); R(g, "#1a0a10", 16, 12.2, 0.9, 1.4); R(g, "#1a0a10", 20.4, 12.2, 0.9, 1.4);
      E(g, "#2a0a18", 18.2, 17, 2.8, 1.8); P(g, "#fff", [[16.4, 16], [17.6, 16], [17, 19]]); P(g, "#fff", [[18.8, 16], [20, 16], [19.4, 19]]);
      L(g, d, 16, 21, 15, 24, 1.2); L(g, d, 20, 21, 21, 24, 1.2);
    },
    golem(g, fr, c) {                                       // bloques de piedra con nucleo brillante y cristales
      const f = fr ? 1 : 0, d = sh(c, -55), l = sh(c, 35), block = (x, y, w, h) => { P(g, d, [[x + 2, y], [x + w - 2, y], [x + w, y + 2], [x + w, y + h - 2], [x + w - 2, y + h], [x + 2, y + h], [x, y + h - 2], [x, y + 2]]); R(g, c, x + 1, y + 1, w - 3, h - 3); R(g, l, x + 1.6, y + 1.4, w - 6, 1.6); };
      block(9, 31, 8, 10 - f); block(21, 31, 8, 9 + f);
      block(8, 15, 22, 18); block(1, 18 - f, 8, 14); block(29, 18 + f, 8, 14); block(0, 29 - f, 10, 8); block(28, 29 + f, 10, 8);
      block(12, 6, 14, 11); R(g, "#0e1420", 15, 10, 9, 3); R(g, "#8af0ff", 16, 10.6, 2.4, 1.8); R(g, "#8af0ff", 21, 10.6, 2.4, 1.8);
      E(g, "rgba(138,240,255,.45)", 19, 24, 6, 6); P(g, "#8af0ff", [[19, 19], [23, 24], [19, 29], [15, 24]]); P(g, "#e8ffff", [[19, 20.5], [20.5, 24], [19, 25]]);
      for (const [x, y, s] of [[10, 15, 1], [28, 15, 1.2], [5, 18 - f, 0.8], [19, 6, 0.9]]) { P(g, "#6ac8e8", [[x - 2.4 * s, y + 1], [x, y - 7 * s], [x + 2.4 * s, y + 1]]); P(g, "#d8f8ff", [[x - 1.2 * s, y], [x, y - 6 * s], [x, y]]); }
    },
    fantasma(g, fr, c) {                                    // anima flotante, boca abierta y cola ondulada
      const f = fr ? 1 : 0, d = sh(c, -55);
      E(g, "rgba(160,240,220,.25)", 14, 15, 13, 14);
      P(g, d, [[6, 14], [8, 7], [14, 3], [20, 7], [22, 14], [23, 27 + f], [19, 23], [17, 30 - f], [13, 24], [9, 29 + f], [8, 22], [4, 25 - f]]);
      P(g, c, [[7, 14], [9, 8], [14, 4.4], [19, 8], [21, 14], [21.4, 24 + f], [18.4, 21], [16.6, 27 - f], [13, 21.6], [9.6, 26 + f], [8.6, 20], [6, 22 - f]]);
      E(g, "#eefffa", 11.6, 9, 3, 3.4);
      E(g, "#10202a", 11.4, 13, 2, 2.8); E(g, "#10202a", 17.6, 13, 2, 2.8); E(g, "#5affd0", 11.8, 13.4, 0.9, 1.1); E(g, "#5affd0", 18, 13.4, 0.9, 1.1); E(g, "#10202a", 14.6, 19, 2, 2.6 + f * 0.6);
      L(g, c, 7, 17, 2, 15 + f * 2, 2.4); L(g, c, 21, 17, 26, 15 - f * 2 + 2, 2.4);
    },
    dragon(g, fr, c) {                                      // dragon con alas, cuernos, panza clara y cola
      const f = fr ? 1 : 0, d = sh(c, -55), l = sh(c, 30);
      L(g, d, 15, 30, 6, 34, 5); L(g, d, 6, 34, 2, 28 - f * 2, 3.4); L(g, c, 15, 29.4, 6, 33.4, 3); P(g, d, [[2, 28 - f * 2], [0, 22 - f * 2], [5, 26 - f * 2]]);
      P(g, d, [[18, 22], [8, 4 + f * 6], [14, 9 + f * 4], [17, 2 + f * 7], [21, 10 + f * 3], [27, 6 + f * 6], [26, 22]]); P(g, sh(c, -20), [[19, 21], [11, 7 + f * 6], [17, 12 + f * 3], [18, 6 + f * 6], [21, 14 + f * 2], [25, 10 + f * 4], [24, 21]]);
      R(g, d, 14, 33, 5, 7 - f); R(g, d, 27, 33, 5, 6 + f); for (const [x, y] of [[13, 39 - f], [26, 38 + f]]) { R(g, c, x, y, 7, 2.4); P(g, "#f4f0d8", [[x + 6, y], [x + 9, y + 2.4], [x + 6, y + 2.4]]); }
      ball(g, c, 22, 28, 11, 8.6); E(g, "#ffd88a", 26, 30, 6.4, 6); for (let y = 27; y < 35; y += 2) R(g, "#c89a4a", 22, y, 9, 0.8);
      L(g, d, 27, 24, 34, 15, 7.4); L(g, c, 27, 23.4, 34, 14.4, 5.4);
      ball(g, c, 36, 13, 7, 6); P(g, c, [[38, 10], [47, 13], [46, 16], [38, 16]]); P(g, d, [[38, 16], [46, 16.4], [44, 20 + f], [37, 18]]); for (const x of [40, 43]) P(g, "#fff", [[x, 16], [x + 1.6, 16], [x + 0.8, 18.4]]);
      P(g, "#f4e8c0", [[32, 9], [27, 1], [35, 7]]); P(g, "#f4e8c0", [[37, 8], [35, 0], [40, 7.6]]); E(g, "#ffe040", 38, 11.4, 1.8, 1.6); R(g, "#1a0a04", 38.4, 10.4, 1, 2.2); R(g, d, 44, 12.4, 1.4, 1);
      for (const [x, y] of [[16, 20], [21, 18], [31, 16]]) P(g, l, [[x - 2, y + 2], [x, y - 3], [x + 2, y + 1]]);
    },
    ojo(g, fr, c) {                                         // ojo flotante con tentaculos
      const f = fr ? 1 : 0, d = sh(c, -55);
      E(g, "rgba(176,90,255,.25)", 16, 14, 15, 14);
      for (let i = 0; i < 5; i++) { const x = 7 + i * 4.5, s = (i + f) % 2 ? 2.4 : -2.4; L(g, d, x, 19, x + s, 25, 2.8); L(g, c, x + s, 25, x - s * 0.6, 31, 1.6); }
      ball(g, c, 16, 14, 11.6, 11.2); for (const [x, y] of [[6, 7], [26, 8], [16, 2]]) P(g, d, [[x - 2, y + 3], [x + (x - 16) * 0.3, y - 3], [x + 2, y + 3]]);
      E(g, "#f4ecff", 17, 14, 7.6, 6.6); E(g, "#ff3a8a", 18.4, 14.4, 4, 4.4); E(g, "#12021c", 19, 14.6, 1.4, 3.4); R(g, "#fff", 16.6, 11.6, 1.8, 1.8);
      L(g, "#c8486a", 10, 12, 12.4, 13.4, 0.6); L(g, "#c8486a", 11, 17.4, 13, 16, 0.6); P(g, c, [[8, 9], [17, 6.4 + f], [26, 9], [17, 8.6 + f]]);
    },
    slime(g, fr, c) {                                       // redondo, rosado y brillante, con carita simple (estilo poring)
      const q = fr ? 1 : 0, rx = q ? 9.4 : 11, ry = q ? 10.4 : 9, cy = 20.6 - ry, dk = sh(c, -70);
      E(g, dk, 13, 20.2, rx * 0.9, 1.6);
      ball(g, c, 13, cy, rx, ry);
      g.save(); g.beginPath(); g.ellipse(13, cy, rx - 0.6, ry - 0.6, 0, 0, 7); g.clip(); g.globalAlpha = 0.28; E(g, sh(c, -80), 13.5, cy + ry * 0.75, rx * 0.95, ry * 0.5); g.globalAlpha = 1; g.restore();
      g.globalAlpha = 0.7; E(g, "#fff", 8.2, cy - ry * 0.45, 3, 1.7); g.globalAlpha = 1; R(g, "#fff", 6.2, cy - ry * 0.45 + 2.2, 1, 1); R(g, "#fff", 17.5, cy - ry * 0.62, 1.4, 1);
      E(g, "#2a1018", 9, cy + 0.2, 1.5, 2.1); E(g, "#2a1018", 17, cy + 0.2, 1.5, 2.1); R(g, "#fff", 8.4, cy - 0.6, 1, 1); R(g, "#fff", 16.4, cy - 0.6, 1, 1);
      g.globalAlpha = 0.55; E(g, "#ff5a8a", 6.4, cy + 2.8, 1.8, 1.1); E(g, "#ff5a8a", 19.6, cy + 2.8, 1.8, 1.1); g.globalAlpha = 1;
      g.strokeStyle = "#2a1018"; g.lineWidth = 1; g.lineCap = "round"; g.beginPath(); g.arc(13, cy + 1.6, 2.1, 0.25 * Math.PI, 0.75 * Math.PI); g.stroke();
    },
    lobo(g, fr, c) {                                        // lobo gris de perfil, orejas, colmillos, cola tupida
      const d = sh(c, -40), l = sh(c, 38), b = fr ? 1 : 0;
      P(g, d, [[6, 11 - b], [1, 6], [0, 2 + b], [3, 4], [6, 6], [9, 9]]); P(g, c, [[6, 11 - b], [2, 6], [2, 4 + b], [5, 7]]);                                  // cola
      const leg = (x, y, up) => { R(g, d, x, y - up, 3, 7 + up - 1); R(g, sh(c, -65), x - 0.5, 20 - 0, 4, 2); R(g, c, x, y - up, 1, 5); };
      leg(8 + (fr ? 2 : -1), 15, 0); leg(21 - (fr ? 2 : -1), 15, 0);
      E(g, d, 15, 12.5, 11, 6.4); E(g, c, 15, 11.5, 10.5, 5.6); E(g, l, 16, 15, 8, 2.6); P(g, sh(c, -20), [[7, 9], [14, 6.5], [22, 8], [18, 10]]);
      for (const x of [9, 12, 15, 18]) R(g, l, x, 8 + (x % 2), 1, 2);
      E(g, c, 24, 10, 5, 5.2); E(g, sh(c, 12), 25, 9, 3.5, 3);
      leg(11 + (fr ? -2 : 1), 15, 0); leg(24 + (fr ? 2 : -1) - 3, 15, 0);
      P(g, d, [[24, 6.5], [25.5, 0.5], [29, 5]]); P(g, "#c06a7a", [[25.5, 5.5], [26, 2.4], [27.8, 5]]); P(g, d, [[28, 6], [31, 1], [32, 6.5]]); P(g, "#c06a7a", [[29.5, 5.8], [31, 2.8], [31.4, 6]]);
      P(g, l, [[28, 9], [35, 11.5], [34, 14], [28, 13.5]]); P(g, sh(c, 20), [[28, 8], [35, 10.5], [35, 12], [28, 11]]); R(g, "#15151a", 34, 10.5, 3, 2.5); R(g, "#6a6a72", 35, 10.8, 1, 0.8);
      R(g, "#3a0a14", 29, 13.2, 5.5, 1); P(g, "#fff", [[30, 13.4], [31, 13.4], [30.5, 15.5]]); P(g, "#fff", [[33, 13.4], [34, 13.4], [33.4, 15.2]]);
      R(g, "#ffd84a", 28, 8.8, 3, 2); R(g, "#1a1a1a", 29.5, 9, 1, 2); R(g, "#fff3a0", 28, 8.8, 1, 1);
      R(g, d, 27, 7.5, 5, 1);
    },
    esqueleto(g, fr, c) {                                   // solo huesos: costillas con huecos, columna, articulaciones y ojos rojos
      const bone = "#f0ead8", sd = "#b8b098", dk = "#241c2c", q = fr ? 1 : 0;
      const leg = (hx, kx, ky, fx, fy) => { L(g, sd, hx, 22.5, kx, ky, 2.3); L(g, bone, hx, 22.5, kx, ky, 1.3); L(g, sd, kx, ky, fx, fy, 2.1); L(g, bone, kx, ky, fx, fy, 1.1); E(g, sd, kx + 0.2, ky + 0.3, 1.7, 1.7); E(g, bone, kx, ky, 1.4, 1.4); R(g, sd, fx - 1.5, fy + 0.2, 4.2, 1.5); R(g, bone, fx - 1.5, fy, 4.2, 1.1); };
      leg(11, 10 - q * 2.4, 27.6, 9 - q * 3.4, 32.4); leg(15, 16 + q * 2.4, 27.6, 17.4 + q * 3.2, 32.4);
      E(g, sd, 13, 23.2, 4.8, 2.1); E(g, bone, 13, 22.6, 4.3, 1.7); E(g, dk, 13, 22.9, 1.2, 1.1);
      g.globalAlpha = 0.9; E(g, dk, 13, 17.2, 5.3, 5.8); g.globalAlpha = 1;
      for (let i = 0; i < 8; i++) { R(g, sd, 12.2, 12 + i * 1.3, 1.7, 1.1); R(g, bone, 12.2, 12 + i * 1.3, 1.7, 0.8); }
      for (let i = 0; i < 5; i++) {
        const y = 13.4 + i * 1.95, w = 6 - i * 0.6; g.lineCap = "round";
        for (const s of [-1, 1]) { g.strokeStyle = sd; g.lineWidth = 1.5; g.beginPath(); g.moveTo(13, y + 0.5); g.quadraticCurveTo(13 + s * w, y, 13 + s * w * 0.88, y + 1.9); g.stroke(); g.strokeStyle = bone; g.lineWidth = 1.05; g.beginPath(); g.moveTo(13, y + 0.2); g.quadraticCurveTo(13 + s * w, y - 0.3, 13 + s * w * 0.88, y + 1.6); g.stroke(); }
      }
      R(g, bone, 12.6, 13, 0.9, 5);
      L(g, sd, 7.6, 12.8, 18.4, 12.8, 2); L(g, bone, 7.6, 12.6, 18.4, 12.6, 1.2); E(g, bone, 7.4, 12.8, 1.7, 1.7); E(g, bone, 18.6, 12.8, 1.7, 1.7);
      L(g, bone, 7.4, 13, 5, 17.8, 1.2); E(g, bone, 5, 17.9, 1.2, 1.2); L(g, bone, 5, 17.9, 4.6, 22, 1.1); R(g, bone, 3.6, 22, 2.2, 1.5);
      ball(g, "#7a5a32", 3.6, 19.4, 3.4, 3.8); E(g, "#c8b080", 3.6, 19.4, 1.4, 1.7); R(g, sh("#7a5a32", -30), 1.4, 17.8, 0.9, 3.4);
      L(g, bone, 18.6, 13, 21, 17.4, 1.2); E(g, bone, 21, 17.5, 1.2, 1.2); L(g, bone, 21, 17.5, 22.6, 14, 1.1); E(g, bone, 22.6, 13.8, 1.3, 1.3);
      R(g, "#8a8a98", 21.8, 2, 1.6, 12); R(g, "#d4d4e0", 21.8, 2, 0.8, 11); P(g, "#d4d4e0", [[21.8, 2], [23.4, 2], [22.6, 0.4]]); R(g, "#6a4a22", 20.2, 13.6, 4.8, 1.3); R(g, "#8a5a3a", 22, 14.6, 1.2, 2);
      R(g, sd, 12.3, 10.2, 1.6, 1.2); R(g, bone, 12.3, 10, 1.6, 1);
      ball(g, bone, 13, 5.7, 4.8, 4.5); R(g, bone, 9.6, 8.2, 6.8, 1.9); R(g, dk, 9.8, 9.4, 6.4, 1.2);
      for (const x of [10.2, 11.5, 12.8, 14.1, 15.2]) R(g, bone, x, 9.2, 1, 1.4);
      R(g, sd, 10.4, 11.2, 5.2, 1.1); for (const x of [11.2, 12.6, 14]) R(g, dk, x, 11.4, 0.6, 0.8);
      E(g, dk, 10.9, 5.6, 1.8, 2.2); E(g, dk, 15.1, 5.6, 1.8, 2.2); R(g, "#ff3a2a", 10.4 + q * 0.5, 5.2, 1.2, 1.3); R(g, "#ff3a2a", 14.6 + q * 0.5, 5.2, 1.2, 1.3); R(g, "#ffd0a0", 10.5 + q * 0.5, 5.2, 0.5, 0.5); R(g, "#ffd0a0", 14.7 + q * 0.5, 5.2, 0.5, 0.5);
      P(g, dk, [[13, 6.6], [12, 8.2], [14, 8.2]]); L(g, sd, 15.6, 2.4, 14.6, 4.4, 0.6);
    },
    fuegoel(g, fr, c) {                                     // llamas vivas con cara; las puntas bailan
      const f = fr ? 1 : 0;
      E(g, "rgba(255,90,20,.22)", 13, 18, 12, 11);
      P(g, "#c8300c", [[3, 28], [1, 17 - f], [5, 9 + f], [6, 17], [8, 5 - f], [11, 14], [13, 0 + f * 2], [16, 13], [18, 4 + f], [20, 16], [23, 9 - f], [25, 18 + f], [23, 28]]);
      P(g, "#ff6a1a", [[5, 28], [4, 18], [8, 11 - f], [10, 18], [13, 5 + f], [16, 18], [19, 10 + f], [22, 19], [21, 28]]);
      P(g, "#ffb030", [[8, 28], [7, 20], [11, 13], [13, 9 - f], [15, 14], [19, 20], [18, 28]]);
      P(g, "#fff0a0", [[10, 28], [10, 21], [13, 15 + f], [16, 21], [16, 28]]);
      R(g, "#3a0800", 8.5, 19, 3, 3.4); R(g, "#3a0800", 15, 19, 3, 3.4); R(g, "#fff8c0", 9.5, 19.6 + f * 0.4, 1.4, 1.6); R(g, "#fff8c0", 16, 19.6 + f * 0.4, 1.4, 1.6);
      R(g, "#3a0800", 10, 24.4, 6, 1); R(g, "#3a0800", 10, 23.6, 1, 1); R(g, "#3a0800", 15, 23.6, 1, 1);
      for (const [x, y] of [[2, 6], [24, 3], [21, 1], [5, 1]]) R(g, f ? "#ffd24a" : "#ff8a2a", x + f, y - f * 2, 1.4, 1.4);
    },
    hieloel(g, fr, c) {                                     // golem de cristal facetado con puas
      const f = fr ? 1 : 0;
      R(g, "#1e4a8a", 7 + f, 24, 5, 5); R(g, "#1e4a8a", 14 - f, 24, 5, 5); R(g, "#5ab4e8", 7 + f, 24, 2, 4); R(g, "#5ab4e8", 14 - f, 24, 2, 4);
      P(g, "#1e4a8a", [[2, 12], [6, 9], [6, 17], [3, 18]]); P(g, "#1e4a8a", [[24, 12], [20, 9], [20, 17], [23, 18]]);
      P(g, "#8fd8ff", [[2, 12], [4, 8 - f], [6, 10]]); P(g, "#8fd8ff", [[24, 12], [22, 8 - f], [20, 10]]);
      P(g, "#2a5aa8", [[13, 1], [20, 8], [19, 25], [7, 25], [6, 8]]);
      P(g, "#5ab4e8", [[13, 1], [6, 8], [7, 25], [13, 22]]); P(g, "#9fe4ff", [[13, 1], [20, 8], [19, 25], [13, 22]]);
      P(g, "#e8faff", [[13, 2], [15, 8], [13, 14], [11, 8]]);
      L(g, "#ffffff", 13, 2, 6.5, 8, 0.8); L(g, "#cfefff", 7.5, 12, 7.5, 24, 0.6);
      R(g, "#0a2a5a", 9, 12, 3, 3); R(g, "#0a2a5a", 14.5, 12, 3, 3); R(g, "#e8ffff", 9.6, 12.4, 1.6, 1.6); R(g, "#e8ffff", 15.1, 12.4, 1.6, 1.6);
      R(g, "#cfefff", 3 + f, 3, 1, 3); R(g, "#cfefff", 23 - f, 5 + f, 1, 2); R(g, "#fff", 21, 1, 1, 1);
    },
    sombra(g, fr, c) {                                      // espectro encapuchado con garras y cola jironada
      const f = fr ? 1 : 0;
      g.globalAlpha = 0.9;
      P(g, "#1c0e34", [[14, 1], [21, 6], [23, 16], [26, 29 - f * 2], [22, 26 + f], [19, 29], [16, 26 - f], [13, 30 - f], [10, 26 + f], [7, 29], [4, 26 - f], [2, 29 - f], [5, 16], [7, 6]]);
      P(g, "#3a2060", [[14, 2], [19, 7], [20, 17], [22, 27], [6, 27], [8, 17], [9, 7]]);
      g.globalAlpha = 1;
      P(g, "#54308a", [[14, 3], [10, 8], [9, 18], [11, 22]]);
      E(g, "#08030f", 14, 9.5, 5, 5.6); R(g, "#08030f", 9.5, 9, 9, 6);
      R(g, "#e8c0ff", 10.8 + f * 0.4, 8.6, 2.4, 1.6); R(g, "#e8c0ff", 15 + f * 0.4, 8.6, 2.4, 1.6); R(g, "#b36bff", 10.8, 10, 2.4, 0.8); R(g, "#b36bff", 15, 10, 2.4, 0.8);
      for (const s of [-1, 1]) { const x = 14 + s * 10; L(g, "#2a1648", 14 + s * 6, 16, x, 18 + f, 2.2); for (let k = -1; k <= 1; k++) L(g, "#d8b0ff", x, 18 + f, x + s * 2.4, 18 + f + k * 2.4 + 1, 0.9); }
      for (const [x, y] of [[3, 8], [25, 11], [2, 20], [26, 21]]) { g.globalAlpha = 0.7; R(g, "#c890ff", x, y - f * 2, 1.4, 1.4); g.globalAlpha = 1; }
    },
    raiz(g, fr, c) {                                        // arbol viviente con cara, ramas y raices que caminan
      const f = fr ? 1 : 0;
      P(g, "#3a2810", [[6, 26], [2, 31], [6, 30], [9, 27]]); P(g, "#3a2810", [[24, 26], [28, 31], [24, 30], [21, 27]]); P(g, "#3a2810", [[10 - f, 27], [8 - f, 31], [12, 31]]); P(g, "#3a2810", [[20 + f, 27], [22 + f, 31], [18, 31]]);
      P(g, "#4a3418", [[8, 26], [8, 13], [11, 9], [19, 9], [22, 13], [22, 26], [19, 28], [11, 28]]);
      P(g, "#6a4a22", [[8, 26], [8, 13], [11, 9], [14, 10], [13, 27]]); R(g, "#2a1a08", 17, 12, 1, 8); R(g, "#2a1a08", 10, 17, 1, 6); R(g, "#2a1a08", 19, 21, 1, 5);
      L(g, "#4a3418", 8, 14, 2, 10 - f * 2, 2.6); L(g, "#4a3418", 22, 14, 28, 10 + f * 2, 2.6); L(g, "#6a4a22", 8, 14, 2, 10 - f * 2, 1);
      for (const [x, y, r] of [[2, 9 - f * 2, 2.4], [1, 13 - f * 2, 1.8], [28, 9 + f * 2, 2.4], [29, 13 + f * 2, 1.8]]) { E(g, "#2f8a30", x, y, r, r); E(g, "#74d44e", x - 0.6, y - 0.6, r * 0.5, r * 0.5); }
      ball(g, "#2f8a30", 9, 7, 6.2, 5.2); ball(g, "#3a9a38", 15, 4.6, 7, 5.4); ball(g, "#2f8a30", 21, 7, 6.2, 5.2); E(g, "#74d44e", 11.5, 3.2, 3, 1.6); E(g, "#8ae860", 18, 3.6, 1.6, 1);
      R(g, "#d8403a", 20, 6, 2, 2); R(g, "#fff", 20.5, 6.4, 0.8, 0.8);
      R(g, "#14080a", 11, 15, 3.4, 3.8); R(g, "#14080a", 16.6, 15, 3.4, 3.8); R(g, "#ffd24a", 12 + f * 0.6, 16, 1.6, 1.8); R(g, "#ffd24a", 17.6 + f * 0.6, 16, 1.6, 1.8);
      R(g, "#14080a", 12.5, 21.4, 5.4, 1.4); R(g, "#d8d0a0", 13.6, 21.4, 1, 1.4); R(g, "#d8d0a0", 16.2, 21.4, 1, 1.4);
      for (const [x, y] of [[10, 25], [16, 26]]) { R(g, "#e8d8b8", x + 0.6, y, 1.2, 2); E(g, "#d8403a", x + 1.2, y, 2, 1.3); R(g, "#fff", x + 0.7, y - 0.8, 0.8, 0.6); }
    },
    zombi(g, fr, c) {                                       // muerto viviente verdoso con los brazos estirados
      const f = fr ? 1 : 0, sk = "#8aa870", sd = "#5a7a48";
      L(g, sd, 10, 15, 22, 13.2 - f, 2.5); R(g, sd, 21.6, 12 - f, 2.4, 3);
      R(g, "#34344a", 9, 23, 3.6, 8 - f); R(g, "#34344a", 14, 23, 3.6, 8 - (1 - f)); R(g, "#26263a", 9, 27, 1, 1.4);
      R(g, sd, 8.2, 30.4 - f, 5, 2); R(g, sd, 13.4, 30.4 - (1 - f), 5, 2);
      P(g, "#6a5a40", [[8, 13], [18, 13], [19, 24], [17, 25], [15, 23.4], [13, 25], [11, 23.4], [9, 25], [7, 24]]); P(g, "#4a3e2c", [[8, 13], [11, 13], [10, 24], [7, 24]]);
      R(g, "#a04040", 12, 16, 3.2, 2.2); R(g, "#e8e0c0", 13, 18, 1.2, 3.4); R(g, "#e8e0c0", 14.6, 18.6, 1.2, 2.6);
      L(g, sk, 17, 14.4, 24.4, 15.6 + f, 2.7); R(g, sk, 23.6, 14.6 + f, 2.4, 3.2); R(g, "#6a8a54", 24.2, 17.4 + f, 0.8, 1.2); R(g, "#6a8a54", 25.4, 17.2 + f, 0.8, 1.2);
      ball(g, sk, 13, 7.6, 5.1, 4.9); R(g, "#3a4a30", 8.6, 3.2, 3.4, 1.6); R(g, "#3a4a30", 14.6, 2.6, 2.6, 2); R(g, "#3a4a30", 12, 3, 1.4, 1.2);
      E(g, "#f4f0d8", 10.8, 7.2, 1.7, 1.9); E(g, "#f4f0d8", 15.4, 7.6, 1.2, 1.3); R(g, "#a02020", 11.2 + f * 0.4, 7.2, 1, 1.2); R(g, "#a02020", 15.6, 7.6, 0.8, 0.9);
      L(g, "#4a6a3a", 8.8, 5.6, 10.8, 9.6, 0.8); R(g, "#241a26", 10.8, 10.8, 4.8, 1.5); R(g, "#f0ecd0", 11.6, 10.8, 0.8, 0.9); R(g, "#f0ecd0", 13.8, 10.8, 0.8, 0.9);
    },
    arana(g, fr, c) {                                       // arana negra enorme con marca roja y colmillos
      const f = fr ? 1 : 0, dk = "#2a1c34", hi = "#6a5a78";
      for (const far of [1, 0]) for (let i = 0; i < 4; i++) {
        const bx = 13 + i * 2.6 + (far ? 1 : 0), kx = bx + (i - 1.5) * 4.6 + (far ? 1.5 : 0), ky = 3.2 + (i % 2) * 2.4 + ((i + far) % 2 ? f : -f) * 1.4, fx = kx + (i - 1.5) * 2.6 + 1, fy = 20.4 - (far ? 0.6 : 0);
        L(g, far ? "#1a1024" : dk, bx, 12.5, kx, ky, 1.7); L(g, far ? "#1a1024" : dk, kx, ky, fx, fy, 1.4); if (!far) { L(g, hi, bx, 12, kx, ky - 0.3, 0.5); E(g, hi, kx, ky, 0.8, 0.8); }
      }
      ball(g, "#33233f", 10.5, 12.5, 8.6, 6.6); P(g, "#c02a3a", [[10.5, 8.4], [12.4, 12.4], [10.5, 16.6], [8.6, 12.4]]); R(g, "#ffb0a0", 10, 11.6, 1, 1.4);
      ball(g, "#40304c", 21, 12.5, 5.6, 4.6);
      for (const [x, y, s] of [[23.4, 9.6, 1.6], [25.4, 10.8, 1.4], [21.8, 9.2, 1.1], [24.2, 12.2, 1], [22.2, 11, 0.9]]) { R(g, "#ff3a3a", x, y, s, s); R(g, "#ffd0d0", x, y, 0.6, 0.6); }
      P(g, "#e8e0d0", [[24.6, 14.4], [26.2, 14.4], [25.6, 18]]); P(g, "#e8e0d0", [[21.8, 15], [23.4, 15], [22.6, 18.2]]);
    },
    gargola(g, fr, c) {                                     // demonio de piedra con alas, cuernos y ojos de brasa
      const f = fr ? 1 : 0, st = c, dk = sh(c, -55), lt = sh(c, 38);
      P(g, sh("#3a3a48", 0), [[14, 15], [6, 8 - f * 4], [0, 4 - f * 3], [1, 14 - f * 2], [4, 12], [5, 20], [8, 17], [11, 23]]);
      L(g, "#5a5a6a", 14, 15, 2, 6 - f * 3, 0.9); L(g, "#5a5a6a", 13, 17, 4, 14 - f * 2, 0.7);
      L(g, dk, 11, 27, 5, 31, 2.4); R(g, dk, 3, 31, 4, 2);
      ball(g, st, 16, 22, 6.4, 7.8); E(g, lt, 17.4, 24, 3.4, 4.4); L(g, dk, 12, 18, 15, 22, 0.8); L(g, dk, 19, 28, 17, 31, 0.8);
      R(g, dk, 14, 28.6, 3, 4.8 - f); R(g, dk, 19, 28.6, 3, 4.8 - (1 - f)); R(g, sh(c, -35), 13.4, 32.8 - f, 4.6, 1.2); R(g, sh(c, -35), 18.4, 32.8 - (1 - f), 4.6, 1.2);
      L(g, st, 20, 18, 26, 20 + f, 2.8); for (const k of [-1, 0, 1]) L(g, "#e8e0c8", 26, 20 + f, 28.6, 20.6 + f + k * 1.6, 0.8);
      L(g, st, 12, 18, 10, 22, 2.6);
      ball(g, sh(c, 8), 17, 10.6, 5.2, 4.7); P(g, "#2a2a34", [[13.4, 7.4], [11.4, 0.6], [15.4, 5.2]]); P(g, "#2a2a34", [[19.6, 6.4], [22.4, 0.4], [21.6, 7.4]]);
      P(g, dk, [[12.6, 8.2], [10.2, 8], [12.8, 10.4]]);
      R(g, "#ffa020", 14.6, 9.6, 2.2, 1.6); R(g, "#ffa020", 19, 9.6, 2, 1.6); R(g, "#fff0b0", 15.2, 9.8, 0.9, 0.8); R(g, "#fff0b0", 19.4, 9.8, 0.9, 0.8);
      R(g, "#1a1a22", 15, 13.2, 6, 1.5); P(g, "#fff", [[15.6, 13.2], [16.8, 13.2], [16.2, 15.2]]); P(g, "#fff", [[18.6, 13.2], [19.8, 13.2], [19.2, 15.2]]);
    },
    ogro(g, fr, c) {                                        // gigante verde con garrote de puas
      const f = fr ? 1 : 0, dk = sh(c, -55);
      R(g, dk, 9.5, 31, 6, 9.4 - f); R(g, dk, 17.5, 31, 6, 9.4 - (1 - f)); R(g, sh(c, -30), 9.5, 31, 2.4, 8); R(g, "#3a2a1a", 8.4, 39.2 - f, 8, 2.2); R(g, "#3a2a1a", 16.6, 39.2 - (1 - f), 8, 2.2);
      L(g, "#6a4a2a", 31 + f, 28, 32, 6 - f * 2, 4.4); L(g, "#8a6a3a", 31 + f, 28, 32, 6 - f * 2, 1.6);
      ball(g, "#7a5a32", 32, 6 - f * 2, 3.8, 5.2); for (const [x, y] of [[29.6, 3], [34.6, 5], [29.8, 9], [34.4, 10], [32, 0.8]]) P(g, "#d8d4c0", [[x - 1, y + 1], [x + 1, y + 1], [x, y - 1.8]]);
      ball(g, c, 17, 25, 11.4, 12); E(g, sh(c, 28), 18.4, 28, 7, 7); R(g, sh(c, -40), 12, 29, 10, 1); R(g, sh(c, -40), 13, 32, 8, 1);
      P(g, "#6a4a2a", [[8.6, 33], [26, 33], [24.6, 38.4], [20, 36], [16.8, 39], [13, 36], [9.6, 38.4]]); R(g, "#3a2a14", 8.6, 32, 17.4, 1.6);
      L(g, c, 26, 20, 31 + f, 27, 5); R(g, sh(c, 20), 29.6 + f, 25.4, 3.6, 3.6);
      L(g, sh(c, -20), 8, 20, 6, 29, 4.6); ball(g, sh(c, -10), 5.8, 29.6, 3, 3);
      ball(g, sh(c, 6), 17, 11.4, 6.4, 5.6); R(g, "#2a3a1a", 12, 8.4, 11, 1.8); R(g, "#2a3a1a", 12, 8.4, 3, 3);
      E(g, "#ffe040", 14.4, 10.6, 1.5, 1.4); E(g, "#ffe040", 19.8, 10.6, 1.5, 1.4); R(g, "#2a1a08", 14.6, 10.4, 1, 1.4); R(g, "#2a1a08", 20, 10.4, 1, 1.4);
      R(g, "#241408", 13.4, 14.2, 7.4, 1.8); P(g, "#f4f0d8", [[13.6, 14.2], [15.2, 14.2], [14.4, 9.6 + 4]]); P(g, "#f4f0d8", [[19, 14.2], [20.6, 14.2], [19.8, 17.4]]); P(g, "#f4f0d8", [[13.6, 14], [14.8, 14], [14.2, 10.8 + 1]]);
      E(g, sh(c, -30), 11, 11.4, 1.6, 2.2);
    },
    caballero(g, fr, c) {                                   // caballero de armadura oscura con espada ardiente
      const f = fr ? 1 : 0, ar = "#4a4a58", ad = "#2e2e3a", al = "#7a7a8c";
      P(g, "#5a1a2a", [[10, 14], [20, 14], [22, 30 + f], [18, 33], [15, 30], [12, 33 - f], [8, 30]]); P(g, "#3a0e1a", [[10, 14], [13, 14], [11, 30], [8, 30]]);
      R(g, ad, 10, 27, 4.4, 9 - f); R(g, ad, 16, 27, 4.4, 9 - (1 - f)); R(g, ar, 10, 27, 3.2, 8); R(g, ar, 16, 27, 3.2, 8);
      E(g, al, 12, 31, 2.4, 1.8); E(g, al, 18, 31, 2.4, 1.8); R(g, "#1a1a22", 9.4, 35.2 - f, 6, 2.8); R(g, "#1a1a22", 15.6, 35.2 - (1 - f), 6, 2.8);
      ball(g, ar, 15, 21, 7.4, 8); R(g, ad, 9, 26, 12, 1.4); R(g, al, 12, 17, 6, 1.2); R(g, "#8a1a2a", 14, 18, 2, 6); R(g, "#ff3a3a", 14.6, 20, 0.8, 2);
      L(g, ar, 8, 15.4, 6, 24, 3.6); ball(g, "#2a2a36", 5, 23, 4, 5.4); R(g, "#a02a3a", 4.2, 20.4, 1.6, 5.4); R(g, "#a02a3a", 2.4, 22.4, 5.4, 1.6);
      ball(g, al, 8.4, 14.4, 3.4, 2.8); ball(g, al, 21.6, 14.4, 3.4, 2.8);
      L(g, ar, 22, 15.4, 24.4, 21, 3.4); R(g, "#1a1a22", 23, 20.4, 3.2, 3.2);
      R(g, "#ff6a3a", 23.8, 4, 1.2, 17); g.globalAlpha = 0.35; R(g, "#ff3a2a", 22.6, 3, 3.6, 18.6); g.globalAlpha = 1; R(g, "#14141c", 24, 4.4, 2, 16.6); P(g, "#14141c", [[24, 4.4], [26, 4.4], [25, 1]]); R(g, "#6a4a22", 21.6, 20.6, 6.4, 1.4);
      ball(g, ar, 15, 8.6, 5.2, 5.6); R(g, "#14141c", 10.6, 8.2, 9.2, 2.6); R(g, "#ff2a2a", 11.6, 8.8, 7.2, 1.2); R(g, "#ffb0a0", 12, 8.8, 2, 0.6);
      P(g, "#8a1a2a", [[13, 3.6], [15, 0], [17, 3.6]]); P(g, ad, [[9.8, 6], [8, 1.6], [11.4, 4.4]]); P(g, ad, [[20.2, 6], [22, 1.6], [18.6, 4.4]]);
    },
    esbirro(g, fr, c) {                                     // esqueleto espectral flotante con fuego verde
      const f = fr ? 1 : 0, bone = "#c8b0f0", bd = "#8a6ac0";
      E(g, "rgba(106,255,138,.22)", 12, 15, 11, 13);
      P(g, "#2a1648", [[12, 12], [4, 15 - f], [5, 24], [8, 29], [10, 24 + f], [12, 29], [15, 24 - f], [17, 29], [20, 23], [19, 15 + f]]);
      P(g, "#4a2a78", [[12, 12], [6, 15], [7, 22], [12, 20], [17, 22], [18, 15]]);
      P(g, "#6a3aa8", [[12, 13], [8, 16], [9, 20], [12, 19]]);
      for (let i = 0; i < 3; i++) { R(g, bone, 9 + i * 0.5, 15 + i * 2, 6 - i, 1); R(g, bd, 9 + i * 0.5, 16 + i * 2, 6 - i, 0.6); }
      R(g, bd, 11.4, 14, 1.2, 8);
      L(g, bone, 8, 14, 5, 19 + f, 1.2); L(g, bone, 16, 14, 19, 18 - f, 1.2); R(g, "#e8e8f8", 5, 19 + f, 1.6, 1.6);
      L(g, "#5a3a20", 19, 17 - f, 21.5, 16 - f, 1.2); P(g, "#8affaa", [[21, 14 - f], [24, 15.5 - f], [21, 17 - f]]); R(g, "#fff", 21.4, 15 - f, 1.4, 1);
      ball(g, bone, 12, 8.5, 5, 4.6); R(g, bone, 9.4, 11.4, 5.2, 2); R(g, bd, 9.4, 12.8, 5.2, 0.6);
      E(g, "#0e0618", 10.2, 8, 1.4, 1.7); E(g, "#0e0618", 14, 8, 1.4, 1.7);
      P(g, "#6aff8a", [[10.2, 6.2], [11.6, 8.4], [10.2, 9.6], [9, 8.2]]); P(g, "#6aff8a", [[14, 6.2], [15.4, 8.4], [14, 9.6], [12.8, 8.2]]); R(g, "#f0ffe0", 10, 8, 0.8, 0.8); R(g, "#f0ffe0", 13.8, 8, 0.8, 0.8);
      for (const x of [10.4, 12, 13.6]) R(g, "#2a1648", x, 11.8, 0.6, 1.4);
      for (const [x, y] of [[3, 7], [21, 9], [2, 20]]) { g.globalAlpha = 0.8; R(g, "#6aff8a", x, y - f * 2, 1.3, 1.3); g.globalAlpha = 1; }
    }
  };

  // ---------- hojas propias (assets/sprites/monstruos/listos/<tipo>.png, hechas con tools/preparar-monstruos.py): 3 cuadros = paso A, paso B, ataque ----------
  const sheets = {};
  function load() {
    return Promise.all(Object.keys(D.MOBS).filter(t => t !== "boss" && !D.MOBS[t].base).map(t => new Promise(res => {
      const im = new Image(); im.onload = () => { const fw = Math.floor(im.width / 3), fh = im.height; if (fw > 0) sheets[t] = [0, 1, 2].map(i => mk(fw, fh, g => g.drawImage(im, i * fw, 0, fw, fh, 0, 0, fw, fh))); res(); };
      im.onerror = () => res(); im.src = "assets/sprites/monstruos/listos/" + t + ".png?v=20261123p";
    })));
  }
  function mob(type, fr, atk) {
    const def = D.MOBS[type];
    if (def && def.base) {                                  // variante: el dibujo base con un tinte propio
      const key = "t" + type + fr + (atk ? "a" : "");
      if (cache[key] && cache[key].from === !!sheets[def.base]) return cache[key];
      const im = mob(def.base, fr, atk), out = mk(im.width, im.height, g => { g.drawImage(im, 0, 0); g.globalCompositeOperation = "source-atop"; g.globalAlpha = def.tint[1]; g.fillStyle = def.tint[0]; g.fillRect(0, 0, im.width, im.height); });
      out.from = !!sheets[def.base]; return (cache[key] = out);
    }
    if (sheets[type]) return sheets[type][atk ? 2 : (fr ? 1 : 0)];
    const k = "m" + type + fr; if (cache[k]) return cache[k];
    const S = SIZE[type] || [22, 24], c = D.MOBS[type] ? D.MOBS[type].color : "#888";
    const raw = texturize(crisp(mk(S[0], S[1], g => (ART[type] || ART.slime)(g, fr, c))), seedOf(type) + fr);
    return (cache[k] = ArcRender.finish(raw, "#180c1c", true));
  }

  // ---------- formas animales del druida ----------
  const BE = [null,
    { w: 24, h: 19, fur: "#f0c080", dk: "#b8844a", belly: "#fff0d0", stripe: null,       eye: "#6aff8a", kit: 1, tail: 0.9 },
    { w: 30, h: 22, fur: "#b09470", dk: "#6a5438", belly: "#e8dcc0", stripe: "#4a3820", eye: "#ffe040", tuft: 1, spot: 1, tail: 0.5 },
    { w: 38, h: 27, fur: "#f08a28", dk: "#a85010", belly: "#fff2dc", stripe: "#1a1008", eye: "#ffe040", tuft: 1, tail: 1 },
    { w: 44, h: 31, fur: "#f0f4ff", dk: "#a8b4d8", belly: "#ffffff", stripe: "#6a3ab8", eye: "#e070ff", tuft: 1, glow: 1, tail: 1, scar: 1 }];
  function beast(form, fr) {
    const k = "b" + form + fr; if (cache[k]) return cache[k]; const B = BE[form], W = B.w, H = B.h, f = fr ? 1 : 0;
    const raw = crisp(mk(W, H, g => {
      const legH = Math.round(H * 0.34), bodyH = Math.round(H * 0.44), bodyTop = H - legH - bodyH + 2, bodyL = Math.round(W * 0.12), bodyR = Math.round(W * 0.64), cy = bodyTop + bodyH / 2, cx = (bodyL + bodyR) / 2;
      const hs = H * (B.kit ? 0.40 : 0.34), hx = bodyR + hs * 0.25, hy = bodyTop + hs * 0.05, fur = B.fur, dk = B.dk;
      if (B.glow) { g.globalAlpha = 0.28; E(g, "#b070ff", W / 2, H / 2, W / 2, H / 2); g.globalAlpha = 1; }
      // cola
      g.strokeStyle = dk; g.lineWidth = Math.max(2, H * 0.13) + 1; g.lineCap = "round"; g.beginPath(); g.moveTo(bodyL + 2, bodyTop + 2); g.quadraticCurveTo(0, bodyTop - 1, 1.5 + f, bodyTop - H * B.tail * 0.34); g.stroke();
      g.strokeStyle = fur; g.lineWidth = Math.max(2, H * 0.13); g.beginPath(); g.moveTo(bodyL + 2, bodyTop + 2); g.quadraticCurveTo(0, bodyTop - 1, 1.5 + f, bodyTop - H * B.tail * 0.34); g.stroke();
      if (B.stripe) { g.strokeStyle = B.stripe; g.lineWidth = 1; for (let i = 1; i < 3; i++) { const t = i / 3.2; g.beginPath(); g.moveTo(1 + t * 2, bodyTop - H * B.tail * 0.34 * t * 0.9 + 2); g.lineTo(3 + t * 2, bodyTop - H * B.tail * 0.34 * t * 0.9 + 4); g.stroke(); } R(g, B.stripe, Math.round(1 + f), Math.round(bodyTop - H * B.tail * 0.34 - 1), 2, 2); }
      // patas: dos pares que se alternan
      const lw = Math.max(2.4, W * 0.075), leg = (x, lift) => { R(g, dk, x, cy + 1, lw, legH - lift); R(g, fur, x, cy + 1, lw - 1, legH - lift - 1); R(g, sh(fur, 30), x - 0.4, H - 2 - lift, lw + 1, 2); };
      leg(bodyL + 1 + (f ? 1 : -1), f ? 0 : 1); leg(bodyR - lw - 1 + (f ? -1 : 1), f ? 1 : 0);
      // cuerpo
      E(g, dk, cx, cy + 0.8, (bodyR - bodyL) / 2 + 0.8, bodyH / 2 + 0.4); E(g, fur, cx, cy, (bodyR - bodyL) / 2, bodyH / 2 - 0.4); E(g, B.belly, cx + 1, cy + bodyH * 0.28, (bodyR - bodyL) / 2 - 3, bodyH * 0.2); E(g, sh(fur, 26), cx - 2, cy - bodyH * 0.28, (bodyR - bodyL) / 2 - 5, bodyH * 0.14);
      if (B.stripe) for (let i = 0; i < Math.max(3, Math.round(W / 8)); i++) { const x = bodyL + 4 + i * ((bodyR - bodyL - 6) / Math.max(3, Math.round(W / 8))); P(g, B.stripe, [[x, cy - bodyH / 2 + 0.6], [x + 1.6, cy - bodyH / 2 + 0.6], [x + 0.9, cy + bodyH * 0.1], [x - 0.2, cy + bodyH * 0.22]]); }
      if (B.spot) for (const [dx, dy] of [[-4, -2], [2, -1], [6, 1], [-1, 2]]) E(g, B.stripe, cx + dx, cy + dy, 1.2, 0.9);
      leg(bodyL + 5 + (f ? -1 : 1), f ? 1 : 0); leg(bodyR - lw - 5 + (f ? 1 : -1), f ? 0 : 1);
      // cabeza
      P(g, dk, [[hx - hs * 0.5, hy - hs * 0.4], [hx - hs * 0.2, hy - hs * 1.15], [hx + hs * 0.1, hy - hs * 0.55]]); P(g, "#e8a0a8", [[hx - hs * 0.38, hy - hs * 0.5], [hx - hs * 0.2, hy - hs * 0.95], [hx - hs * 0.02, hy - hs * 0.55]]);
      P(g, dk, [[hx + hs * 0.25, hy - hs * 0.6], [hx + hs * 0.6, hy - hs * 1.15], [hx + hs * 0.8, hy - hs * 0.3]]); P(g, "#e8a0a8", [[hx + hs * 0.38, hy - hs * 0.55], [hx + hs * 0.6, hy - hs * 0.92], [hx + hs * 0.7, hy - hs * 0.35]]);
      if (B.tuft) { R(g, "#1a1008", Math.round(hx - hs * 0.2 - 0.5), Math.round(hy - hs * 1.25), 1.4, 2); R(g, "#1a1008", Math.round(hx + hs * 0.6 - 0.5), Math.round(hy - hs * 1.25), 1.4, 2); }
      ball(g, fur, hx + hs * 0.2, hy, hs * 0.78, hs * 0.66);
      if (B.tuft) P(g, sh(fur, -20), [[hx - hs * 0.5, hy + hs * 0.2], [hx - hs * 0.8, hy + hs * 0.55], [hx - hs * 0.3, hy + hs * 0.6]]);
      E(g, B.belly, hx + hs * 0.62, hy + hs * 0.22, hs * 0.38, hs * 0.3); R(g, "#d86a7a", Math.round(hx + hs * 0.82), Math.round(hy + hs * 0.02), 2, 1.4); R(g, "#2a1a14", Math.round(hx + hs * 0.7), Math.round(hy + hs * 0.38), Math.round(hs * 0.45), 1);
      if (B.stripe && !B.spot) for (const dx of [-0.1, 0.18]) R(g, B.stripe, Math.round(hx + hs * dx), Math.round(hy - hs * 0.62), 1, Math.round(hs * 0.4));
      const ex = Math.round(hx + hs * 0.38), ey = Math.round(hy - hs * 0.18); R(g, B.eye, ex, ey, 2.4, 2); R(g, "#14100c", ex + 0.9, ey, 1, 2); R(g, "#fff", ex, ey, 1, 1);
      if (B.glow) { g.globalAlpha = 0.5; E(g, "#e070ff", ex + 1, ey + 1, 3, 2.4); g.globalAlpha = 1; R(g, B.eye, ex, ey, 2.4, 2); R(g, "#fff", ex + 0.6, ey + 0.4, 1, 1); }
      if (B.scar) { L(g, "#8a3a6a", hx - hs * 0.1, hy - hs * 0.55, hx + hs * 0.18, hy + hs * 0.1, 1); }
      g.strokeStyle = "rgba(255,255,255,.7)"; g.lineWidth = 0.6; for (const dy of [0.2, 0.42]) { g.beginPath(); g.moveTo(hx + hs * 0.95, hy + hs * dy); g.lineTo(hx + hs * 1.25, hy + hs * (dy - 0.12)); g.stroke(); }
    }));
    texturize(raw, seedOf("b" + form) + f); return (cache[k] = ArcRender.finish(raw, "#180c1c", true));
  }
  window.ArcMon = { mob, beast, SIZE, load, get sheets() { return sheets; } };
})();
