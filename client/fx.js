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
  function stroke3(g, pts, w) {                            // tallo fino con contorno, madera y brillo
    const path = () => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); };
    g.lineCap = "round"; g.lineJoin = "round";
    g.strokeStyle = "#1e1204"; g.lineWidth = w + 0.9; path(); g.strokeStyle = "#86602c"; g.lineWidth = w; path(); g.strokeStyle = "#c89c5a"; g.lineWidth = w * 0.3; path();
  }
  // raices que agarran al cuerpo: suben en espiral. front = true dibuja las que pasan por delante
  function vines(g, px, py, w, h, t, age, front) {
    const k = Math.min(1, age / 300), R = w / 2 + 1, top = Math.max(10, h * 0.6), N = 18;
    g.save();
    if (!front) {
      g.fillStyle = "rgba(50,30,8,.35)"; g.beginPath(); g.ellipse(px, py + 1, R + 4, 3.5, 0, 0, 7); g.fill();
      for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + 0.3, ex = px + Math.cos(a) * (R + 6) * k, ey = py + 1 + Math.sin(a) * 4.5 * k; stroke3(g, [[px + Math.cos(a) * R * 0.5, py + Math.sin(a) * 1.5], [(px + ex) / 2 + 1, (py + ey) / 2 - 2], [ex, ey]], 0.6); }
    }
    for (let v = 0; v < 2; v++) {
      let run = [];
      const flush = () => { if (run.length > 1) stroke3(g, run, w < 24 ? 0.9 : 1.2); run = []; };
      for (let i = 0; i <= N * k; i++) {
        const u = i / N, a = v * 3.1416 + u * 7 + Math.sin(t / 500 + v) * 0.12, r = R * (1 - u * 0.28), isFront = Math.sin(a) > 0;
        const x = px + Math.cos(a) * r, y = py + 1 - u * top + Math.sin(a) * 3.5;
        if (isFront === front) run.push([x, y]); else flush();
        if (i % 6 === 3 && isFront === front) leaf(g, x, y, a * 1.7, 1.5);
      }
      flush();
      const a = v * 3.1416 + k * 7, tipY = py + 1 - k * top + Math.sin(a) * 3.5;
      if ((Math.sin(a) > 0) === front) leaf(g, px + Math.cos(a) * R * (1 - k * 0.28), tipY, -1.2 + v, 2);
    }
    g.restore();
  }

  // brote de raices / puas de hielo / columnas de fuego que salen del suelo en toda la zona de un hechizo. k = 0..1
  function eruption(g, px, py, r, kind, k, t) {
    const up = k < 0.22 ? k / 0.22 : k > 0.75 ? (1 - k) / 0.25 : 1, n = Math.max(6, Math.round(r / 4));
    g.save();
    for (let i = 0; i < n; i++) {
      const a = i * 2.4, rr = Math.sqrt((i + 0.6) / n) * r * 0.92, x = px + Math.cos(a) * rr, y = py + 8 + Math.sin(a) * rr * 0.72, tall = (12 + hs(i, 21) * 14) * up * (kind === "druida" ? 0.65 : 1);
      if (kind === "druida") {
        g.fillStyle = "rgba(50,30,8,.35)"; g.beginPath(); g.ellipse(x, y, 3, 1.3, 0, 0, 7); g.fill();
        const bend = (hs(i, 22) < 0.5 ? -1 : 1) * (4 + hs(i, 24) * 5), sway = Math.sin(t / 140 + i) * 1.5;
        stroke3(g, [[x, y], [x + bend * 0.7 + sway, y - tall * 0.45], [x - bend * 0.2, y - tall * 0.8], [x + bend * 0.5 + sway, y - tall]], 1);
        if (up > 0.5) { leaf(g, x + bend * 0.7 + sway, y - tall * 0.45, bend > 0 ? -0.4 : 3.5, 1.4); leaf(g, x + bend * 0.5 + sway, y - tall, -1.5, 1.2); }
      } else if (kind === "hielo") {
        const lean = (hs(i, 23) - 0.5) * 7;
        g.lineWidth = 1; poly(g, [[x - 3.5, y], [x + lean, y - tall * 1.15], [x + 3.5, y]], "#9fe6ff", "#2a7ac8");
        poly(g, [[x - 1.2, y - 1], [x + lean * 0.9, y - tall], [x + 0.6, y - 1]], "#f0fcff");
      } else flame(g, x, y, 4.5, tall * 1.3, t, i);
    }
    g.restore();
  }

  // ataque basico de cada escuela, fino. (x, y) = punta, a = direccion, dist = lo que lleva recorrido
  function basic(g, school, x, y, a, dist, t) {
    g.save(); g.translate(x, y); g.rotate(a); g.lineCap = "round"; g.lineJoin = "round";
    const line = (c, w, pts) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); };
    const shape = (c, pts) => { g.fillStyle = c; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill(); };
    const spark = (c, px, py, r) => { g.fillStyle = c; g.fillRect(px - r, py - 0.3, r * 2, 0.6); g.fillRect(px - 0.3, py - r, 0.6, r * 2); };
    if (school === "fuego") {                              // cinta de fuego que ondea
      const L = Math.min(dist + 3, 30), N = 10;
      for (const [c, k, len] of [["rgba(232,52,12,.9)", 1, 1], ["#ff9a1e", 0.62, 0.72], ["#fff0a0", 0.3, 0.42]]) {
        const up = [], down = [];
        for (let i = 0; i <= N; i++) { const u = i / N, mid = Math.sin(u * 8 - t / 38) * 1.8 * (1 - u), w = 3 * k * u * u + 0.15; up.push([-L * len * (1 - u), mid - w]); down.push([-L * len * (1 - u), mid + w]); }
        shape(c, up.concat([[3.5 * k + 0.5, 0]], down.reverse()));
      }
      for (let i = 0; i < 3; i++) { const ph = (t / 220 + hs(i, 31)) % 1; g.globalAlpha = 1 - ph; spark("#ffd24a", -L * ph - 2, (hs(i, 32) - 0.5) * 10 * ph, 1.2); }
    } else if (school === "hielo") {                       // aguja de cristal
      const L = Math.min(dist + 6, 15);
      g.globalAlpha = 0.5; line("#cdefff", 0.5, [[-L - 3, -2.2], [-L - 10, -2.2]]); line("#cdefff", 0.5, [[-L - 5, 2.2], [-L - 14, 2.2]]); g.globalAlpha = 1;
      shape("#2f7ac0", [[6, 0], [0, -2.4], [-L, 0], [0, 2.4]]); shape("#9fe4ff", [[5, 0], [0, -1.6], [-L + 2, 0], [0, 1.6]]); shape("#ffffff", [[5, 0], [0, -1.5], [-L + 3, 0]]);
      const ph = (t / 300) % 1; g.globalAlpha = 1 - ph; spark("#ffffff", -L - ph * 8, Math.sin(t / 90) * 2.5, 1.5);
    } else if (school === "oscuridad") {                   // medialuna fina
      for (let k = 2; k >= 0; k--) {
        g.save(); g.translate(-k * 6, 0); g.globalAlpha = 1 - k * 0.36; const r = 7 - k;
        g.fillStyle = "#2a0e48"; g.beginPath(); g.arc(0, 0, r, -1.45, 1.45); g.quadraticCurveTo(r * 0.9, 0, Math.cos(-1.45) * r, Math.sin(-1.45) * r); g.fill();
        g.strokeStyle = "#c890ff"; g.lineWidth = 0.9; g.beginPath(); g.arc(0, 0, r, -1.45, 1.45); g.stroke(); g.restore();
      }
      line("rgba(138,255,176,.7)", 0.5, [[-2, 0], [-Math.min(dist, 22), Math.sin(t / 60) * 1.5]]);
    } else if (school === "luz") {                         // hilo de luz
      const L = Math.min(dist + 4, 60), gr = g.createLinearGradient(-L, 0, 0, 0); gr.addColorStop(0, "rgba(255,226,122,0)"); gr.addColorStop(0.5, "rgba(255,236,140,.9)"); gr.addColorStop(1, "#ffffff");
      g.globalAlpha = 0.3; line(gr, 4.5, [[-L, 0], [0, 0]]); g.globalAlpha = 1; line(gr, 1.6, [[-L, 0], [0, 0]]); line("#fffbe0", 0.6, [[-L * 0.45, 0], [0, 0]]);
      g.rotate(t / 110); for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); shape("#fff6c0", [[0, -0.9], [6, 0], [0, 0.9]]); } g.fillStyle = "#fff"; g.beginPath(); g.arc(0, 0, 1.6, 0, 7); g.fill();
    } else if (school === "tormenta") {                    // chispa quebrada que se redibuja
      const L = Math.min(dist + 4, 34), pts = [], n = Math.floor(t / 45);
      for (let i = 0; i <= 6; i++) pts.push([-L * (1 - i / 6), i === 0 || i === 6 ? 0 : (hs(i + n * 7, 41) - 0.5) * 7]);
      g.globalAlpha = 0.35; line("#5a86ff", 4.5, pts); g.globalAlpha = 1; line("#fff27a", 1.7, pts); line("#ffffff", 0.7, pts);
      line("#9ab8ff", 0.6, [pts[3], [pts[3][0] - 5, pts[3][1] + (n % 2 ? 5 : -5)]]);
      g.fillStyle = "#fff"; g.beginPath(); g.arc(0, 0, 1.9, 0, 7); g.fill(); spark("#fff27a", 0, 0, 4);
    } else if (school === "druida") {                      // latigo fino con espinitas
      const L = Math.min(dist + 4, 52), pts = [];
      for (let i = 0; i <= 14; i++) { const u = i / 14; pts.push([-L * (1 - u), Math.sin(u * 7 - t / 50) * 3.2 * Math.sin(Math.PI * u)]); }
      line("#1e2c0c", 2, pts); line("#6a9a34", 1, pts);
      for (let i = 3; i < 14; i += 3) { const [px, py] = pts[i], s = i % 2 ? 1 : -1; shape("#c8ec88", [[px - 0.9, py], [px + 1.2, py - 3 * s], [px + 1, py]]); }
      leaf(g, pts[8][0], pts[8][1], 2.1, 1.4); shape("#a8ec6a", [[5, 0], [0, -2], [1.2, 0], [0, 2]]);
    }
    g.restore();
  }
  // golpe del ataque basico. k = 0..1
  function impact(g, school, x, y, a, k) {
    g.save(); g.translate(x, y); g.globalAlpha = 1 - k; g.lineCap = "round";
    const r = 3 + 7 * k;
    const ray = (c, ang, from, to, w) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(Math.cos(ang) * from, Math.sin(ang) * from); g.lineTo(Math.cos(ang) * to, Math.sin(ang) * to); g.stroke(); };
    if (school === "fuego") for (let i = 0; i < 6; i++) ray(i % 2 ? "#ffd24a" : "#ff5a14", i * 1.047 + 0.3, r * 0.5, r * 1.2, 1.4 * (1 - k) + 0.3);
    else if (school === "hielo") for (let i = 0; i < 6; i++) ray(i % 2 ? "#ffffff" : "#8fdcff", i * 1.047, r * 0.3, r * 1.15, 0.9);
    else if (school === "oscuridad") for (const s of [-0.6, 0.6]) { g.save(); g.rotate(a + s); g.strokeStyle = s > 0 ? "#c890ff" : "#8affb0"; g.lineWidth = 1.1; g.beginPath(); g.arc(-r * 0.5, 0, r, -0.9, 0.9); g.stroke(); g.restore(); }
    else if (school === "luz") for (let i = 0; i < 4; i++) ray("#fff6a0", i * Math.PI / 2, 0, r * 1.4, 1.2 * (1 - k) + 0.3);
    else if (school === "tormenta") for (let i = 0; i < 5; i++) { const an = i * 1.257 + k, m = r * 0.7; ray("#fff27a", an, 1, m, 1.2); ray("#9ab8ff", an + 0.35, m, r * 1.35, 0.7); }
    else { g.rotate(a); for (let i = 0; i < 3; i++) leaf(g, Math.cos(i * 2.1) * r * 0.8, Math.sin(i * 2.1) * r * 0.8, i * 2.1, 1.5); ray("#a8ec6a", -0.5, 1, r, 0.9); ray("#a8ec6a", 0.5, 1, r, 0.9); }
    g.restore();
  }
  // proyectil del esbirro hechicero: una calaverita con estela
  function skullBolt(g, x, y, a, t) {
    g.save(); g.translate(x, y);
    for (let i = 4; i > 0; i--) { g.globalAlpha = 0.5 - i * 0.09; g.fillStyle = i % 2 ? "#b36bff" : "#8affb0"; g.beginPath(); g.arc(-Math.cos(a) * i * 3.4, -Math.sin(a) * i * 3.4 + Math.sin(t / 50 + i) * 1.2, 2.8 - i * 0.4, 0, 7); g.fill(); }
    g.globalAlpha = 1; g.fillStyle = "#2a0e48"; g.beginPath(); g.arc(0, 0, 3.6, 0, 7); g.fill(); g.fillStyle = "#e6e0cc"; g.beginPath(); g.arc(0, -0.4, 2.4, 0, 7); g.fill(); g.fillRect(-1.2, 1, 2.4, 1.8);
    g.fillStyle = "#6a1ac0"; g.fillRect(-1.6, -1, 1.2, 1.2); g.fillRect(0.5, -1, 1.2, 1.2); g.restore();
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

  // cofre de mazmorra. kind: "chest" (madera), "gold" (tesoro), "royal" (del jefe); used = abierto
  function chest(g, x, y, kind, used, t) {
    const C = kind === "royal" ? ["#5a1a7a", "#8a3ac0", "#ffe27a"] : kind === "gold" ? ["#a86a10", "#e8a828", "#fff3a0"] : ["#5a3418", "#8a5628", "#c8a24a"];
    g.save(); g.translate(Math.round(x), Math.round(y));
    g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.ellipse(0, 1, 11, 3.5, 0, 0, 7); g.fill();
    const R = (c, a, b, w, h) => { g.fillStyle = c; g.fillRect(a, b, w, h); };
    if (!used && kind !== "chest") { g.globalAlpha = 0.28 + 0.14 * Math.sin(t / 220); const gr = g.createRadialGradient(0, -6, 2, 0, -6, 22); gr.addColorStop(0, C[2]); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.beginPath(); g.arc(0, -6, 22, 0, 7); g.fill(); g.globalAlpha = 1; }
    R("#140c08", -9, -10, 18, 11); R(C[0], -8, -9, 16, 9); R(C[1], -8, -9, 16, 3); R(C[2], -5, -9, 2, 9); R(C[2], 3, -9, 2, 9);
    if (used) { R("#140c08", -9, -17, 18, 6); R(C[0], -8, -16, 16, 4); R("#0c0604", -7, -11, 14, 3); }
    else { R("#140c08", -9, -15, 18, 6); R(C[1], -8, -14, 16, 4); R(C[2], -8, -11, 16, 1); R(C[2], -5, -14, 2, 5); R(C[2], 3, -14, 2, 5); R("#140c08", -2, -11, 4, 5); R(C[2], -1, -10, 2, 3);
      const ph = (t / 1100 + x * 0.01) % 1; if (ph < 0.25) { const r = Math.sin(ph / 0.25 * Math.PI) * 3; R("#ffffff", -6 - r, -13, r * 2 + 1, 1); R("#ffffff", -6, -13 - r, 1, r * 2 + 1); } }
    g.restore();
  }
  // el cofre que mordia: se devuelve como canvas para dibujarlo como cualquier monstruo
  const mimics = {};
  function mimic(fr, atk) {
    const key = (fr ? 1 : 0) + (atk ? 2 : 0); if (mimics[key]) return mimics[key];
    const c = document.createElement("canvas"); c.width = 28; c.height = 26; const g = c.getContext("2d"), R = (col, a, b, w, h) => { g.fillStyle = col; g.fillRect(a, b, w, h); };
    const open = atk ? 8 : fr ? 5 : 3, top = 11 - open;
    R("#140c08", 3, 13, 22, 12); R("#5a3418", 4, 14, 20, 10); R("#c8a24a", 7, 14, 2, 10); R("#c8a24a", 19, 14, 2, 10);
    R("#2a0408", 4, 14 - open, 20, open); R("#e8485a", 10, 12, 9, 3);
    R("#140c08", 3, top - 3, 22, 7); R("#8a5628", 4, top - 2, 20, 5); R("#c8a24a", 7, top - 2, 2, 5); R("#c8a24a", 19, top - 2, 2, 5);
    for (let x = 5; x < 23; x += 4) { R("#fff8e8", x, top + 3, 2, 3); R("#fff8e8", x + 1, 11, 2, 3); }
    R("#ffe03a", 9, top, 3, 2); R("#ffe03a", 17, top, 3, 2); R("#1a0804", 10, top, 1, 2); R("#1a0804", 18, top, 1, 2);
    return (mimics[key] = c);
  }
  function altar(g, x, y, used, t) {
    g.save(); g.translate(Math.round(x), Math.round(y)); const R = (c, a, b, w, h) => { g.fillStyle = c; g.fillRect(a, b, w, h); };
    g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.ellipse(0, 1, 13, 4, 0, 0, 7); g.fill();
    R("#1a1626", -11, -5, 22, 7); R("#6a6486", -10, -4, 20, 5); R("#1a1626", -6, -15, 12, 11); R("#847ea4", -5, -14, 10, 10); R("#a8a2c8", -5, -14, 2, 10); R("#1a1626", -9, -19, 18, 5); R("#9a94bc", -8, -18, 16, 3);
    if (!used) {
      const bob = Math.sin(t / 300) * 2; g.globalAlpha = 0.4 + 0.2 * Math.sin(t / 200); const gr = g.createRadialGradient(0, -28 + bob, 1, 0, -28 + bob, 18); gr.addColorStop(0, "#b8f0ff"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.beginPath(); g.arc(0, -28 + bob, 18, 0, 7); g.fill(); g.globalAlpha = 1;
      g.fillStyle = "#6ad8ff"; g.beginPath(); g.moveTo(0, -37 + bob); g.lineTo(5, -28 + bob); g.lineTo(0, -21 + bob); g.lineTo(-5, -28 + bob); g.closePath(); g.fill(); R("#fff", -1, -33 + bob, 2, 5);
    }
    g.restore();
  }
  function portal(g, x, y, t) {                            // portal de regreso que deja el jefe
    g.save(); g.translate(x, y - 16);
    const gr = g.createRadialGradient(0, 0, 3, 0, 0, 30); gr.addColorStop(0, "rgba(220,200,255,.85)"); gr.addColorStop(1, "rgba(120,60,200,0)"); g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, 26, 32, 0, 0, 7); g.fill();
    g.fillStyle = "#160a2c"; g.beginPath(); g.ellipse(0, 0, 12, 18, 0, 0, 7); g.fill();
    for (let i = 0; i < 4; i++) { g.strokeStyle = ["#b36bff", "#6ab4ff", "#ffffff", "#8affd0"][i]; g.lineWidth = 1.6; const a = t / (240 - i * 30) * (i % 2 ? -1 : 1); g.beginPath(); g.ellipse(0, 0, 12 - i * 2.4, 18 - i * 3.6, 0, a, a + 4); g.stroke(); }
    for (let i = 0; i < 10; i++) { const ph = (t / 900 + i / 10) % 1, a = i * 2.4 + t / 700; g.globalAlpha = ph; g.fillStyle = "#e8d8ff"; g.fillRect(Math.cos(a) * 22 * (1 - ph), Math.sin(a) * 28 * (1 - ph), 1.6, 1.6); }
    g.restore();
  }

  // muro de fuego: suelo chamuscado con grieta al rojo vivo, llamas con nucleo claro, brasas que suben y brillo de calor
  function wall(g, x1, y1, x2, y2, left, t) {
    const len = Math.hypot(x2 - x1, y2 - y1), n = Math.max(2, Math.round(len / 7)), up = Math.min(1, left / 0.6), fade = Math.min(1, left / 1.2);
    g.save(); g.lineCap = "round";
    g.strokeStyle = "rgba(24,8,4,.6)"; g.lineWidth = 9; g.beginPath(); g.moveTo(x1, y1 + 8); g.lineTo(x2, y2 + 8); g.stroke();
    g.strokeStyle = "rgba(255,70,10," + ((0.35 + 0.15 * Math.sin(t / 110)) * up).toFixed(2) + ")"; g.lineWidth = 3; g.beginPath(); g.moveTo(x1, y1 + 8); g.lineTo(x2, y2 + 8); g.stroke();
    g.globalAlpha = 0.93;
    const pts = []; for (let i = 0; i <= n; i++) pts.push([x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n + 8, i]);
    for (const [x, y, i] of pts) { const px = Math.round(x + Math.sin(i * 5.1) * 3); g.fillStyle = "#1a0804"; g.fillRect(px - 1, y - 1, 3, 2); g.fillStyle = i % 2 ? "#ff6a1a" : "#ffd24a"; g.fillRect(px, y - 1, 1, 1); }
    for (const [x, y, i] of pts.slice().sort((a, b) => a[1] - b[1])) {
      const fx = x + Math.sin(i * 2.7) * 2, hh = (14 + hs(i, 51) * 9) * up;
      flame(g, fx, y, 3.6, hh, t, i);
      flame(g, fx + Math.sin(t / 90 + i) * 0.6, y - 1, 1.5, hh * 0.55, t + 40, i + 0.5);
    }
    for (let i = 0; i < n + 3; i++) {
      const ph = (t / 900 + hs(i, 53)) % 1, u = hs(i, 54), x = x1 + (x2 - x1) * u + Math.sin(t / 200 + i) * 2.5, y = y1 + (y2 - y1) * u + 6 - ph * 30 * up;
      g.globalAlpha = (1 - ph) * fade; g.fillStyle = i % 3 ? "#ffb030" : "#fff0a0"; g.fillRect(Math.round(x), Math.round(y), i % 4 ? 1 : 2, i % 4 ? 1 : 2);
    }
    g.globalAlpha = (0.09 + 0.03 * Math.sin(t / 130)) * up; g.globalCompositeOperation = "lighter"; g.strokeStyle = "#ff6a1a"; g.lineWidth = 16;
    g.beginPath(); g.moveTo(x1, y1 - 2); g.lineTo(x2, y2 - 2); g.stroke();
    g.restore();
  }
  // rayo quebrado entre dos puntos; cambia de forma cada 50 ms
  function bolt(g, x0, y0, x1, y1, t, w, seed) {
    const len = Math.hypot(x1 - x0, y1 - y0) || 1, n = Math.max(3, Math.round(len / 11)), nx = -(y1 - y0) / len, ny = (x1 - x0) / len, f = Math.floor(t / 50) + (seed || 0) * 17, pts = [];
    for (let i = 0; i <= n; i++) { const u = i / n, d = i === 0 || i === n ? 0 : (hs(i + f * 13, 71) - 0.5) * Math.min(12, 4 + len * 0.1); pts.push([x0 + (x1 - x0) * u + nx * d, y0 + (y1 - y0) * u + ny * d]); }
    g.save(); g.lineCap = "round"; g.lineJoin = "round";
    for (const [c, k] of [["rgba(90,134,255,.4)", 3.6], ["#fff27a", 1.5], ["#ffffff", 0.6]]) { g.strokeStyle = c; g.lineWidth = (w || 1.2) * k; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); }
    const m = pts[Math.floor(n / 2)]; g.strokeStyle = "#9ab8ff"; g.lineWidth = (w || 1.2) * 0.7; g.beginPath(); g.moveTo(m[0], m[1]); g.lineTo(m[0] + nx * 9 + (hs(f, 72) - 0.5) * 8, m[1] + ny * 9 + 5); g.stroke();
    g.restore();
  }
  // ventisca (hielo), bosque sagrado (druida) o tormenta electrica sobre una zona
  function storm(g, x, y, r, school, left, t) {
    const al = Math.min(1, left / 0.6); g.save(); g.globalAlpha = al;
    if (school === "hielo") {
      const gr = g.createRadialGradient(x, y + 8, 4, x, y + 8, r); gr.addColorStop(0, "rgba(200,240,255,.34)"); gr.addColorStop(1, "rgba(90,170,255,.10)"); g.fillStyle = gr; g.beginPath(); g.arc(x, y + 8, r, 0, 7); g.fill();
      for (let i = 0; i < Math.round(r * 1.1); i++) {
        const a = t / (420 + (i % 5) * 60) + i * 2.4, rr = Math.sqrt(hs(i, 61)) * r, ph = (t / 700 + hs(i, 62)) % 1, px = x + Math.cos(a) * rr, py = y + 8 + Math.sin(a) * rr * 0.75 - (1 - ph) * 30;
        g.globalAlpha = al * (0.4 + 0.6 * ph); g.fillStyle = i % 4 ? "#ffffff" : "#8fdcff"; g.fillRect(px, py, i % 7 ? 1.4 : 2.4, i % 7 ? 1.4 : 2.4);
      }
      g.globalAlpha = al * 0.6; g.strokeStyle = "#dff8ff"; g.lineWidth = 1; for (let i = 0; i < 3; i++) { const a = t / 260 + i * 2.1; g.beginPath(); g.ellipse(x, y + 4 - i * 6, r * (0.8 - i * 0.14), r * 0.3, 0, a, a + 2.2); g.stroke(); }
    } else if (school === "tormenta") {
      g.fillStyle = "rgba(60,80,200,.18)"; g.beginPath(); g.arc(x, y + 8, r, 0, 7); g.fill(); g.strokeStyle = "rgba(154,184,255,.8)"; g.lineWidth = 1; g.setLineDash([4, 3]); g.lineDashOffset = -t / 40; g.stroke(); g.setLineDash([]);
      const top = y - 62, beat = Math.floor(t / 170);
      for (let i = 0; i < 3; i++) if ((beat + i) % 3 !== 2) { const a = hs(beat + i * 5, 73) * 6.28, d = Math.sqrt(hs(beat + i * 5, 74)) * r * 0.9, bx = x + Math.cos(a) * d, by = y + 8 + Math.sin(a) * d * 0.7; bolt(g, bx + (hs(beat, 75 + i) - 0.5) * 16, top, bx, by, t, 1, i); g.fillStyle = "rgba(255,242,122,.55)"; g.beginPath(); g.ellipse(bx, by, 7, 3, 0, 0, 7); g.fill(); }
      for (let i = 0; i < 9; i++) { const u = (i + 0.5) / 9 - 0.5, cx = x + u * r * 1.8 + Math.sin(t / 600 + i) * 3, cy = top - 2 + (i % 2) * 5, rr = r * 0.22 + (i % 3) * 3; g.fillStyle = "rgba(42,42,70,.8)"; g.beginPath(); g.ellipse(cx, cy, rr, rr * 0.55, 0, 0, 7); g.fill(); g.fillStyle = "rgba(122,122,170,.55)"; g.beginPath(); g.ellipse(cx - 2, cy - 3, rr * 0.6, rr * 0.25, 0, 0, 7); g.fill(); }
    } else {
      g.fillStyle = "rgba(90,200,70,.16)"; g.beginPath(); g.arc(x, y + 8, r, 0, 7); g.fill(); g.strokeStyle = "rgba(180,255,130,.8)"; g.lineWidth = 1; g.setLineDash([3, 4]); g.lineDashOffset = -t / 80; g.stroke(); g.setLineDash([]);
      for (let i = 0; i < Math.round(r / 5); i++) {
        const a = i * 2.4, rr = Math.sqrt((i + 0.5) / Math.round(r / 5)) * r * 0.92, px = x + Math.cos(a) * rr, py = y + 8 + Math.sin(a) * rr * 0.8, sway = Math.sin(t / 400 + i) * 1.2;
        stroke3(g, [[px, py], [px + sway, py - 5]], 0.5); leaf(g, px + sway, py - 5, -2.4, 1.3); leaf(g, px + sway, py - 5, -0.7, 1.3);
        if (i % 3 === 0) { g.fillStyle = i % 2 ? "#fff3a0" : "#ffb0d0"; g.fillRect(px + sway - 1, py - 8, 2.4, 2.4); }
      }
      for (let i = 0; i < 10; i++) { const ph = (t / 1500 + i / 10) % 1; g.globalAlpha = al * (1 - ph); g.fillStyle = "#e8ffc0"; g.fillRect(x + (hs(i, 63) - 0.5) * r * 1.5, y + 8 - ph * 30, 1.5, 1.5); }
    }
    g.restore();
  }
  // alas del fenix (detras del mago) y placas de hielo de la coraza
  function phoenix(g, px, py, t) {
    const flap = Math.sin(t / 160) * 3;
    g.save(); for (const s of [-1, 1]) for (const [c, k] of [["rgba(232,48,12,.85)", 1], ["rgba(255,138,24,.9)", 0.72], ["rgba(255,228,90,.9)", 0.44]]) { g.fillStyle = c; g.beginPath(); g.moveTo(px + s * 3, py - 15); g.quadraticCurveTo(px + s * 14 * k, py - 34 * k - 6 - flap, px + s * 24 * k, py - 24 * k - 6 - flap); g.lineTo(px + s * 17 * k, py - 18); g.lineTo(px + s * 21 * k, py - 12); g.lineTo(px + s * 11 * k, py - 12); g.lineTo(px + s * 12 * k, py - 5); g.closePath(); g.fill(); } g.restore();
  }
  function frostArmor(g, px, py, t) {
    g.save(); g.lineWidth = 0.8;
    for (let i = 0; i < 6; i++) { const a = t / 600 + i * 1.047, x = px + Math.cos(a) * 13, y = py - 14 + Math.sin(a) * 5; g.globalAlpha = Math.sin(a) > 0 ? 0.95 : 0.55; poly(g, [[x, y - 5], [x + 3, y - 1], [x, y + 5], [x - 3, y - 1]], "rgba(170,232,255,.8)", "#e8fbff"); }
    g.restore();
  }

  window.ArcFx = { bolt, wall, storm, phoenix, frostArmor, chest, mimic, altar, portal, graveyard, tinted, ice, chill, flames, vines, eruption, basic, impact, skullBolt };
})();
