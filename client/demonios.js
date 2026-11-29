// Los demonios del invocador: d1 diablillo, d2 sabueso infernal, d3 guardian, d4 guardian mayor, dl señor demonio.
// Dibujo por codigo, animado (reposo, caminar, atacar), mirando a la derecha. Unidades = pixeles del juego, con los pies en (0, 0).
// ArcDemon.get(clave, { t, moving, atk (0..1 o null), id }) -> canvas con .gw/.gh (tamaño en el juego), .foot (margen bajo los pies),
// .hh / .bw (alto y ancho del cuerpo, para barra, nombre y estados). ArcDemon.summon(g, x, y, k, clave) -> circulo de invocacion.
(function () {
  "use strict";
  const S = 2, TAU = Math.PI * 2, FOOT = 6;
  const cache = {};
  const sin = Math.sin, cos = Math.cos;
  const lerp = (a, b, k) => a + (b - a) * k;
  const mk = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };

  // ---------- pinceles ----------
  const trace = (g, pts) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); };
  // volumen: sombra abajo a la derecha, base, luz arriba a la izquierda y un borde fino que separa las piezas. c = [oscuro, base, claro, borde]
  function vol(g, path, c, d) {
    d = d || 1.3;
    g.save(); path(g); g.fillStyle = c[0]; g.fill(); g.clip();
    g.save(); g.translate(-d, -d); path(g); g.fillStyle = c[1]; g.fill(); g.restore();
    g.save(); g.translate(d * 0.75, d * 0.75); path(g); g.rect(-300, -300, 600, 600); g.fillStyle = c[2]; g.fill("evenodd"); g.restore();
    g.restore();
    path(g); g.strokeStyle = c[3] || "#12060e"; g.lineWidth = 0.55; g.stroke();
  }
  const poly = (g, pts, c, d) => vol(g, h => trace(h, pts), c, d);
  const flat = (g, pts, col) => { trace(g, pts); g.fillStyle = col; g.fill(); };
  const oval = (g, x, y, rx, ry, c, rot, d) => vol(g, h => { h.beginPath(); h.ellipse(x, y, rx, ry, rot || 0, 0, TAU); }, c, d);
  const dot = (g, col, x, y, rx, ry) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry === undefined ? rx : ry, 0, 0, TAU); g.fill(); };
  const line = (g, col, pts, w) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = "round"; g.lineJoin = "round"; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); };
  // miembro que se afina: pts = [[x, y, grosor], ...]
  function limb(g, pts, c) {
    const L = [], R = [];
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1, nx = -dy / n * p[2] / 2, ny = dx / n * p[2] / 2;
      L.push([p[0] + nx, p[1] + ny]); R.unshift([p[0] - nx, p[1] - ny]);
    });
    const e = pts[pts.length - 1];
    poly(g, L.concat(R), c, Math.min(1.4, pts[0][2] * 0.2));
    dot(g, c[1], e[0], e[1], e[2] / 2 * 0.85);
  }
  // cuerno curvo con anillos
  function horn(g, x0, y0, cx, cy, x1, y1, w, c) {
    const q = u => [(1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * cx + u * u * x1, (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * cy + u * u * y1];
    const pts = []; for (let i = 0; i <= 7; i++) { const u = i / 7, p = q(u); pts.push([p[0], p[1], Math.max(0.5, w * (1 - u * 0.9))]); }
    limb(g, pts, c);
    for (let i = 1; i < 5; i++) { const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1, k = a[2] * 0.42; line(g, c[0], [[a[0] - dy / n * k, a[1] + dx / n * k], [a[0] + dy / n * k, a[1] - dx / n * k]], 0.5); }
  }
  const claws = (g, x, y, dir, len, col) => { for (let i = -1; i <= 1; i++) { const a = dir + i * 0.42; flat(g, [[x + cos(a + 1.5) * 0.8, y + sin(a + 1.5) * 0.8], [x + cos(a) * len, y + sin(a) * len], [x + cos(a - 1.5) * 0.8, y + sin(a - 1.5) * 0.8]], col); } };
  // ala membranosa: hombro, lado (-1 atras / 1 adelante), largo y apertura (-1..1)
  function wing(g, x, y, s, len, flap, m, bone) {
    const el = [x + s * len * 0.42, y - len * (0.42 + flap * 0.22)];
    const tips = [[x + s * len, y - len * (0.55 + flap * 0.5)], [x + s * len * 1.02, y - len * (0.02 + flap * 0.38)], [x + s * len * 0.76, y + len * (0.36 - flap * 0.2)], [x + s * len * 0.38, y + len * (0.52 - flap * 0.08)]];
    const path = h => {
      h.beginPath(); h.moveTo(x, y); h.lineTo(el[0], el[1]); h.lineTo(tips[0][0], tips[0][1]);
      for (let i = 1; i < tips.length; i++) { const a = tips[i - 1], b = tips[i]; h.quadraticCurveTo(lerp((a[0] + b[0]) / 2, el[0], 0.36), lerp((a[1] + b[1]) / 2, el[1], 0.36), b[0], b[1]); }
      h.quadraticCurveTo(x + s * len * 0.14, y + len * 0.2, x, y + len * 0.24); h.closePath();
    };
    vol(g, path, m, 2);
    for (const p of tips) { line(g, m[0], [el, [lerp(el[0], p[0], 0.55) + s * 0.4, lerp(el[1], p[1], 0.55) - 0.6], p], 1.5); line(g, bone[1], [el, [lerp(el[0], p[0], 0.55) + s * 0.4, lerp(el[1], p[1], 0.55) - 0.6], p], 0.65); }
    limb(g, [[x, y, len * 0.16], [el[0], el[1], len * 0.1], [tips[0][0], tips[0][1], 0.8]], bone);
    flat(g, [[el[0] - 1, el[1]], [el[0] + s * 1.5, el[1] - len * 0.17], [el[0] + 1.2, el[1] + 0.3]], "#f0e2c0");
  }
  function tail(g, pts, c, tip) {
    limb(g, pts, c); const a = pts[pts.length - 2], b = pts[pts.length - 1], d = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const P = (r, o) => [b[0] + cos(d + o) * r, b[1] + sin(d + o) * r]; poly(g, [P(6, 0), P(3.2, 2.1), P(1, 3.14), P(3.2, -2.1)], tip, 0.8);
  }
  // llama procedural (se dibuja en la capa de brillo)
  function flame(g, x, y, w, h, u, cols, seed) {
    for (let k = 0; k < 3; k++) {
      const f = [1, 0.66, 0.36][k], sw = sin(u * TAU + seed + k) * w * 0.35, H = h * f * (0.86 + 0.14 * sin(u * TAU * 2 + seed * 3 + k * 2)), W = w * f;
      g.fillStyle = cols[k]; g.beginPath(); g.moveTo(x - W / 2, y); g.quadraticCurveTo(x - W * 0.62, y - H * 0.45, x + sw, y - H); g.quadraticCurveTo(x + W * 0.62, y - H * 0.4, x + W / 2, y); g.quadraticCurveTo(x, y + W * 0.42, x - W / 2, y); g.fill();
    }
  }
  function aura(g, x, y, r, col, a) {
    const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, "rgba(" + col + "," + a + ")"); gr.addColorStop(1, "rgba(" + col + ",0)");
    g.save(); g.globalCompositeOperation = "lighter"; g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.restore();
  }
  const eye = (fx, x, y, col, rgb, rx) => fx.push(g => { aura(g, x, y, rx * 3.4, rgb, 0.65); dot(g, col, x, y, rx, rx * 0.62); dot(g, "#ffffff", x + rx * 0.2, y - rx * 0.1, rx * 0.34); });
  const embers = (fx, u, n, w, h, cols, base) => fx.push(g => { for (let i = 0; i < n; i++) { const ph = (u + i / n) % 1, x = sin(i * 91.7) * w / 2 + sin(ph * TAU + i) * 1.6, y = (base || 0) - ph * h * (0.5 + 0.5 * Math.abs(sin(i * 37.3))); g.globalAlpha = 1 - ph; g.fillStyle = cols[i % cols.length]; const r = ph < 0.5 ? 1.1 : 0.6; g.fillRect(x - r / 2, y - r / 2, r, r); } g.globalAlpha = 1; });
  const FIRE = ["#e8340c", "#ff9a14", "#fff2a0"], HELL = ["#7a1ad8", "#d04aff", "#ffe0ff"], SOUL = ["#0c8a5a", "#3ae89a", "#e0fff0"];
  // curva de ataque: carga hacia atras y descarga hacia adelante. -1 = brazo atras, 1 = golpe completo
  const swing = k => k === null ? 0 : k < 0.35 ? -(k / 0.35) : k < 0.55 ? lerp(-1, 1, (k - 0.35) / 0.2) : lerp(1, 0, (k - 0.55) / 0.45);
  function slash(fx, k, x, y, r, col, a0, a1) {
    if (k === null || k < 0.4 || k > 0.8) return; const q = (k - 0.4) / 0.4, end = lerp(a0, a1, Math.min(1, q * 2.2));
    fx.push(g => { g.save(); g.globalCompositeOperation = "lighter"; for (let i = 0; i < 3; i++) { g.strokeStyle = "rgba(" + col + "," + (0.75 - q * 0.6 - i * 0.18) + ")"; g.lineWidth = 3 - i * 0.8; g.beginPath(); g.arc(x, y, r - i * 2.6, lerp(a0, end, i * 0.18), end); g.stroke(); } g.restore(); });
  }

  // ====================== d1: diablillo ======================
  function imp(g, fx, u, walk, k) {
    const RED = ["#7a1222", "#c42a34", "#f2705a", "#2a040a"], RED_B = ["#5a0c1c", "#98202c", "#c84044", "#22040a"], BELLY = ["#b8603a", "#e8955a", "#ffd090", "#4a1810"];
    const MEM = ["#3a0824", "#6e1438", "#b03458", "#1a0410"], BONE = ["#8a7450", "#d8c08c", "#fff2cc", "#2a1a10"];
    const f = sin(u * TAU * (walk ? 2 : 1)), bob = -f * 1.1, sw = swing(k), lean = sw * 2.4;
    g.save(); g.translate(0, bob);
    wing(g, -3, -15, -1, 14, f * 0.9, MEM, RED_B);
    tail(g, [[-3, -9, 3], [-9, -5 + f, 2.2], [-13, -8 - f * 2, 1.4], [-13, -14 - f * 2, 1]], RED_B, MEM);
    limb(g, [[-2, -9, 4], [-5, -5, 2.6], [-3, -2, 1.8]], RED_B); claws(g, -3, -2, 1.1, 2.6, "#f0e2c0");
    limb(g, [[-3 + lean * 0.4, -14, 3], [-8, -12 + f, 2.2], [-9, -8 + f, 1.8]], RED_B); claws(g, -9, -8 + f, 1.9, 2.6, "#f0e2c0");
    oval(g, lean * 0.3, -12, 5.6, 6.6, RED, 0.15); oval(g, 1.8 + lean * 0.3, -10.6, 3, 4.4, BELLY, 0.1, 0.8);
    for (let i = 0; i < 3; i++) line(g, BELLY[0], [[0 + lean * 0.3, -12.6 + i * 2], [4.4 + lean * 0.3, -12.8 + i * 2]], 0.45);
    limb(g, [[2, -9, 4.2], [6, -6, 3], [4.4, -1.6, 2]], RED); claws(g, 4.6, -1.4, 0.7, 3, "#f0e2c0");
    // cabeza grande
    const hx = 1.6 + lean, hy = -22;
    horn(g, hx - 4, hy - 4, hx - 11, hy - 8, hx - 7, hy - 15, 3.6, BONE);
    poly(g, [[hx - 6, hy - 2], [hx - 14, hy - 5 - f], [hx - 6, hy + 3]], RED_B, 0.8); flat(g, [[hx - 7, hy - 1], [hx - 11.6, hy - 3.6 - f], [hx - 7, hy + 1.6]], "#e8806a");
    oval(g, hx, hy, 7.4, 6.8, RED);
    poly(g, [[hx - 1, hy + 2], [hx + 9, hy + 1.6], [hx + 6, hy + 6], [hx + 1, hy + 7.4]], RED, 0.8);
    const open = k !== null && k > 0.3 && k < 0.7 ? 2.2 : 0;
    flat(g, [[hx, hy + 2.6], [hx + 8, hy + 2.2], [hx + 5.4, hy + 4.6 + open], [hx + 2, hy + 5 + open]], "#2a0408");
    for (let i = 0; i < 4; i++) flat(g, [[hx + 0.8 + i * 1.8, hy + 2.5], [hx + 1.5 + i * 1.8, hy + 4.3], [hx + 2.2 + i * 1.8, hy + 2.4]], "#fff8e8");
    horn(g, hx + 3, hy - 5, hx + 5, hy - 12, hx + 11, hy - 13, 3.4, BONE);
    line(g, "#4a0a14", [[hx - 3.6, hy - 3.6], [hx + 1, hy - 1.8]], 1.4); line(g, "#4a0a14", [[hx + 2.6, hy - 1.8], [hx + 7, hy - 3.4]], 1.4);
    eye(fx, hx - 1.2, hy - 0.4, "#ffe83a", "255,190,30", 1.7); eye(fx, hx + 4.8, hy - 0.4, "#ffe83a", "255,190,30", 1.5);
    // brazo con la bola de fuego
    const ax = 7 + sw * 5, ay = -13 - (k !== null ? 3 : 0) + f * 0.6;
    limb(g, [[3 + lean * 0.5, -15, 3.4], [6 + sw * 2, -10, 2.6], [ax, ay, 2]], RED); claws(g, ax, ay, -0.5, 3, "#f0e2c0");
    wing(g, -1, -16, -1, 11, f, MEM, RED);
    const grow = k === null ? 1 : k < 0.5 ? 1 + k * 2.4 : Math.max(0, 2.2 - (k - 0.5) * 6);
    if (grow > 0.1) fx.push(h => { h.save(); h.translate(0, bob); aura(h, ax + 2.5, ay - 3, 8 * grow, "255,120,20", 0.6); flame(h, ax + 2.5, ay - 1.6, 4.4 * grow, 8 * grow, u, FIRE, 1); h.restore(); });
    if (k !== null && k > 0.5) fx.push(h => { const q = (k - 0.5) * 2; flame(h, ax + 4 + q * 14, ay - 1 + bob, 4 * (1 - q) + 1.4, 6 * (1 - q) + 2, u * 3, FIRE, 4); aura(h, ax + 4 + q * 14, ay - 3 + bob, 7, "255,140,30", 0.6 * (1 - q)); });
    g.restore();
  }

  // ====================== d2: sabueso infernal ======================
  function hound(g, fx, u, walk, k) {
    const HIDE = ["#1c0a12", "#431822", "#7a3036", "#0c0206"], FAR = ["#12060c", "#2a0e18", "#46202a", "#08020a"], PLATE = ["#3a2a34", "#6a525c", "#a8909a", "#14080e"], BONE = ["#8a7a62", "#d4c4a0", "#fff0cc", "#2a1a10"];
    const br = sin(u * TAU), sw = swing(k), lunge = sw * 5, by = walk ? -Math.abs(sin(u * TAU)) * 1.8 : br * 0.4;
    const leg = (hx, hy, ph, front, c) => {
      const s = walk ? sin(u * TAU + ph) : 0, up = walk ? Math.max(0, cos(u * TAU + ph)) * 4 : 0, fxp = hx + s * 6 + (front && k !== null ? sw * 5 : 0), fy = -up - (front && sw < -0.4 ? 3 : 0);
      const knee = front ? [hx + s * 2.6 + 2.2, lerp(hy, fy, 0.55)] : [hx + s * 2 - 3.6, lerp(hy, fy, 0.45)], ankle = front ? [fxp - 0.4, fy - 4] : [fxp - 2.4, fy - 4.6];
      limb(g, [[hx, hy, front ? 8 : 9], [knee[0], knee[1], 4.6], [ankle[0], ankle[1], 3.2], [fxp + 0.6, fy - 1.4, 3.6]], c);
      oval(g, fxp + 1.6, fy - 1.4, 3.4, 1.9, c, 0, 0.7); claws(g, fxp + 3.6, fy - 0.8, 0.35, 3.2, "#ffcc70");
    };
    // cola en llamas
    const tx = -24 - (walk ? 1 : 0), ty = -24 + br * 2 + by;
    tail(g, [[-14, -19 + by, 5], [-21, -18 + by + br, 3.4], [tx, ty, 2]], HIDE, PLATE);
    fx.push(h => { aura(h, tx - 1, ty - 5, 10, "255,100,10", 0.5); flame(h, tx - 0.6, ty - 3, 6, 12, u, FIRE, 2); });
    g.save(); g.translate(lunge * 0.3, 0); leg(-8, -16 + by, 3.6, false, FAR); leg(11, -17 + by, 0.5, true, FAR); g.restore();
    g.save(); g.translate(lunge * 0.55, by);
    // lomo y pecho
    vol(g, h => { h.beginPath(); h.moveTo(-17, -18); h.quadraticCurveTo(-17, -27, -6, -24); h.quadraticCurveTo(2, -29 - br * 0.5, 12, -28); h.quadraticCurveTo(21, -24, 17, -14); h.quadraticCurveTo(10, -7, 2, -12); h.quadraticCurveTo(-6, -15, -12, -11); h.quadraticCurveTo(-18, -12, -17, -18); h.closePath(); }, HIDE, 2.2);
    oval(g, 10, -19, 7.4, 8, HIDE, -0.3, 1.8); oval(g, -11, -17, 6, 6.6, HIDE, 0.2, 1.6);
    for (let i = 0; i < 3; i++) line(g, "#0c0206", [[-3 + i * 3.4, -21], [-4.6 + i * 3.4, -17], [-3.4 + i * 3.4, -14]], 0.7);
    g.restore();
    // espinas y crin de fuego
    const spine = [[-12, -23], [-6, -24.4], [0, -26.6], [6, -28.4], [12, -28]];
    fx.push(h => spine.forEach((p, i) => flame(h, p[0] + lunge * 0.55, p[1] + by - 0.5, 5 + i * 0.5, 7 + i * 1.8 + (walk ? 2 : 0), u + i * 0.17, FIRE, i * 2.1)));
    g.save(); g.translate(lunge * 0.55, by);
    spine.forEach((p, i) => poly(g, [[p[0] - 3, p[1] + 2.4], [p[0] - 3.6 - i * 0.2, p[1] - 3.4 - i * 0.5], [p[0] + 2.4, p[1] + 1.6]], BONE, 0.7));
    g.restore();
    g.save(); g.translate(lunge * 0.55, 0); leg(-12, -15 + by, 0.2, false, HIDE); leg(9, -16 + by, 3.9, true, HIDE); g.restore();
    g.save(); g.translate(lunge * 0.55, by); poly(g, [[5, -26], [13, -28], [17, -22], [13, -18], [7, -20]], PLATE, 1); dot(g, BONE[1], 10, -23, 1.1); dot(g, BONE[1], 14, -24, 0.9); g.restore();
    // cabeza
    const open = k !== null ? (k < 0.35 ? k / 0.35 * 5 : k < 0.6 ? 6 : Math.max(0, 6 - (k - 0.6) * 16)) : 1.4 + br * 0.8;
    const hx = 20 + lunge + (walk ? br * 0.6 : 0), hy = -27 + by + (k !== null ? sw * 2 : br * 0.5);
    limb(g, [[11 + lunge * 0.55, -22 + by, 11], [hx - 1, hy + 2, 8.4]], HIDE);
    horn(g, hx - 3, hy - 4, hx - 8, hy - 15, hx - 17, hy - 9, 4, BONE);
    poly(g, [[hx - 1, hy + 4], [hx + 10, hy + 4 + open], [hx + 8, hy + 7 + open], [hx - 1, hy + 7]], FAR, 0.9);
    flat(g, [[hx, hy + 3], [hx + 11, hy + 2.6], [hx + 9.6, hy + 4.4 + open], [hx, hy + 5]], "#8a1206");
    for (let i = 0; i < 3; i++) flat(g, [[hx + 3 + i * 2.4, hy + 4.6 + open * (0.45 + i * 0.22)], [hx + 3.8 + i * 2.4, hy + 2.4 + open * (0.45 + i * 0.22)], [hx + 4.6 + i * 2.4, hy + 5 + open * (0.45 + i * 0.22)]], "#fff0d0");
    poly(g, [[hx - 6, hy - 3], [hx + 1, hy - 5.4], [hx + 6, hy - 2], [hx + 13, hy - 1], [hx + 12.4, hy + 3], [hx + 3, hy + 3.4], [hx - 3, hy + 6]], HIDE, 1.4);
    for (let i = 0; i < 4; i++) flat(g, [[hx + 3 + i * 2.4, hy + 2.8], [hx + 3.9 + i * 2.4, hy + 5.4 + (i === 3 ? 1 : 0)], [hx + 4.8 + i * 2.4, hy + 2.8]], "#fff8e8");
    dot(g, "#0c0206", hx + 11.6, hy, 1);
    poly(g, [[hx - 3, hy - 3], [hx + 2, hy - 4.4], [hx + 7, hy - 0.8], [hx + 1, hy - 1.2]], PLATE, 0.7);
    poly(g, [[hx - 5, hy - 2], [hx - 9, hy - 11], [hx - 1, hy - 4.6]], HIDE, 0.8);
    horn(g, hx, hy - 4, hx - 1, hy - 14, hx - 10, hy - 14, 3.4, BONE);
    eye(fx, hx + 2.4, hy + 0.2, "#ffd01a", "255,130,0", 1.8);
    // grietas de lava
    const glow = 0.65 + 0.35 * br;
    fx.push(h => { h.save(); h.translate(lunge * 0.55, by); h.globalAlpha = glow; for (const c of [[[6, -17], [9, -15], [8, -12]], [[9, -15], [13, -17], [15, -16]], [[-12, -18], [-9, -16], [-10, -13]], [[-1, -18], [1, -15], [0, -13]]]) { line(h, "#ff4a0a", c, 1.2); line(h, "#ffd84a", c, 0.5); } aura(h, 11, -15, 7, "255,90,10", 0.45); h.restore(); });
    if (open > 2) fx.push(h => { aura(h, hx + 12, hy + 5, 11, "255,130,20", 0.65); if (k !== null && k > 0.35 && k < 0.8) { const q = (k - 0.35) / 0.45; for (let i = 0; i < 3; i++) { h.save(); h.translate(hx + 11 + q * (6 + i * 5), hy + 5 + (i - 1) * q * 3); h.rotate(Math.PI / 2); flame(h, 0, 0, 5 - i, 9 - i * 1.6, u * 3 + i, FIRE, i); h.restore(); } } });
    embers(fx, u, 8, 34, 22, ["#ff9a14", "#ffe27a"], -18);
  }

  // ====================== d3 / d4: guardianes ======================
  function guardian(g, fx, u, walk, k, major) {
    const SKIN = major ? ["#26123c", "#4c2a72", "#8456b0", "#10041c"] : ["#521230", "#8c2848", "#c45468", "#1e040e"];
    const FAR = major ? ["#180a28", "#30184c", "#503076", "#0c0214"] : ["#360a1e", "#5c1830", "#863048", "#160208"];
    const IRON = major ? ["#181824", "#36364c", "#6e6e90", "#06060c"] : ["#26222e", "#524a5e", "#948aa0", "#0c0810"];
    const TRIM = ["#8a5a14", "#d89c2c", "#ffe48a", "#2a1604"], BONE = ["#7a6a52", "#c8b48c", "#f8e8c0", "#221408"];
    const CLOTH = major ? ["#0e2c2a", "#1c5048", "#38806c", "#041210"] : ["#3a0e46", "#64207a", "#9444a8", "#160420"];
    const MEM = major ? ["#12082a", "#2a1450", "#5a2e90", "#06020e"] : ["#280a2e", "#4c1650", "#843078", "#10040e"];
    const magic = major ? SOUL : HELL, rgb = major ? "60,255,160" : "210,80,255", glowC = major ? "#7affc0" : "#ff7aff";
    const br = sin(u * TAU), sw = swing(k), lean = sw * 4, by = walk ? -Math.abs(cos(u * TAU)) * 1.6 + 0.8 : br * 0.6;
    const flap = br * (walk ? 0.5 : 0.28) + (k !== null ? -sw * 0.4 : 0);
    wing(g, -8 + lean * 0.3, -33 + by, -1, major ? 27 : 20, flap + (major ? 0.25 : -0.2), MEM, IRON);
    wing(g, 7 + lean * 0.3, -34 + by, 1, major ? 23 : 16, flap * 0.8 + (major ? 0.15 : -0.35), MEM, IRON);
    tail(g, [[-6, -15 + by, 5], [-16, -8, 3.6], [-22, -9 - br, 2.2], [-25, -16 - br * 2, 1.2]], FAR, BONE);
    const leg = (hx, s, c, ph) => {
      const st = walk ? sin(u * TAU + ph) : 0, up = walk ? Math.max(0, cos(u * TAU + ph)) * 3.4 : 0, x = hx + st * 5 + s * 3, y = -up;
      limb(g, [[hx, -18 + by, 10], [hx + s * 2 + 3.4 + st * 2.5, -11 + y * 0.5, 7], [x - 2.4, -6 + y, 4.6], [x, -2.4 + y, 4.6]], c);
      poly(g, [[x - 4, y - 3.4], [x + 3, y - 4], [x + 5.4, y], [x - 4.4, y]], IRON, 0.9);
      poly(g, [[hx + s * 2 + 0.6 + st * 2.5, -14 + y * 0.5], [hx + s * 2 + 7 + st * 2.5, -12.4 + y * 0.5], [hx + s * 2 + 4.4 + st * 2.5, -7.6 + y * 0.5], [hx + s * 2 + 1 + st * 2.5, -9 + y * 0.5]], IRON, 0.8);
    };
    leg(-3, -1, FAR, Math.PI); leg(5, 1, SKIN, 0);
    // brazo de atras
    const bx = -17 - sw * 2, bfy = -14 + by - br;
    limb(g, [[-11 + lean * 0.6, -33 + by, 9], [-17, -25 + by, 7], [bx, bfy, 6]], FAR); oval(g, bx, bfy, 4, 3.8, FAR, 0, 0.9); claws(g, bx, bfy + 2, 1.75, 4, "#f0e2c0");
    limb(g, [[-17, -23 + by, 8], [bx, bfy - 4, 7]], IRON);
    g.save(); g.translate(lean * 0.45, by);
    // torso
    poly(g, [[-13, -35], [-5, -39], [8, -39], [15, -34], [12, -26], [7, -17], [-5, -17], [-10, -26]], SKIN, 2.4);
    poly(g, [[-9, -34], [0, -33], [0, -28], [-7, -28]], SKIN, 1.2); poly(g, [[2, -33], [11, -34], [9, -28], [2, -28]], SKIN, 1.2);
    for (let i = 0; i < 3; i++) { line(g, SKIN[0], [[-4, -25.4 + i * 3], [0.6, -24.6 + i * 3], [5.4, -25.4 + i * 3]], 0.7); } line(g, SKIN[0], [[0.8, -27], [0.8, -18]], 0.7);
    // correas, cinturon y faldon
    line(g, IRON[0], [[-11, -34], [8, -19]], 2.8); line(g, IRON[1], [[-11, -34], [8, -19]], 1.6);
    poly(g, [[-5, -17], [8, -18], [10, -8 + br], [6, -10], [3, -4 + br * 0.6], [-1, -10], [-5, -7 - br * 0.6]], CLOTH, 1.4);
    line(g, TRIM[1], [[2.4, -15], [2.8, -8]], 0.8);
    poly(g, [[-7, -19.6], [9, -20.4], [9.4, -15.8], [-6.4, -15]], IRON, 1);
    oval(g, 2, -17.6, 3.4, 3.2, BONE, 0, 0.8); dot(g, "#12060e", 0.7, -18, 0.85); dot(g, "#12060e", 3.4, -18.1, 0.85); line(g, "#12060e", [[0.8, -15.8], [3.4, -15.9]], 0.5);
    if (major) {                                                   // peto de placas
      poly(g, [[-11, -36], [0, -33], [12, -36], [9, -25], [1, -22], [-8, -26]], IRON, 1.8);
      line(g, TRIM[1], [[-11, -36], [0, -33], [12, -36]], 0.9); line(g, TRIM[1], [[-8, -26], [1, -22], [9, -25]], 0.9);
      for (const [x, y] of [[-9, -33], [10, -33], [-6.6, -27], [7.6, -26.6]]) dot(g, TRIM[2], x, y, 0.6);
    }
    g.restore();
    // cabeza
    const hx = 3 + lean * 0.9, hy = -43 + by + (br * 0.3) + Math.max(0, sw) * 1.6;
    limb(g, [[1 + lean * 0.45, -36 + by, 9], [hx, hy + 2, 7.4]], SKIN);
    horn(g, hx - 4, hy - 3, hx - 15, hy - 3, hx - 14, hy - (major ? 17 : 13), major ? 5.4 : 4.6, BONE);
    if (major) horn(g, hx - 2, hy - 6, hx - 7, hy - 13, hx - 3, hy - 19, 3.4, BONE);
    oval(g, hx, hy, 6.6, 6.6, SKIN);
    poly(g, [[hx - 3, hy + 1], [hx + 8.4, hy + 0.6], [hx + 7.6, hy + 5], [hx + 3, hy + 8], [hx - 2, hy + 5.4]], SKIN, 1.1);
    flat(g, [[hx, hy + 2.6], [hx + 7, hy + 2.4], [hx + 6, hy + 4.6], [hx + 1, hy + 5]], "#1a0208");
    for (const [x, d] of [[0.6, 0], [5.2, 0]]) flat(g, [[hx + x, hy + 4.8 + d], [hx + x + 0.9, hy + 1.6], [hx + x + 1.8, hy + 4.8]], "#fff4dc");
    if (major) {                                                   // yelmo cerrado
      poly(g, [[hx - 7, hy + 2], [hx - 6.4, hy - 5.4], [hx, hy - 8.6], [hx + 7, hy - 5.6], [hx + 8.6, hy + 0.8], [hx + 4.6, hy - 0.4], [hx + 2.6, hy + 2.6], [hx + 0.6, hy - 0.4], [hx - 3.4, hy + 3.6]], IRON, 1.3);
      line(g, TRIM[1], [[hx - 6, hy - 4], [hx, hy - 7], [hx + 7, hy - 4.4]], 0.8); line(g, TRIM[1], [[hx + 2, hy - 8], [hx + 2.6, hy - 1]], 0.8);
    } else line(g, "#2a040e", [[hx - 3.4, hy - 3.4], [hx + 1.6, hy - 1.4], [hx + 3, hy - 1.4], [hx + 7, hy - 3.2]], 1.6);
    horn(g, hx + 3, hy - 5, hx + 12, hy - 8, hx + (major ? 12 : 10), hy - (major ? 18 : 14), major ? 4.6 : 4, BONE);
    eye(fx, hx - 0.2, hy + 0.2, major ? "#8affc8" : "#ffd22a", major ? "40,255,150" : "255,150,0", 1.6); eye(fx, hx + 5, hy + 0.1, major ? "#8affc8" : "#ffd22a", major ? "40,255,150" : "255,150,0", 1.4);
    // arma: alabarda (guardian) o hacha doble (mayor). Se alza atras y cae adelante
    const hand = [21 + sw * 3 + (sw < 0 ? sw * 7 : 0), -22 + by + (sw < 0 ? sw * 13 : sw * 6)];
    const a = k === null ? -1.08 + br * 0.03 : sw < 0 ? lerp(-1.08, -2.35, -sw) : lerp(-1.08, 0.35, sw);
    const at = (d, o) => [hand[0] + cos(a) * d + cos(a + 1.5708) * (o || 0), hand[1] + sin(a) * d + sin(a + 1.5708) * (o || 0)];
    line(g, "#140806", [at(-13), at(27)], 3.2); line(g, "#6a4224", [at(-13), at(27)], 1.8); line(g, "#b0784a", [at(-12, -0.5), at(26, -0.5)], 0.6);
    for (const d of [-9, -6, 8, 11]) line(g, TRIM[1], [at(d, -1.4), at(d, 1.4)], 1.1);
    poly(g, [at(-13, -2), at(-17.6), at(-13, 2)], IRON, 0.8);
    const blade = s => poly(g, [at(18, s * 1), at(15, s * 8), at(18, s * 11.4), at(24, s * 12), at(30, s * 9), at(25.4, s * 7), at(26, s * 1)], IRON, 1.4);
    blade(1); if (major) blade(-1); else poly(g, [at(20, -1), at(21, -6.6), at(24.4, -1)], IRON, 0.8);
    poly(g, [at(26, -2), at(35), at(26, 2)], IRON, 0.9); oval(g, at(22)[0], at(22)[1], 2.6, 2.6, TRIM, 0, 0.7);
    fx.push(h => {
      for (const s of major ? [1, -1] : [1]) { line(h, "rgba(" + rgb + ",.9)", [at(16.4, s * 9), at(19.4, s * 11), at(24, s * 11.4), at(29, s * 9)], 0.8); aura(h, at(23, s * 8)[0], at(23, s * 8)[1], 8, rgb, 0.22 + 0.12 * br); }
      dot(h, glowC, at(22)[0], at(22)[1], 1.2);
      if (major) for (let i = 0; i < 3; i++) { const p = at(19 + i * 4, 11.4 - Math.abs(i - 1)); flame(h, p[0], p[1], 3.4, 7, u + i * 0.3, magic, i * 3); }
    });
    // brazo delantero
    const sh = [11 + lean * 0.6, -34 + by];
    limb(g, [[sh[0], sh[1], 10], [lerp(sh[0], hand[0], 0.45) + 3.6, lerp(sh[1], hand[1], 0.5) + 3, 7.4], [hand[0], hand[1], 6]], SKIN);
    limb(g, [[lerp(sh[0], hand[0], 0.55) + 2.8, lerp(sh[1], hand[1], 0.6) + 2.4, 8], [lerp(sh[0], hand[0], 0.9) + 0.4, lerp(sh[1], hand[1], 0.9) + 0.2, 7]], IRON);
    oval(g, hand[0], hand[1], 4, 3.8, SKIN, 0, 0.9);
    for (let i = -1; i <= 1; i++) line(g, SKIN[0], [[hand[0] - 2, hand[1] + i * 1.6], [hand[0] + 2.4, hand[1] + i * 1.6]], 0.5);
    // hombreras
    const pad = (x, y, s) => {
      horn(g, x + s * 3, y - 3, x + s * 8, y - 6, x + s * 8, y - (major ? 14 : 11), 3.6, BONE);
      if (major) horn(g, x + s * 5, y, x + s * 12, y - 1, x + s * 13, y - 7, 3, BONE);
      oval(g, x, y, 7.6, 5.8, IRON, s * 0.35, 1.5); line(g, TRIM[1], [[x - 6, y + 2], [x, y + 4], [x + 6, y + 2]], 1); dot(g, TRIM[2], x, y - 1, 1);
    };
    pad(-11 + lean * 0.6, -35 + by, -1); pad(12 + lean * 0.6, -35 + by, 1);
    // runa del pecho
    const rx = 1 + lean * 0.45, ry = -29 + by, pulse = 0.6 + 0.4 * br;
    fx.push(h => { aura(h, rx, ry, 9, rgb, 0.4 * pulse); line(h, glowC, [[rx, ry - 3.4], [rx + 2.6, ry], [rx, ry + 3.4], [rx - 2.6, ry], [rx, ry - 3.4]], 0.8); dot(h, "#ffffff", rx, ry, 0.9); });
    slash(fx, k, 8, -26, 30, rgb, -1.9, 1);
    if (major) { embers(fx, u, 10, 40, 42, [magic[1], magic[2]], -2); fx.push(h => { for (const s of [-1, 1]) { const x = 1 + s * 13; for (let i = 0; i < 4; i++) { h.strokeStyle = "#8a8aa4"; h.lineWidth = 0.7; h.beginPath(); h.ellipse(x + s * sin(u * TAU + i * 0.5) * i * 0.35, -28 + by + i * 2.6, 0.9, 1.5, 0, 0, TAU); h.stroke(); } } }); }
  }

  // ====================== dl: señor demonio ======================
  function lord(g, fx, u, walk, k) {
    const SKIN = ["#480a0c", "#8c1a14", "#cc4428", "#1a0202"], FAR = ["#2c0608", "#58100e", "#842818", "#100102"];
    const IRON = ["#140c14", "#2e2030", "#665064", "#050205"], TRIM = ["#8a4a0c", "#e0941c", "#ffe07a", "#2a1202"], BONE = ["#2c1c18", "#5c4034", "#a88468", "#0e0604"], TIP = ["#8a7a5a", "#d8c490", "#fff2c8", "#2a1a0a"];
    const MEM = ["#22040a", "#561012", "#9a2a1a", "#0e0104"];
    const br = sin(u * TAU), sw = swing(k), lean = sw * 5, by = walk ? -Math.abs(cos(u * TAU)) * 2 + 1 : br * 0.8;
    const flap = br * (walk ? 0.45 : 0.3) + (k !== null ? -sw * 0.45 : 0);
    // alas enormes con venas de fuego
    for (const [x, s, len, f] of [[-10, -1, 39, flap + 0.28], [9, 1, 32, flap * 0.85 + 0.2]]) {
      wing(g, x + lean * 0.3, -46 + by, s, len, f, MEM, BONE);
      const x0 = x + lean * 0.3, y0 = -46 + by, el = [x0 + s * len * 0.42, y0 - len * (0.42 + f * 0.22)];
      fx.push(h => { h.globalAlpha = 0.45 + 0.25 * br; for (const [tx, ty] of [[0.86, -0.36 - f * 0.4], [0.82, 0.08 - f * 0.3], [0.56, 0.3 - f * 0.12]]) { const p = [x0 + s * len * tx, y0 + len * ty]; line(h, "#ff6a14", [el, [lerp(el[0], p[0], 0.4) - s * 2, lerp(el[1], p[1], 0.4) + 1.6], [lerp(el[0], p[0], 0.75), lerp(el[1], p[1], 0.75) + 1]], 0.7); } h.globalAlpha = 1; });
    }
    tail(g, [[-8, -22 + by, 7], [-22, -9, 5], [-31, -10 - br, 3], [-34, -20 - br * 2.4, 1.6]], FAR, TIP);
    const leg = (hx, s, c, ph) => {
      const st = walk ? sin(u * TAU + ph) : 0, up = walk ? Math.max(0, cos(u * TAU + ph)) * 4.4 : 0, x = hx + st * 6 + s * 4, y = -up;
      limb(g, [[hx, -26 + by, 13], [hx + s * 2 + 5 + st * 3, -16 + y * 0.5, 9], [x - 3.4, -8 + y, 5.4], [x, -3 + y, 5.6]], c);
      poly(g, [[x - 5, y - 4.4], [x + 3.6, y - 5.4], [x + 7, y], [x + 2, y - 1], [x - 5.6, y]], IRON, 1.1);
      const kx = hx + s * 2 + 5 + st * 3, ky = -16 + y * 0.5; poly(g, [[kx - 5, ky - 4], [kx + 3, ky - 3], [kx + 2, ky + 5], [kx - 3.4, ky + 3]], IRON, 1); horn(g, kx + 1, ky - 1, kx + 6, ky - 2, kx + 7, ky - 8, 2.6, TIP);
    };
    leg(-5, -1, FAR, Math.PI); leg(6, 1, SKIN, 0);
    fx.push(h => { for (const [x, s] of [[-9, 0], [10, 3]]) flame(h, x + (walk ? sin(u * TAU + s) * 6 : 0), -0.4, 8, 7, u + s * 0.2, FIRE, s); });
    // brazo izquierdo con garra y orbe
    const bx = -23 - sw * 3, bfy = -24 + by - br * 1.6;
    limb(g, [[-15 + lean * 0.6, -48 + by, 12], [-23, -37 + by, 9], [bx, bfy, 7.4]], FAR); limb(g, [[-23, -35 + by, 10], [bx, bfy - 5, 9]], IRON); line(g, TRIM[1], [[-26.4, -33 + by], [-19.6, -34 + by]], 1);
    oval(g, bx, bfy, 4.8, 4.4, FAR, 0, 1); claws(g, bx, bfy + 2, 1.9, 5.4, "#ffd890");
    fx.push(h => { const x = bx - 2, y = bfy + 9; aura(h, x, y, 11 + br * 2, "255,90,20", 0.6); flame(h, x, y + 2, 6, 11, u, FIRE, 7); dot(h, "#fff2a0", x, y + 0.6, 1.8); });
    g.save(); g.translate(lean * 0.45, by);
    // torso
    poly(g, [[-18, -50], [-8, -56], [10, -56], [20, -49], [15, -38], [9, -25], [-7, -25], [-13, -38]], SKIN, 3.2);
    poly(g, [[-13, -49], [0, -47], [0, -40], [-10, -40]], SKIN, 1.6); poly(g, [[2, -47], [15, -49], [12, -40], [2, -40]], SKIN, 1.6);
    for (let i = 0; i < 3; i++) line(g, SKIN[0], [[-6, -36.6 + i * 3.8], [0.8, -35.4 + i * 3.8], [7.8, -36.6 + i * 3.8]], 0.9); line(g, SKIN[0], [[1, -39], [1, -26]], 0.9);
    // faldon, cinturon y placas de cadera
    poly(g, [[-8, -25], [10, -26], [14, -10 + br], [8, -13], [4, -5 + br], [0, -13], [-5, -8 - br], [-10, -12]], IRON, 1.8);
    flat(g, [[-3, -23], [6, -23], [5, -14], [2, -9 + br], [-2, -14]], "#6a0c10"); line(g, TRIM[1], [[-3, -23], [-2, -14], [2, -9 + br], [5, -14], [6, -23]], 0.9);
    poly(g, [[-11, -29], [13, -30], [13, -23], [-9, -22]], IRON, 1.4); line(g, TRIM[1], [[-11, -28], [13, -29]], 0.9);
    oval(g, 1.6, -25.6, 4.6, 4.2, TIP, 0, 1); dot(g, "#1a0402", -0.2, -26.2, 1.1); dot(g, "#1a0402", 3.8, -26.4, 1.1); line(g, "#1a0402", [[-0.2, -23.2], [3.6, -23.4]], 0.7);
    g.restore();
    // cabeza coronada de cuernos
    const hx = 4 + lean * 0.9, hy = -61 + by + br * 0.4 + Math.max(0, sw) * 2;
    limb(g, [[1 + lean * 0.45, -52 + by, 13], [hx, hy + 2, 10]], SKIN);
    horn(g, hx - 5, hy - 3, hx - 22, hy + 1, hx - 20, hy - 18, 6.6, BONE); horn(g, hx - 3, hy - 6, hx - 10, hy - 15, hx - 5, hy - 22, 4.2, BONE);
    oval(g, hx, hy, 8, 7.8, SKIN);
    const open = k !== null && k > 0.3 && k < 0.7 ? 2.6 : 0;
    poly(g, [[hx - 4, hy + 1], [hx + 10, hy + 0.4], [hx + 9, hy + 6 + open], [hx + 4, hy + 11 + open], [hx - 3, hy + 6]], SKIN, 1.4);
    flat(g, [[hx - 0.6, hy + 3], [hx + 8.4, hy + 2.8], [hx + 7.4, hy + 5.6 + open], [hx + 1, hy + 6 + open]], "#240204");
    for (const x of [0, 2.4, 5, 6.8]) flat(g, [[hx + x, hy + 2.9], [hx + x + 0.8, hy + 5], [hx + x + 1.6, hy + 2.8]], "#fff2d8");
    for (const x of [0.4, 6]) flat(g, [[hx + x, hy + 6 + open], [hx + x + 1.1, hy + 2.4 + open * 0.6], [hx + x + 2, hy + 6 + open]], "#fff2d8");
    for (let i = 0; i < 3; i++) horn(g, hx + i * 2.4 - 0.4, hy + 8 + open, hx + i * 2.4 - 1, hy + 12 + open, hx + i * 2.4 - 3, hy + 13 + open, 2, BONE);
    poly(g, [[hx - 7, hy - 3.4], [hx - 3, hy - 7], [hx, hy - 3.6], [hx + 2.6, hy - 9], [hx + 5, hy - 3.8], [hx + 9, hy - 6.4], [hx + 8.6, hy - 1], [hx + 3, hy - 0.4], [hx - 6, hy - 0.8]], IRON, 0.9);
    line(g, TRIM[1], [[hx - 6, hy - 1.4], [hx + 3, hy - 1.2], [hx + 8.4, hy - 1.8]], 0.9);
    horn(g, hx + 5, hy - 6, hx + 17, hy - 9, hx + 15, hy - 23, 5.6, BONE);
    eye(fx, hx - 0.4, hy + 1, "#fff04a", "255,170,0", 2); eye(fx, hx + 5.8, hy + 0.9, "#fff04a", "255,170,0", 1.7);
    fx.push(h => { aura(h, hx + 2.8, hy - 6, 6, "255,120,20", 0.5); dot(h, "#ffc83a", hx + 2.8, hy - 5.4, 1.3, 2); });
    // espada en llamas
    const hand = [30 + sw * 2 + (sw < 0 ? sw * 11 : 0), -32 + by + (sw < 0 ? sw * 18 : sw * 9)];
    const a = k === null ? -1.02 + br * 0.04 : sw < 0 ? lerp(-1.02, -2.4, -sw) : lerp(-1.02, 0.55, sw);
    const at = (d, o) => [hand[0] + cos(a) * d + cos(a + 1.5708) * (o || 0), hand[1] + sin(a) * d + sin(a + 1.5708) * (o || 0)];
    line(g, "#140604", [at(-8), at(5)], 3.6); line(g, "#5a2a1a", [at(-8), at(5)], 2); oval(g, at(-9)[0], at(-9)[1], 2.6, 2.6, TRIM, 0, 0.7);
    poly(g, [at(6, -3.6), at(18, -2.6), at(23, -4.6), at(27, -2.8), at(36, -3.2), at(44), at(36, 3.2), at(27, 2.8), at(23, 4.6), at(18, 2.6), at(6, 3.6)], IRON, 1.6);
    poly(g, [at(4, -9), at(7.4, -3), at(8.4), at(7.4, 3), at(4, 9), at(4.6, 2.4), at(2.6), at(4.6, -2.4)], TRIM, 0.9);
    fx.push(h => {
      line(h, "#ff5a10", [at(9), at(40)], 2.2); line(h, "#ffe27a", [at(9), at(38)], 0.8); aura(h, at(24)[0], at(24)[1], 15, "255,100,10", 0.35);
      for (let i = 0; i < 8; i++) { const p = at(10 + i * 4.3, i % 2 ? 2.4 : -2.4); flame(h, p[0], p[1], 4.4, 8.4 - i * 0.35, u + i * 0.21, FIRE, i * 2.3); }
    });
    // brazo de la espada
    const sh = [16 + lean * 0.6, -49 + by];
    limb(g, [[sh[0], sh[1], 13], [lerp(sh[0], hand[0], 0.45) + 4.6, lerp(sh[1], hand[1], 0.5) + 4, 9.4], [hand[0], hand[1], 7.6]], SKIN);
    limb(g, [[lerp(sh[0], hand[0], 0.55) + 3.4, lerp(sh[1], hand[1], 0.6) + 3, 10.4], [lerp(sh[0], hand[0], 0.9) + 0.4, lerp(sh[1], hand[1], 0.9), 9]], IRON);
    oval(g, hand[0], hand[1], 5, 4.6, SKIN, 0, 1);
    for (let i = -1; i <= 1; i++) line(g, SKIN[0], [[hand[0] - 2.4, hand[1] + i * 2], [hand[0] + 3, hand[1] + i * 2]], 0.7);
    // hombreras de calavera
    const pad = (x, y, s) => {
      horn(g, x + s * 4, y - 4, x + s * 13, y - 6, x + s * 13, y - 18, 5, TIP); horn(g, x + s * 7, y + 1, x + s * 17, y, x + s * 19, y - 8, 3.6, TIP);
      oval(g, x, y, 10, 7.4, IRON, s * 0.35, 2); line(g, TRIM[1], [[x - 8, y + 3], [x, y + 6], [x + 8, y + 3]], 1.2);
      oval(g, x + s * 0.8, y - 0.8, 3.8, 3.6, TIP, 0, 0.9); dot(g, "#ff7a14", x + s * 0.8 - 1.5, y - 1.2, 0.9); dot(g, "#ff7a14", x + s * 0.8 + 1.5, y - 1.2, 0.9); line(g, "#1a0402", [[x + s * 0.8 - 1.8, y + 1.6], [x + s * 0.8 + 1.8, y + 1.6]], 0.6);
    };
    pad(-16 + lean * 0.6, -50 + by, -1); pad(17 + lean * 0.6, -50 + by, 1);
    // corazon de lava
    const cx = 1 + lean * 0.45, cy = -43 + by, pulse = 0.65 + 0.35 * br;
    fx.push(h => {
      aura(h, cx, cy, 15, "255,100,10", 0.55 * pulse); h.globalAlpha = 0.6 + 0.4 * pulse;
      for (const c of [[[0, 0], [-5, -3], [-8, -2], [-12, -5]], [[0, 0], [5, -4], [9, -3], [13, -6]], [[0, 0], [-2, 5], [-5, 8], [-4, 12]], [[0, 0], [3, 5], [2, 10], [5, 15]]]) { const p = c.map(([x, y]) => [cx + x, cy + y]); line(h, "#ff5a0a", p, 1.5); line(h, "#ffd84a", p, 0.6); }
      h.globalAlpha = 1; flat(h, [[cx, cy - 5], [cx + 3.6, cy], [cx, cy + 5], [cx - 3.6, cy]], "#ffb01a"); flat(h, [[cx, cy - 2.8], [cx + 1.8, cy], [cx, cy + 2.8], [cx - 1.8, cy]], "#fff6c0");
    });
    slash(fx, k, 12, -36, 44, "255,140,30", -2, 1.1);
    embers(fx, u, 18, 66, 62, ["#ff5a10", "#ff9a14", "#ffe27a"], 0);
  }

  // ====================== t1..t4: aves de tormenta ======================
  const SPARK = ["#2a4ad8", "#fff27a", "#ffffff"];
  function zig(g, a, b, seed, w) {                          // chispa entre dos puntos
    const pts = [a]; for (let i = 1; i < 4; i++) { const u = i / 4; pts.push([lerp(a[0], b[0], u) + sin(seed * 7 + i * 13) * 2.2, lerp(a[1], b[1], u) + cos(seed * 5 + i * 11) * 2.2]); } pts.push(b);
    line(g, "rgba(90,134,255,.6)", pts, w * 2.6); line(g, "#fff27a", pts, w); line(g, "#ffffff", pts, w * 0.4);
  }
  function bird(g, fx, u, walk, k, tier) {
    const BODY = ["#142a6a", "#2c56b8", "#6aa0f0", "#060e2a"], BELLY = ["#7a92c8", "#c4d8ff", "#ffffff", "#243060"], FAR = ["#0c1a48", "#1c3880", "#3a64b0", "#040a20"];
    const MEM = ["#101e58", "#2644a0", "#5a8ae0", "#040a20"], GOLD = ["#8a6408", "#f0c020", "#fff6a0", "#3a2602"], TIP = ["#a88a10", "#ffe23a", "#fffbd0", "#3a2c02"];
    const f = sin(u * TAU * (walk ? 2 : 1)), sw = swing(k), size = [0, 0.72, 0.86, 1, 1.18][tier], y = -22 - f * 1.4;
    g.save(); g.scale(size, size);
    // ala de plumas: hombro, lado y aleteo
    const feathers = (x0, y0, s, len, flap, c, far) => {
      const el = [x0 + s * len * 0.45, y0 - len * (0.3 + flap * 0.32)], tip = [x0 + s * len, y0 - len * (0.22 + flap * 0.7)];
      for (let i = 0; i < 7; i++) {
        const q = i / 6, bx = q < 0.5 ? lerp(tip[0], el[0], q * 2) : lerp(el[0], x0, q * 2 - 1), by = q < 0.5 ? lerp(tip[1], el[1], q * 2) : lerp(el[1], y0, q * 2 - 1);
        const L = len * (0.52 - q * 0.2), ex = bx + s * L * (0.45 - q * 0.55), ey = by + L * (0.85 + q * 0.1) - flap * L * 0.25;
        limb(g, [[bx, by, 2.6], [(bx + ex) / 2 + s * 1.2, (by + ey) / 2, len * 0.16], [ex, ey, 0.8]], far ? FAR : i < 2 && tier > 1 ? MEM : c);
        if (tier >= 3 && i % 2 === 0 && !far) flat(g, [[ex - 1.2, ey - 2.6], [ex + 1.2, ey - 2.6], [ex, ey + 1]], "#ffe23a");
      }
      limb(g, [[x0, y0, len * 0.2], [el[0], el[1], len * 0.13], [tip[0], tip[1], 1.4]], far ? FAR : BODY);
      return tip;
    };
    const flap = k !== null ? -sw * 0.9 : f * 0.75, span = [0, 13, 17, 21, 25][tier];
    const t1 = feathers(-3, y - 3, -1, span * 0.9, flap + 0.12, FAR, true);
    // cola
    for (let i = -1; i <= 1; i++) limb(g, [[-6, y + 3, 3.4], [-12 - tier, y + 7 + i * 3 + f, 3], [-17 - tier * 2, y + 9 + i * 5 + f * 1.6, 0.8]], i ? FAR : BODY);
    if (tier >= 2) for (const i of [-1, 1]) flat(g, [[-15 - tier * 2, y + 8 + i * 4], [-20 - tier * 2, y + 10 + i * 6 + f], [-14 - tier * 2, y + 10 + i * 4]], "#ffe23a");
    // patas
    for (const x of [-2, 3]) { limb(g, [[x, y + 7, 2.6], [x + 1, y + 11 - sw * 2, 1.8]], GOLD); claws(g, x + 1, y + 11 - sw * 2, 1.3 - sw * 0.6, 3.4, "#fff2c0"); }
    // cuerpo y pecho
    oval(g, 0, y + 1, 8.4, 7, BODY, -0.35, 2); oval(g, 2.4, y + 2.6, 4.6, 5, BELLY, -0.3, 1.2);
    for (let i = 0; i < 3; i++) line(g, BELLY[0], [[0, y + 1 + i * 2.4], [2.6, y + 2.2 + i * 2.4], [5.4, y + 0.6 + i * 2.4]], 0.5);
    // cuello y cabeza
    const hx = 8 + sw * 3, hy = y - 7 + sw * 2;
    limb(g, [[2, y - 2, 8], [hx - 1, hy + 1, 6]], BODY);
    for (let i = 0; i < tier + 1; i++) horn(g, hx - 2 - i, hy - 3 + i * 0.8, hx - 6 - i * 2, hy - 8 - (tier - i), hx - 9 - i * 2.4, hy - 7 - (tier - i) * 1.8 + i * 2, 3, i % 2 ? BODY : TIP);
    oval(g, hx, hy, 5, 4.6, BODY); oval(g, hx + 1.4, hy + 1.6, 3, 2.4, BELLY, 0, 0.8);
    const open = k !== null && k > 0.3 && k < 0.7 ? 2 : 0;
    poly(g, [[hx + 3, hy - 1.8], [hx + 8, hy - 0.8], [hx + 10.4, hy + 2.6], [hx + 7.6, hy + 1.4], [hx + 3.4, hy + 1.6]], GOLD, 0.8);
    poly(g, [[hx + 3.2, hy + 1.8], [hx + 7.4, hy + 2 + open], [hx + 3.8, hy + 3.6 + open]], GOLD, 0.6);
    line(g, "#0c1640", [[hx - 0.6, hy - 2.8], [hx + 4, hy - 1.2]], 1.3);
    eye(fx, hx + 1.6, hy - 0.8, "#fff27a", "255,240,90", 1.4);
    const t2 = feathers(-1, y - 2, -1, span, flap, BODY, false);
    // brillos: chispas en las alas, aura y disparo
    fx.push(h => {
      h.save(); h.scale(size, size);
      aura(h, 1, y, 12 + tier * 2, "90,134,255", 0.22 + 0.06 * f);
      const frame = Math.floor(u * 8);
      if (tier >= 2) zig(h, [t2[0], t2[1]], [t2[0] + 2 + (frame % 3) * 3, t2[1] + 10], frame, 0.6);
      if (tier >= 3) { zig(h, [t1[0], t1[1]], [t1[0] - 4, t1[1] + 9 + (frame % 2) * 3], frame + 3, 0.5); zig(h, [-4, y + 6], [-8 + (frame % 4) * 2, y + 17], frame + 5, 0.5); }
      if (tier === 4) { for (let i = 0; i < 3; i++) zig(h, [hx - 4, hy - 5], [hx - 10 + i * 6, hy - 15 + (frame + i) % 3 * 2], frame + i * 2, 0.5); aura(h, 2, y + 2, 8, "255,242,122", 0.4); }
      if (k !== null && k > 0.3 && k < 0.8) { const q = (k - 0.3) / 0.5; aura(h, hx + 12, hy + 2, 9 * (1 - q) + 3, "255,242,122", 0.8); zig(h, [hx + 9, hy + 2], [hx + 16 + q * 14, hy + 4], Math.floor(k * 9), 1); dot(h, "#ffffff", hx + 10, hy + 2, 2 * (1 - q) + 0.6); }
      h.restore();
    });
    embers(fx, u, 3 + tier * 2, 22 + tier * 6, 20, ["#fff27a", "#9ab8ff"], y + 14);
    g.restore();
  }

  // w, h = lienzo (pixeles del juego) · ox = donde va el centro · hh / bw = cuerpo · idle / walk = duracion del ciclo en ms
  const DEF = {
    d1: { w: 52, h: 46, ox: 24, k: 0.95, hh: 36, bw: 24, idle: 560, walk: 520, draw: (g, f, u, w, k) => imp(g, f, u, w, k) },
    d2: { w: 80, h: 56, ox: 38, k: 0.95, hh: 42, bw: 40, idle: 1200, walk: 540, draw: (g, f, u, w, k) => hound(g, f, u, w, k) },
    d3: { w: 104, h: 70, ox: 40, k: 0.82, hh: 50, bw: 36, idle: 1500, walk: 760, draw: (g, f, u, w, k) => guardian(g, f, u, w, k, false) },
    d4: { w: 118, h: 84, ox: 48, k: 0.88, hh: 56, bw: 42, idle: 1500, walk: 780, draw: (g, f, u, w, k) => guardian(g, f, u, w, k, true) },
    dl: { w: 164, h: 112, ox: 70, k: 0.88, hh: 73, bw: 56, idle: 1700, walk: 900, draw: (g, f, u, w, k) => lord(g, f, u, w, k) },
    t1: { w: 56, h: 40, ox: 28, k: 1, hh: 28, bw: 18, idle: 560, walk: 520, draw: (g, f, u, w, k) => bird(g, f, u, w, k, 1) },
    t2: { w: 66, h: 48, ox: 32, k: 1, hh: 34, bw: 22, idle: 640, walk: 560, draw: (g, f, u, w, k) => bird(g, f, u, w, k, 2) },
    t3: { w: 80, h: 58, ox: 39, k: 1, hh: 40, bw: 26, idle: 760, walk: 620, draw: (g, f, u, w, k) => bird(g, f, u, w, k, 3) },
    t4: { w: 100, h: 72, ox: 49, k: 1, hh: 50, bw: 32, idle: 880, walk: 700, draw: (g, f, u, w, k) => bird(g, f, u, w, k, 4) }
  };
  const FRAMES = 8, AFRAMES = 8;

  // cuerpo nitido (sin bordes a medio transparentar) + contorno oscuro; los brillos van arriba, suaves
  function render(key, d, u, walk, k) {
    const W = d.w * S, H = (d.h + FOOT) * S, fx = [];
    const body = mk(W, H), g = body.getContext("2d", { willReadFrequently: true });
    const place = c => c.setTransform(S * d.k, 0, 0, S * d.k, d.ox * S, d.h * S);
    place(g); d.draw(g, fx, u, walk, k);
    const im = g.getImageData(0, 0, W, H), p = im.data; for (let i = 3; i < p.length; i += 4) p[i] = p[i] > 110 ? 255 : 0; g.putImageData(im, 0, 0);
    const sil = mk(W, H), s = sil.getContext("2d"); s.drawImage(body, 0, 0); s.globalCompositeOperation = "source-in"; s.fillStyle = "#0e040c"; s.fillRect(0, 0, W, H);
    const out = mk(W, H), o = out.getContext("2d");
    for (const [x, y] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]]) o.drawImage(sil, x, y);
    o.drawImage(body, 0, 0);
    place(o); for (const f of fx) { o.save(); f(o); o.restore(); }
    out.gw = d.w; out.gh = d.h + FOOT; out.foot = FOOT; out.hh = d.hh; out.bw = d.bw; out.cx = d.ox;
    return out;
  }

  function get(mk2, st) {
    const key = DEF[mk2] ? mk2 : "d1", d = DEF[key]; st = st || {};
    const atk = st.atk === null || st.atk === undefined ? null : Math.min(AFRAMES - 1, Math.floor(st.atk * AFRAMES));
    const walk = atk === null && !!st.moving, cycle = walk ? d.walk : d.idle;
    const fr = atk !== null ? atk : Math.floor((((st.t || 0) + (st.id || 0) * 137) % cycle) / cycle * FRAMES);
    const id = key + "|" + (atk !== null ? "a" : walk ? "w" : "i") + fr;
    return cache[id] || (cache[id] = atk !== null ? render(key, d, fr / AFRAMES, false, (fr + 0.5) / AFRAMES) : render(key, d, fr / FRAMES, walk, null));
  }

  // circulo abisal del que sale el demonio. k = 0..1
  function summon(g, x, y, k, mk2) {
    const d = DEF[mk2] || DEF.d1, R = d.bw * 0.72 * Math.min(1, k * 3), a = k < 0.75 ? 1 : (1 - k) / 0.25;
    g.save(); g.globalAlpha = Math.max(0, a); g.translate(x, y);
    g.save(); g.scale(1, 0.4);
    const storm = String(mk2)[0] === "t", col = storm ? "#9ab8ff" : "#e07aff";
    aura(g, 0, 0, R * 1.5, storm ? "90,134,255" : "190,60,255", 0.8);
    g.fillStyle = "rgba(10,0,20,.75)"; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill();
    g.strokeStyle = col; g.lineWidth = 1.6; for (const r of [R, R * 0.78]) { g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); }
    g.beginPath(); for (let i = 0; i <= 5; i++) { const an = k * 4 + i * TAU * 2 / 5; g.lineTo(cos(an) * R * 0.78, sin(an) * R * 0.78); } g.stroke();
    g.restore();
    for (let i = 0; i < 9; i++) { const an = i * TAU / 9 - k * 3, px = cos(an) * R, py = sin(an) * R * 0.4; flame(g, px, py, 5, (10 + (i % 3) * 5) * sin(Math.PI * Math.min(1, k * 1.2)), k * 3 + i * 0.13, storm ? SPARK : HELL, i); }
    g.restore();
  }

  window.ArcDemon = { get, summon, has: k => !!DEF[k] };
})();
