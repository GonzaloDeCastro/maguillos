// Magos "muneco articulado": formas vectoriales suaves (degradados, contorno fino) que se animan en tiempo real
// (caminar, respirar, lanzar). Cada mago tiene un "aspecto" elegido al crearlo: piel, cara, ojos, pelo, complexion, altura y adorno.
// La escuela pone la ropa, el sombrero/capucha/corona y el arma.
// ArcPuppet.draw(g, escuela, aspecto, equipo, {x, y, dir, t, moving, cast, scale, dead})  (x,y = pies)
// El estilo anterior (pixeles) sigue en client/mages.js; se puede alternar con ArcPuppet.setEnabled(false).
(function () {
  "use strict";
  const M = Math, TAU = M.PI * 2, KEYS = "arcanos_estilo_v1";
  const sh = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = v => M.max(0, M.min(255, M.round(v + k))).toString(16).padStart(2, "0"); return "#" + f(n >> 16) + f((n >> 8) & 255) + f(n & 255); };
  const INK = "rgba(38,12,10,.92)";
  const OPT = {
    skin: ["#fbe3cf", "#f3cba6", "#e2ab7c", "#c68e5e", "#9a6a42", "#6b4629"],
    eyes: ["#4a3020", "#2f74d0", "#2f9a52", "#8a52c0", "#d08a1c", "#8c94a4"],
    hairC: ["#1e1410", "#4a2a16", "#8a5a2c", "#dcb464", "#c8441a", "#e6e8f0", "#5c7ed0", "#b04a90"],
    hairS: ["Corto", "Largo", "Trenzas", "Puntas", "Moño", "Rapado"],
    face: ["Redonda", "Ovalada", "Angular"], build: ["Neutro", "Masculino", "Femenino"], height: ["Bajo", "Medio", "Alto"],
    extra: ["Ninguno", "Barba", "Cicatriz", "Pintura", "Aros"]
  };
  const DEF = { s: 1, f: 0, e: 0, hs: 0, hc: 4, b: 0, h: 1, x: 0 };
  const LEN = { s: OPT.skin.length, f: 3, e: OPT.eyes.length, hs: OPT.hairS.length, hc: OPT.hairC.length, b: 3, h: 3, x: OPT.extra.length };
  function norm(l) { const o = Object.assign({}, DEF, l || {}); for (const k in LEN) o[k] = M.max(0, M.min(LEN[k] - 1, o[k] | 0)); return o; }
  function random(rnd) { const o = {}; for (const k in LEN) o[k] = M.floor(rnd() * LEN[k]); o.x = rnd() < 0.55 ? 0 : o.x; return o; }
  let enabled = true; try { enabled = localStorage.getItem(KEYS) !== "pixel"; } catch (e) {}
  const setEnabled = v => { enabled = !!v; try { localStorage.setItem(KEYS, enabled ? "vector" : "pixel"); } catch (e) {} };

  const grad = (g, x0, y0, x1, y1, stops) => { const gr = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr; };
  function fillStroke(g, fill, lw) { g.fillStyle = fill; g.fill(); if (lw !== 0) { g.strokeStyle = INK; g.lineWidth = lw || 0.8; g.lineJoin = "round"; g.lineCap = "round"; g.stroke(); } }
  const ease = u => u * u * (3 - 2 * u);
  function glow(g, x, y, r, col) { g.save(); g.globalCompositeOperation = "lighter"; const gl = g.createRadialGradient(x, y, 0, x, y, r); gl.addColorStop(0, col); gl.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gl; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.restore(); }

  function halfW(y, B, k, sway) {
    let w; if (y < -17) w = B.sw + (B.ww - B.sw) * ease((y + 26.5) / 9.5); else w = B.ww + (B.hw - B.ww) * M.pow((y + 17) / 14, 0.8);
    return w * k + (y > -17 ? sway * M.pow((y + 17) / 14, 2) : 0);
  }
  function robePath(g, B, k, cx, sway, t) {
    g.beginPath();
    for (let y = -26.6; y <= -3; y += 0.8) g.lineTo(cx - halfW(y, B, k, -sway), y);
    for (let i = 0; i <= 12; i++) { const u = i / 12, x = (-halfW(-3, B, k, -sway)) * (1 - u) + halfW(-3, B, k, sway) * u; g.lineTo(cx + x, -3 + M.sin(u * 9 + t * 0.004) * 0.35); }
    for (let y = -3; y >= -26.6; y -= 0.8) g.lineTo(cx + halfW(y, B, k, sway), y);
    g.closePath();
  }
  function limb(g, x0, y0, x1, y1, w0, w1, fill) {
    const dx = x1 - x0, dy = y1 - y0, L = M.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    g.beginPath(); g.moveTo(x0 + nx * w0, y0 + ny * w0); g.quadraticCurveTo(mx + nx * (w0 + w1) * 0.5, my + ny * (w0 + w1) * 0.5, x1 + nx * w1, y1 + ny * w1);
    g.lineTo(x1 - nx * w1, y1 - ny * w1); g.quadraticCurveTo(mx - nx * (w0 + w1) * 0.5, my - ny * (w0 + w1) * 0.5, x0 - nx * w0, y0 - ny * w0); g.closePath(); fillStroke(g, fill);
  }
  function hand(g, x, y, skin) { g.beginPath(); g.arc(x, y, 1.45, 0, TAU); fillStroke(g, skin, 0.65); }

  // ---------- cabello (por estilo) ----------
  function hairBack(g, L, view, hx) {
    const c = OPT.hairC[L.hc], d = sh(c, -45), r = view === "right";
    if (L.hs === 1) { g.beginPath(); g.moveTo(hx - 6, -35); g.bezierCurveTo(hx - 8.5, -28, hx - 8, -20, hx - 6.5, -15); g.lineTo(hx + (r ? 1 : 6.5), -15); g.bezierCurveTo(hx + (r ? 1 : 8), -22, hx + (r ? 0 : 8.5), -29, hx + 6, -35); g.closePath(); fillStroke(g, grad(g, 0, -35, 0, -15, [[0, c], [1, d]])); }
    else if (L.hs === 4) { g.beginPath(); g.arc(r ? hx - 5.8 : hx, r ? -33 : -30.5, 2.8, 0, TAU); fillStroke(g, c); g.beginPath(); g.arc(r ? hx - 5.2 : hx - 0.8, r ? -33.6 : -31.2, 0.9, 0, TAU); g.fillStyle = sh(c, 40); g.fill(); }
  }
  function hairFront(g, L, view, hx, rx) {
    const c = OPT.hairC[L.hc], d = sh(c, -45), l = sh(c, 38); if (L.hs === 5) return;
    g.beginPath();
    if (view === "right") { g.moveTo(hx - rx - 0.4, -33); g.bezierCurveTo(hx - rx - 0.6, -41, hx + rx + 0.2, -41.5, hx + rx + 0.4, -35.4); g.bezierCurveTo(hx + 3, -36.6, hx + 0.8, -37.2, hx - 1.8, -34.6); g.bezierCurveTo(hx - 2.4, -32.8, hx - 3.2, -31, hx - rx, -29.6); g.closePath(); }
    else { g.moveTo(hx - rx - 0.4, -32); g.bezierCurveTo(hx - rx - 0.7, -41, hx + rx + 0.7, -41, hx + rx + 0.4, -32); g.bezierCurveTo(hx + rx - 0.2, -35.4, hx + rx * 0.5, -36.4, hx + 1.6, -35.6); g.bezierCurveTo(hx + 0.6, -36.4, hx - 1.2, -36.4, hx - 2.2, -35.4); g.bezierCurveTo(hx - 3.4, -36.2, hx - rx + 0.6, -35.6, hx - rx + 0.4, -31.5); g.closePath(); }
    fillStroke(g, grad(g, 0, -41, 0, -34, [[0, l], [0.6, c], [1, d]]), 0.7);
    if (L.hs === 3) { g.fillStyle = c; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(hx + i * 2.3 - 1.2, -35.6); g.lineTo(hx + i * 2.3, -33.2 - (i % 2 ? 0 : 0.8)); g.lineTo(hx + i * 2.3 + 1.2, -35.6); g.closePath(); g.fill(); g.strokeStyle = INK; g.lineWidth = 0.5; g.stroke(); } }
    if (L.hs === 1) for (const s of view === "right" ? [-1] : [-1, 1]) { g.beginPath(); g.moveTo(hx + s * (rx + 0.2), -34); g.bezierCurveTo(hx + s * (rx + 1.6), -30, hx + s * (rx + 1.4), -26, hx + s * (rx + 0.2), -23.6); g.bezierCurveTo(hx + s * (rx - 0.6), -27, hx + s * (rx - 1), -30, hx + s * (rx - 0.6), -34); g.closePath(); fillStroke(g, c, 0.6); }
    if (L.hs === 2) for (const s of view === "right" ? [-1] : [-1, 1]) { for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(hx + s * (rx + 0.6 + i * 0.1), -32 + i * 2.2, 1.35, 1.45, 0, 0, TAU); fillStroke(g, i % 2 ? c : l, 0.5); } g.beginPath(); g.ellipse(hx + s * (rx + 1), -21, 1.2, 0.8, 0, 0, TAU); fillStroke(g, "#f0c040", 0.4); }
  }

  // ---------- cabeza y cara ----------
  function head(g, L, c) {
    const { view, hx, t, o } = c, skin = OPT.skin[L.s], sk2 = sh(skin, -30), rx = [5.5, 5, 5.1][L.f], chin = [-27.9, -27.1, -27.4][L.f], jaw = [0.82, 0.7, 0.6][L.f] * rx;
    g.beginPath(); g.moveTo(hx - 1.4, -29.6); g.lineTo(hx + 1.4, -29.6); g.lineTo(hx + 1.6, -26); g.lineTo(hx - 1.6, -26); g.closePath(); fillStroke(g, sk2, 0.6);
    if (view === "up") { g.beginPath(); g.ellipse(hx, -33.4, rx + 0.3, 6, 0, 0, TAU); fillStroke(g, c.S.hideHair ? sh(c.hatC, -20) : OPT.hairC[L.hc], 0.8); if (L.hs === 5 && !c.S.hideHair) { g.fillStyle = skin; g.fill(); } return; }
    if (view === "down") for (const s of [-1, 1]) { g.beginPath(); g.ellipse(hx + s * (rx + 0.1), -32.6, 1.1, 1.5, 0, 0, TAU); fillStroke(g, sk2, 0.5); if (L.x === 4) { g.beginPath(); g.arc(hx + s * (rx + 0.2), -30.7, 0.8, 0, TAU); g.strokeStyle = "#f0c040"; g.lineWidth = 0.45; g.stroke(); } }
    g.beginPath();
    if (view === "right") { g.moveTo(hx - rx, -33); g.bezierCurveTo(hx - rx, -39.6, hx + rx, -39.6, hx + rx, -33.4); g.lineTo(hx + rx + 0.7, -32.2); g.lineTo(hx + rx, -31.6); g.bezierCurveTo(hx + rx - 0.2, -29.6, hx + jaw * 0.6, chin + 0.4, hx, chin); g.bezierCurveTo(hx - jaw, chin, hx - rx, -30.4, hx - rx, -33); }
    else { g.moveTo(hx - rx, -33.4); g.bezierCurveTo(hx - rx, -39.6, hx + rx, -39.6, hx + rx, -33.4); g.bezierCurveTo(hx + rx, -30.8, hx + jaw, chin + 0.6, hx, chin); g.bezierCurveTo(hx - jaw, chin + 0.6, hx - rx, -30.8, hx - rx, -33.4); }
    g.closePath(); fillStroke(g, grad(g, hx - rx, -38, hx + rx, -28, [[0, sh(skin, 12)], [0.7, skin], [1, sk2]]), 0.85);
    if (L.x === 1) { const hc = OPT.hairC[L.hc]; g.beginPath(); if (view === "right") { g.moveTo(hx - 2.4, -31.4); g.bezierCurveTo(hx - 2, -26, hx + 3.6, -26, hx + rx - 0.2, -30.6); g.bezierCurveTo(hx + 3.4, -28.8, hx + 0.4, -29, hx - 2.4, -31.4); } else { g.moveTo(hx - rx + 0.2, -31.8); g.bezierCurveTo(hx - rx, -25.6, hx + rx, -25.6, hx + rx - 0.2, -31.8); g.bezierCurveTo(hx + 3, -29.6, hx - 3, -29.6, hx - rx + 0.2, -31.8); } g.closePath(); fillStroke(g, hc, 0.6); }
    const big = L.f === 0 ? 1.12 : 1, eyeC = c.S.glowEyes || OPT.eyes[L.e], cast = o.cast, blink = (M.floor(t / 2600) % 3 === 0) && (t % 2600 < 130);
    const eye = (ex, ey, side) => {
      if (blink) { g.beginPath(); g.moveTo(ex - 1.4, ey); g.lineTo(ex + 1.4, ey); g.strokeStyle = INK; g.lineWidth = 0.7; g.stroke(); return; }
      g.beginPath(); g.ellipse(ex, ey, 1.45 * big, 1.15 * big, 0, 0, TAU); g.fillStyle = c.S.glowEyes ? "#1a0a28" : "#fff"; g.fill();
      g.beginPath(); g.arc(ex + (view === "right" ? 0.35 : 0), ey + 0.05, 0.95 * big, 0, TAU); g.fillStyle = eyeC; g.fill();
      g.beginPath(); g.arc(ex + (view === "right" ? 0.4 : 0), ey + 0.05, 0.45, 0, TAU); g.fillStyle = "#140a08"; g.fill();
      g.beginPath(); g.arc(ex - 0.3, ey - 0.4, 0.3, 0, TAU); g.fillStyle = "#fff"; g.fill();
      g.beginPath(); g.ellipse(ex, ey, 1.45 * big, 1.15 * big, 0, M.PI * 1.05, M.PI * 1.95); g.strokeStyle = INK; g.lineWidth = 0.65; g.stroke();
      const bc = sh(OPT.hairC[L.hc], -20); g.beginPath(); g.moveTo(ex - 1.7 * side, ey - 2.1 - (cast ? 0.6 : 0) + (L.f === 2 ? 0.3 : 0)); g.lineTo(ex + 1.5 * side, ey - 2.5 - (cast ? 0.9 : 0)); g.strokeStyle = bc; g.lineWidth = 0.6; g.stroke();
      if (c.S.glowEyes) glow(g, ex, ey, 3.4, "rgba(200,90,255,.55)");
    };
    if (view === "down") { eye(hx - 2.35, -33.1, -1); eye(hx + 2.35, -33.1, 1); g.fillStyle = "rgba(230,110,110,.38)"; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(hx + s * 3.4, -30.9, 1.1, 0.7, 0, 0, TAU); g.fill(); } g.beginPath(); g.moveTo(hx - 0.3, -31.4); g.lineTo(hx + 0.1, -30.7); g.strokeStyle = sh(skin, -55); g.lineWidth = 0.4; g.stroke(); }
    else eye(hx + 2.7, -33.1, 1);
    g.strokeStyle = "#8a3a3a"; g.lineWidth = 0.55; g.beginPath(); const mx = view === "right" ? hx + 3.4 : hx;
    if (cast) { g.ellipse(mx, -29.6, 0.95, 1.05, 0, 0, TAU); g.fillStyle = "#5a1a1a"; g.fill(); g.stroke(); } else { g.moveTo(mx - 1, -29.8); g.quadraticCurveTo(mx, -29.1, mx + 1, -29.8); g.stroke(); }
    if (L.x === 2) { g.beginPath(); g.moveTo(hx + (view === "right" ? 1.4 : 2.4), -36); g.lineTo(hx + (view === "right" ? 3.4 : 1.2), -31.2); g.strokeStyle = "#b24a4a"; g.lineWidth = 0.65; g.stroke(); g.beginPath(); g.moveTo(hx + (view === "right" ? 1.8 : 1.4), -34.4); g.lineTo(hx + (view === "right" ? 3.2 : 3.2), -34.2); g.lineWidth = 0.4; g.stroke(); }
    if (L.x === 3) { g.strokeStyle = c.S.paint; g.lineWidth = 0.7; for (const s of view === "right" ? [1] : [-1, 1]) for (let i = 0; i < 2; i++) { g.beginPath(); g.moveTo(hx + s * (2.4 + i * 0.7), -31.6 + i * 0.1); g.lineTo(hx + s * (4.2 + i * 0.7), -30.6 + i * 0.4); g.stroke(); } }
  }

  // =====================================================================================================
  // ESCUELAS: ropa, cabeza (sombrero/capucha/corona), arma y detalles
  // =====================================================================================================
  const FUEGO = {
    robe: "#c0301c", hat: "#a82418", rod: "#6a4a2a", trim: "#f0c040", belt: "#5a2a14", boots: ["#6a4630", "#2e1c10"], paint: "#d8402a",
    hem(g, c) { const { t, B, k, hx } = c; for (let i = 0; i < 14; i++) { const x = (i / 13 - 0.5) * (B.hw * 2 * k + 2) + hx * 0.5, h = 3.4 + M.sin(t * 0.011 + i * 1.7) * 1.1; g.beginPath(); g.moveTo(x - 1.5, -2.5); g.quadraticCurveTo(x - 0.4, -2.5 - h * 0.6, x + 0.1, -2.5 - h); g.quadraticCurveTo(x + 0.8, -2.5 - h * 0.5, x + 1.5, -2.5); g.closePath(); g.fillStyle = i % 2 ? "#ff9a2a" : "#ffd24a"; g.fill(); } },
    emblem(g, c) { g.fillStyle = "#f0c040"; for (const y of [-23.5, -21, -18.6]) { g.beginPath(); g.arc(c.hx * 0.5, y, 0.55, 0, TAU); g.fill(); } },
    collar(g, c, robeC) { const { hx, k } = c; g.beginPath(); g.moveTo(hx - 5.4 * k - 0.6, -27.8); g.lineTo(hx - 2.2, -29); g.lineTo(hx, -26); g.lineTo(hx + 2.2, -29); g.lineTo(hx + 5.4 * k + 0.6, -27.8); g.lineTo(hx + 6.2 * k, -25.4); g.lineTo(hx - 6.2 * k, -25.4); g.closePath(); fillStroke(g, grad(g, 0, -29, 0, -25, [[0, sh(robeC, 30)], [1, sh(robeC, -20)]]), 0.7); g.fillStyle = "#f0c040"; g.fillRect(hx - 5 * k, -26.2, 10 * k, 0.8); },
    front(g, c) {                                                                     // sombrero de ala ancha con punta doblada
      const { view, hx, hatC, t, o } = c, lean = view === "right" ? 0.9 : 0, sway = M.sin(t * 0.0035) * 0.4 + (o.moving ? M.sin(o.ph) * 0.5 : 0);
      g.save(); g.translate(hx + lean, -38.6); g.rotate(view === "right" ? -0.05 : 0);
      g.beginPath(); g.ellipse(0, 0, 9.6, 2.3, 0, 0, TAU); fillStroke(g, grad(g, 0, -2, 0, 2.4, [[0, sh(hatC, 30)], [1, sh(hatC, -42)]]), 0.85);
      g.beginPath(); g.moveTo(-5.6, -0.6); g.bezierCurveTo(-5, -4.6, -2.4, -7.6, 1.6 + sway, -9.4); g.bezierCurveTo(3.4 + sway * 1.5, -10.6 - sway, 5.6 + sway * 2, -10.4 - sway * 1.5, 6.4 + sway * 2, -8.6); g.bezierCurveTo(4.2 + sway * 1.6, -8.8, 3, -6.4, 5.6, -0.6); g.bezierCurveTo(2, 0.8, -2, 0.8, -5.6, -0.6); g.closePath();
      fillStroke(g, grad(g, -6, -9, 6, 0, [[0, sh(hatC, 34)], [0.5, hatC], [1, sh(hatC, -40)]]), 0.85);
      g.beginPath(); g.ellipse(0, -0.9, 5.9, 1.2, 0, 0.1, M.PI - 0.1); g.strokeStyle = "#f0c040"; g.lineWidth = 1.5; g.stroke(); g.strokeStyle = "#fff0a0"; g.lineWidth = 0.4; g.stroke();
      if (view !== "up") { g.beginPath(); g.moveTo(-0.9, -1.1); g.quadraticCurveTo(0, -3.4 - M.sin(t * 0.012) * 0.5, 0.9, -1.1); g.closePath(); g.fillStyle = "#ff7a2a"; g.fill(); g.beginPath(); g.moveTo(-0.4, -1.1); g.quadraticCurveTo(0, -2.4, 0.4, -1.1); g.fillStyle = "#ffe27a"; g.fill(); }
      g.restore();
    },
    weapon(g, c, hx, hy) {                                                            // baston con orbe de fuego
      const { t, o, rod } = c, up = o.cast ? 7 : 0, flick = M.sin(t * 0.013), tilt = o.cast ? 1.4 : M.sin(t * 0.0025) * 0.2, topY = hy - 25 - up, tx = hx + tilt;
      g.beginPath(); g.moveTo(hx - 0.6, hy + 21 - up * 0.4); g.lineTo(tx - 0.6, topY); g.lineTo(tx + 0.6, topY); g.lineTo(hx + 0.6, hy + 21 - up * 0.4); g.closePath(); fillStroke(g, grad(g, hx - 1, 0, hx + 1, 0, [[0, sh(rod, 40)], [0.6, rod], [1, sh(rod, -40)]]), 0.65);
      g.beginPath(); g.ellipse((hx + tx) / 2 + 0.4, hy - 3, 1.5, 0.6, 0, 0, TAU); g.fillStyle = "#f0c040"; g.fill();
      glow(g, tx, topY - 2, o.cast ? 12 : 8, "rgba(255,170,60,.65)");
      g.beginPath(); g.moveTo(tx - 2.6, topY + 1); g.bezierCurveTo(tx - 3.4, topY - 3, tx - 1.2, topY - 6 - flick, tx + 0.2, topY - 8.4 - flick * 1.4); g.bezierCurveTo(tx + 1.4, topY - 6, tx + 3.4, topY - 3.4, tx + 2.6, topY + 1); g.closePath(); g.fillStyle = "#ff5a1a"; g.fill();
      g.beginPath(); g.moveTo(tx - 1.4, topY + 0.6); g.bezierCurveTo(tx - 1.8, topY - 2, tx - 0.4, topY - 4, tx + 0.1, topY - 5.4 - flick); g.bezierCurveTo(tx + 0.9, topY - 3.6, tx + 1.8, topY - 2, tx + 1.4, topY + 0.6); g.closePath(); g.fillStyle = "#ffd24a"; g.fill();
      g.beginPath(); g.arc(tx, topY + 1.4, 2.6, 0, TAU); fillStroke(g, grad(g, tx - 2, topY - 1, tx + 2, topY + 4, [[0, "#ffe9a0"], [0.5, "#ff8a2a"], [1, "#a82418"]]), 0.75);
      g.beginPath(); g.arc(tx - 0.7, topY + 0.6, 0.7, 0, TAU); g.fillStyle = "rgba(255,255,255,.85)"; g.fill();
      if (o.cast) { g.fillStyle = "#fff3c0"; for (let i = 0; i < 5; i++) { const a = t * 0.01 + i * 1.26; g.beginPath(); g.arc(tx + M.cos(a) * 6, topY + M.sin(a) * 5, 0.6, 0, TAU); g.fill(); } }
    }
  };

  const HIELO = {
    robe: "#4a8ad8", hat: "#6aa8e8", rod: "#d8ecff", trim: "#ffffff", belt: "#2a4a80", boots: ["#f4fbff", "#9ac0d8"], paint: "#4aa8e8",
    hem(g, c) { const { B, k, hx, t } = c; for (let i = 0; i < 12; i++) { const x = (i / 11 - 0.5) * (B.hw * 2 * k + 2) + hx * 0.5; g.beginPath(); g.arc(x, -3.2, 1.9, 0, TAU); g.fillStyle = "#f4fbff"; g.fill(); } g.fillStyle = "rgba(130,210,255,.7)"; for (let i = 0; i < 6; i++) { const x = (i / 5 - 0.5) * B.hw * 1.6 * k + hx * 0.5; g.beginPath(); g.moveTo(x, -9.4); g.lineTo(x + 1, -8); g.lineTo(x, -6.6 + M.sin(t * 0.004 + i) * 0.3); g.lineTo(x - 1, -8); g.closePath(); g.fill(); } },
    emblem(g, c) { const x = c.hx * 0.5, y = -21.6; g.strokeStyle = "#cfefff"; g.lineWidth = 0.55; for (let i = 0; i < 3; i++) { const a = i * M.PI / 3; g.beginPath(); g.moveTo(x - M.cos(a) * 2.1, y - M.sin(a) * 2.1); g.lineTo(x + M.cos(a) * 2.1, y + M.sin(a) * 2.1); g.stroke(); } g.beginPath(); g.arc(x, y, 0.6, 0, TAU); g.fillStyle = "#fff"; g.fill(); },
    collar(g, c, robeC) { const { hx, k } = c; for (let i = -4; i <= 4; i++) { g.beginPath(); g.arc(hx + i * 1.45 * k, -26.8 + (i % 2 ? 0.4 : -0.2), 2.1, 0, TAU); fillStroke(g, i % 2 ? "#e6f2ff" : "#ffffff", 0.45); } },
    front(g, c) {                                                                     // gorro con piel y pompon
      const { view, hx, hatC, t, o } = c, lean = view === "right" ? 0.9 : 0, sway = M.sin(t * 0.0035) * 0.6 + (o.moving ? M.sin(o.ph) * 0.6 : 0);
      g.save(); g.translate(hx + lean, -37.4);
      g.beginPath(); g.moveTo(-6.2, 0); g.bezierCurveTo(-5.8, -5, -2.4, -9, 2 + sway * 0.5, -10.6); g.bezierCurveTo(5.4 + sway, -11.4, 8 + sway * 1.4, -9.4, 8.6 + sway * 1.6, -6.2); g.bezierCurveTo(7 + sway, -8, 5.2, -7.6, 4.4, -5.6); g.bezierCurveTo(3.6, -3, 4.6, -1.4, 6.2, 0); g.closePath(); fillStroke(g, grad(g, -6, -11, 6, 0, [[0, sh(hatC, 40)], [0.5, hatC], [1, sh(hatC, -40)]]), 0.85);
      g.beginPath(); g.ellipse(0, 0, 7.4, 2.3, 0, 0, TAU); fillStroke(g, grad(g, 0, -2, 0, 2, [[0, "#ffffff"], [1, "#cfe0f0"]]), 0.8); for (let i = -3; i <= 3; i++) { g.beginPath(); g.arc(i * 2.1, 1.2 + (i % 2 ? 0.3 : 0), 1.15, 0, TAU); g.fillStyle = "#e8f2fc"; g.fill(); }
      g.beginPath(); g.arc(8.6 + sway * 1.6, -6.2, 1.9, 0, TAU); fillStroke(g, "#ffffff", 0.7); glow(g, 8.6 + sway * 1.6, -6.2, 5, "rgba(170,230,255,.4)");
      g.restore();
    },
    weapon(g, c, hx, hy) {                                                            // varita corta de cristal
      const { t, o } = c, cast = o.cast, ang = cast ? 0.5 : 0.28 + M.sin(t * 0.003) * 0.03; g.save(); g.translate(hx, hy); g.rotate(ang);
      g.beginPath(); g.moveTo(-0.6, 2.5); g.lineTo(-0.35, -11); g.lineTo(0.35, -11); g.lineTo(0.6, 2.5); g.closePath(); fillStroke(g, grad(g, -1, 0, 1, 0, [[0, "#f4fbff"], [1, "#8aa8c0"]]), 0.6);
      g.fillStyle = "#4a8ad8"; for (let i = 0; i < 4; i++) g.fillRect(-0.55, -9 + i * 3, 1.1, 0.7);
      g.beginPath(); g.moveTo(0, -19.4); g.lineTo(3, -14.2); g.lineTo(0, -9.2); g.lineTo(-3, -14.2); g.closePath(); fillStroke(g, grad(g, -3, -19, 3, -9, [[0, "#e8faff"], [0.5, "#6ad0ff"], [1, "#2a6ac8"]]), 0.75);
      g.beginPath(); g.moveTo(0, -18); g.lineTo(1, -14.4); g.lineTo(0, -11); g.lineTo(-1, -14.4); g.closePath(); g.fillStyle = "rgba(255,255,255,.65)"; g.fill();
      glow(g, 0, -14.2, cast ? 12 : 8, "rgba(110,210,255,.7)");
      g.fillStyle = "#fff"; for (let i = 0; i < (cast ? 6 : 3); i++) { const a = t * 0.004 + i * 2.1, r = 5 + (i % 2) * 2; g.beginPath(); g.arc(M.cos(a) * r, -14.2 + M.sin(a * 1.3) * r, 0.5, 0, TAU); g.fill(); }
      g.restore();
    }
  };

  const OSCURIDAD = {
    robe: "#3a1a58", hat: "#2a1244", rod: "#4a2070", trim: "#b36bff", belt: "#150a22", boots: ["#3a2a4a", "#120a1a"], paint: "#b36bff", hideHair: true, glowEyes: "#e060ff",
    hem(g, c) { const { B, k, hx, t } = c; g.strokeStyle = "rgba(190,110,255,.7)"; g.lineWidth = 0.5; for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(hx * 0.5 + i * 1.6 * k, -14); g.quadraticCurveTo(hx * 0.5 + i * 2.2 * k + M.sin(t * 0.004 + i) * 0.6, -9, hx * 0.5 + i * 2.5 * k, -4); g.stroke(); } },
    hemOut(g, c, robeC) { const { B, k, hx, t, mv } = c; for (let i = 0; i < 9; i++) { const x = (i / 8 - 0.5) * (B.hw * 2 * k) + hx * 0.5, h = 2.8 + ((i * 7) % 3) + M.sin(t * 0.006 + i) * 0.5; g.beginPath(); g.moveTo(x - 1.5, -3.4); g.lineTo(x + 0.2, -3.4 + h); g.lineTo(x + 1.6, -3.4); g.closePath(); fillStroke(g, sh(robeC, -22), 0.5); } },
    emblem(g, c) { const x = c.hx * 0.5, y = -21.6; g.beginPath(); g.ellipse(x, y, 1.6, 1.8, 0, 0, TAU); fillStroke(g, "#e8e0d0", 0.4); g.fillStyle = "#150a22"; g.fillRect(x - 1, y - 0.4, 0.7, 0.9); g.fillRect(x + 0.3, y - 0.4, 0.7, 0.9); },
    collar(g, c, robeC) { const { hx, k } = c; g.beginPath(); g.moveTo(hx - 7.4 * k - 0.4, -27); g.quadraticCurveTo(hx, -31, hx + 7.4 * k + 0.4, -27); g.lineTo(hx + 8 * k, -22); g.quadraticCurveTo(hx, -20, hx - 8 * k, -22); g.closePath(); fillStroke(g, grad(g, 0, -29, 0, -21, [[0, sh(robeC, 18)], [1, sh(robeC, -30)]]), 0.8); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(hx + s * 7.8 * k, -26.4); g.lineTo(hx + s * 10.6 * k, -29.6); g.lineTo(hx + s * 8.6 * k, -23.8); g.closePath(); fillStroke(g, "#1c0c2c", 0.6); } },
    back(g, c) {                                                                      // capucha (parte de atras)
      const { hx, hatC, view } = c; g.beginPath(); g.moveTo(hx - 8.2, -24); g.bezierCurveTo(hx - 9, -35, hx - 5.2, -43, hx - 0.2, -45.6); g.bezierCurveTo(hx + 5, -43, hx + 9, -35, hx + 8.2, -24); g.closePath(); fillStroke(g, grad(g, hx - 8, -45, hx + 8, -24, [[0, sh(hatC, 38)], [0.6, hatC], [1, sh(hatC, -34)]]), 0.9);
    },
    front(g, c) {                                                                     // borde de la capucha y sombra sobre la cara
      const { hx, hatC, view } = c; if (view === "up") { g.beginPath(); g.moveTo(hx - 6, -28); g.quadraticCurveTo(hx, -24, hx + 6, -28); g.strokeStyle = sh(hatC, 35); g.lineWidth = 0.6; g.stroke(); return; }
      const cx = view === "right" ? hx + 0.6 : hx;
      g.save(); g.beginPath(); g.ellipse(cx, -33.2, 8, 9.6, 0, 0, TAU); g.ellipse(cx, -32.6, 5.5, 6.7, 0, 0, TAU); g.fillStyle = grad(g, 0, -42, 0, -24, [[0, sh(hatC, 22)], [1, sh(hatC, -34)]]); g.fill("evenodd"); g.strokeStyle = INK; g.lineWidth = 0.85; g.beginPath(); g.ellipse(cx, -32.6, 5.5, 6.7, 0, 0, TAU); g.stroke(); g.restore();
      const sg = g.createRadialGradient(cx, -36, 1, cx, -32, 8); sg.addColorStop(0, "rgba(10,0,24,.7)"); sg.addColorStop(1, "rgba(10,0,24,0)"); g.fillStyle = sg; g.beginPath(); g.ellipse(cx, -33, 5.4, 6.4, 0, 0, TAU); g.fill();
    },
    weapon(g, c, hx, hy) {                                                            // grimorio flotante con runas
      const { t, o } = c, cast = o.cast, bob = M.sin(t * 0.004) * 0.7, cx = hx + 0.4, cy = hy - 6 - bob - (cast ? 4 : 0);
      glow(g, cx, cy, cast ? 13 : 9, "rgba(170,80,255,.6)"); g.save(); g.translate(cx, cy); g.rotate(-0.12 + M.sin(t * 0.003) * 0.05);
      g.beginPath(); g.moveTo(-6.6, -3.6); g.lineTo(0, -2.6); g.lineTo(6.6, -3.6); g.lineTo(6.6, 3.6); g.lineTo(0, 4.6); g.lineTo(-6.6, 3.6); g.closePath(); fillStroke(g, "#4a2070", 0.8);
      g.beginPath(); g.moveTo(-5.8, -2.8); g.lineTo(-0.3, -2); g.lineTo(-0.3, 3.8); g.lineTo(-5.8, 3); g.closePath(); g.fillStyle = "#f0e8d8"; g.fill(); g.beginPath(); g.moveTo(0.3, -2); g.lineTo(5.8, -2.8); g.lineTo(5.8, 3); g.lineTo(0.3, 3.8); g.closePath(); g.fillStyle = "#e4dcc8"; g.fill();
      g.strokeStyle = "#b36bff"; g.lineWidth = 0.45; for (const [x, y] of [[-3, 0], [3, 0.2]]) { g.beginPath(); g.moveTo(x - 1.2, y + 1); g.lineTo(x, y - 1); g.lineTo(x + 1.2, y + 1); g.stroke(); } g.restore();
      g.fillStyle = "#d8a0ff"; for (let i = 0; i < (cast ? 6 : 3); i++) { const a = t * 0.003 + i * 2.1; g.globalAlpha = 0.5 + 0.4 * M.sin(a * 2); g.beginPath(); g.arc(cx + M.cos(a) * 5, cy - 6 - ((t * 0.01 + i * 3) % 7), 0.55, 0, TAU); g.fill(); } g.globalAlpha = 1;
    }
  };

  const LUZ = {
    robe: "#f4f0e4", hat: "#ffd84a", rod: "#e8c25a", trim: "#f0c040", belt: "#e8b838", boots: ["#e8dcb0", "#a89a6a"], paint: "#f0c040",
    hem(g, c) { const { B, k, hx, t } = c; g.fillStyle = "rgba(255,230,140,.45)"; for (let i = 0; i < 7; i++) { const x = (i / 6 - 0.5) * B.hw * 1.7 * k + hx * 0.5; g.beginPath(); g.moveTo(x - 1, -3); g.lineTo(x, -11 - (i % 2) * 2 + M.sin(t * 0.004 + i) * 0.6); g.lineTo(x + 1, -3); g.closePath(); g.fill(); } g.fillStyle = "#f0c040"; g.fillRect(hx * 0.5 - B.hw * k - 1, -4.2, B.hw * 2 * k + 2, 1.1); },
    emblem(g, c) { const x = c.hx * 0.5, y = -21.4, t = c.t; g.save(); g.translate(x, y); g.rotate(t * 0.0008); g.fillStyle = "#f0c040"; for (let i = 0; i < 8; i++) { g.rotate(M.PI / 4); g.beginPath(); g.moveTo(-0.35, -1.6); g.lineTo(0, -3); g.lineTo(0.35, -1.6); g.closePath(); g.fill(); } g.restore(); g.beginPath(); g.arc(x, y, 1.7, 0, TAU); fillStroke(g, "#fff6c0", 0.45); },
    collar(g, c, robeC) { const { hx, k } = c; g.beginPath(); g.moveTo(hx - 5.6 * k, -27.6); g.lineTo(hx, -25.4); g.lineTo(hx + 5.6 * k, -27.6); g.lineTo(hx + 6.4 * k, -25.2); g.lineTo(hx, -23.4); g.lineTo(hx - 6.4 * k, -25.2); g.closePath(); fillStroke(g, "#f0c040", 0.6); for (const s of [-1, 1]) { g.beginPath(); g.ellipse(hx + s * (c.B.sw * c.k + 0.2), -25.6, 2.6, 1.6, 0, 0, TAU); fillStroke(g, "#f0c040", 0.55); } },
    front(g, c) {                                                                     // aureola y diadema
      const { view, hx, t } = c, lean = view === "right" ? 0.8 : 0; glow(g, hx + lean, -45, 9, "rgba(255,230,140,.45)");
      g.beginPath(); g.ellipse(hx + lean, -45 + M.sin(t * 0.003) * 0.3, 5.8, 1.6, 0, 0, TAU); g.strokeStyle = "rgba(60,30,0,.55)"; g.lineWidth = 2; g.stroke(); g.strokeStyle = "#ffe27a"; g.lineWidth = 1.3; g.stroke(); g.strokeStyle = "#fffbe0"; g.lineWidth = 0.4; g.stroke();
      g.beginPath(); g.moveTo(hx + lean - 5.2, -36.8); g.quadraticCurveTo(hx + lean, -39.2, hx + lean + 5.2, -36.8); g.strokeStyle = "rgba(60,30,0,.7)"; g.lineWidth = 1.8; g.stroke(); g.strokeStyle = "#f0c040"; g.lineWidth = 1.1; g.stroke();
      if (view !== "up") { g.beginPath(); g.moveTo(hx + lean, -39.6); g.lineTo(hx + lean + 1.3, -38); g.lineTo(hx + lean, -36.4); g.lineTo(hx + lean - 1.3, -38); g.closePath(); fillStroke(g, "#ff6a8a", 0.5); }
    },
    weapon(g, c, hx, hy) {                                                            // cetro con sol
      const { t, o, rod } = c, up = o.cast ? 7 : 0, topY = hy - 25 - up, tx = hx + (o.cast ? 1.2 : 0);
      g.beginPath(); g.moveTo(hx - 0.6, hy + 21 - up * 0.4); g.lineTo(tx - 0.6, topY); g.lineTo(tx + 0.6, topY); g.lineTo(hx + 0.6, hy + 21 - up * 0.4); g.closePath(); fillStroke(g, grad(g, hx - 1, 0, hx + 1, 0, [[0, sh(rod, 60)], [0.6, rod], [1, sh(rod, -40)]]), 0.65);
      glow(g, tx, topY - 3, o.cast ? 14 : 10, "rgba(255,230,140,.7)"); g.save(); g.translate(tx, topY - 3); g.rotate(t * 0.0012);
      for (let i = 0; i < 8; i++) { g.rotate(M.PI / 4); g.beginPath(); g.moveTo(-1.2, -3); g.lineTo(0, i % 2 ? -6.6 : -8.2); g.lineTo(1.2, -3); g.closePath(); fillStroke(g, i % 2 ? "#ffd84a" : "#f0c040", 0.45); }
      g.restore(); g.beginPath(); g.arc(tx, topY - 3, 3.2, 0, TAU); fillStroke(g, grad(g, tx - 2, topY - 6, tx + 2, topY, [[0, "#ffffff"], [1, "#ffd84a"]]), 0.7);
    }
  };

  const DRUIDA = {
    robe: "#4a8a38", hat: "#4aa040", rod: "#6a4a2a", trim: "#c8e890", belt: "#6a4420", boots: null, bare: true, paint: "#74d44e",
    hem(g, c) { const { B, k, hx, t } = c; for (let i = 0; i < 11; i++) { const x = (i / 10 - 0.5) * (B.hw * 2 * k + 1) + hx * 0.5, sw = M.sin(t * 0.004 + i) * 0.4; g.beginPath(); g.ellipse(x + sw, -3.4, 1.9, 1.1, (i % 2 ? 0.5 : -0.5), 0, TAU); g.fillStyle = i % 2 ? "#74b850" : "#8ad060"; g.fill(); } g.fillStyle = "rgba(180,255,140,.6)"; for (const [x, y] of [[-3, -10], [2, -14], [-1, -19], [4, -8]]) { g.beginPath(); g.ellipse(hx * 0.5 + x * c.k, y, 1.1, 0.6, 0.6, 0, TAU); g.fill(); } },
    emblem(g, c) { const x = c.hx * 0.5, y = -21.6; g.strokeStyle = "#2a5a24"; g.lineWidth = 0.5; g.beginPath(); g.moveTo(x, y + 2); g.lineTo(x, y - 1); g.stroke(); for (const s of [-1, 1]) { g.beginPath(); g.ellipse(x + s * 1.4, y - 0.4, 1.4, 0.7, s * 0.6, 0, TAU); g.fillStyle = "#8ad060"; g.fill(); } g.beginPath(); g.arc(x, y - 1.6, 0.9, 0, TAU); g.fillStyle = "#f2a3b8"; g.fill(); },
    collar(g, c, robeC) { const { hx, k } = c; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(hx + s * (c.B.sw * k + 0.4), -25.8, 3.4, 2.1, s * 0.3, 0, TAU); fillStroke(g, "#3a7a2a", 0.6); g.beginPath(); g.ellipse(hx + s * (c.B.sw * k + 0.6), -26.2, 2.6, 1.4, s * 0.3, 0, TAU); g.fillStyle = "#74b850"; g.fill(); } g.beginPath(); g.moveTo(hx - 3.8 * k, -27); g.quadraticCurveTo(hx, -24.2, hx + 3.8 * k, -27); g.strokeStyle = "#3a7a2a"; g.lineWidth = 1.2; g.stroke(); },
    front(g, c) {                                                                     // corona de hojas con astas
      const { view, hx, hatC, t } = c, lean = view === "right" ? 0.9 : 0, br = "#7a5030";
      for (const s of view === "right" ? [-1] : [-1, 1]) { const bx = hx + lean + s * 4.4; g.strokeStyle = INK; g.lineWidth = 2.2; g.lineCap = "round"; g.beginPath(); g.moveTo(bx, -38); g.quadraticCurveTo(bx + s * 2.6, -42, bx + s * 2.2, -46.6); g.moveTo(bx + s * 1.6, -41.4); g.lineTo(bx + s * 4.6, -44); g.moveTo(bx + s * 2.4, -44.6); g.lineTo(bx + s * 0.8, -48.4); g.stroke(); g.strokeStyle = br; g.lineWidth = 1.2; g.stroke(); }
      for (let i = 0; i < 9; i++) { const a = M.PI * (1.12 + i * 0.095), x = hx + lean + M.cos(a) * 6.3 * (view === "right" ? 0.85 : 1), y = -35.8 + M.sin(a) * 3.4; g.beginPath(); g.ellipse(x, y, 2.1, 1.1, a + M.PI / 2 + M.sin(t * 0.003 + i) * 0.1, 0, TAU); fillStroke(g, i % 2 ? hatC : sh(hatC, 40), 0.5); }
      if (view !== "up") { g.beginPath(); g.arc(hx + lean, -38.6, 1.3, 0, TAU); fillStroke(g, "#ffe27a", 0.5); }
    },
    weapon(g, c, hx, hy) {                                                            // baston nudoso con brote brillante
      const { t, o, rod } = c, up = o.cast ? 7 : 0, topY = hy - 25 - up, bend = M.sin(t * 0.0025) * 0.2;
      g.lineCap = "round"; g.beginPath(); g.moveTo(hx, hy + 21 - up * 0.4); g.bezierCurveTo(hx - 1.6, hy + 6, hx + 1.8, hy - 8, hx + bend, topY + 3); g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke(); g.strokeStyle = rod; g.lineWidth = 1.5; g.stroke(); g.strokeStyle = sh(rod, 45); g.lineWidth = 0.4; g.stroke();
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(hx + bend, topY + 4); g.quadraticCurveTo(hx + bend + s * 3.2, topY + 1, hx + bend + s * 3, topY - 3); g.strokeStyle = INK; g.lineWidth = 2; g.stroke(); g.strokeStyle = rod; g.lineWidth = 1.1; g.stroke(); }
      glow(g, hx + bend, topY - 0.5, o.cast ? 12 : 8, "rgba(130,255,120,.6)");
      for (const [dx, dy, col] of [[-3.4, -4, "#4aa040"], [3.4, -4, "#74d44e"], [0, -1.6, "#a8ff80"]]) { g.beginPath(); g.ellipse(hx + bend + dx, topY + dy, 2.2, 1.2, dx * 0.15, 0, TAU); fillStroke(g, col, 0.5); }
      g.beginPath(); g.arc(hx + bend, topY - 0.4, 1.4, 0, TAU); g.fillStyle = "#e8ffd0"; g.fill();
      g.fillStyle = "#d0ffb0"; for (let i = 0; i < (o.cast ? 5 : 2); i++) { const a = t * 0.004 + i * 1.7; g.beginPath(); g.arc(hx + M.cos(a) * 5.5, topY - 1 + M.sin(a) * 4, 0.5, 0, TAU); g.fill(); }
    }
  };
  const SC = { fuego: FUEGO, hielo: HIELO, oscuridad: OSCURIDAD, luz: LUZ, druida: DRUIDA };
  const has = school => enabled && !!SC[school];

  // =====================================================================================================
  function draw(g, school, look, vis, o) {
    const S = SC[school], L = norm(look), v = vis || {}, t = o.t || 0, dir = o.dir || "down", mv = !!o.moving, view = dir === "left" ? "right" : dir;
    const ph = mv ? t * 0.0115 : 0, sw = mv ? M.sin(ph) : 0, bob = mv ? -M.abs(M.sin(ph)) * 0.9 : M.sin(t * 0.003) * 0.3;
    const B = [{ sw: 5.2, ww: 3.9, hw: 7.8 }, { sw: 6.1, ww: 4.9, hw: 8 }, { sw: 4.7, ww: 3.3, hw: 8.6 }][L.b];
    const robeC = v.b || S.robe, hatC = v.h || S.hat, rod = v.w || S.rod, skin = OPT.skin[L.s], side = view === "right", k = side ? 0.62 : 1, hx = side ? 1 : 0;
    const c = { g, S, o: Object.assign({}, o, { ph, t }), view, hx, B, k, t, ph, mv, robeC, hatC, rod, skin, side, cast: !!o.cast };
    g.save(); g.translate(o.x, o.y); const sc = (o.scale || 1) * [0.94, 1, 1.06][L.h]; g.scale(sc * (dir === "left" ? -1 : 1), sc);
    if (o.dead) { g.rotate(-M.PI / 2); g.translate(0, -2); g.globalAlpha = 0.9; }
    g.translate(0, bob * 0.6);
    if (S.back && view !== "up") S.back(g, c); else if (S.back) S.back(g, c);
    if (!S.hideHair) hairBack(g, L, view, hx);
    // pies
    const lf = mv ? (side ? sw * 3.2 : 0) : 0, rf = -lf, lift = mv ? M.max(0, M.sin(ph)) * 1.8 : 0, lift2 = mv ? M.max(0, -M.sin(ph)) * 1.8 : 0;
    const foot = (x, y, w) => {
      g.beginPath(); g.moveTo(x - w, y - 3.4); g.lineTo(x + w, y - 3.4); g.lineTo(x + w + (side ? 1.6 : 0.3), y); g.bezierCurveTo(x + w, y + 0.6, x - w, y + 0.6, x - w, y); g.closePath();
      if (S.bare) { fillStroke(g, grad(g, 0, y - 3.4, 0, y + 0.6, [[0, sh(skin, 8)], [1, sh(skin, -30)]]), 0.7); g.fillStyle = "#4aa040"; g.fillRect(x - w, y - 3.2, w * 2, 0.9); } else fillStroke(g, grad(g, 0, y - 3.4, 0, y + 0.6, [[0, S.boots[0]], [1, S.boots[1]]]), 0.75);
    };
    foot(-2.6 * (side ? 0.4 : 1) + lf, -lift, 1.9); foot(2.6 * (side ? 0.4 : 1) + rf, -lift2, 1.9);
    // tunica
    const sway = mv ? sw * 1.4 : M.sin(t * 0.002) * 0.3, cx = hx * 0.5, sw2 = sway * (side ? 0.8 : 1);
    robePath(g, B, k, cx, sw2, t); fillStroke(g, grad(g, cx - 8, -26, cx + 8, -3, [[0, sh(robeC, 26)], [0.5, robeC], [1, sh(robeC, -48)]]));
    g.save(); robePath(g, B, k, cx, sw2, t); g.clip();
    S.hem(g, c);
    if (view !== "up") { g.fillStyle = S.trim; g.fillRect(cx - 0.5, -26, 1, 20); g.fillStyle = "rgba(255,255,255,.55)"; g.fillRect(cx - 0.5, -26, 0.4, 20); g.fillStyle = "rgba(0,0,0,.14)"; g.fillRect(cx - 4.4 * k, -26, 0.8, 22); g.fillRect(cx + 3.6 * k, -26, 0.8, 22); }
    if (view === "down") S.emblem(g, c);
    g.restore();
    if (S.hemOut) S.hemOut(g, c, robeC);
    // cinturon
    g.beginPath(); for (const y of [-18.2, -16.4]) for (let x = -1; x <= 1; x += 2) g.lineTo(cx + x * (halfW(y, B, k, 0) + 0.2), y); g.closePath(); g.fillStyle = S.belt; g.fill(); g.strokeStyle = INK; g.lineWidth = 0.55; g.stroke();
    if (view !== "up") { g.fillStyle = S.trim; g.fillRect(cx - 1.3, -18.6, 2.6, 2.6); g.fillStyle = "rgba(255,255,255,.8)"; g.fillRect(cx - 0.5, -17.8, 1, 1); }
    // cuello, cabeza, pelo y gorro
    g.save(); g.translate(0, -M.abs(M.sin(ph)) * 0.2);
    if (view !== "up" || S.collar === DRUIDA.collar) S.collar(g, c, robeC); else S.collar(g, c, robeC);
    head(g, L, c);
    if (!S.hideHair) hairFront(g, L, view, hx, side ? 5 : [5.5, 5, 5.1][L.f]);
    S.front(g, c);
    g.restore();
    // brazos y arma
    const armC = robeC, trimC = S.trim, swing = mv ? sw * 2.6 : 0, castUp = !!o.cast;
    const sleeve = (x0, y0, x1, y1) => { limb(g, x0, y0, x1, y1, 2.1, 2.7, grad(g, x0, y0, x1, y1, [[0, sh(armC, 22)], [1, sh(armC, -42)]])); g.fillStyle = trimC; g.beginPath(); g.ellipse(x1, y1, 2.8, 1, 0, 0, TAU); g.fill(); };
    const weaponHand = school === "oscuridad" ? 1 : 0;
    if (view === "right") {
      const sx = 0.6, sy = -25, hxp = 4.6 + (castUp ? 1.5 : 0), hyp = castUp ? -24 : -17.2;
      limb(g, sx, sy, hxp, hyp, 1.9, 2.3, grad(g, 0, sy, 0, hyp, [[0, sh(armC, 22)], [1, sh(armC, -40)]])); g.fillStyle = trimC; g.beginPath(); g.arc(hxp, hyp, 2.1, 0, TAU); g.fill(); hand(g, hxp + 0.4, hyp + 0.2, skin);
      S.weapon(g, c, hxp + 0.6, hyp + 0.5);
    } else {
      const ly = -25.6, lx = -B.sw - 0.2, lhx = lx - 1.3 - (view === "down" ? swing * 0.15 : 0), lhy = -16.4 + swing * 0.5;
      sleeve(lx, ly, lhx, lhy); hand(g, lhx - 0.2, lhy + 1.5, skin);
      const rx0 = B.sw + 0.2, rhx = B.sw + 2.8 + (castUp ? 0.8 : 0), rhy = castUp ? -23.5 : -17.4;
      sleeve(rx0, ly, rhx, rhy); S.weapon(g, c, rhx, rhy); hand(g, rhx, rhy + 0.4, skin);
    }
    g.restore();
  }

  window.ArcPuppet = { draw, has, OPT, DEF, LEN, norm, random, setEnabled, get enabled() { return enabled; } };
})();
