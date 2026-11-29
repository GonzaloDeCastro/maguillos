// Arte dibujado por codigo, estilo GBA (pixeles): tiles, magos (un estilo propio por escuela), monstruos y cursor.
(function () {
  "use strict";
  const D = ArcData, TS = D.TS;
  const mk = (w, h, fn) => { const c = document.createElement("canvas"); c.width = w; c.height = h; fn(c.getContext("2d")); return c; };
  const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(v + k))).toString(16).padStart(2, "0"); return "#" + f(n >> 16) + f((n >> 8) & 255) + f(n & 255); };
  // contorno oscuro de 1 px y luz arriba/izquierda y sombra abajo: da volumen a todos los dibujos
  function finish(src, outline, shadeIt) {
    const w = src.width, h = src.height;
    const lit = mk(w, h, g => { g.drawImage(src, 0, 0); if (shadeIt) { g.globalCompositeOperation = "source-atop"; const gr = g.createLinearGradient(0, 0, w * 0.35, h); gr.addColorStop(0, "rgba(255,255,255,.16)"); gr.addColorStop(0.5, "rgba(255,255,255,0)"); gr.addColorStop(1, "rgba(0,0,30,.28)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); } });
    const sil = mk(w, h, g => { g.drawImage(src, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = outline; g.fillRect(0, 0, w, h); });
    return mk(w + 2, h + 2, g => { for (const [dx, dy] of [[0, 1], [2, 1], [1, 0], [1, 2]]) g.drawImage(sil, dx, dy); g.drawImage(lit, 1, 1); });
  }
  const scaled = (c, k) => mk(Math.round(c.width * k), Math.round(c.height * k), g => { g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, c.width, c.height, 0, 0, Math.round(c.width * k), Math.round(c.height * k)); });
  const tiles = {};
  function speckle(g, v, base, c1, c2, n) { R(g, base, 0, 0, 16, 16); for (let i = 0; i < n; i++) { const x = Math.floor(D.hash2(i, v, 5) * 15), y = Math.floor(D.hash2(i, v, 9) * 15); R(g, i % 2 ? c1 : c2, x, y, i % 3 ? 1 : 2, 1); } }
  function build() {
    if (tiles.grass) return tiles;
    const H = (a, b, s) => D.hash2(a, b, s), PX = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w || 1, h || 1); };
    // ---------- pasto: 4 tonos, parches, briznas con luz y sombra ----------
    const GR = { d: "#2a5a22", m: "#3b6e2c", l: "#468036", h: "#5a9444" };       // pasto oscuro: asi los magos y los objetos resaltan
    const grassBase = (g, v) => {
      R(g, GR.m, 0, 0, 16, 16);
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
        const n = H(x, y, v * 7 + 3), p = H(x >> 2, y >> 2, v + 11), p2 = H((x + 2) >> 2, (y + 1) >> 2, v + 29);
        if (p > 0.5 && n > 0.22) PX(g, GR.d, x, y); else if (p2 < 0.42 && n > 0.4) PX(g, GR.l, x, y); else if (n > 0.93) PX(g, GR.d, x, y); else if (n < 0.06) PX(g, GR.h, x, y);
      }
      for (let i = 0; i < 6; i++) { const x = 1 + Math.floor(H(i, v, 41) * 13), y = 2 + Math.floor(H(i, v, 43) * 12); PX(g, GR.h, x, y, 1, 1); PX(g, GR.l, x, y + 1, 1, 1); PX(g, GR.d, x + 1, y + 1, 1, 1); }
    };
    tiles.grass = [0, 1, 2].map(v => mk(16, 16, g => grassBase(g, v)));
    tiles.flower = [0, 1].map(v => mk(16, 16, g => { grassBase(g, v + 7); [["#ffd84a", 4, 5], ["#ffffff", 10, 9], ["#f2a3b8", 6, 12], ["#b8a0f0", 12, 3]].forEach(([c, x, y], i) => { const X = x + v * (i % 2); PX(g, c, X, y - 1); PX(g, c, X - 1, y); PX(g, c, X + 1, y); PX(g, c, X, y + 1); PX(g, "#e08a20", X, y); PX(g, "#3a7a2a", X, y + 2, 1, 1); }); }));
    const base = (g, v) => grassBase(g, v);
    const ball2 = (g, c, x, y, rx, ry) => { g.fillStyle = shade(c, -45); g.beginPath(); g.ellipse(x, y + 0.7, rx, ry, 0, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx - 0.5, ry - 0.5, 0, 0, 7); g.fill(); g.fillStyle = shade(c, 38); g.beginPath(); g.ellipse(x - rx * 0.35, y - ry * 0.4, rx * 0.4, ry * 0.35, 0, 0, 7); g.fill(); };
    // copa con hojas: sombreado por pixel (luz arriba-izquierda) + ruido, contorno oscuro
    const blob = (g, cx, cy, rx, ry, pal, s) => {
      for (let y = Math.floor(cy - ry) - 1; y <= Math.ceil(cy + ry) + 1; y++) for (let x = Math.floor(cx - rx) - 1; x <= Math.ceil(cx + rx) + 1; x++) {
        const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry, r = dx * dx + dy * dy; if (r > 1.18) continue;
        if (r > 1) { PX(g, pal[0], x, y); continue; }
        const l = -0.55 * dx - 0.75 * dy + (H(x, y, s) - 0.5) * 0.9;
        PX(g, l > 0.72 ? pal[4] : l > 0.18 ? pal[3] : l > -0.5 ? pal[2] : pal[1], x, y);
      }
    };
    const LEAF = ["#143e1c", "#1d5a28", "#2a7a36", "#3f9a46", "#66b85c"], LEAF2 = ["#173f24", "#21602f", "#2f823d", "#47a24d", "#74c066"], BUSH = ["#1c4a22", "#2a6a30", "#3a8a3c", "#52a84c", "#7cc66a"];
    const trunk = (g, x, y, h) => { PX(g, "#3a2412", x - 1, y, 4, h); PX(g, "#5a3a1e", x, y, 2, h); PX(g, "#7a5230", x, y, 1, h - 1); PX(g, "#2a180c", x + 2, y + 2, 1, h - 2); PX(g, "#3a2412", x - 2, y + h - 1, 6, 1); };
    const shadowE = (g, cx, cy, rx, ry, a) => { g.fillStyle = "rgba(10,40,10," + a + ")"; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, 7); g.fill(); };
    tiles.tree = [
      mk(16, 16, g => { base(g, 3); shadowE(g, 8, 14, 7, 2.4, 0.32); trunk(g, 7, 9, 6); blob(g, 8, 6.2, 7.2, 6, LEAF, 1); blob(g, 5.2, 5, 4.4, 3.8, LEAF2, 2); blob(g, 11, 6.4, 3.8, 3.4, LEAF, 3); PX(g, "#9ad88a", 4, 3, 2, 1); PX(g, "#9ad88a", 7, 2, 1, 1); }),
      mk(16, 16, g => {
        base(g, 5); shadowE(g, 8, 14.4, 6, 1.9, 0.32); trunk(g, 7, 12, 4);
        for (let i = 0; i < 3; i++) {
          const yb = 11 - i * 3.8, w = 7 - i * 1.7, top = yb - 5;
          for (let y = Math.floor(top); y <= Math.ceil(yb); y++) {
            const t = (y + 0.5 - top) / (yb - top); if (t < 0 || t > 1) continue; const hw = t * w;
            for (let x = Math.floor(8 - hw) - 1; x <= Math.ceil(8 + hw); x++) {
              const dx = (x + 0.5 - 8) / Math.max(hw, 0.5); if (Math.abs(dx) > 1.15) continue;
              if (Math.abs(dx) > 1 || t > 0.94) { PX(g, "#0e3018", x, y); continue; }
              const l = -0.7 * dx + (H(x, y, 20 + i) - 0.5) * 0.9 - t * 0.2;
              PX(g, l > 0.35 ? "#4aa05a" : l > -0.15 ? "#2f7e44" : l > -0.6 ? "#226a38" : "#175028", x, y);
            }
          }
        }
      }),
      mk(16, 16, g => { base(g, 7); shadowE(g, 8, 13.6, 7, 2.2, 0.3); blob(g, 5, 10, 4.6, 3.8, BUSH, 4); blob(g, 11, 9.4, 4.8, 4.2, BUSH, 5); blob(g, 8, 7, 4.8, 3.8, BUSH, 6); PX(g, "#e04a5a", 5, 9, 2, 2); PX(g, "#ff8a96", 5, 9); PX(g, "#e04a5a", 11, 10, 2, 2); PX(g, "#ff8a96", 11, 10); PX(g, "#ffd84a", 9, 6, 2, 2); PX(g, "#fff3a0", 9, 6); })
    ];
    const stone = (g, cx, cy, rx, ry, pal) => {      // roca facetada: luz arriba-izquierda, cara oscura abajo-derecha
      for (let y = Math.floor(cy - ry) - 1; y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx) - 1; x <= Math.ceil(cx + rx); x++) {
        const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry, r = dx * dx + dy * dy; if (r > 1.2) continue; if (r > 1) { PX(g, pal[0], x, y); continue; }
        const l = -0.6 * dx - 0.8 * dy + (H(x, y, 77) - 0.5) * 0.5; PX(g, l > 0.55 ? pal[4] : l > 0.1 ? pal[3] : l > -0.45 ? pal[2] : pal[1], x, y);
      }
    };
    const ROCK = ["#3c3c46", "#6a6a74", "#8a8a94", "#a8a8b2", "#c8c8d0"];
    tiles.deco = {                                           // adornos sobre el pasto (sin colision)
      rock: mk(16, 16, g => { shadowE(g, 8, 12.6, 6, 1.8, 0.28); stone(g, 7, 10, 4.2, 3, ROCK); stone(g, 11.4, 11.2, 2.6, 1.9, ROCK); PX(g, "#4a4a54", 6, 10, 2, 1); PX(g, "#5a8a48", 3, 12, 2, 1); }),
      mush: mk(16, 16, g => { shadowE(g, 8, 13, 5, 1.4, 0.25); PX(g, "#d8c8a8", 7, 10, 2, 3); PX(g, "#f0e4c8", 7, 10, 1, 3); g.fillStyle = "#b8302c"; g.beginPath(); g.ellipse(8, 10, 3.8, 2.8, 0, Math.PI, 0); g.fill(); g.fillStyle = "#e0483e"; g.beginPath(); g.ellipse(7.4, 9.6, 3, 2, 0, Math.PI, 0); g.fill(); PX(g, "#fff", 6, 8); PX(g, "#fff", 9, 9); PX(g, "#fff", 7, 9); PX(g, "#d8c8a8", 12, 12, 1, 2); g.fillStyle = "#c8782e"; g.beginPath(); g.ellipse(12, 11.6, 2.2, 1.4, 0, Math.PI, 0); g.fill(); PX(g, "#e89a4a", 11, 11); }),
      tuft: [0, 1].map(v => mk(16, 16, g => { const c = ["#23561f", "#2f6e2a", "#3f8434", "#559a40"]; for (let i = 0; i < 7; i++) { const x = 2 + i * 1.9 + v, h = 3 + ((i * 7 + v * 3) % 4), ph = i % 2 ? 1 : -1; for (let t = 0; t < h; t++) { PX(g, c[Math.min(3, 1 + Math.floor(t * 3 / h))], Math.round(x + ph * (t > h - 2 ? 1 : 0)), 13 - t); } PX(g, c[0], Math.round(x) + 1, 13); } })),
      bloom: mk(16, 16, g => { PX(g, "#2f7a2c", 4, 9, 1, 4); PX(g, "#2f7a2c", 10, 7, 1, 6); PX(g, "#4a9a3a", 3, 11, 1, 1); PX(g, "#4a9a3a", 11, 10, 1, 1); PX(g, "#fff", 3, 8, 3, 1); PX(g, "#fff", 4, 7, 1, 3); PX(g, "#ffd84a", 4, 8, 1, 1); PX(g, "#f2a3b8", 9, 6, 3, 1); PX(g, "#f2a3b8", 10, 5, 1, 3); PX(g, "#ffe27a", 10, 6, 1, 1); PX(g, "#c8c0e8", 7, 10); PX(g, "#fff", 6, 11); })
    };
    tiles.edge = {};                                         // bordes: espuma del agua y pasto sobre el camino
    const mkEdge = (fn) => ({ up: mk(16, 16, g => fn(g, 0)), down: mk(16, 16, g => fn(g, 1)), left: mk(16, 16, g => fn(g, 2)), right: mk(16, 16, g => fn(g, 3)) });
    const place = (g, side, x, y, w, h, c) => { g.fillStyle = c; const X = side === 2 ? y : side === 3 ? 15 - y - h + 1 : x, Y = side === 0 ? y : side === 1 ? 15 - y - h + 1 : x, WW = side > 1 ? h : w, HH = side > 1 ? w : h; g.fillRect(X, Y, WW, HH); };
    tiles.edge.foam = mkEdge((g, s) => { for (let x = 0; x < 16; x++) { place(g, s, x, 0, 1, 2 + (D.hash2(x, s, 31) > 0.6 ? 1 : 0), "#e8f6ff"); place(g, s, x, 2, 1, 1, "#9ad0f4"); } for (let x = 0; x < 16; x += 4) place(g, s, x, 3, 2, 1, "#5a98e0"); });
    tiles.edge.shore = mkEdge((g, s) => { for (let x = 0; x < 16; x++) place(g, s, x, 0, 1, 1 + (D.hash2(x, s, 33) > 0.5 ? 1 : 0), "#d8c890"); });
    tiles.edge.grass = mkEdge((g, s) => { for (let x = 0; x < 16; x++) { const h = 1 + Math.floor(D.hash2(x, s, 35) * 3); place(g, s, x, 0, 1, h, "#468036"); if (h > 1) place(g, s, x, h - 1, 1, 1, "#356a2a"); } });
    tiles.edge.wall = mk(16, 16, g => { R(g, "#14101c", 0, 0, 16, 3); R(g, "rgba(10,0,20,.5)", 0, 3, 16, 3); });
    tiles.torch = [0, 1, 2].map(f => mk(16, 16, g => { R(g, "#5a4a3a", 7, 8, 2, 6); R(g, "#3a2a1a", 6, 7, 4, 2); g.fillStyle = "rgba(255,160,60,.25)"; g.beginPath(); g.arc(8, 6, 8, 0, 7); g.fill(); g.fillStyle = "#ff6a1a"; g.beginPath(); g.moveTo(5.5, 7); g.lineTo(8, 1 + (f === 1 ? 1 : 0)); g.lineTo(10.5, 7); g.fill(); g.fillStyle = "#ffb030"; g.beginPath(); g.moveTo(6.6, 7); g.lineTo(8, 3 + f % 2); g.lineTo(9.4, 7); g.fill(); R(g, "#fff3a0", 7.4, 5, 1.2, 2); }));
    tiles.water = [0, 1].map(f => mk(16, 16, g => {           // olas que se repiten sin cortes entre tiles
      const T2 = Math.PI * 2, ph = f * Math.PI;
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
        const w = Math.sin((x / 16 * 2 + y / 16) * T2 + ph) + 0.6 * Math.sin((x / 16 - y / 16 * 3) * T2 + ph * 0.5) + (H(x, y, 61) - 0.5) * 0.5;
        PX(g, w < -1.0 ? "#2a58a6" : w < -0.2 ? "#336cc0" : w < 0.7 ? "#3f80d6" : w < 1.15 ? "#5a9ae8" : "#8ac4f8", x, y);
      }
      for (let i = 0; i < 3; i++) { const x = Math.floor(H(i, f, 63) * 13), y = Math.floor(H(i, f, 65) * 14); PX(g, "#e8f6ff", x, y, 2, 1); PX(g, "#bfe0fc", x + 2, y, 1, 1); }
    }));
    tiles.path = mk(16, 16, g => {
      const P = ["#b0904f", "#bf9f5c", "#cdb06c", "#dec486"];
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const n = H(x, y, 14), q = H(x >> 1, y >> 1, 15); PX(g, q > 0.8 ? P[0] : n > 0.86 ? P[0] : n < 0.12 ? P[3] : n < 0.4 ? P[2] : P[1], x, y); }
      [[3, 4], [10, 3], [6, 10], [12, 11], [2, 12]].forEach(([x, y], i) => { PX(g, "#8a6c38", x, y + 1, 2, 1); PX(g, "#8a6c38", x + 2, y, 1, 1); PX(g, "#9a7c46", x, y, 2, 1); PX(g, "#e8d6a0", x, y, 1, 1); if (i % 2) PX(g, "#a89060", x + 1, y + 1); });
    });
    tiles.floor = [0, 1, 2].map(v => mk(16, 16, g => {        // losas 8x8 biseladas con juntas, cada una con su tono
      const TN = ["#cfc7b6", "#c6beac", "#d4ccbc", "#c2baa8"];
      for (let sy = 0; sy < 2; sy++) for (let sx = 0; sx < 2; sx++) {
        const t = TN[Math.floor(H(sx, sy, 80 + v) * 4)], x0 = sx * 8, y0 = sy * 8; R(g, t, x0, y0, 8, 8);
        for (let k = 0; k < 6; k++) PX(g, H(x0 + k, y0, 90 + v) > 0.5 ? "#d9d1c1" : "#bfb7a5", x0 + 1 + Math.floor(H(k, sx + sy, 91 + v) * 6), y0 + 1 + Math.floor(H(k, sy, 92 + v) * 6));
        R(g, "#e6dfd0", x0, y0, 8, 1); R(g, "#e6dfd0", x0, y0, 1, 8); R(g, "#a39b8a", x0 + 7, y0, 1, 8); R(g, "#a39b8a", x0, y0 + 7, 8, 1);
      }
      if (v === 1) { PX(g, "#7e9a62", 11, 2, 3, 1); PX(g, "#98b47c", 12, 3, 1, 1); PX(g, "#7e9a62", 2, 12, 2, 1); }
      if (v === 2) { PX(g, "#8e8676", 4, 3, 1, 3); PX(g, "#8e8676", 5, 5, 2, 1); PX(g, "#7e9a62", 12, 11, 2, 1); }
    }));
    tiles.fence = mk(16, 16, g => { R(g, "#c8c0b0", 0, 0, 16, 16); R(g, "#6a4a2a", 1, 3, 3, 13); R(g, "#6a4a2a", 12, 3, 3, 13); R(g, "#9a7a4a", 0, 6, 16, 3); R(g, "#b8965c", 0, 6, 16, 1); R(g, "#7a5a3a", 0, 11, 16, 2); R(g, "#c8a060", 1, 3, 1, 3); R(g, "#c8a060", 12, 3, 1, 3); });
    tiles.statue = mk(16, 16, g => { R(g, "#c8c0b0", 0, 0, 16, 16); R(g, "#8a8478", 3, 11, 10, 5); R(g, "#a8a296", 3, 11, 10, 1); R(g, "#6e6a60", 5, 5, 6, 7); R(g, "#8a8478", 6, 2, 4, 4); R(g, "#6e6a60", 5, 0, 6, 3); R(g, "#8ad8ff", 7, 8, 2, 2); R(g, "#c8f0ff", 7, 8, 1, 1); });
    // mazmorra
    tiles.dfloor = [0, 1].map(v => mk(16, 16, g => {
      const TN = ["#3c3648", "#363040", "#42394e", "#322c3c"];
      for (let sy = 0; sy < 2; sy++) for (let sx = 0; sx < 2; sx++) {
        const x0 = sx * 8, y0 = sy * 8; R(g, TN[Math.floor(H(sx, sy, 120 + v) * 4)], x0, y0, 8, 8);
        for (let k = 0; k < 5; k++) PX(g, H(k, sx * 2 + sy, 121 + v) > 0.5 ? "#4a4258" : "#2a2534", x0 + 1 + Math.floor(H(k, sx, 122 + v) * 6), y0 + 1 + Math.floor(H(k, sy, 123 + v) * 6));
        R(g, "#4e4660", x0, y0, 8, 1); R(g, "#4e4660", x0, y0, 1, 8); R(g, "#221e2c", x0 + 7, y0, 1, 8); R(g, "#221e2c", x0, y0 + 7, 8, 1);
      }
      if (v) { PX(g, "#241f2e", 3, 9, 3, 1); PX(g, "#241f2e", 5, 10, 1, 3); PX(g, "#3a5a48", 11, 4, 2, 1); }
    }));
    tiles.dwall = mk(16, 16, g => {
      R(g, "#1a1424", 0, 0, 16, 16);
      for (let r = 0; r < 4; r++) {
        const o = r % 2 ? 4 : 0;
        for (let b = -1; b < 2; b++) {
          const x0 = o + b * 8, tone = ["#3a2e4a", "#342a44", "#40345a"][Math.floor(H(b + 3, r, 130) * 3)], xa = Math.max(0, x0), xb = Math.min(16, x0 + 7);
          if (xb <= xa) continue;
          R(g, tone, xa, r * 4, xb - xa, 3); R(g, "#54466e", xa, r * 4, xb - xa, 1); R(g, "#2a2036", xa, r * 4 + 2, xb - xa, 1);
          if (H(b + 3, r, 131) > 0.7) PX(g, "#3e6a52", xa + 2, r * 4 + 1, 2, 1);
        }
      }
    });
    tiles.portal = [0, 1, 2].map(f => mk(16, 16, g => { R(g, "#3a3446", 0, 0, 16, 16); g.fillStyle = "#1a1040"; g.beginPath(); g.ellipse(8, 8, 7, 7, 0, 0, 7); g.fill(); for (let r = 0; r < 3; r++) { g.strokeStyle = ["#b36bff", "#6ab4ff", "#ffffff"][r]; g.globalAlpha = 0.9 - r * 0.2; g.lineWidth = 1; g.beginPath(); g.arc(8, 8, 6 - r * 1.8, f * 1.1 + r, f * 1.1 + r + 4.2); g.stroke(); } g.globalAlpha = 1; R(g, "#fff", 7 + (f === 1 ? 1 : 0), 7, 2, 2); R(g, "#b36bff", 0, 0, 2, 2); R(g, "#b36bff", 14, 14, 2, 2); }));
    tiles.crystal = mk(16, 16, g => { R(g, "#3a3446", 0, 0, 16, 16); g.fillStyle = "#6a3aa8"; g.beginPath(); g.moveTo(8, 0); g.lineTo(13, 6); g.lineTo(11, 15); g.lineTo(5, 15); g.lineTo(3, 6); g.closePath(); g.fill(); g.fillStyle = "#b36bff"; g.beginPath(); g.moveTo(8, 1); g.lineTo(10, 6); g.lineTo(8, 14); g.lineTo(6, 6); g.closePath(); g.fill(); R(g, "#f0d8ff", 7, 3, 1, 4); });
    // ---------- Tierras Malditas ----------
    const ashBase = (g, v) => { R(g, "#5c525a", 0, 0, 16, 16); for (let i = 0; i < 12; i++) { const x = Math.floor(D.hash2(i, v, 51) * 15), y = Math.floor(D.hash2(i, v, 53) * 15); R(g, i % 3 ? "#4a424c" : "#6e646e", x, y, i % 2 ? 2 : 1, 1); } if (v === 1) { R(g, "#3a3440", 3, 9, 5, 1); R(g, "#3a3440", 7, 10, 1, 3); } if (v === 2) R(g, "#ff6a1a", 11, 4, 1, 1); };
    tiles.ash = [0, 1, 2].map(v => mk(16, 16, g => ashBase(g, v)));
    tiles.deadtree = mk(16, 16, g => { ashBase(g, 4); g.fillStyle = "rgba(0,0,0,.3)"; g.beginPath(); g.ellipse(8, 14, 6, 1.8, 0, 0, 7); g.fill(); R(g, "#3a3036", 7, 7, 3, 9); R(g, "#564a52", 7, 7, 1, 9); R(g, "#3a3036", 4, 5, 3, 1); R(g, "#3a3036", 3, 3, 1, 3); R(g, "#3a3036", 9, 4, 4, 1); R(g, "#3a3036", 12, 2, 1, 3); R(g, "#3a3036", 6, 2, 1, 4); R(g, "#3a3036", 8, 0, 1, 3); R(g, "#564a52", 6, 2, 1, 1); R(g, "#2a2228", 8, 11, 1, 3); });
    tiles.lava = [0, 1].map(f => mk(16, 16, g => { R(g, "#b82a0a", 0, 0, 16, 16); R(g, "#d84a10", 0, 3, 16, 5); R(g, "#ff7a1a", 2 + f * 2, 4, 5, 2); R(g, "#ff7a1a", 9 - f * 3, 9, 5, 2); R(g, "#ffd24a", 4 + f * 2, 5, 2, 1); R(g, "#ffd24a", 10 - f * 3, 10, 2, 1); R(g, "#6a1406", 0, 13, 16, 3); R(g, "#6a1406", 11, 1, 3, 2); if (f) R(g, "#fff3a0", 5, 5, 1, 1); else R(g, "#fff3a0", 11, 10, 1, 1); }));
    tiles.boulder = mk(16, 16, g => { ashBase(g, 5); g.fillStyle = "rgba(0,0,0,.3)"; g.beginPath(); g.ellipse(8, 14, 7, 2, 0, 0, 7); g.fill(); g.fillStyle = "#34303a"; g.beginPath(); g.ellipse(8, 9, 7.4, 6.6, 0, 0, 7); g.fill(); g.fillStyle = "#6a6470"; g.beginPath(); g.ellipse(7.4, 8.2, 6, 5.4, 0, 0, 7); g.fill(); g.fillStyle = "#8a8494"; g.beginPath(); g.ellipse(5.8, 6, 3.2, 2.4, 0, 0, 7); g.fill(); R(g, "#34303a", 8, 7, 1, 5); R(g, "#34303a", 5, 10, 4, 1); });
    tiles.ashDeco = [
      mk(16, 16, g => { R(g, "#e8e0c8", 3, 11, 4, 1); R(g, "#e8e0c8", 2, 10, 1, 1); R(g, "#e8e0c8", 7, 10, 1, 1); R(g, "#c8c0a8", 9, 12, 5, 1); R(g, "#e8e0c8", 12, 11, 1, 1); }),
      mk(16, 16, g => { g.fillStyle = "#e8e0c8"; g.beginPath(); g.ellipse(8, 10, 3.4, 3, 0, 0, 7); g.fill(); R(g, "#e8e0c8", 6, 12, 4, 2); R(g, "#241c2c", 6, 9, 1.4, 1.6); R(g, "#241c2c", 9, 9, 1.4, 1.6); R(g, "#241c2c", 8, 11.4, 1, 1); R(g, "#b8b098", 6.6, 13.2, 1, 0.8); R(g, "#b8b098", 8.6, 13.2, 1, 0.8); }),
      mk(16, 16, g => { R(g, "#3a3440", 4, 11, 6, 1); R(g, "#ff6a1a", 5, 10, 1, 1); R(g, "#ffd24a", 8, 9, 1, 1); R(g, "#ff6a1a", 11, 12, 1, 1); R(g, "#ffd24a", 3, 13, 1, 1); })
    ];
    // ---------- Cumbres Heladas ----------
    const speck = (g, bg, cols, v, n) => { R(g, bg, 0, 0, 16, 16); for (let i = 0; i < n; i++) PX(g, cols[i % cols.length], Math.floor(H(i, v, 141) * 15), Math.floor(H(i, v, 143) * 15), i % 3 ? 1 : 2, 1); };
    const snowBase = (g, v) => speck(g, "#dce8f4", ["#eef6ff", "#c6d6ea", "#ffffff"], v, 14);
    tiles.snow = [0, 1, 2].map(v => mk(16, 16, g => snowBase(g, v)));
    tiles.pine = mk(16, 16, g => { snowBase(g, 4); g.fillStyle = "rgba(40,60,100,.3)"; g.beginPath(); g.ellipse(8, 14, 6, 1.8, 0, 0, 7); g.fill(); R(g, "#4a3424", 7, 12, 2, 3); for (const [y, w] of [[1, 8], [4, 11], [7, 14]]) { g.fillStyle = "#2a5a4a"; g.beginPath(); g.moveTo(8, y); g.lineTo(8 + w / 2, y + 6); g.lineTo(8 - w / 2, y + 6); g.closePath(); g.fill(); R(g, "#f4fbff", 7, y + 1, 2, 2); R(g, "#f4fbff", 8 - w / 4, y + 4, 2, 1); } });
    tiles.ice = [0, 1].map(f => mk(16, 16, g => { speck(g, "#78b0dc", ["#8cc2ea", "#68a0d0"], 7, 12); R(g, "#d8f0ff", 3 + f, 4, 5, 1); R(g, "#d8f0ff", 9 - f, 11, 4, 1); R(g, "#4a80b4", 11, 3, 1, 3); }));
    // ---------- Pantano Sombrio ----------
    const mudBase = (g, v) => { speck(g, "#4a5a34", ["#586a3a", "#3c4a2c", "#6a5a38"], v, 16); if (v === 2) { PX(g, "#8aa04a", 10, 5, 1, 3); PX(g, "#8aa04a", 12, 6, 1, 2); } };
    tiles.swamp = [0, 1, 2].map(v => mk(16, 16, g => mudBase(g, v)));
    tiles.swtree = mk(16, 16, g => { mudBase(g, 4); g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.ellipse(8, 14, 7, 2, 0, 0, 7); g.fill(); R(g, "#3a2c1c", 6, 7, 4, 8); R(g, "#524028", 6, 7, 1, 8); for (const [x, y, rx] of [[8, 5, 7], [4, 7, 4], [12, 7, 4]]) { g.fillStyle = "#22361e"; g.beginPath(); g.ellipse(x, y, rx, 4, 0, 0, 7); g.fill(); } R(g, "#4a6a2c", 5, 2, 4, 2); R(g, "#5a7a34", 3, 8, 1, 4); R(g, "#5a7a34", 12, 8, 1, 3); });
    tiles.bog = [0, 1].map(f => mk(16, 16, g => { speck(g, "#2e4a40", ["#36564a", "#263e36"], 9, 12); R(g, "#6a8a3a", 3, 3 + f, 4, 2); R(g, "#8aaa4a", 4, 3 + f, 2, 1); PX(g, "#a8d8a0", 10 + f, 10, 2, 2); PX(g, "#a8d8a0", 6, 13 - f, 1, 1); }));
    // ---------- desierto, cavernas, animas, volcan y abismo ----------
    const dot = (g, x, y, rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
    const tri = (g, c, a, b, d) => { g.fillStyle = c; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(d[0], d[1]); g.closePath(); g.fill(); };
    const theme = (bg, specks, extra, wall, liquid) => {
      const base = (g, v) => { speck(g, bg, specks, v, 14); extra(g, v); };
      return { floor: [0, 1, 2].map(v => mk(16, 16, g => base(g, v))), wall: mk(16, 16, g => { base(g, 4); dot(g, 8, 14, 6.5, 1.8, "rgba(0,0,0,.32)"); wall(g); }), liquid: [0, 1].map(f => mk(16, 16, g => liquid(g, f))) };
    };
    const pool = (bg, specks, shine) => (g, f) => { speck(g, bg, specks, 11, 12); R(g, shine, 2 + f * 2, 4, 5, 1); R(g, shine, 9 - f * 2, 11, 4, 1); };
    tiles.themes = [
      theme("#dcbc70", ["#e8cc88", "#c8a458", "#f0d898"], (g, v) => { if (v === 1) { R(g, "#c8a458", 2, 9, 7, 1); R(g, "#c8a458", 8, 8, 4, 1); } },
        g => { R(g, "#2a6a3a", 6, 2, 4, 13); R(g, "#4a9a52", 6, 2, 2, 12); R(g, "#2a6a3a", 2, 6, 3, 5); R(g, "#2a6a3a", 4, 9, 3, 2); R(g, "#4a9a52", 2, 6, 1, 4); R(g, "#2a6a3a", 11, 4, 3, 5); R(g, "#2a6a3a", 9, 7, 3, 2); PX(g, "#ff6a8a", 7, 1, 2, 1); },
        pool("#3aa0b0", ["#4ab8c4", "#2c8898"], "#c8f4f0")),
      theme("#4a4660", ["#58546e", "#3a3650", "#6a6684"], (g, v) => { if (v === 2) { PX(g, "#8ae8f0", 11, 5); PX(g, "#c080ff", 4, 11); } },
        g => { tri(g, "#5a3a9a", [8, 0], [12, 15], [4, 15]); tri(g, "#a878f0", [8, 1], [8, 15], [5, 15]); tri(g, "#2a8a9a", [3, 5], [6, 15], [0, 15]); tri(g, "#7ae0e8", [3, 6], [3, 15], [1, 15]); tri(g, "#2a8a9a", [13, 7], [16, 15], [10, 15]); PX(g, "#fff", 7, 4, 1, 3); },
        pool("#1c3a62", ["#26507a", "#142c4c"], "#6ac8e8")),
      theme("#3a483e", ["#46564a", "#2c3830", "#52604c"], (g, v) => { if (v === 1) { R(g, "#c8c8b8", 4, 11, 4, 1); PX(g, "#c8c8b8", 3, 10); PX(g, "#c8c8b8", 8, 12); } if (v === 2) { PX(g, "#9ae8c8", 10, 4); } },
        g => { R(g, "#6a7078", 4, 5, 8, 10); dot(g, 8, 5.5, 4, 3.5, "#6a7078"); R(g, "#9aa0a8", 4, 5, 2, 10); R(g, "#3a4048", 7, 5, 2, 7); R(g, "#3a4048", 5, 7, 6, 2); R(g, "#4a5a40", 3, 14, 10, 2); },
        pool("#26343a", ["#30424a", "#1c262c"], "#7ab8a0")),
      theme("#4a2e2a", ["#5a3a32", "#361e1c", "#6a4438"], (g, v) => { if (v === 1) { R(g, "#ff6a1a", 3, 10, 4, 1); R(g, "#ffb030", 6, 9, 3, 1); } if (v === 2) PX(g, "#ff8a2a", 11, 4); },
        g => { tri(g, "#1c1216", [7, 0], [14, 15], [1, 15]); tri(g, "#4a3440", [7, 1], [7, 15], [3, 15]); R(g, "#ff6a1a", 8, 8, 1, 5); PX(g, "#ffd24a", 9, 12); },
        pool("#c83a08", ["#e8580c", "#8a1e06", "#ff8a1a"], "#ffe27a")),
      theme("#33204a", ["#40285c", "#261636", "#5a3a80"], (g, v) => { if (v === 2) { PX(g, "#e0b0ff", 10, 5); PX(g, "#8a4ae0", 4, 11, 2, 1); } },
        g => { tri(g, "#12081f", [8, 0], [13, 15], [3, 15]); tri(g, "#6a30b0", [8, 1], [8, 15], [5, 15]); dot(g, 8, 6, 1.6, 2.2, "#f0b8ff"); },
        (g, f) => { R(g, "#0e0620", 0, 0, 16, 16); PX(g, "#c090ff", 3 + f, 3); PX(g, "#ffffff", 11, 7 + f); PX(g, "#6a40c0", 6, 12 - f, 2, 1); PX(g, "#9a60e0", 13 - f, 13); })
    ];
    return tiles;
  }

  // ---------- magos: un estilo por escuela ----------
  const cache = {};
  const SKIN = "#f0c8a0";
  function common(g, o) {                                  // piernas, tunica, brazos y pies
    const { robe, dark, bob, fr, skin } = o;
    R(g, dark, 3, 19, 10, 3); R(g, robe, 4, 12, 8, 8); R(g, robe, 3, 18, 10, 4); R(g, shade(robe, 28), 5, 13, 2, 5);
    R(g, o.boots || "#3a2a1a", fr === 1 ? 4 : 5, 22, 3, 2); R(g, o.boots || "#3a2a1a", fr === 1 ? 10 : 9, 22, 3, 2);
    R(g, robe, 3, 13, 2, 6); R(g, robe, 11, 13, 2, 6); R(g, skin || SKIN, 3, 19, 2, 1); R(g, skin || SKIN, 11, 19, 2, 1);
  }
  function face(g, dir, skin, hairC) {
    if (dir === "up") { R(g, hairC, 5, 7, 6, 5); return; }
    R(g, skin, 5, 7, 6, 5);
    if (dir === "down") { R(g, "#222", 6, 9, 1, 2); R(g, "#222", 9, 9, 1, 2); } else if (dir === "left") R(g, "#222", 6, 9, 1, 2); else R(g, "#222", 9, 9, 1, 2);
  }
  const WZ = {
    fuego(g, S, v, dir, fr, cast) {                          // sombrero alto con llama, tunica con borde de fuego, baston con llama
      const robe = v.b || S.robe, hat = v.h || S.hat, rod = v.w || "#6a4a2a", bob = fr === 1 ? 1 : 0, sx = dir === "left" ? 2 : dir === "right" ? 13 : dir === "up" ? 3 : 13, up = cast ? 3 : 0;
      const staff = () => { R(g, rod, sx, 9 + bob - up, 1, 14 + up); R(g, "#ff7a2a", sx - 1, 5 + bob - up, 3, 4); R(g, "#ffd24a", sx, 6 + bob - up, 1, 2); R(g, "#ff3a1a", sx, 4 + bob - up - fr, 1, 2); if (cast) { R(g, "#fff3c0", sx, 5 - up, 1, 2); R(g, "#ffb030", sx - 2, 6 - up, 1, 1); R(g, "#ffb030", sx + 2, 6 - up, 1, 1); } };
      if (dir === "up") staff(); common(g, { robe, dark: shade(robe, -45), bob, fr });
      for (let x = 3; x < 13; x++) R(g, (x + fr) % 2 ? "#ff9a2a" : "#ffd24a", x, 21, 1, 1); R(g, "#ffb030", 4, 17, 8, 1);
      R(g, "#ff5a1a", 3, 12, 2, 1); R(g, "#ff5a1a", 11, 12, 2, 1); R(g, "#5a2a14", 4, 16, 8, 1); R(g, "#ffd24a", 7, 16, 2, 2); R(g, "#ff3a1a", 7, 17, 2, 1);
      face(g, dir, SKIN, "#5a2a14");
      R(g, "#ffb030", 7, 0, 2, 1 + fr); R(g, hat, 6, 1 + fr, 4, 2 - fr); R(g, shade(hat, 18), 6, 2, 1, 1); R(g, hat, 5, 3, 6, 2); R(g, "#ff9a2a", 5, 4, 6, 1); R(g, shade(hat, -35), 2, 5, 12, 2); R(g, shade(hat, 30), 2, 5, 12, 1);
      if (dir !== "up") staff();
    },
    hielo(g, S, v, dir, fr, cast) {                          // sombrero con piel blanca, cuello de piel, varita pequena de cristal
      const robe = v.b || S.robe, hat = v.h || S.hat, rod = v.w || "#e8f4ff", bob = fr === 1 ? 1 : 0, side = dir === "left" ? -1 : 1, hx = dir === "left" ? 3 : 12;
      common(g, { robe, dark: shade(robe, -45), bob, fr });
      R(g, "#f4fbff", 4, 12, 8, 2); R(g, "#d8ecff", 3, 14, 1, 2); R(g, "#d8ecff", 12, 14, 1, 2); for (let x = 3; x < 13; x += 2) R(g, "#f4fbff", x, 21, 1, 1); R(g, "#7fd8ff", 4, 17, 8, 1);
      R(g, "#9ad8ff", 3, 12, 2, 2); R(g, "#9ad8ff", 11, 12, 2, 2); R(g, "#ffffff", 7, 15, 2, 1); R(g, "#7fd8ff", 7, 14, 1, 1); R(g, "#7fd8ff", 8, 16, 1, 1); R(g, "#b8e4ff", 4, 20, 2, 1);
      face(g, dir, SKIN, "#d8e8f8");
      R(g, "#e0f6ff", 7, 0, 2, 1); R(g, hat, 6, 1, 4, 2); R(g, shade(hat, 25), 6, 1, 1, 2); R(g, hat, 5, 3, 6, 2); R(g, "#f4fbff", 3, 4, 10, 2); R(g, "#ffffff", 4, 4, 1, 1); R(g, "#ffffff", 8, 4, 1, 1); R(g, "#ffffff", 11, 4, 1, 1); R(g, shade(hat, -35), 2, 6, 12, 1);
      const wy = cast ? 9 : 13, wx = hx + (dir === "up" ? -1 : 0);                 // la varita es chica: se sostiene en la mano
      R(g, "#6a5a4a", wx, wy + 4, 1, 3); R(g, rod, wx + side, wy + 2, 1, 3); R(g, "#7fd8ff", wx + 2 * side, wy, 1, 3); R(g, "#e0f6ff", wx + 2 * side, wy, 1, 1);
      R(g, "#c8f0ff", wx + 2 * side + (fr ? 2 : -2) * side, wy + 1, 1, 1); if (cast) { R(g, "#ffffff", wx + 3 * side, wy - 2, 1, 1); R(g, "#7fd8ff", wx + side, wy - 2, 1, 1); }
    },
    oscuridad(g, S, v, dir, fr, cast) {                      // capucha con ojos brillantes, capa raida, grimorio
      const robe = v.b || S.robe, hood = v.h || S.hat, cover = v.w || "#4a2070", bob = fr === 1 ? 1 : 0, bx = dir === "left" ? 1 : dir === "right" ? 9 : dir === "up" ? 2 : 9, by = (cast ? 10 : 14) + bob;
      common(g, { robe, dark: shade(robe, -30), bob, fr, skin: "#cfa890" });
      for (let x = 3; x < 13; x++) if ((x * 7 + fr) % 3 === 0) R(g, "#150a22", x, 22, 1, 1); R(g, shade(robe, 22), 4, 17, 8, 1); R(g, "#150a22", 3, 21, 1, 1); R(g, "#150a22", 12, 21, 1, 1);
      R(g, hood, 6, 1, 4, 1); R(g, hood, 5, 2, 6, 2); R(g, hood, 4, 4, 8, 8); R(g, shade(hood, 22), 4, 4, 1, 7); R(g, shade(hood, -25), 11, 5, 1, 6);
      if (dir !== "up") { R(g, "#0c0614", 5, 6, 6, 5); if (dir === "down") { R(g, "#e0b0ff", 6, 8, 1, 1); R(g, "#e0b0ff", 9, 8, 1, 1); } else R(g, "#e0b0ff", dir === "left" ? 6 : 9, 8, 1, 1); }
      R(g, "#150a22", 5, 12, 6, 1); R(g, "#e8e0d0", 7, 15, 2, 2); R(g, "#150a22", 7, 16, 1, 1); R(g, "#150a22", 8, 16, 1, 1); R(g, "#8a50c0", 3, 12, 2, 1); R(g, "#8a50c0", 11, 12, 2, 1);
      R(g, cover, bx, by, 6, 5); R(g, shade(cover, -35), bx, by, 1, 5); R(g, "#f0e8d8", bx + 1, by + 4, 5, 1); R(g, "#d090ff", bx + 3, by + 1, 1, 1); R(g, "#d090ff", bx + 2, by + 2, 3, 1); R(g, "#d090ff", bx + 3, by + 3, 1, 1);
      R(g, "#b36bff", bx + (fr ? 1 : 4), by - 3 - (cast ? 1 : 0), 1, 1); R(g, "#e0b0ff", bx + (fr ? 4 : 1), by - 2, 1, 1); if (cast) { R(g, "#f0d0ff", bx - 1, by + 1, 1, 3); R(g, "#f0d0ff", bx + 6, by + 1, 1, 3); }
    },
    luz(g, S, v, dir, fr, cast) {                            // aureola, diadema dorado, tunica blanca con oro, cetro con estrella
      const robe = v.b || S.robe, circ = v.h || "#ffd84a", rod = v.w || "#e8c25a", bob = fr === 1 ? 1 : 0, sx = dir === "left" ? 2 : dir === "right" ? 13 : dir === "up" ? 3 : 13, up = cast ? 2 : 0;
      const sc = () => { R(g, rod, sx, 11 + bob - up, 1, 11 + up); R(g, "#ffe27a", sx - 1, 9 + bob - up, 3, 1); R(g, "#ffe27a", sx, 8 + bob - up, 1, 3); R(g, "#ffffff", sx, 9 + bob - up, 1, 1); if (cast || fr) R(g, "#ffffff", sx + 2, 7 - up, 1, 1); if (cast) { R(g, "#fffbe0", sx - 2, 9 - up, 1, 1); R(g, "#fffbe0", sx, 6 - up, 1, 1); } };
      if (dir === "up") sc(); common(g, { robe, dark: shade(robe, -40), bob, fr, boots: "#c8b890" });
      R(g, "#e8c25a", 3, 21, 10, 1); R(g, "#e8c25a", 3, 12, 2, 1); R(g, "#e8c25a", 11, 12, 2, 1); R(g, "#f4dc8a", 7, 13, 2, 8); R(g, "#e8c25a", 4, 17, 8, 1);
      face(g, dir, SKIN, "#f0d070");
      R(g, "#f0d070", 5, 5, 6, 3); R(g, "#f0d070", 4, 6, 1, 4); R(g, "#f0d070", 11, 6, 1, 4);
      R(g, circ, 5, 6, 6, 1); if (dir !== "up") R(g, "#ff6a8a", 8, 6, 1, 1);
      R(g, "#ffe27a", 3, 13, 3, 1); R(g, "#ffe27a", 10, 13, 3, 1); R(g, "#ffffff", 7, 15, 2, 1); R(g, "#ffd84a", 7, 14, 2, 1); R(g, "#ffd84a", 7, 16, 2, 1);
      const hy = 1 + (fr ? 0 : 0); R(g, "#ffe27a", 6, hy, 4, 1); R(g, "#ffe27a", 5, hy + 1, 1, 1); R(g, "#ffe27a", 10, hy + 1, 1, 1); R(g, "#ffe27a", 6, hy + 2, 4, 1); R(g, "#fffbe0", 7, hy, 2, 1);
      if (dir !== "up") sc();
    },
    druida(g, S, v, dir, fr, cast) {                         // corona de hojas con astas, tunica de hojas, pies descalzos, baston nudoso
      const robe = v.b || S.robe, hat = v.h || "#4aa040", rod = v.w || "#6a4a2a", bob = fr === 1 ? 1 : 0, sx = dir === "left" ? 2 : dir === "right" ? 13 : dir === "up" ? 3 : 13, up = cast ? 2 : 0;
      const staff = () => { R(g, rod, sx, 10 + bob - up, 1, 13 + up); R(g, rod, sx + 1, 13 + bob, 1, 2); R(g, rod, sx - 1, 8 + bob - up, 1, 3); R(g, "#4aa040", sx - 2, 6 + bob - up, 2, 2); R(g, "#74d44e", sx + 1, 7 + bob - up, 2, 2); R(g, "#d0ffb0", sx, 7 + bob - up, 1, 1); if (cast) { R(g, "#d0ffb0", sx - 1, 4 - up, 1, 1); R(g, "#74d44e", sx + 2, 5 - up, 1, 1); } };
      if (dir === "up") staff(); common(g, { robe, dark: shade(robe, -40), bob, fr, boots: SKIN });
      for (const [x, y] of [[5, 15], [9, 14], [7, 19], [11, 18], [4, 20]]) R(g, "#8ad060", x, y, 2, 1); R(g, "#3a5a28", 4, 17, 8, 1); R(g, "#74d44e", 6, 17, 1, 1); R(g, "#74d44e", 10, 17, 1, 1); R(g, "#6a8a3a", 3, 21, 10, 1);
      R(g, "#5a8a30", 3, 12, 3, 2); R(g, "#5a8a30", 10, 12, 3, 2); R(g, "#74d44e", 4, 12, 1, 1); R(g, "#7a5030", 4, 8, 1, 6); R(g, "#7a5030", 11, 8, 1, 6); R(g, "#7a5030", 5, 5, 6, 3);
      face(g, dir, SKIN, "#7a5030");
      R(g, "#8a6a3a", 4, 4, 1, 2); R(g, "#8a6a3a", 3, 3, 1, 2); R(g, "#8a6a3a", 2, 2, 1, 1); R(g, "#8a6a3a", 4, 2, 1, 1); R(g, "#8a6a3a", 11, 4, 1, 2); R(g, "#8a6a3a", 12, 3, 1, 2); R(g, "#8a6a3a", 13, 2, 1, 1); R(g, "#8a6a3a", 11, 2, 1, 1);
      R(g, hat, 5, 5, 6, 1); R(g, shade(hat, 30), 6, 4, 1, 1); R(g, shade(hat, 30), 9, 4, 1, 1); R(g, hat, 7, 4, 2, 1); R(g, "#d0ffb0", 8, 5, 1, 1);
      if (dir !== "up") staff();
    }
  };
  // ---------- hojas de sprites propias (assets/sprites/magos/<escuela>.png): 4 columnas x 3 filas (4 con la fila "caido") ----------
  const SHEET_CELL = 56;                                    // alto en pantalla (en pixeles del juego) del cuadro de la hoja; el mago ocupa ~88 % de ese alto
  const sheets = {};
  function loadSheets() {
    return Promise.all(Object.keys(D.SCHOOLS).map(k => new Promise(res => { const im = new Image(); im.onload = () => { sheets[k] = im; res(); }; im.onerror = () => res(); im.src = "assets/sprites/magos/" + k + ".png"; })));
  }
  function shrink(src, tw, th) {                            // reduce por mitades (calidad alta) hasta llegar al tamano final
    let cur = src;
    while (cur.width / 2 >= tw && cur.height / 2 >= th) { const c = cur; cur = mk(Math.round(c.width / 2), Math.round(c.height / 2), g => { g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high"; g.drawImage(c, 0, 0, c.width, c.height, 0, 0, Math.round(c.width / 2), Math.round(c.height / 2)); }); }
    return mk(tw, th, g => { g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high"; g.drawImage(cur, 0, 0, cur.width, cur.height, 0, 0, tw, th); });
  }
  // ---------- capas (assets/sprites/magos/capas/<escuela>_{cuerpo,tunica,cabeza,gorro,baculo}.png): el equipo cambia el color de tunica y sombrero ----------
  const layers = {}, PARTS = ["cuerpo", "tunica", "cabeza", "gorro", "baculo"];
  function loadLayers() {
    return Promise.all(Object.keys(D.SCHOOLS).map(k => Promise.all(PARTS.map(pt => new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = "assets/sprites/magos/capas/" + k + "_" + pt + ".png"; }))).then(list => {
      if (list[0] && list[1] && list[3]) layers[k] = list;
    })));
  }
  function tintReds(c, hex) {                              // gira el matiz de los rojos (tela) hacia el color del objeto, sin tocar dorados ni piel
    try {
      const n = parseInt(hex.slice(1), 16), r = (n >> 16) / 255, g2 = ((n >> 8) & 255) / 255, b2 = (n & 255) / 255, mx = Math.max(r, g2, b2), mn = Math.min(r, g2, b2), d = mx - mn;
      let th = 0; if (d) th = mx === r ? ((g2 - b2) / d + 6) % 6 : mx === g2 ? (b2 - r) / d + 2 : (r - g2) / d + 4; th *= 60;
      const ts = mx ? d / mx : 0, ctx = c.getContext("2d"), id = ctx.getImageData(0, 0, c.width, c.height), q = id.data;
      for (let i = 0; i < q.length; i += 4) {
        if (!q[i + 3]) continue; const R0 = q[i] / 255, G0 = q[i + 1] / 255, B0 = q[i + 2] / 255, M = Math.max(R0, G0, B0), m = Math.min(R0, G0, B0), dd = M - m; if (!dd || dd / M < 0.3) continue;
        let h = M === R0 ? ((G0 - B0) / dd + 6) % 6 : M === G0 ? (B0 - R0) / dd + 2 : (R0 - G0) / dd + 4; h *= 60; if (h > 22 && h < 338) continue;     // solo rojos
        const sat = Math.min(1, dd / M * Math.max(0.5, Math.min(1.25, ts / 0.65))), hh = ((th + (h > 180 ? h - 360 : h)) % 360 + 360) % 360 / 60, ch = M * sat, x = ch * (1 - Math.abs(hh % 2 - 1)), mm = M - ch;
        const [rr, gg, bb] = hh < 1 ? [ch, x, 0] : hh < 2 ? [x, ch, 0] : hh < 3 ? [0, ch, x] : hh < 4 ? [0, x, ch] : hh < 5 ? [x, 0, ch] : [ch, 0, x];
        q[i] = (rr + mm) * 255; q[i + 1] = (gg + mm) * 255; q[i + 2] = (bb + mm) * 255;
      }
      ctx.putImageData(id, 0, 0);
    } catch (e) {}
    return c;
  }
  function frameFrom(key, cw, ch, flip, drawCell) {
    const RES = 2, tw = Math.round(cw * SHEET_CELL / ch), th = SHEET_CELL;                 // se guarda al doble de resolucion; el juego lo dibuja a tamano normal
    const cell = mk(cw, ch, drawCell);
    try { const d = cell.getContext("2d"), id = d.getImageData(0, 0, cw, ch), q = id.data; for (let i = 3; i < q.length; i += 4) q[i] = q[i] < 110 ? 0 : 255; d.putImageData(id, 0, 0); } catch (e) {}      // limpia los pixeles semitransparentes del borde
    const small = shrink(cell, tw * RES, th * RES);
    try {                                                   // al achicar quedan bordes tenues: los solidifico y avivo un poco el color
      const d = small.getContext("2d"), id = d.getImageData(0, 0, tw * RES, th * RES), q = id.data;
      for (let i = 0; i < q.length; i += 4) { const a = q[i + 3]; if (a < 45) { q[i + 3] = 0; continue; } q[i + 3] = Math.min(255, a * 1.6); for (let k = 0; k < 3; k++) q[i + k] = Math.max(0, Math.min(255, (q[i + k] - 110) * 1.18 + 118)); }
      d.putImageData(id, 0, 0);
    } catch (e) {}
    const out = flip ? mk(tw * RES, th * RES, g => { g.translate(tw * RES, 0); g.scale(-1, 1); g.drawImage(small, 0, 0); }) : small;
    out.gw = tw; out.gh = th; out.ax = Math.round(tw / 2); out.ay = th - 1; return (cache[key] = out);
  }
  function sheetFrame(school, dir, fr, cast, mv) {
    const im = sheets[school], cw = Math.floor(im.width / 4), rows = (im.height / 3) / cw > 1.75 ? 4 : 3, ch = Math.floor(im.height / rows);
    const row = dir === "up" ? 2 : dir === "down" ? 0 : 1, col = cast ? 3 : mv ? (fr ? 2 : 1) : 0, flip = dir === "left";
    const key = "S" + school + row + col + (flip ? "f" : ""); if (cache[key]) return cache[key];
    return frameFrom(key, cw, ch, flip, g => g.drawImage(im, col * cw, row * ch, cw, ch, 0, 0, cw, ch));
  }
  function layerFrame(school, vis, dir, fr, cast, mv) {
    const L = layers[school], cw = Math.floor(L[0].width / 4), ch = Math.floor(L[0].height / 3), v = vis || {};
    const row = dir === "up" ? 2 : dir === "down" ? 0 : 1, col = cast ? 3 : mv ? (fr ? 2 : 1) : 0, flip = dir === "left";
    const key = "L" + school + row + col + (flip ? "f" : "") + "|" + (v.b || "") + "|" + (v.h || ""); if (cache[key]) return cache[key];
    return frameFrom(key, cw, ch, flip, g => {
      L.forEach((im, i) => {
        if (!im) return; const tint = i === 1 ? v.b : i === 3 ? v.h : null;
        if (!tint) { g.drawImage(im, col * cw, row * ch, cw, ch, 0, 0, cw, ch); return; }
        const t = mk(cw, ch, tg => tg.drawImage(im, col * cw, row * ch, cw, ch, 0, 0, cw, ch)); g.drawImage(tintReds(t, tint), 0, 0);
      });
    });
  }
  function wizard(school, vis, dir, fr, cast, mv) {
    if (layers[school]) return layerFrame(school, vis, dir, fr, cast, mv);
    if (sheets[school]) return sheetFrame(school, dir, fr, cast, mv);
    const key = school + "|" + (vis.h || "") + "|" + (vis.b || "") + "|" + (vis.w || "") + "|" + dir + "|" + fr + "|" + (cast ? 1 : 0);
    return cache[key] || (cache[key] = finish(mk(24, 40, g => ArcMages.draw(g, school, vis || {}, dir, fr, cast)), "#150c22", true));
  }

  // ---------- monstruos ----------
  // el jefe se dibuja aca; el resto de los monstruos, los esbirros y las formas del druida estan en client/monsters.js (ArcMon)
  function mob(type, fr, atk) {
    if (type !== "boss") return ArcMon.mob(type, fr, atk);
    const key = "m" + type + fr;
    return cache[key] || (cache[key] = finish(scaled(mk(32, 36, g => {
      const c = "#c040ff"; g.fillStyle = "rgba(180,64,255,.18)"; g.beginPath(); g.ellipse(16, 20, 15, 16, 0, 0, 7); g.fill();
      R(g, "#2a1040", 8, 14, 16, 20); R(g, "#3a1858", 7, 22, 18, 12); R(g, "#1a0a2a", 6, 31, 20, 4); for (let x = 6; x < 26; x += 3) R(g, "#1a0a2a", x, 35, 2, 1);
      R(g, "#4a2070", 11, 15, 4, 14); R(g, "#5a2c88", 7, 15, 3, 10); R(g, "#5a2c88", 22, 15, 3, 10); R(g, "#cfa890", 6, 24, 2, 2); R(g, "#cfa890", 24, 24, 2, 2);
      R(g, "#3a1858", 10, 5, 12, 10); R(g, "#0c0614", 12, 8, 8, 5); R(g, "#ff40ff", 13 + fr, 10, 2, 1); R(g, "#ff40ff", 18 - fr, 10, 2, 1);
      R(g, "#2a1040", 9, 3, 14, 3); R(g, "#6a2a98", 9, 3, 14, 1); R(g, "#c8c0a0", 8, 0, 2, 5); R(g, "#c8c0a0", 22, 0, 2, 5); R(g, "#c8c0a0", 7, 0, 1, 2); R(g, "#c8c0a0", 24, 0, 1, 2);
      R(g, "#6a4a2a", 27, 8, 2, 26); g.fillStyle = c; g.beginPath(); g.arc(28, 6, 3.4, 0, 7); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(27, 5, 1.2, 0, 7); g.fill();
    }), 1.25), "#180c1c", true));
  }
  function beast(form, fr) { return ArcMon.beast(form, fr); }

  // ---------- iconos de objetos: se distingue sombrero, tunica, baculo y anillo ----------
  // ---------- objetos: hoja assets/items.png (4 x 4 celdas de 64 px). Cada escuela ve siempre su propia ropa; el brillo es el color de la rareza ----------
  let itemSheet = null;
  const loadItems = () => new Promise(res => { const im = new Image(); im.onload = () => { try { const c = mk(1, 1, g => g.drawImage(im, 0, 0, 1, 1, 0, 0, 1, 1)); c.getContext("2d").getImageData(0, 0, 1, 1); itemSheet = im; } catch (e) { /* abierto sin servidor */ } res(); }; im.onerror = () => res(); im.src = "assets/items.png?v=" + Date.now(); });
  const ITEM_BB = [[[14, 11, 50, 52], [14, 13, 50, 52], [14, 11, 50, 52], [14, 12, 50, 52]], [[7, 1, 57, 60], [7, 3, 57, 61], [7, 3, 57, 60], [7, 3, 57, 60]],
    [[4, 3, 60, 61], [5, 3, 59, 61], [4, 3, 59, 62], [4, 3, 61, 61]], [[12, 8, 52, 56], [9, 3, 55, 58], [7, 2, 57, 62], [3, 2, 61, 62]]];   // recuadro de cada objeto en la hoja [x0, y0, x1, y1]
  const ITEM_SPR = {                                           // [columna, fila] de la hoja; varios = variantes. head: no hay en la hoja (lo dibuja itemart.js)
    fuego: { body: [[2, 1]], weapon: [[1, 2]], ring: [[1, 3], [0, 0]] },
    hielo: { body: [[0, 1]], weapon: [[3, 3], [0, 2]], ring: [[0, 3], [1, 0]] },
    oscuridad: { body: [[3, 1]], weapon: [[3, 2]], ring: [[3, 0]] },
    luz: { body: [[2, 3]], weapon: [[1, 2]], ring: [[0, 0], [1, 0]] },
    druida: { body: [[1, 1]], weapon: [[2, 2]], ring: [[2, 0]] },
    tormenta: { body: [[0, 1]], weapon: [[1, 2]], ring: [[1, 0]] }
  };
  function itemIcon(slot, color, rarC, school, ci) {
    const rar = rarC === "#d070ff" ? 2 : rarC === "#6ec8ff" ? 1 : 0, alts = ITEM_SPR[school] && ITEM_SPR[school][slot], v = alts ? ((ci | 0) % alts.length + alts.length) % alts.length : 0;
    const key = ["i3", slot, school, v, color, rar, itemSheet ? 1 : 0].join("|");
    if (cache[key]) return cache[key];
    const N = 36, FIT = 24, glow = [3, 6, 10][rar], gc = rar === 2 ? "#d070ff" : rar === 1 ? "#6ec8ff" : "#e8e8e8";
    let src, sx = 0, sy = 0, sw = 16, sh = 16, smooth = false;
    if (alts && itemSheet) { const [cx, cy] = alts[v], bb = ITEM_BB[cy][cx]; src = itemSheet; sx = cx * 64 + bb[0]; sy = cy * 64 + bb[1]; sw = bb[2] - bb[0]; sh = bb[3] - bb[1]; smooth = true; }
    else src = mk(16, 16, g => ItemArt.paint(g, slot, color, rar, rarC));
    const k = FIT / Math.max(sw, sh), dw = Math.round(sw * k), dh = Math.round(sh * k), dx = Math.round((N - dw) / 2), dy = Math.round((N - dh) / 2) + 1;
    const c = mk(N, N, g => {
      g.imageSmoothingEnabled = smooth; g.imageSmoothingQuality = "high";
      g.shadowColor = gc; g.shadowBlur = glow; for (let i = 0; i < 1 + rar; i++) g.drawImage(src, sx, sy, sw, sh, dx, dy, dw, dh);   // brillo del color de la rareza
      g.shadowBlur = 0; g.shadowColor = "transparent"; g.drawImage(src, sx, sy, sw, sh, dx, dy, dw, dh);
    });
    return (cache[key] = c);
  }
  // ---------- cursor: reticulo arcano del color de tu escuela ----------
  function cursorUrl(school) {
    const S = D.SCHOOLS[school], c = document.createElement("canvas"); c.width = c.height = 32; const g = c.getContext("2d");
    g.translate(16, 16); g.lineCap = "round";
    const ring = (r, w, col, a) => { g.globalAlpha = a; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); };
    ring(12, 4, "#000", 0.35); ring(12, 1.6, S.color, 1); ring(8, 1, S.glow, 0.7);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 12 : 14.5; g.globalAlpha = 1; g.fillStyle = i % 2 ? S.glow : S.color; g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, i % 2 ? 1 : 1.5, 0, 7); g.fill(); }
    g.globalAlpha = 1; g.fillStyle = "#000"; g.beginPath(); for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + i * Math.PI / 4, r = i % 2 ? 2.2 : 6; g.lineTo(Math.cos(a) * (r + 1.2), Math.sin(a) * (r + 1.2)); } g.closePath(); g.fill();
    g.fillStyle = "#fff"; g.beginPath(); for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + i * Math.PI / 4, r = i % 2 ? 2.2 : 6; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill();
    g.fillStyle = S.color; g.beginPath(); g.arc(0, 0, 1.6, 0, 7); g.fill();
    return c.toDataURL();
  }
  window.ArcRender = { build, tiles, wizard, mob, beast, shade, finish, mk, cursorUrl, itemIcon, loadSheets: () => Promise.all([loadSheets(), loadLayers(), loadItems(), window.ArcMon ? ArcMon.load() : null]) };
})();
