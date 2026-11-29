// El mercader: un viejo comerciante en su puesto, dibujado por codigo y animado.
// ArcMercader.world(g, x, y, t) en el mapa (x,y = pie del puesto) · ArcMercader.shop(canvas, t) escena grande de la tienda.
(function () {
  "use strict";
  const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const E = (g, c, x, y, rx, ry) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
  const P = (g, c, pts) => { g.fillStyle = c; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill(); };
  const L = (g, c, x1, y1, x2, y2, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = "round"; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
  const glow = (g, x, y, r, c) => { const gr = g.createRadialGradient(x, y, 1, x, y, r); gr.addColorStop(0, c); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const INK = "#1a0e08";

  // todo se dibuja en un espacio de 132 x 112 con el origen en el centro del piso
  function gem(g, x, y, s, t, ph) {
    const b = Math.sin(t / 380 + ph) * 1.2;
    glow(g, x, y + b, 11 * s, "rgba(120,220,255,.55)");
    P(g, INK, [[x, y - 9 * s + b], [x + 6.4 * s, y + b], [x, y + 7.4 * s + b], [x - 6.4 * s, y + b]]);
    P(g, "#2a8ac8", [[x, y - 7.6 * s + b], [x + 5 * s, y + b], [x, y + 6 * s + b], [x - 5 * s, y + b]]);
    P(g, "#8ae0ff", [[x, y - 7.6 * s + b], [x, y + 6 * s + b], [x - 5 * s, y + b]]);
    P(g, "#e8fbff", [[x, y - 7.6 * s + b], [x - 5 * s, y + b], [x - 1.4 * s, y - 1 * s + b]]);
  }
  function bottle(g, x, y, c) { R(g, INK, x - 3.5, y - 10, 7, 11); R(g, c, x - 2.5, y - 8, 5, 8); R(g, "rgba(255,255,255,.6)", x - 1.8, y - 7, 1.4, 5); R(g, INK, x - 2, y - 14, 4, 4.5); R(g, "#c8a060", x - 1, y - 13, 2, 2.5); }
  function coinsPile(g, x, y) { for (const [dx, dy] of [[0, 0], [7, 0], [-7, 0], [3, -3], [-3, -3], [0, -6]]) { E(g, "#6a4a08", x + dx, y + dy, 4.4, 2.6); E(g, "#ffce2a", x + dx, y + dy - 0.8, 3.4, 1.9); E(g, "#fff2a0", x + dx - 1, y + dy - 1.3, 1.2, 0.7); } }
  function lantern(g, x, y, t, ph) {
    const sway = Math.sin(t / 700 + ph) * 2;
    L(g, INK, x, y, x + sway, y + 9, 1.2); glow(g, x + sway, y + 15, 17, "rgba(255,190,80," + (0.5 + 0.12 * Math.sin(t / 130 + ph)) + ")");
    P(g, INK, [[x + sway - 6, y + 11], [x + sway, y + 6], [x + sway + 6, y + 11]]); R(g, INK, x + sway - 5, y + 10, 10, 11); R(g, "#ffd24a", x + sway - 3.4, y + 11.6, 6.8, 8); R(g, "#fff6c0", x + sway - 1.4, y + 13, 2.8, 5); R(g, INK, x + sway - 6, y + 20.4, 12, 2);
  }

  function merchant(g, t) {
    const breathe = Math.sin(t / 600) * 0.8, blink = t % 3800 > 3660, nod = Math.sin(t / 1900), wave = Math.max(0, Math.sin(t / 900));
    // mochila enorme con trastos
    E(g, INK, 21, -54, 14, 20); E(g, "#8a5a2c", 21, -54, 12, 18); E(g, "#a8743a", 17, -62, 6, 8); R(g, "#5a3a18", 10, -56, 23, 3); R(g, "#ffd24a", 20, -57, 4, 5);
    L(g, "#c8a060", 28, -72, 35, -86, 2); E(g, "#c02a3a", 35, -87, 3, 3); L(g, "#9a9aa8", 22, -73, 24, -88, 2); P(g, "#d8d8e4", [[21, -88], [27, -92], [28, -86]]);
    g.save(); g.translate(0, breathe);
    // tunica
    P(g, INK, [[-22, -20], [-18, -56], [-7, -66], [8, -66], [19, -56], [23, -20]]);
    P(g, "#1f6a52", [[-20, -21], [-16, -55], [-6, -64], [7, -64], [17, -55], [21, -21]]); P(g, "#2c8a68", [[-18, -24], [-14, -53], [-5, -61], [-6, -26]]);
    R(g, "#e8b830", -14, -38, 29, 3); R(g, "#6a3a18", -3, -41, 7, 8); R(g, "#ffd24a", -1.4, -39, 4, 4);
    // brazos: uno apoyado, el otro ofrece una gema
    L(g, INK, -15, -53, -23, -38, 11); L(g, "#2c8a68", -15, -53, -23, -38, 8); E(g, "#f0c090", -23, -33, 4.4, 3.6);
    const hx = 22 + wave * 2, hy = -41 - wave * 9; L(g, INK, 15, -52, hx, hy + 3, 11); L(g, "#1f6a52", 15, -52, hx, hy + 3, 8); E(g, "#f0c090", hx + 1, hy, 4.4, 3.6);
    g.translate(0, nod);
    // cabeza, capucha y barba
    P(g, INK, [[-18, -66], [-16, -84], [-6, -94], [7, -95], [17, -85], [19, -66], [11, -60], [-10, -60]]);
    P(g, "#1f6a52", [[-16, -67], [-14, -83], [-5, -92], [6, -93], [15, -84], [17, -67], [10, -62], [-9, -62]]); P(g, "#2c8a68", [[-13, -72], [-11, -83], [-4, -90], [1, -90], [-6, -83]]);
    E(g, "#f0c090", 0.5, -74, 10.5, 10); E(g, "#d89a70", 0.5, -66, 9, 3);
    R(g, "#e8e0d0", -8, -80.5, 6, 2); R(g, "#e8e0d0", 3, -80.5, 6, 2);
    if (blink) { R(g, INK, -6, -76, 3.4, 1); R(g, INK, 4, -76, 3.4, 1); } else { R(g, INK, -5.6, -77.4, 2.8, 3.4); R(g, INK, 4.4, -77.4, 2.8, 3.4); R(g, "#fff", -5, -76.8, 1, 1); R(g, "#fff", 5, -76.8, 1, 1); }
    g.strokeStyle = "#e8b830"; g.lineWidth = 1.2; g.beginPath(); g.arc(5.8, -75.6, 4.2, 0, 7); g.stroke(); L(g, "#e8b830", 9.6, -74, 12, -66, 0.8);
    E(g, "#e89a80", 1, -71, 3, 2.6);
    P(g, INK, [[-13, -69], [-6, -67], [1, -69], [8, -67], [15, -69], [11, -52], [5, -44], [1, -38], [-4, -46], [-10, -54]]);
    P(g, "#f4efe2", [[-11, -68], [-5, -66], [1, -67.5], [7, -66], [13, -68], [9, -53], [4, -46], [1, -41], [-3, -48], [-9, -55]]);
    P(g, "#cfc8b8", [[1, -60], [8, -55], [3, -46], [1, -42]]); R(g, "#8a5a48", -3, -66, 8, 1.4);
    P(g, "#f4efe2", [[-9, -68], [0, -70], [-1, -65]]); P(g, "#f4efe2", [[11, -68], [2, -70], [3, -65]]);
    // sombrero de ala con pluma sobre la capucha
    E(g, INK, 0.5, -87, 20, 5.4); E(g, "#7a4a20", 0.5, -87.6, 18, 4); P(g, INK, [[-11, -88], [-8, -101], [8, -103], [12, -88]]); P(g, "#8a5628", [[-9.4, -89], [-6.6, -99.4], [6.8, -101], [10, -89]]); R(g, "#c02a3a", -10, -92, 21, 3);
    L(g, "#f4efe2", 7, -93, 20, -106, 2.4); L(g, "#c02a3a", 14, -100, 20, -106, 2.4);
    g.restore();
    gem(g, hx + 2, hy - 9 + breathe, 0.62, t, 1);
  }

  function stall(g, t) {
    E(g, "rgba(0,0,0,.28)", 0, -1, 64, 7);
    for (const x of [-58, 52]) { R(g, INK, x - 1, -104, 8, 104); R(g, "#6a4420", x, -103, 6, 102); R(g, "#a8743a", x, -103, 2, 102); }
    // estante de fondo con frascos
    R(g, INK, -52, -64, 22, 3); R(g, "#8a5a2c", -52, -63.4, 22, 1.8); bottle(g, -47, -64, "#e0484a"); bottle(g, -40, -64, "#4ac85a"); bottle(g, -33, -64, "#4a8ae8");
    merchant(g, t);
    // mostrador de tablas con pano bordado
    R(g, INK, -62, -31, 124, 8); R(g, "#c89050", -61, -30, 122, 3); R(g, "#a8743a", -61, -27, 122, 3);
    R(g, INK, -58, -23, 116, 23); R(g, "#7a4a20", -57, -23, 114, 22);
    for (let x = -42; x < 56; x += 19) { R(g, "#4a2c10", x, -22, 1.6, 21); R(g, "#9a6a34", x + 1.6, -22, 1, 21); }
    P(g, INK, [[-27, -24], [27, -24], [27, -7], [18, -11], [9, -4], [0, -11], [-9, -4], [-18, -11], [-27, -7]]);
    P(g, "#5a2a8a", [[-25.4, -23], [25.4, -23], [25.4, -9], [18, -12.6], [9, -6], [0, -12.6], [-9, -6], [-18, -12.6], [-25.4, -9]]); R(g, "#ffd24a", -25.4, -23, 50.8, 2);
    P(g, "#ffd24a", [[0, -20], [3, -17], [0, -13], [-3, -17]]);
    // mercaderia
    gem(g, -46, -39, 0.85, t, 0); gem(g, -33, -36, 0.6, t, 2.4);
    coinsPile(g, 42, -32);
    // balanza
    L(g, "#c8a24a", -17, -31, -17, -45, 1.6); L(g, "#c8a24a", -25, -44 + Math.sin(t / 800), -9, -44 - Math.sin(t / 800), 1.4); E(g, "#e8c25a", -25, -39 + Math.sin(t / 800), 4, 1.6); E(g, "#e8c25a", -9, -39 - Math.sin(t / 800), 4, 1.6);
    // gato dormilon en el mostrador
    const z = Math.sin(t / 700) * 0.6;
    E(g, INK, 24, -34 - z / 2, 9.4, 5.4 + z); E(g, "#d8862a", 24, -34 - z / 2, 8, 4.2 + z); E(g, INK, 17, -35, 5, 4.4); E(g, "#e89a3a", 17, -35, 3.8, 3.2); P(g, "#e89a3a", [[14, -37], [14.6, -41], [17, -38]]); P(g, "#e89a3a", [[18, -38], [20.4, -40.6], [20.6, -36.6]]); R(g, INK, 14.8, -35.4, 2, 0.8); R(g, INK, 18, -35.4, 2, 0.8); L(g, "#d8862a", 31, -33, 35, -28, 2);
    // toldo a rayas con volados
    R(g, INK, -62, -108, 124, 5);
    for (let i = 0; i < 9; i++) {
      const x = -63 + i * 14, c = i % 2 ? "#f0e8d8" : "#b8283a", d = i % 2 ? "#cfc4ae" : "#8a1a2a";
      P(g, INK, [[x + 3, -112], [x + 17, -112], [x + 14.6, -90], [x - 0.6, -90]]); P(g, c, [[x + 4, -111], [x + 16, -111], [x + 13.6, -91], [x + 0.4, -91]]); P(g, d, [[x + 11, -111], [x + 16, -111], [x + 13.6, -91], [x + 9, -91]]);
      E(g, INK, x + 7, -90, 7.6, 5.6); E(g, c, x + 7, -90.6, 6.4, 4.4); E(g, "#ffd24a", x + 7, -86, 1.4, 1.4);
    }
    lantern(g, -52, -90, t, 0); lantern(g, 49, -90, t, 2);
    R(g, "#5a3a1e", -62, -2, 124, 2);
  }

  function world(g, x, y, t) { g.save(); g.translate(x, y); g.scale(0.44, 0.44); stall(g, t); g.restore(); }      // a escala de los magos

  // la tienda vista de cerca: pared de madera, estantes llenos y el puesto en grande
  function shop(cv, t) {
    const g = cv.getContext("2d"), W = cv.width, H = cv.height; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#2a1a30"); bg.addColorStop(1, "#4a2c24"); R(g, bg, 0, 0, W, H);
    for (let x = 0; x < W; x += 40) { R(g, "rgba(0,0,0,.28)", x, 0, 2, H); R(g, "rgba(255,220,160,.06)", x + 2, 0, 2, H); }
    for (const [sx, dir] of [[14, 1], [W - 214, -1]]) for (const [sy, kind] of [[78, 0], [150, 1], [222, 2]]) {
      R(g, INK, sx, sy, 200, 8); R(g, "#8a5a2c", sx + 2, sy + 1, 196, 4);
      g.save(); g.translate(sx + 24, sy); g.scale(2, 2);
      for (let i = 0; i < 6; i++) {
        const x = i * 15.5, v = (i + kind * 2 + (dir > 0 ? 0 : 1)) % 5;
        if (v === 0) bottle(g, x, 0, "#e0484a"); else if (v === 1) bottle(g, x, 0, "#4ac85a"); else if (v === 2) gem(g, x, -9, 0.7, t, i); else if (v === 3) { R(g, "#6a2a8a", x - 5, -12, 4, 12); R(g, "#2a6a8a", x - 1, -14, 4, 14); R(g, "#8a6a2a", x + 3, -10, 3, 10); } else { E(g, "#e8e0c8", x, -6, 5, 5); R(g, INK, x - 2.6, -7, 1.8, 1.8); R(g, INK, x + 0.8, -7, 1.8, 1.8); }
      }
      g.restore();
    }
    glow(g, W / 2, H * 0.45, W * 0.34, "rgba(255,200,110,.35)");
    R(g, "#24140c", 0, H - 16, W, 16); R(g, "#6a4420", 0, H - 16, W, 3);
    g.save(); g.translate(W / 2, H - 10); const k = (H - 18) / 112; g.scale(k, k); stall(g, t); g.restore();
    for (let i = 0; i < 18; i++) { const ph = (t / 3400 + i * 0.137) % 1; g.globalAlpha = Math.sin(ph * Math.PI) * 0.8; R(g, "#ffe8a8", (i * 97) % W + Math.sin(t / 900 + i) * 8, H - 14 - ph * (H - 30), 2, 2); }
    g.globalAlpha = 1;
  }
  window.ArcMercader = { world, shop };
})();
