// Estados que se VEN sobre magos y monstruos: congelado, escarcha, raices y llamas.
// ArcFx.tinted(g, px, py, dibujar, opts) dibuja el cuerpo aparte para poder teñirlo; ice / flames / vines agregan las capas.
(function () {
  "use strict";
  const RES = 2, FEET = 24;                                 // lienzos auxiliares (en pixeles del juego); los pies quedan a FEET del borde de abajo
  const mk = (w, h) => { const c = document.createElement("canvas"); c.width = w * RES; c.height = h * RES; return c; };
  // dos tamaños: el chico alcanza para casi todos y es mucho mas rapido; el grande es para ogros, dragones y jefes
  const buf = (w, h) => { const body = mk(w, h), sil = mk(w, h); return { w, h, body, sil, bg: body.getContext("2d"), sg: sil.getContext("2d") }; };
  const SMALL = buf(88, 84), BIG = buf(200, 180);
  const hs = (i, s) => { const v = Math.sin(i * 127.1 + (s || 0) * 311.7) * 43758.5453; return v - Math.floor(v); };

  // opts: { color, a (0..1 cuanto teñir), outline (color del borde), sx, sy (escala desde los pies), alpha, big }
  function tinted(g, px, py, draw, o) {
    const { w: BW, h: BH, body, sil, bg, sg } = o.big ? BIG : SMALL;
    bg.setTransform(1, 0, 0, 1, 0, 0); bg.globalAlpha = 1; bg.globalCompositeOperation = "source-over"; bg.clearRect(0, 0, body.width, body.height);
    bg.imageSmoothingEnabled = false; bg.setTransform(RES, 0, 0, RES, (BW / 2 - px) * RES, (BH - FEET - py) * RES);
    bg.save(); draw(bg); bg.restore();
    if (o.a > 0) { bg.setTransform(1, 0, 0, 1, 0, 0); bg.globalCompositeOperation = "source-atop"; bg.globalAlpha = Math.min(1, o.a); bg.fillStyle = o.color; bg.fillRect(0, 0, body.width, body.height); bg.globalAlpha = 1; bg.globalCompositeOperation = "source-over"; }
    const sx = o.sx === undefined ? 1 : o.sx, sy = o.sy === undefined ? 1 : o.sy;
    g.save(); g.imageSmoothingEnabled = false; g.translate(px, py); g.scale(sx, sy); if (o.alpha !== undefined) g.globalAlpha *= o.alpha;
    const x = -BW / 2, y = -(BH - FEET);
    if (o.outline) {
      sg.globalCompositeOperation = "source-over"; sg.clearRect(0, 0, sil.width, sil.height); sg.drawImage(body, 0, 0);
      sg.globalCompositeOperation = "source-in"; sg.fillStyle = o.outline; sg.fillRect(0, 0, sil.width, sil.height);
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) g.drawImage(sil, x + dx, y + dy, BW, BH);
    }
    g.drawImage(body, x, y, BW, BH); g.restore();
  }

  const poly = (g, pts, fill, stroke) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.stroke(); } };

  // bloque de hielo alrededor del cuerpo + cristales en la base. age = ms desde que se congelo
  function ice(g, px, py, w, h, t, age) {
    const k = Math.min(1, age / 160), W = (w / 2 + 4) * (0.6 + 0.4 * k), H = (h + 5) * k;
    g.save(); g.lineWidth = 1;
    g.fillStyle = "rgba(60,150,230,.30)"; g.beginPath(); g.ellipse(px, py + 1, W + 5, 5, 0, 0, 7); g.fill();       // escarcha en el piso
    const block = [[px - W, py + 1], [px - W - 1.5, py - H * 0.62], [px - W * 0.45, py - H - 2], [px + W * 0.1, py - H * 0.9], [px + W * 0.62, py - H - 3], [px + W + 1.5, py - H * 0.55], [px + W, py + 1]];
    const gr = g.createLinearGradient(px - W, py - H, px + W, py);
    gr.addColorStop(0, "rgba(235,252,255,.55)"); gr.addColorStop(0.45, "rgba(120,215,255,.30)"); gr.addColorStop(1, "rgba(50,130,225,.50)");
    poly(g, block, gr, "rgba(225,248,255,.95)");
    g.strokeStyle = "rgba(255,255,255,.75)"; g.beginPath(); g.moveTo(px - W * 0.45, py - H - 2); g.lineTo(px - W * 0.55, py - H * 0.45); g.lineTo(px - W, py - H * 0.2); g.moveTo(px + W * 0.62, py - H - 3); g.lineTo(px + W * 0.45, py - H * 0.4); g.stroke();
    g.fillStyle = "rgba(255,255,255,.85)"; g.fillRect(px - W + 2, py - H * 0.6, 1.5, H * 0.3); g.fillRect(px - W + 4.5, py - H * 0.68, 1, H * 0.14);
    for (let i = 0; i < 6; i++) {                                                 // puntas de hielo que salen del suelo
      const x = px + (i - 2.5) * (W * 0.46), tall = (5 + hs(i, 3) * 8) * k, lean = (i - 2.5) * 1.2;
      poly(g, [[x - 2.5, py + 3], [x + lean, py + 3 - tall], [x + 2.5, py + 3]], i % 2 ? "#bff0ff" : "#7fd8ff", "#3a8ad0");
    }
    for (let i = 0; i < 4; i++) {                                                 // destellos
      const ph = (t / 900 + hs(i, 5)) % 1; if (ph > 0.3) continue;
      const x = px + (hs(i, 6) - 0.5) * W * 1.7, y = py - hs(i, 7) * H, r = Math.sin(ph / 0.3 * Math.PI) * 3;
      g.fillStyle = "#fff"; g.fillRect(x - r, y, r * 2 + 1, 1); g.fillRect(x, y - r, 1, r * 2 + 1);
    }
    g.restore();
  }

  // escarcha leve: el que esta ralentizado por frio
  function chill(g, px, py, w, h, t) {
    g.save(); g.fillStyle = "#e8faff";
    for (let i = 0; i < 7; i++) {
      const ph = (t / 1100 + hs(i, 9)) % 1, x = px + (hs(i, 8) - 0.5) * (w + 6), y = py - h * (1 - ph) - 2;
      g.globalAlpha = 1 - ph * 0.7; g.fillRect(x - 1.5, y, 4, 1); g.fillRect(x, y - 1.5, 1, 4);
    }
    g.globalAlpha = 0.7; g.strokeStyle = "#8fe4ff"; g.lineWidth = 1.2; g.beginPath(); g.ellipse(px, py + 1, w / 2 + 3, 4, 0, 0, 7); g.stroke();
    g.restore();
  }

  function flame(g, x, y, r, tall, t, seed) {              // una lengua de fuego: roja, naranja y amarilla
    const wob = Math.sin(t / 70 + seed * 9) * r * 0.55, hh = tall * (0.75 + 0.25 * Math.sin(t / 55 + seed * 17));
    const lay = (k, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x - r * k, y); g.quadraticCurveTo(x - r * k * 1.1, y - hh * k * 0.45, x + wob * k, y - hh * k); g.quadraticCurveTo(x + r * k * 1.1, y - hh * k * 0.4, x + r * k, y); g.quadraticCurveTo(x, y + r * k * 0.8, x - r * k, y); g.fill(); };
    lay(1, "#e8300c"); lay(0.72, "#ff8a18"); lay(0.42, "#ffe45a");
  }
  // llamas sobre el que se esta quemando. front = false: las de atras
  function flames(g, px, py, w, h, t, front) {
    g.save();
    if (!front) {
      const gr = g.createRadialGradient(px, py - h * 0.4, 2, px, py - h * 0.4, w * 0.9 + 8);
      gr.addColorStop(0, "rgba(255,150,30,.55)"); gr.addColorStop(1, "rgba(255,80,0,0)"); g.fillStyle = gr; g.beginPath(); g.arc(px, py - h * 0.4, w * 0.9 + 8, 0, 7); g.fill();
      for (let i = 0; i < 3; i++) flame(g, px + (i - 1) * w * 0.42, py - h * 0.2, 4, h * (i === 1 ? 1 : 0.7), t, i + 0.3);
    } else {
      g.globalAlpha = 0.93;
      for (let i = 0; i < 5; i++) { const x = px + (i - 2) * w * 0.23 + Math.sin(t / 130 + i) * 1.5; flame(g, x, py + 1 - (i % 2) * h * 0.22, 2.6 + (i % 2), 9 + hs(i, 2) * 8, t, i); }
      for (let i = 0; i < 6; i++) { const ph = (t / 600 + hs(i, 11)) % 1; g.globalAlpha = 1 - ph; g.fillStyle = i % 2 ? "#ffd24a" : "#ff6a1a"; g.fillRect(px + (hs(i, 12) - 0.5) * w + Math.sin(t / 90 + i) * 2, py - h * 0.4 - ph * (h * 0.9), 2, 2); }
    }
    g.restore();
  }

  const leaf = (g, x, y, a, s) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = "#2f7a24"; g.beginPath(); g.ellipse(s, 0, s * 1.15, s * 0.62, 0, 0, 7); g.fill(); g.fillStyle = "#86e058"; g.beginPath(); g.ellipse(s, -0.4, s * 0.75, s * 0.32, 0, 0, 7); g.fill(); g.restore(); };
  function stroke3(g, pts, w) {                            // tallo con contorno, madera y brillo
    const path = () => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); };
    g.lineCap = "round"; g.lineJoin = "round";
    g.strokeStyle = "#1e1204"; g.lineWidth = w + 2; path(); g.strokeStyle = "#7a5224"; g.lineWidth = w; path(); g.strokeStyle = "#b8884a"; g.lineWidth = Math.max(0.7, w * 0.28); path();
  }
  // raices que agarran al cuerpo: suben en espiral. front = true dibuja las que pasan por delante
  function vines(g, px, py, w, h, t, age, front) {
    const k = Math.min(1, age / 300), R = w / 2 + 3, top = Math.max(14, h * 0.72), N = 16;
    g.save();
    if (!front) {
      g.fillStyle = "rgba(50,30,8,.55)"; g.beginPath(); g.ellipse(px, py + 1, R + 7, 5.5, 0, 0, 7); g.fill();
      for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + 0.3, ex = px + Math.cos(a) * (R + 11) * k, ey = py + 1 + Math.sin(a) * 7 * k; stroke3(g, [[px + Math.cos(a) * R * 0.5, py + Math.sin(a) * 2], [(px + ex) / 2 + 2, (py + ey) / 2 - 3], [ex, ey]], 1.2); }
    }
    for (let v = 0; v < 3; v++) {
      let run = [];
      const flush = () => { if (run.length > 1) stroke3(g, run, w < 24 ? 1.6 : 2.4); run = []; };
      for (let i = 0; i <= N * k; i++) {
        const u = i / N, a = v * 2.094 + u * 4.2 + Math.sin(t / 500 + v) * 0.12, r = R * (1 - u * 0.28), isFront = Math.sin(a) > 0;
        const x = px + Math.cos(a) * r, y = py + 1 - u * top + Math.sin(a) * 3.5;
        if (isFront === front) run.push([x, y]); else flush();
        if (i % 5 === 3 && isFront === front) leaf(g, x, y, a * 1.7, 2.6);
      }
      flush();
      const a = v * 2.094 + k * 4.2, tipY = py + 1 - k * top + Math.sin(a) * 3.5;
      if ((Math.sin(a) > 0) === front) leaf(g, px + Math.cos(a) * R * (1 - k * 0.28), tipY, -1.2 + v, 3.2);
    }
    g.restore();
  }

  // brote de raices / puas de hielo / columnas de fuego que salen del suelo en toda la zona de un hechizo. k = 0..1
  function eruption(g, px, py, r, kind, k, t) {
    const up = k < 0.22 ? k / 0.22 : k > 0.75 ? (1 - k) / 0.25 : 1, n = Math.max(6, Math.round(r / 4));
    g.save();
    for (let i = 0; i < n; i++) {
      const a = i * 2.4, rr = Math.sqrt((i + 0.6) / n) * r * 0.92, x = px + Math.cos(a) * rr, y = py + 8 + Math.sin(a) * rr * 0.72, tall = (12 + hs(i, 21) * 14) * up;
      if (kind === "druida") {
        g.fillStyle = "rgba(50,30,8,.55)"; g.beginPath(); g.ellipse(x, y, 5, 2.2, 0, 0, 7); g.fill();
        const bend = (hs(i, 22) < 0.5 ? -1 : 1) * (7 + hs(i, 24) * 8), sway = Math.sin(t / 140 + i) * 1.5;
        stroke3(g, [[x, y], [x + bend * 0.7 + sway, y - tall * 0.45], [x - bend * 0.2, y - tall * 0.8], [x + bend * 0.5 + sway, y - tall]], 2.4);
        if (up > 0.5) { leaf(g, x + bend * 0.7 + sway, y - tall * 0.45, bend > 0 ? -0.4 : 3.5, 2.4); leaf(g, x + bend * 0.5 + sway, y - tall, -1.5, 2); }
      } else if (kind === "hielo") {
        const lean = (hs(i, 23) - 0.5) * 7;
        g.lineWidth = 1; poly(g, [[x - 3.5, y], [x + lean, y - tall * 1.15], [x + 3.5, y]], "#9fe6ff", "#2a7ac8");
        poly(g, [[x - 1.2, y - 1], [x + lean * 0.9, y - tall], [x + 0.6, y - 1]], "#f0fcff");
      } else flame(g, x, y, 4.5, tall * 1.3, t, i);
    }
    g.restore();
  }

  // ataque basico de cada escuela. (x, y) = punta, a = direccion, dist = lo que lleva recorrido
  function basic(g, school, x, y, a, dist, t) {
    g.save(); g.translate(x, y); g.rotate(a); g.lineCap = "round"; g.lineJoin = "round";
    const disc = (c, px, py, r) => { g.fillStyle = c; g.beginPath(); g.arc(px, py, r, 0, 7); g.fill(); };
    if (school === "fuego") {                              // lanzallamas: un chorro que se abre
      const L = Math.min(dist + 4, 56), N = 12;           // una sola llamarada continua con bordes que flamean
      for (const [c, k, len] of [["#d8280a", 1, 1], ["#ff8a18", 0.66, 0.82], ["#ffe45a", 0.34, 0.6]]) {
        const edge = side => { const out = []; for (let i = 0; i <= N; i++) { const u = i / N, lick = (i % 2 ? 3.4 : -0.6) * Math.sin(Math.PI * u) + Math.sin(t / 40 + i * 2.1 + side) * 1.8 * u; out.push([-L * len * (1 - u) - (i % 2 ? 3 : 0), side * Math.max(0.3, (0.6 + 7 * u * u + lick) * k)]); } return out; };
        g.fillStyle = c; g.beginPath(); edge(-1).forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]));
        g.quadraticCurveTo(11 * k + 1, 0, 0, 7.6 * k); edge(1).reverse().forEach(p => g.lineTo(p[0], p[1])); g.closePath(); g.fill();
      }
      for (let i = 0; i < 6; i++) { const ph = (t / 260 + hs(i, 31)) % 1; g.fillStyle = i % 2 ? "#ffd24a" : "#ff5a1a"; g.fillRect(-L * (1 - ph), (hs(i, 32) - 0.5) * 18 * ph, 2, 2); }
    } else if (school === "hielo") {                       // lanza de cristal larga
      const L = Math.min(dist + 8, 24);
      g.strokeStyle = "rgba(200,240,255,.55)"; g.lineWidth = 1; for (const o of [-4, 0, 4]) { g.beginPath(); g.moveTo(-L - 4 - Math.abs(o), o); g.lineTo(-L - 18 - Math.abs(o), o); g.stroke(); }
      poly(g, [[8, 0], [-3, -4.5], [-6, -1.8], [-L, -1.4], [-L - 3, 0], [-L, 1.4], [-6, 1.8], [-3, 4.5]], "#7fd8ff", "#1e5aa8");
      poly(g, [[8, 0], [-3, -4.5], [-5, 0], [-L, 0], [-3, 0]], "#dff8ff"); g.fillStyle = "#fff"; g.fillRect(-1, -1.5, 6, 1);
    } else if (school === "oscuridad") {                   // hoz de sombras que gira
      for (let k = 2; k >= 0; k--) {
        g.save(); g.translate(-k * 9, 0); g.rotate(t / 45 - k * 0.9); g.globalAlpha = 1 - k * 0.33;
        g.fillStyle = "#1a0830"; g.beginPath(); g.arc(0, 0, 10, -0.3, 4.0); g.quadraticCurveTo(2, 1, 9.5, -3); g.fill();
        g.strokeStyle = "#b36bff"; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 9.5, -0.3, 4.0); g.stroke();
        g.strokeStyle = "#8affb0"; g.lineWidth = 1; g.beginPath(); g.arc(0, 0, 11, 0.4, 2.8); g.stroke(); g.restore();
      }
    } else if (school === "luz") {                         // rayo continuo
      const L = Math.min(dist + 6, 100), gr = g.createLinearGradient(-L, 0, 0, 0); gr.addColorStop(0, "rgba(255,226,122,0)"); gr.addColorStop(0.4, "rgba(255,236,140,.9)"); gr.addColorStop(1, "#ffffff");
      g.strokeStyle = gr; for (const [w, al] of [[10, 0.35], [5, 0.9], [1.8, 1]]) { g.globalAlpha = al; g.lineWidth = w * (1 + 0.12 * Math.sin(t / 40)); g.beginPath(); g.moveTo(-L, 0); g.lineTo(0, 0); g.stroke(); }
      g.globalAlpha = 1; g.rotate(t / 120); for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); poly(g, [[0, -2], [11, 0], [0, 2]], "#fff6c0"); } disc("#fff", 0, 0, 3.5);
    } else if (school === "druida") {                      // latigo de espinas
      const L = Math.min(dist + 6, 70), pts = [];
      for (let i = 0; i <= 14; i++) { const u = i / 14; pts.push([-L * (1 - u), Math.sin(u * 7 - t / 55) * 5 * Math.sin(Math.PI * u)]); }
      stroke3(g, pts, 2.2);
      g.lineWidth = 1; for (let i = 2; i < 14; i += 2) { const [px, py] = pts[i], s = i % 4 ? 1 : -1; poly(g, [[px - 1.5, py], [px + 1.5, py - 4.5 * s], [px + 2, py]], "#d8f0a0", "#2a4a10"); }
      leaf(g, pts[5][0], pts[5][1], -1.2, 2.2); leaf(g, pts[10][0], pts[10][1], 1.9, 2.2);
      poly(g, [[7, 0], [-2, -4], [0, 0], [-2, 4]], "#86e058", "#1e3a10");
    }
    g.restore();
  }
  // golpe del ataque basico. k = 0..1
  function impact(g, school, x, y, a, k) {
    g.save(); g.translate(x, y); g.globalAlpha = 1 - k; g.lineCap = "round";
    const r = 5 + 12 * k;
    if (school === "fuego") for (let i = 0; i < 5; i++) { const b = i * 1.257; flame(g, Math.cos(b) * r * 0.7, Math.sin(b) * r * 0.5 + 4, 3.5 * (1 - k * 0.5), 13 * (1 - k * 0.4), k * 400, i); }
    else if (school === "hielo") for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * 1.047); g.lineWidth = 1; poly(g, [[r * 0.3, -2], [r * 1.1, 0], [r * 0.3, 2]], "#bff0ff", "#2a7ac8"); g.restore(); }
    else if (school === "oscuridad") for (const s of [-0.7, 0.7]) { g.save(); g.rotate(a + s); g.strokeStyle = "#1a0830"; g.lineWidth = 4; g.beginPath(); g.arc(-r * 0.4, 0, r, -1.1, 1.1); g.stroke(); g.strokeStyle = s > 0 ? "#b36bff" : "#8affb0"; g.lineWidth = 1.6; g.stroke(); g.restore(); }
    else if (school === "luz") for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * Math.PI / 2); poly(g, [[0, -2.5], [r * 1.5, 0], [0, 2.5]], "#fff6a0"); g.restore(); }
    else { g.rotate(a); g.strokeStyle = "#86e058"; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, r, -1.4, 1.4); g.stroke(); for (let i = 0; i < 4; i++) leaf(g, Math.cos(i * 1.6) * r * 0.8, Math.sin(i * 1.6) * r * 0.8, i * 1.6, 2.4); }
    g.restore();
  }

  // cementerio: lapidas, cruces y niebla
  function graveyard(g, x, y, t) {
    g.save(); g.lineWidth = 1;
    g.fillStyle = "rgba(40,34,52,.4)"; g.beginPath(); g.ellipse(x, y + 2, 46, 24, 0, 0, 7); g.fill();
    const stone = (sx, sy, kind) => {
      g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.ellipse(sx, sy + 1, 8, 2.4, 0, 0, 7); g.fill();
      if (kind) { g.fillStyle = "#23202c"; g.fillRect(sx - 2.5, sy - 17, 5, 18); g.fillRect(sx - 7, sy - 13, 14, 5); g.fillStyle = "#9a96a8"; g.fillRect(sx - 1.5, sy - 16, 3, 16); g.fillRect(sx - 6, sy - 12, 12, 3); g.fillStyle = "#c8c4d4"; g.fillRect(sx - 1.5, sy - 16, 1, 15); }
      else { g.fillStyle = "#23202c"; g.beginPath(); g.moveTo(sx - 7, sy + 1); g.lineTo(sx - 7, sy - 9); g.arc(sx, sy - 9, 7, Math.PI, 0); g.lineTo(sx + 7, sy + 1); g.fill(); g.fillStyle = "#8a8698"; g.beginPath(); g.moveTo(sx - 6, sy); g.lineTo(sx - 6, sy - 9); g.arc(sx, sy - 9, 6, Math.PI, 0); g.lineTo(sx + 6, sy); g.fill(); g.fillStyle = "#b8b4c6"; g.fillRect(sx - 5, sy - 11, 2, 10); g.fillStyle = "#4a4658"; g.fillRect(sx - 3, sy - 9, 6, 1); g.fillRect(sx - 2, sy - 6, 4, 1); }
      g.fillStyle = "#4a6a34"; g.fillRect(sx - 8, sy, 4, 2); g.fillRect(sx + 4, sy - 1, 3, 2);
    };
    stone(x - 30, y - 8, 0); stone(x - 10, y - 16, 1); stone(x + 12, y - 15, 0); stone(x + 32, y - 6, 1); stone(x - 34, y + 15, 1); stone(x + 34, y + 16, 0);
    for (let i = 0; i < 5; i++) { const a = t / 2600 + i * 1.7; g.globalAlpha = 0.13 + 0.05 * Math.sin(t / 700 + i); g.fillStyle = "#cfe4ff"; g.beginPath(); g.ellipse(x + Math.sin(a) * 34, y + 4 + Math.cos(a * 0.7 + i) * 12, 18, 5, 0, 0, 7); g.fill(); }
    g.restore();
  }

  window.ArcFx = { graveyard, tinted, ice, chill, flames, vines, eruption, basic, impact };
})();
