// Magos pixel-art "estilo cuento" (32x56) para las 5 escuelas, con genero y aspecto personalizable.
// ArcPixel.draw(g, escuela, aspecto, equipo, {x, y, dir, t, moving, cast, scale, dead})  (x,y = pies)
// aspecto = {g: genero (0 hombre, 1 mujer), s: piel, e: ojos, hs: peinado, hc: color de pelo, x: adorno}
// El estilo anterior sigue en client/mages.js (se alterna con ArcPixel.setEnabled(false)).
(function () {
  "use strict";
  const W = 32, H = 56, M = Math, KEYS = "arcanos_estilo_v1";
  const mk = (w, h, f) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); g.imageSmoothingEnabled = false; f(g); return c; };
  const R = (g, c, x, y, w, h) => { g.fillStyle = c; const X = M.round(x), Y = M.round(y); g.fillRect(X, Y, M.max(1, M.round(x + w) - X), M.max(1, M.round(y + h) - Y)); };
  function El(g, c, cx, cy, rx, ry) { for (let y = M.floor(cy - ry); y <= M.ceil(cy + ry); y++) { const dy = (y + 0.5 - cy) / ry; if (M.abs(dy) > 1) continue; const hw = M.sqrt(1 - dy * dy) * rx, x0 = M.round(cx - hw), x1 = M.round(cx + hw); if (x1 > x0) R(g, c, x0, y, x1 - x0, 1); } }
  function Poly(g, c, pts) {
    let a = 1e9, b = -1e9; for (const p of pts) { a = M.min(a, p[1]); b = M.max(b, p[1]); }
    for (let y = M.floor(a); y < M.ceil(b); y++) {
      const yy = y + 0.5, xs = [];
      for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; if ((p[1] <= yy && q[1] > yy) || (q[1] <= yy && p[1] > yy)) xs.push(p[0] + (yy - p[1]) / (q[1] - p[1]) * (q[0] - p[0])); }
      xs.sort((u, v) => u - v); for (let i = 0; i + 1 < xs.length; i += 2) { const x0 = M.round(xs[i]), x1 = M.round(xs[i + 1]); if (x1 > x0) R(g, c, x0, y, x1 - x0, 1); }
    }
  }
  const sh = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = v => M.max(0, M.min(255, M.round(v))).toString(16).padStart(2, "0"); return "#" + f((n >> 16) + k) + f(((n >> 8) & 255) + k) + f((n & 255) + k); };

  // ---------- opciones de aspecto ----------
  const OPT = {
    gender: ["Hombre", "Mujer"],
    skin: ["#fbe3cf", "#f3cba6", "#e2ab7c", "#c68e5e", "#9a6a42", "#6b4629"],
    eyes: ["#4a3020", "#2f74d0", "#2f9a52", "#8a52c0", "#d08a1c", "#d8381e"],
    hairC: ["#1e1410", "#4a2a16", "#8a5a2c", "#dcb464", "#d85a28", "#e6e8f0", "#5c7ed0", "#b04a90"],
    hairS: ["Corto", "Largo", "Trenzas", "Puntas", "Moño", "Rapado"],
    extra: ["Ninguno", "Barba", "Cicatriz", "Pintura", "Aros"]
  };
  const DEF = { g: 1, s: 1, e: 5, hs: 0, hc: 4, x: 0, f: 0, b: 0, h: 1 };
  const LEN = { g: 2, s: 6, e: 6, hs: 6, hc: 8, x: 5, f: 3, b: 3, h: 3 };
  function norm(l) { const o = Object.assign({}, DEF, l || {}); if (l && l.g === undefined) o.g = l.b === 1 ? 0 : 1; for (const k in LEN) o[k] = M.max(0, M.min(LEN[k] - 1, o[k] | 0)); return o; }
  function random(rnd) { const o = {}; for (const k of ["g", "s", "e", "hs", "hc"]) o[k] = M.floor(rnd() * LEN[k]); o.x = rnd() < 0.55 ? 0 : M.floor(rnd() * 5); return o; }
  let enabled = true; try { enabled = localStorage.getItem(KEYS) !== "clasico"; } catch (e) {}
  const setEnabled = v => { enabled = !!v; try { localStorage.setItem(KEYS, enabled ? "nuevo" : "clasico"); } catch (e) {} };

  // ---------- colores por escuela ----------
  const BASE = {
    fuego: { robe: "#c42a20", hat: "#b82622", trim: "#f0b020", belt: "#6a3a1a", boot: "#5a3420", stf: "#8a5a2e", glow: "#ff8a22" },
    hielo: { robe: "#3f7fd0", hat: "#5a9ae0", trim: "#eaf6ff", belt: "#24457c", boot: "#dbe9f6", stf: "#a6c8e6", glow: "#7fd8ff" },
    oscuridad: { robe: "#43206a", hat: "#33185a", trim: "#b36bff", belt: "#150a22", boot: "#1c0e2c", stf: "#3a2050", glow: "#e060ff" },
    luz: { robe: "#f1ece0", hat: "#ffe27a", trim: "#f0c040", belt: "#e8b838", boot: "#d8c890", stf: "#e8c25a", glow: "#fff6c0" },
    druida: { robe: "#4a8a38", hat: "#4aa040", trim: "#c8e890", belt: "#6a4420", boot: "#8a6a3a", stf: "#6a4a2a", glow: "#8aff60" },
    tormenta: { robe: "#34479c", hat: "#2c3880", trim: "#ffe23a", belt: "#1c2458", boot: "#1c2458", stf: "#4a5a9a", glow: "#fff27a" }
  };
  function pal(school, v) {
    const b = BASE[school], robe = v.b || b.robe, hat = v.h || b.hat, stf = v.w || b.stf;
    return { robe, robeL: sh(robe, 38), robeD: sh(robe, -55), hat, hatL: sh(hat, 38), hatD: sh(hat, -52), trim: b.trim, trimL: sh(b.trim, 45), trimD: sh(b.trim, -62), belt: b.belt, beltL: sh(b.belt, 30), boot: b.boot, bootL: sh(b.boot, 32), stf, stfL: sh(stf, 40), stfD: sh(stf, -45), glow: b.glow };
  }

  // ---------- piezas comunes ----------
  function hairCols(L) { const c = OPT.hairC[L.hc]; return { c, d: sh(c, -45), l: sh(c, 42) }; }
  function shaft(g, P, y0) { R(g, P.stfD, 20.4, y0, 2.4, 52.6 - y0); R(g, P.stf, 20.4, y0, 1.6, 52.6 - y0); R(g, P.stfL, 20.6, y0 + 1.5, 1, 50 - y0); R(g, P.stfD, 20.4, 25, 2.4, 1); R(g, P.stfD, 20.4, 40, 2.4, 1); }
  function holder(g, P, dy) { Poly(g, P.trimD, [[19, 10 + dy], [24, 10 + dy], [23, 13 + dy], [20.2, 13 + dy]]); Poly(g, P.trim, [[19.2, 10 + dy], [23.4, 10 + dy], [22.4, 12.4 + dy], [20.4, 12.4 + dy]]); R(g, P.trimL, 19.6, 10 + dy, 2, 1); }
  const WEAPON = {
    fuego(g, P, dy, fl) {
      shaft(g, P, 11.5 + dy); holder(g, P, dy); const w = fl;
      Poly(g, "#d8481a", [[19.4, 10 + dy], [18.4, 6.4 + dy], [20.2, 3 - w + dy], [21.2, 5.4 + dy], [22.6, 1.6 + w + dy], [24.2, 5.6 + dy], [24.8, 10 + dy]]);
      Poly(g, "#ff8a22", [[20, 10 + dy], [19.4, 7 + dy], [20.8, 4.6 + dy], [21.8, 6 + dy], [22.8, 3.6 + w + dy], [23.8, 7 + dy], [23.6, 10 + dy]]);
      Poly(g, "#ffd24a", [[20.8, 10 + dy], [20.6, 7.8 + dy], [21.8, 6 + dy], [22.8, 7.8 + dy], [22.6, 10 + dy]]); R(g, "#fff4b8", 21.4, 8 + dy, 1.4, 2);
      R(g, "#ffd24a", 26, 3 + w + dy, 1, 1); R(g, "#ffb030", 18, 2 + w + dy, 1, 1); R(g, "#ffd24a", 25.6, 7 + dy, 1, 1); R(g, "#ff8a22", 24.4, 0.4 + w + dy, 1, 1);
    },
    hielo(g, P, dy, fl) {
      shaft(g, P, 12 + dy); Poly(g, "#5a7a9a", [[19.6, 12.6 + dy], [20.6, 10.4 + dy], [22.6, 10.4 + dy], [23.6, 12.6 + dy]]);
      Poly(g, "#2a6ac8", [[21.6, 1 + dy], [24.4, 6 + dy], [21.6, 11 + dy], [18.8, 6 + dy]]); Poly(g, "#7fd8ff", [[21.6, 2.2 + dy], [23.4, 6 + dy], [21.6, 9.8 + dy], [19.8, 6 + dy]]); R(g, "#ffffff", 20.6, 3.6 + dy, 1, 2.6); R(g, "#cfeeff", 22.2, 6.4 + dy, 1, 1.6);
      R(g, "#ffffff", 25.8, 3 + fl + dy, 1, 1); R(g, "#bfe8ff", 17.4, 8 - fl + dy, 1, 1); R(g, "#ffffff", 26, 9 + dy, 1, 1); R(g, "#bfe8ff", 18, 2 + fl + dy, 1, 1);
    },
    oscuridad(g, P, dy, fl) {
      shaft(g, P, 11.5 + dy); Poly(g, "#6a3a98", [[18.6, 7 + dy], [20, 12.4 + dy], [23.2, 12.4 + dy], [24.6, 7 + dy], [23.6, 10 + dy], [19.6, 10 + dy]]);
      El(g, "#5a1a98", 21.6, 6.2 + dy, 2.9, 2.9); El(g, "#b36bff", 21.6, 6.2 + dy, 2, 2); El(g, "#f0c8ff", 21.8, 6 + dy, 0.9, 0.9);
      R(g, "#b36bff", 25.4, 3 + fl + dy, 1, 1); R(g, "#e060ff", 17.6, 2 + dy, 1, 1); R(g, "#b36bff", 26, 7 - fl + dy, 1, 1); R(g, "#e060ff", 18.4, 9 + fl + dy, 1, 1);
    },
    luz(g, P, dy, fl) {
      shaft(g, P, 11.5 + dy); const r = fl ? 4.6 : 4;
      for (let i = 0; i < 8; i++) { const a = i * M.PI / 4; R(g, i % 2 ? P.trim : "#fff6c0", 21.6 + M.cos(a) * r - 0.5, 6.4 + dy + M.sin(a) * r - 0.5, 1, 1); }
      El(g, P.trimD, 21.6, 6.4 + dy, 3.3, 3.3); El(g, P.trim, 21.6, 6.4 + dy, 2.8, 2.8); El(g, "#fff6c0", 21.6, 6.4 + dy, 1.7, 1.7);
    },
    druida(g, P, dy, fl) {
      shaft(g, P, 12 + dy); R(g, P.stfD, 19.8, 20, 1, 2); R(g, P.stfD, 23, 30, 1, 2); R(g, P.stfD, 19.8, 38, 1, 2);
      Poly(g, P.stfD, [[20.4, 12.6 + dy], [18.6, 5.6 + dy], [19.8, 5.6 + dy], [21.6, 11 + dy]]); Poly(g, P.stfD, [[22.8, 12.6 + dy], [24.6, 5.6 + dy], [23.4, 5.6 + dy], [21.8, 11 + dy]]); Poly(g, P.stf, [[20.8, 12 + dy], [19.4, 6.4 + dy], [20.2, 6.4 + dy], [21.8, 11.4 + dy]]);
      El(g, "#3a9a2a", 21.6, 5.4 + dy, 2.2, 2.2); El(g, "#8aff60", 21.6, 5.4 + dy, 1.6, 1.6); R(g, "#f4ffd0", 21.2, 5 + dy, 1, 1);
      Poly(g, "#3a7a2a", [[18.4, 4 + dy], [16.6, 2.4 + dy], [18.6, 2.8 + dy]]); Poly(g, "#74b850", [[24.8, 4 + dy], [26.6, 2.4 + dy], [24.6, 2.8 + dy]]); R(g, "#d8ffb0", 26 + fl, 7 + dy, 1, 1); R(g, "#8aff60", 17.4, 8 - fl + dy, 1, 1);
    }
  };

  // ---------- bordes de la tunica ----------
  const HEM = {
    fuego(g, P, x0, x1, s) {
      R(g, P.trimD, x0, 47.6, x1 - x0, 1.6); R(g, P.trim, x0, 46.6, x1 - x0, 1.4);
      for (let x = x0 + 0.4, i = 0; x < x1 - 1.5; x += 2.8, i++) { Poly(g, P.trim, [[x, 46.6], [x + 1.4, 43.6 + (i % 2)], [x + 2.8, 46.6]]); Poly(g, P.trimL, [[x + 0.8, 46.4], [x + 1.4, 44.8 + (i % 2)], [x + 2, 46.4]]); }
      R(g, P.trimL, x0 + 0.6, 46.6, x1 - x0 - 1, 0.7);
    },
    hielo(g, P, x0, x1) {
      R(g, "#cfe4f6", x0, 46.4, x1 - x0, 2.4); R(g, "#ffffff", x0, 46.4, x1 - x0, 1.2); for (let x = x0 + 1; x < x1 - 1; x += 3) R(g, "#9ac4e8", x, 47.6, 1, 1);
      for (let x = x0 + 0.6, i = 0; x < x1 - 2; x += 2.9, i++) Poly(g, i % 2 ? "#dff0ff" : "#ffffff", [[x, 48.4], [x + 2.4, 48.4], [x + 1.2, 50.6 - (i % 2)]]);
    },
    oscuridad(g, P, x0, x1) {
      R(g, P.trim, x0 + 1, 45.4, x1 - x0 - 2, 1); for (let x = x0 + 2; x < x1 - 2; x += 3) R(g, P.glow, x, 43.4, 1, 1.6);
      for (let x = x0, i = 0; x < x1; x += 2.6, i++) g.clearRect(M.round(x), 49 - (i % 3 === 0 ? 2.4 : i % 2 ? 1 : 0), 1, 3);
      R(g, P.robeD, x0 + 4, 47, 1, 2); R(g, P.robeD, x1 - 6, 46, 1, 3);
    },
    luz(g, P, x0, x1) {
      R(g, P.trimD, x0, 47.8, x1 - x0, 1.4); R(g, P.trim, x0, 46.8, x1 - x0, 1.4); R(g, P.trimL, x0, 46.8, x1 - x0, 0.6);
      for (let x = x0 + 1.4; x < x1 - 1; x += 3) { R(g, P.trim, x, 44.8, 1, 2); R(g, P.trimL, x, 44.8, 1, 1); }
    },
    druida(g, P, x0, x1) {
      R(g, "#6a4420", x0, 46.4, x1 - x0, 1); for (let x = x0 + 0.4, i = 0; x < x1 - 2; x += 2.8, i++) { Poly(g, i % 2 ? "#74b850" : "#3a7a2a", [[x, 46.6], [x + 2.8, 46.6], [x + 1.4, 50]]); R(g, "#2a5a24", x + 1.2, 47.6, 1, 1.4); }
      R(g, "#f2a3b8", x0 + 3, 45.4, 1, 1); R(g, "#ffe27a", x1 - 5, 45.4, 1, 1);
    }
  };
  // ---------- adornos del pecho y cuello ----------
  const CHEST = {
    fuego(g, P) { for (const y of [26.8, 29.2]) { R(g, P.trimD, 13.4, y, 2, 1.6); R(g, P.trim, 13.4, y, 1.6, 1.3); R(g, P.trimL, 13.4, y, 0.8, 0.7); } },
    hielo(g, P) { R(g, P.trim, 14, 26.4, 1, 4.6); R(g, P.trim, 12.2, 28.2, 4.6, 1); for (const [x, y] of [[12.8, 26.8], [16, 26.8], [12.8, 30], [16, 30]]) R(g, P.trimL, x, y, 1, 1); },
    oscuridad(g, P) { Poly(g, P.trim, [[14.5, 25.8], [17, 28.4], [14.5, 31], [12, 28.4]]); Poly(g, P.robeD, [[14.5, 27], [15.8, 28.4], [14.5, 29.8], [13.2, 28.4]]); R(g, P.glow, 14, 28, 1, 1); },
    luz(g, P) { for (const [x, y] of [[14, 25.4], [14, 30.6], [11.6, 28], [16.4, 28]]) R(g, P.trim, x, y, 1, 1); El(g, P.trimD, 14.5, 28.2, 2.2, 2.2); El(g, P.trim, 14.5, 28.2, 1.8, 1.8); El(g, "#fff6c0", 14.5, 28.2, 1, 1); },
    druida(g, P) { Poly(g, "#6a4420", [[9.6, 25.4], [11, 25.4], [18.6, 31.6], [17.2, 32]]); El(g, "#3a7a2a", 13.2, 28.4, 2.2, 1.3); El(g, "#74b850", 16, 28, 2.2, 1.3); R(g, "#f2a3b8", 14.6, 28, 1.6, 1.6); R(g, "#ffe27a", 15, 28.3, 1, 1); }
  };
  function collar(g, P, S, hx) {
    if (S === "hielo") { El(g, "#cfe4f6", hx, 24.6, 5.6, 2); El(g, "#ffffff", hx, 24.2, 5.2, 1.5); R(g, "#9ac4e8", hx - 2, 25.2, 1, 1); R(g, "#9ac4e8", hx + 2, 24.8, 1, 1); return; }
    if (S === "oscuridad") { Poly(g, P.robeD, [[hx - 5, 23.4], [hx + 5, 23.4], [hx + 6, 27], [hx - 6, 27]]); Poly(g, P.robe, [[hx - 4.4, 23.8], [hx + 4.4, 23.8], [hx + 5, 26.4], [hx - 5, 26.4]]); R(g, P.trim, hx - 4.6, 26.4, 9.2, 0.8); R(g, P.trim, hx - 4.4, 23.6, 1, 2.6); R(g, P.trim, hx + 3.4, 23.6, 1, 2.6); return; }
    if (S === "druida") { Poly(g, "#3a7a2a", [[hx - 5.4, 23.6], [hx, 23.2], [hx - 0.4, 26.4]]); Poly(g, "#74b850", [[hx + 5.4, 23.6], [hx, 23.2], [hx + 0.4, 26.4]]); R(g, "#2a5a24", hx - 3, 24.4, 1, 1); R(g, "#2a5a24", hx + 2.4, 24.4, 1, 1); return; }
    Poly(g, P.trimD, [[hx - 4.4, 23.4], [hx + 4.4, 23.4], [hx + 3.6, 26], [hx, 26.8], [hx - 3.6, 26]]); Poly(g, P.trim, [[hx - 4, 23.4], [hx + 4, 23.4], [hx + 3, 25.4], [hx, 26], [hx - 3, 25.4]]); R(g, P.trimL, hx - 3.6, 23.4, 7, 0.6); R(g, P.robeD, hx - 0.4, 24.6, 1.2, 1);
  }

  // ---------- pelo ----------
  function hairBack(g, L, view) {
    const hs = L.hs, f = L.g === 1, { c, d, l } = hairCols(L); if (hs === 5) return;
    if (view === "down") {
      const len = hs === 1 ? (f ? 31 : 28) : (hs === 0 && f) || hs === 2 ? 23.6 : 19.8;
      Poly(g, d, [[7.8, 16], [20.2, 16], [20.8, len - 0.6], [19.2, len], [8.8, len], [7.2, len - 0.6]]); Poly(g, c, [[8, 15], [20, 15], [20.4, len - 1], [19, len - 0.4], [9, len - 0.4], [7.6, len - 1]]); R(g, l, 8.2, 17, 1, M.max(2, len - 18));
      if (hs === 3) { Poly(g, c, [[7.6, 19], [5.4, 15.2], [8.6, 16]]); Poly(g, c, [[20.4, 19], [22.6, 15.2], [19.4, 16]]); }
    } else if (view === "right") {
      const len = hs === 1 ? (f ? 31 : 28) : hs === 0 && f ? 23.6 : 20.6;
      Poly(g, d, [[7, 15.5], [16, 15.5], [16, len], [8.6, len + 0.4], [6.4, len - 2]]); Poly(g, c, [[7.4, 15], [16, 15], [16, len - 0.6], [8.8, len - 0.2], [7, len - 2]]); R(g, l, 8, 17, 1, M.max(2, len - 18));
      if (hs === 2) { for (let i = 0; i < 5; i++) { R(g, i % 2 ? c : l, 5.4 + (i % 2) * 0.4, 20 + i * 2, 2.6, 2.2); R(g, d, 5.4, 20 + i * 2, 2.6, 0.5); } R(g, "#f0c040", 5.6, 30, 2.2, 1); }
      if (hs === 4) { El(g, d, 6.4, 17.6, 2.7, 2.7); El(g, c, 6.4, 17.4, 2.4, 2.4); R(g, l, 5.6, 16.6, 1, 1); }
      if (hs === 3) { Poly(g, c, [[7.6, 21], [4.4, 18.4], [8, 18]]); Poly(g, c, [[8, 17], [5, 13.6], [9.6, 14.6]]); }
    }
  }
  function hairSide(g, L, view) {     // mechones y trenzas que caen por delante (vista frontal)
    const { c, d, l } = hairCols(L);
    if (L.hs === 1) for (const sx of [7.2, 19.4]) { Poly(g, d, [[sx, 20], [sx + 2, 20], [sx + 1.8, 31], [sx - 0.2, 31]]); Poly(g, c, [[sx + 0.2, 20], [sx + 1.8, 20], [sx + 1.4, 30.6], [sx, 30.6]]); R(g, l, sx + 0.2, 22, 0.8, 6); }
    if (L.hs === 2) for (const sx of [7, 19.6]) { for (let i = 0; i < 5; i++) { R(g, d, sx, 21 + i * 2, 2.2, 2.2); R(g, i % 2 ? c : l, sx + 0.2, 21 + i * 2, 1.8, 1.8); } R(g, "#f0c040", sx, 31, 2.2, 1); }
  }
  function bangs(g, L, view, hx) {
    const { c, d, l } = hairCols(L), f = L.g === 1; if (L.hs === 5) return;
    if (view === "down") {
      if (L.hs === 3) Poly(g, c, [[8.6, 19], [8.2, 13], [11, 11], [14, 10.6], [18, 11], [19.8, 13.4], [19.6, 19.4], [18.4, 16.2], [17, 18.4], [15.6, 15.4], [14, 17.8], [12.4, 15.4], [11, 18.4], [9.8, 16.2]]);
      else Poly(g, c, [[8.6, f ? 19 : 17.6], [8.2, 13], [11, 11], [14, 10.6], [18, 11], [19.8, 13.4], [19.6, f ? 19.4 : 18], [18.2, 15.8], [16.4, 14.6], [14.6, 16], [13, 14.6], [11.4, 16], [9.8, 17.8]]);
      Poly(g, l, [[9, 14], [11, 12], [13.4, 12], [12, 13.6], [10, 15]]); R(g, d, 17, 13, 3, 1);
    } else if (view === "right") {
      Poly(g, c, [[9.4, f ? 19 : 17.6], [9, 13], [11.4, 11], [15.4, 10.6], [19, 11.4], [20.6, 14], [20, 17.4], [18, 15.6], [16, 14.6], [13.4, 16], [11.4, 17.4]]); Poly(g, l, [[10.4, 14], [12.4, 12], [14.8, 12], [13, 13.6], [11.4, 15]]);
    }
  }

  // ---------- cabeza ----------
  function face(g, S, P, L, view, o) {
    const f = L.g === 1, skin = OPT.skin[L.s], skinD = sh(skin, -34), eye = OPT.eyes[L.e], hx = view === "right" ? 15.8 : 14, { c } = hairCols(L), glow = S === "oscuridad";
    R(g, skinD, hx - 1.2, 22.4, 2.4, 1.6);
    if (view === "right") { El(g, skin, 15.8, 18.2, 4.1, 4.5); R(g, skinD, 12.2, 18, 1, 3); R(g, skin, 19.6, 19, 1, 1.4); } else El(g, skin, 14, 18.2, 4.7, 4.5);
    if (view === "down") { R(g, skinD, 17.6, 18, 1, 3); if (!f) { R(g, skin, 9.4, 20.6, 1, 1.6); R(g, skin, 18.6, 20.6, 1, 1.6); } }
    if (glow) {                                                         // la cara queda en sombras bajo la capucha
      El(g, "#14081f", hx + (view === "right" ? 0.8 : 0), 18.6, view === "right" ? 4.6 : 4.9, 4.6);
    }
    const eyeAt = view === "right" ? [16.6] : [10.8, 15.4];
    for (const ex of eyeAt) {
      if (o.bl) { R(g, glow ? P.glow : "#4a1410", ex, 18.6, 3, 1); continue; }
      if (glow) { R(g, P.glow, ex + 0.4, 17.8, 2.2, 1.6); R(g, "#ffd8ff", ex + 0.4, 17.8, 1, 1); continue; }
      R(g, "#4a1410", ex, f ? 16.6 : 17, 3, 1); R(g, eye, ex + 0.4, f ? 17.6 : 18, 2.2, f ? 2.2 : 1.8); R(g, sh(eye, -60), ex + 0.4, f ? 19 : 19, 2.2, 0.8); R(g, "#fff", ex + 0.4, f ? 17.6 : 18, 1, 1);
      if (f) { R(g, "#fff1d8", ex + 0.4, 19.8, 2.2, 0.5); R(g, "#4a1410", view === "right" ? ex + 2.6 : (ex < 12 ? ex - 0.6 : ex + 2.8), 16.6, 1, 1); } else R(g, sh(c, -20), ex - 0.2, 15.8, 3.4, 1);
    }
    if (!glow) {
      if (f) { R(g, "#f09a8a", view === "right" ? 15.4 : 9.6, 20.4, 1.4, 1); if (view === "down") R(g, "#f09a8a", 17.2, 20.4, 1.4, 1); R(g, "#b0504a", view === "right" ? 17.8 : 13, 21.6, 2, 1); }
      else R(g, "#a0504a", view === "right" ? 17.8 : 13, 21.8, 2, 0.8);
    }
    const x = L.x;
    if (x === 1) { const hc = hairCols(L); Poly(g, hc.c, view === "right" ? [[12, 21], [19.4, 20.4], [19, 23.4], [14.6, 25], [12.4, 23.2]] : [[9.4, 20.6], [18.6, 20.6], [18, 23.6], [14, 25.6], [10, 23.6]]); if (view !== "right") R(g, skinD, 13, 21.8, 2, 0.8); }
    if (x === 2) { R(g, "#c04040", view === "right" ? 18 : 16.6, 15.6, 1, 4.4); R(g, "#f8b0a0", view === "right" ? 18 : 16.6, 17.6, 1, 0.6); }
    if (x === 3) { R(g, P.trim, view === "right" ? 14.6 : 9.2, 19.6, 2, 0.8); R(g, P.trim, view === "right" ? 14.6 : 9.2, 20.6, 2, 0.8); if (view === "down") { R(g, P.trim, 17.8, 19.6, 2, 0.8); R(g, P.trim, 17.8, 20.6, 2, 0.8); } }
    if (x === 4) { R(g, "#f0c040", view === "right" ? 13 : 8.8, 21.4, 1, 1.4); if (view === "down") R(g, "#f0c040", 19.2, 21.4, 1, 1.4); }
  }

  // ---------- sombreros y adornos de cabeza ----------
  const HEAD = {
    fuego(g, P, view) {
      const ox = view === "right" ? 0.8 : 0;
      El(g, P.hatD, 13.8 + ox, 12, 12.8, 2.9); El(g, P.hat, 13.6 + ox, 11.4, 12.4, 2.4); R(g, P.hatL, 2.4 + ox, 10.8, 5, 0.8);
      Poly(g, P.hat, [[8.8 + ox, 11.6], [19.4 + ox, 11.2], [18.4 + ox, 7], [15.6 + ox, 3.6], [11.6 + ox, 1.6], [12.2 + ox, 5], [10.4 + ox, 8.2]]); Poly(g, P.hatL, [[9.6 + ox, 11], [10.8 + ox, 8], [12.2 + ox, 4.4], [13.6 + ox, 5.4], [12.6 + ox, 9], [11.4 + ox, 11]]); Poly(g, P.hatD, [[16.6 + ox, 11.2], [19.4 + ox, 11.2], [18.4 + ox, 7], [16.6 + ox, 4.6], [16.2 + ox, 8]]);
      Poly(g, P.trimD, [[8.4 + ox, 10.2], [20.4 + ox, 9.8], [20.8 + ox, 12.2], [8.6 + ox, 12.8]]); Poly(g, P.trim, [[8.6 + ox, 10.2], [20.2 + ox, 9.8], [20.4 + ox, 11.6], [8.8 + ox, 12.2]]); R(g, P.trimL, 9 + ox, 10.2, 11, 0.7);
      if (view !== "up") { R(g, P.trimD, 12.6 + ox, 9.4, 3.6, 3.2); R(g, P.trimL, 12.8 + ox, 9.6, 3.2, 2.8); R(g, P.robeD, 13.8 + ox, 10.4, 1.2, 1.2); }
    },
    hielo(g, P, view) {
      const ox = view === "right" ? 1.8 : 0, hx = 14 + ox;
      Poly(g, P.hatD, [[hx - 5.8, 12.6], [hx + 5.8, 12.6], [hx + 4.4, 6], [hx + 1, 3.2], [hx - 4.4, 6]]); Poly(g, P.hat, [[hx - 5.4, 12.2], [hx + 4.6, 12.2], [hx + 3.6, 6.6], [hx + 0.4, 3.8], [hx - 3.8, 6.6]]); Poly(g, P.hatL, [[hx - 4.6, 12], [hx - 3.6, 7.4], [hx - 1.4, 5], [hx - 1.6, 8], [hx - 2.6, 12]]);
      R(g, "#9ac4e8", hx - 1, 8, 1, 1); R(g, "#ffffff", hx + 1.4, 9.4, 1, 1);
      El(g, "#cfe4f6", hx, 12.4, 6.8, 2.2); El(g, "#ffffff", hx, 11.8, 6.4, 1.7); for (const x of [-4, -1.5, 2, 4.4]) R(g, "#9ac4e8", hx + x, 12.6, 1, 1);
      El(g, "#cfe4f6", hx + 1, 3, 2.5, 2.5); El(g, "#ffffff", hx + 0.8, 2.6, 2.2, 2.2); R(g, "#9ac4e8", hx + 1.6, 3.6, 1, 1);
    },
    oscuridad(g, P, view) {
      const ox = view === "right" ? 1 : 0, hx = 14 + ox;
      if (view === "up") { El(g, P.hatD, hx, 16.4, 7.4, 8.6); El(g, P.hat, hx, 16, 6.8, 8); Poly(g, P.hat, [[hx - 5.4, 10], [hx + 5.4, 10], [hx + 6, 6.4], [hx + 3.4, 3.2], [hx - 4, 6]]); R(g, P.hatD, hx, 8, 0.8, 16); R(g, P.trim, hx - 5, 23.4, 10, 0.8); return; }
      Poly(g, P.hat, [[hx - 7, 24.6], [hx - 7.2, 15], [hx - 5, 9], [hx, 7], [hx + 5, 9], [hx + 7.2, 15], [hx + 7, 24.6], [hx + 5.6, 21.4], [hx + 5.6, 15.4], [hx + 3.6, 12.6], [hx - 3.6, 12.6], [hx - 5.6, 15.4], [hx - 5.6, 21.4]]);
      Poly(g, P.hat, [[hx - 4.4, 9], [hx + 4.4, 9], [hx + 7, 5.8], [hx + 4.8, 2.8], [hx + 2, 4.2], [hx - 2, 5.6]]); R(g, P.hatL, hx - 5.4, 14, 1, 7);
      R(g, P.trim, hx - 3.6, 12.2, 7.2, 0.8); R(g, P.trim, hx - 5.6, 14.6, 1, 6.6); R(g, P.trim, hx + 4.6, 14.6, 1, 6.6);
    },
    luz(g, P, view) {
      const ox = view === "right" ? 1.8 : 0, hx = 14 + ox;
      for (let i = 0; i < 44; i++) { const a = i / 44 * M.PI * 2, x = M.round(hx + M.cos(a) * 6.4), y = M.round(5 + M.sin(a) * 1.7); R(g, i % 5 === 0 ? "#fff6c0" : P.trim, x - 0.5, y - 0.5, 1, 1); }
      if (view === "up") { R(g, P.trimD, hx - 5, 13.6, 10, 1.4); R(g, P.trim, hx - 5, 13.2, 10, 1); return; }
      R(g, P.trimD, hx - 5.2, 12.4, 10.4, 1.4); R(g, P.trim, hx - 5.2, 12, 10.4, 1.1); R(g, P.trimL, hx - 4.8, 12, 3, 0.5);
      Poly(g, "#6ac8ff", [[hx, 10.4], [hx + 1.4, 12.6], [hx, 14.2], [hx - 1.4, 12.6]]); R(g, "#ffffff", hx - 0.4, 11.6, 1, 1);
      if (view !== "right") { R(g, P.trimD, hx - 6.4, 12.6, 1.4, 2); R(g, P.trimD, hx + 5, 12.6, 1.4, 2); }
    },
    druida(g, P, view) {
      const ox = view === "right" ? 1.8 : 0, hx = 14 + ox;
      for (const s of [-1, 1]) { const bx = hx + s * 4.6; R(g, "#5a3a1c", bx, 9, 1, 3.4); R(g, "#7a5230", bx + s * 1, 6.4, 1, 3); R(g, "#7a5230", bx + s * 2, 4, 1, 3); R(g, "#7a5230", bx - s * 0.6, 7, 1, 1.6); R(g, "#7a5230", bx + s * 3, 5, 1, 1); }
      R(g, "#4a2a14", hx - 5.6, 12.4, 11.2, 1); R(g, "#6a4420", hx - 5.6, 12.4, 11.2, 0.5);
      for (let x = -5.4, i = 0; x < 5.6; x += 2.2, i++) { Poly(g, i % 2 ? "#74b850" : "#3a9a2a", [[hx + x, 13.2], [hx + x + 1.2, 10.2 - (i % 3 === 0 ? 1 : 0)], [hx + x + 2.4, 13.2]]); R(g, "#2a5a24", hx + x + 1.2, 11.4, 0.6, 1.4); }
      if (view !== "up") { R(g, "#f2a3b8", hx + 1, 10.6, 1.6, 1.6); R(g, "#ffe27a", hx + 1.6, 11.1, 1, 1); }
    }
  };
  function shoulders(g, P, S, view) {            // hombreras / capa segun escuela
    if (S === "luz") { for (const x of view === "right" ? [14.4] : [8.4, 19.8]) { El(g, P.trimD, x, 25.8, 2.6, 1.8); El(g, P.trim, x, 25.4, 2.4, 1.4); R(g, P.trimL, x - 1.6, 24.8, 2, 0.6); } }
    if (S === "druida") { for (const x of view === "right" ? [14.4] : [8.2, 19.8]) { El(g, "#3a7a2a", x, 26, 2.6, 1.6); El(g, "#74b850", x, 25.6, 2.2, 1.2); R(g, "#2a5a24", x, 25, 1, 2); } }
    if (S === "oscuridad") { Poly(g, P.hatD, [[14 - 8.4, 24.6], [14 + 8.4, 24.6], [14 + 9, 28.6], [14 - 9, 28.6]]); R(g, P.trim, 14 - 8.8, 28.2, 17.6, 0.8); }
  }

  // ---------- vistas ----------
  const SHADOW = "rgba(60,30,10,.28)";
  function boots(g, P, S, view, lo, ro, skin) {      // lo / ro = [dx, dy] de pie izquierdo / derecho
    const bare = S === "druida", col = bare ? skin : P.boot, hi = bare ? sh(skin, 22) : P.bootL, dk = bare ? sh(skin, -40) : sh(P.boot, -30);
    const bx = view === "right" ? [10, 15.4] : [8.6, 15.2], bw = view === "right" ? [5, 5.4] : [4.6, 4.6];
    [[lo, 0], [ro, 1]].forEach(([o, i]) => { const x = bx[i] + o[0], y = 49 + o[1]; R(g, dk, x, y + 2.4, bw[i], 1.2); R(g, col, x, y, bw[i], 2.8); R(g, hi, x, y, 1.6, 2.4); if (bare) R(g, dk, x + bw[i] - 1, y + 1.6, 1, 1); });
  }
  function robeBase(g, P, S, view, sway, f) {
    if (view === "right") {
      Poly(g, P.robe, [[10, 33], [19.4, 33], [22.6 + sway, 49], [6.4 + sway, 49], [8 + sway * 0.5, 43]]); Poly(g, P.robeL, [[10.2, 33.4], [12, 33.4], [9 + sway * 0.5, 44], [7.2 + sway * 0.5, 44]]); Poly(g, P.robeD, [[17.4, 33.6], [19.4, 33.6], [22.4 + sway, 48], [20 + sway, 48]]); R(g, P.robeD, 14, 35, 1, 9);
      HEM[S](g, P, 6.4 + sway, 22.6 + sway, "right"); return;
    }
    Poly(g, P.robe, [[7.6, 33], [20.4, 33], [22.2 + sway, 43], [23 + sway, 49], [5 + sway, 49], [5.8 + sway * 0.5, 43]]); Poly(g, P.robeL, [[8, 33.4], [10.2, 33.4], [9 + sway * 0.5, 44], [6.6 + sway * 0.5, 44]]);
    if (view === "down") { R(g, P.robeD, 11.6, 34.6, 1, 10); R(g, P.robeD, 16.4, 34.6, 1, 10); R(g, P.robeD, 19.2, 36, 1, 8); } else { R(g, P.robeD, 14, 34, 1, 11); R(g, P.robeD, 10, 36, 1, 8); R(g, P.robeD, 18, 36, 1, 8); }
    Poly(g, P.robeD, [[18.6, 33.6], [20.4, 33.6], [22.2 + sway, 44], [20.4 + sway, 44]]); HEM[S](g, P, 5 + sway, 23 + sway, view);
  }
  function belt(g, P, S, view, f, x0, x1) {
    R(g, P.belt, x0, 31.4, x1 - x0, 2.2); R(g, P.beltL, x0, 31.4, x1 - x0, 0.7);
    if (view === "down") { R(g, P.trimD, 12.2, 30.8, 3.8, 3.4); R(g, P.trim, 12.4, 31, 3.4, 3); R(g, P.belt, 13.4, 31.8, 1.4, 1.4); R(g, P.trimL, 12.4, 31, 3.4, 0.6); }
    else if (view === "right") { R(g, P.trimD, 16.4, 30.8, 3.4, 3.4); R(g, P.trim, 16.6, 31, 3, 3); R(g, P.belt, 17.4, 31.8, 1.2, 1.2); }
    else { R(g, P.trim, 12.6, 31.2, 3, 1); R(g, P.belt, 16, 33.4, 1.6, 3); R(g, P.beltL, 11, 33.4, 1.6, 2.4); }
  }
  function sleeve(g, P, pts, cuff, handAt, skin, dy) {
    Poly(g, P.robe, pts); Poly(g, P.robeD, [[pts[1][0] - 0.2, pts[1][1] + 1.4], [pts[2][0], pts[2][1]], [pts[3][0] - 1, pts[3][1] + 0.4], [pts[1][0] - 1.4, pts[1][1] + 1.6]]);
    R(g, P.trimD, cuff[0], cuff[1] + 0.2, cuff[2], 2); R(g, P.trim, cuff[0], cuff[1] + 0.2, cuff[2], 1.4); R(g, P.trimL, cuff[0] + 0.4, cuff[1] + 0.2, cuff[2] - 1, 0.6);
  }
  function hand(g, skin, x, y, rx) { El(g, skin, x, y, rx, 2.1); El(g, sh(skin, -30), x + 0.7, y + 0.4, rx * 0.5, 1.5); }

  function front(g, S, P, L, o) {
    const f = L.g === 1, st = o.st, dy = o.cast ? -3 : 0, skin = OPT.skin[L.s], sway = st === 1 ? 0.8 : st === 2 ? -0.8 : 0;
    const tx0 = f ? 9.2 : 8.2, tx1 = f ? 18.8 : 19.8;
    El(g, SHADOW, 14.5, 52.6, 11.5, 2.4);
    if (S !== "oscuridad") hairBack(g, L, "down");
    boots(g, P, S, "down", [0, st === 1 ? -1 : 0], [0, st === 2 ? -1 : 0], skin);
    g.save(); g.translate(0, st ? -1 : 0);
    robeBase(g, P, S, "down", sway, f);
    Poly(g, P.robe, [[tx0, 25], [tx1, 25], [tx1 + 1.2, 32.4], [tx0 - 1.2, 32.4]]); Poly(g, P.robeL, [[tx0 + 0.2, 25.4], [tx0 + 1.8, 25.4], [tx0 + 0.8, 32], [tx0 - 0.6, 32]]); Poly(g, P.robeD, [[tx1 - 1.4, 25.4], [tx1, 25.4], [tx1 + 1, 32], [tx1 - 0.8, 32]]);
    R(g, P.robeD, 13.6, 25.6, 0.8, 6.4); CHEST[S](g, P);
    belt(g, P, S, "down", f, tx0 - 1.2, tx1 + 1.2);
    sleeve(g, P, [[tx0 + 0.2, 25.6], [tx0 - 1.8, 26.6], [tx0 - 3.2, 33.4], [tx0 + 0.4, 33.6], [tx0 + 0.8, 28]], [tx0 - 3.6, 33.2, 4.6], 0, skin);
    hand(g, skin, tx0 - 1.4, 37.2, 1.7);
    shoulders(g, P, S, "down");
    if (S !== "oscuridad") hairSide(g, L, "down");
    WEAPON[S](g, P, dy, o.fl);
    sleeve(g, P, [[tx1 - 0.2, 25.4], [tx1 + 3.4, 26.4], [tx1 + 4.6, 32 + dy * 0.4], [tx1 + 1.4, 33 + dy * 0.4], [tx1 + 0.4, 29]], [tx1 + 1, 32.2 + dy * 0.4, 4.6], 0, skin);
    hand(g, skin, 21.5, 29.4 + dy, 2.3); R(g, sh(skin, -34), 20, 29.8 + dy, 4, 0.6); R(g, sh(skin, -34), 20.4, 30.8 + dy, 3.2, 0.6);
    face(g, S, P, L, "down", o); collar(g, P, S, 14); if (S !== "oscuridad") bangs(g, L, "down", 14); HEAD[S](g, P, "down");
    g.restore();
  }
  function side(g, S, P, L, o) {
    const f = L.g === 1, st = o.st, dy = o.cast ? -3 : 0, skin = OPT.skin[L.s], sway = st === 1 ? 0.6 : st === 2 ? -0.6 : 0;
    El(g, SHADOW, 14.5, 52.6, 9, 2.2);
    if (S !== "oscuridad") hairBack(g, L, "right");
    boots(g, P, S, "right", [st === 1 ? -2 : st === 2 ? 1.6 : 0, st ? (st === 1 ? 0 : -1) : 0], [st === 1 ? 2 : st === 2 ? -1.6 : 0, st === 1 ? -1 : 0], skin);
    g.save(); g.translate(0, st ? -1 : 0);
    robeBase(g, P, S, "right", sway, f);
    Poly(g, P.robe, [[10.6, 25], [18.8, 25], [19.8, 32.6], [9.6, 32.6]]); Poly(g, P.robeD, [[16.6, 25.4], [18.8, 25.4], [19.8, 32], [17.6, 32]]); Poly(g, P.robeL, [[10.8, 25.4], [12.4, 25.4], [11.4, 32], [10, 32]]);
    belt(g, P, S, "right", f, 9.6, 20); R(g, P.trim, 17.8, 26.8, 1.4, 1.4); R(g, P.trim, 17.8, 29.2, 1.4, 1.4);
    shoulders(g, P, S, "right");
    if (L.hs === 1 && S !== "oscuridad") { const { c, d, l } = hairCols(L); Poly(g, d, [[9.6, 20], [12.6, 20], [12.4, f ? 31 : 28], [9.2, f ? 31 : 28]]); Poly(g, c, [[9.8, 20], [12.2, 20], [12, f ? 30.6 : 27.6], [9.6, f ? 30.6 : 27.6]]); R(g, l, 10, 22, 0.8, 6); }
    WEAPON[S](g, P, dy, o.fl);
    sleeve(g, P, [[11, 25.6], [18, 26], [20.8, 31 + dy * 0.4], [18.4, 32.8 + dy * 0.4], [14.4, 29]], [17.6, 31 + dy * 0.4, 4.2], 0, skin);
    hand(g, skin, 21.2, 29.4 + dy, 2.2); R(g, sh(skin, -34), 20, 30 + dy, 3.4, 0.6);
    face(g, S, P, L, "right", o); collar(g, P, S, 15.2); if (S !== "oscuridad") bangs(g, L, "right", 15.8); HEAD[S](g, P, "right");
    g.restore();
  }
  function back(g, S, P, L, o) {
    const f = L.g === 1, st = o.st, dy = o.cast ? -3 : 0, skin = OPT.skin[L.s], sway = st === 1 ? 0.8 : st === 2 ? -0.8 : 0, { c, d, l } = hairCols(L);
    const tx0 = f ? 9.2 : 8.2, tx1 = f ? 18.8 : 19.8;
    El(g, SHADOW, 14.5, 52.6, 11.5, 2.4);
    boots(g, P, S, "up", [0, st === 1 ? -1 : 0], [0, st === 2 ? -1 : 0], skin);
    g.save(); g.translate(0, st ? -1 : 0);
    robeBase(g, P, S, "up", sway, f);
    Poly(g, P.robe, [[tx0, 25], [tx1, 25], [tx1 + 1.2, 32.4], [tx0 - 1.2, 32.4]]); Poly(g, P.robeD, [[tx1 - 1.4, 25.4], [tx1, 25.4], [tx1 + 1, 32], [tx1 - 0.8, 32]]); R(g, P.robeD, 13.6, 25.6, 0.8, 6.4);
    belt(g, P, S, "up", f, tx0 - 1.2, tx1 + 1.2);
    g.save(); g.translate(-15, 0); WEAPON[S](g, P, dy, o.fl); g.restore();
    sleeve(g, P, [[tx1 - 0.2, 25.6], [tx1 + 1.8, 26.6], [tx1 + 3.2, 33.4], [tx1 - 0.4, 33.6], [tx1 - 0.8, 28]], [tx1 - 0.8, 33.2, 4.6], 0, skin); hand(g, skin, tx1 + 1.4, 37.2, 1.7);
    sleeve(g, P, [[tx0 + 0.2, 25.4], [tx0 - 3.2, 26.4], [tx0 - 3.8, 32 + dy * 0.4], [tx0 - 0.6, 33 + dy * 0.4], [tx0 + 0.4, 29]], [tx0 - 4.4, 32.2 + dy * 0.4, 4.6], 0, skin);
    hand(g, skin, 6.5, 29.4 + dy, 2.3);
    shoulders(g, P, S, "up");
    if (S !== "oscuridad") {
      El(g, d, 14, 17, 5.7, 5.6); El(g, c, 14, 16.6, 5.4, 5.2); R(g, l, 10, 14, 2, 1);
      if (L.hs === 5) { El(g, skin, 14, 17, 5.2, 5); El(g, sh(skin, 14), 12, 15, 2, 1.4); }
      if (L.hs === 1) { Poly(g, d, [[8.4, 18], [19.6, 18], [20.4, f ? 31 : 28], [7.6, f ? 31 : 28]]); Poly(g, c, [[8.8, 18], [19.2, 18], [19.8, f ? 30.4 : 27.4], [8.2, f ? 30.4 : 27.4]]); R(g, l, 11, 20, 1, 8); R(g, d, 14, 22, 1, 8); }
      if (L.hs === 2) for (const sx of [9, 17.6]) { for (let i = 0; i < 6; i++) { R(g, d, sx, 21 + i * 1.8, 2.4, 2); R(g, i % 2 ? c : l, sx + 0.2, 21 + i * 1.8, 2, 1.6); } R(g, "#f0c040", sx, 31.6, 2.4, 1); }
      if (L.hs === 4) { El(g, d, 14, 12.6, 3, 3); El(g, c, 14, 12.4, 2.6, 2.6); R(g, l, 13, 11.4, 1, 1); }
      if (L.hs === 3) { Poly(g, c, [[8.4, 19], [6, 16.4], [9.6, 16.4]]); Poly(g, c, [[19.6, 19], [22, 16.4], [18.4, 16.4]]); Poly(g, c, [[11, 13], [13, 9], [15, 13]]); }
      if (L.hs === 0 && f) { Poly(g, d, [[8.4, 18], [19.6, 18], [19.8, 23.6], [8.2, 23.6]]); Poly(g, c, [[8.8, 18], [19.2, 18], [19.4, 23], [8.6, 23]]); }
    }
    HEAD[S](g, P, "up");
    g.restore();
  }

  // =====================================================================================================
  //  ESTILO "FIRE EMBLEM" (GBA): cabeza chica, cara minima (un ojo), capa ancha con borde en dientes, tunica larga sombreada en 3 tonos.
  //  Lienzo FW x FH, pies en y = 44, centro x = 18.  Vistas: down (frente), right (perfil; left = espejo), up (espalda).
  // =====================================================================================================
  const FW = 40, FH = 64, CX = 20;
  const CAPE = { fuego: "#a8261e", hielo: "#3a66cc", oscuridad: "#56506e", luz: "#86bfe8", druida: "#3c8a30" };
  function teeth(x0, x1, yBot, n, deep, ph) {            // puntos de un borde en dientes de sierra, de derecha a izquierda
    const pts = []; for (let i = 0; i <= n; i++) { const x = x1 - (x1 - x0) * i / n, k = (i * 7 + ph) % 3; pts.push([x, yBot - (i % 2 ? 0 : deep + (k === 0 ? 1.4 : 0))]); } return pts;
  }
  function feCape(g, P, S, view, sw, v) {                // capa angosta que cuelga de los hombros (no un ala)
    const c = v.h || CAPE[S], cL = sh(c, 40), cD = sh(c, -50), w = view === "down" || view === "up" ? 1 : 0.9;
    const sh0 = CX - 4.8 * w, sh1 = CX + 4.8 * w, mx = 7.6 * w, ex = 10.6 * w;
    const pts = [[sh0, 22.6], [sh1, 22.6], [CX + mx + sw * 0.4, 36], [CX + ex + sw, 55]].concat(teeth(CX - ex - 0.6 + sw, CX + ex + 0.6 + sw, 59.2, 8, 3.4, S.length));
    pts.push([CX - ex + sw, 55], [CX - mx + sw * 0.4, 36]); Poly(g, c, pts);
    Poly(g, cD, [[sh1 - 2, 24], [sh1, 22.6], [CX + mx, 36], [CX + ex, 55], [CX + ex - 3, 58], [sh1 - 0.4, 40]]);
    Poly(g, cL, [[sh0, 22.6], [sh0 + 1.4, 23.6], [CX - ex + 2, 52], [CX - ex, 56], [CX - ex - 0.2, 55], [CX - mx, 36]]);
    if (S === "oscuridad") { Poly(g, P.glow, [[CX - mx - 0.4, 36], [CX - mx + 0.8, 36], [CX - ex + 1.6, 55], [CX - ex + 0.4, 55]]); Poly(g, P.glow, [[CX + mx - 0.8, 36], [CX + mx + 0.4, 36], [CX + ex + 0.4, 55], [CX + ex - 0.8, 55]]); }
    else if (S === "hielo" || S === "fuego") Poly(g, P.trim, [[CX - mx - 0.4, 36], [CX - mx + 0.8, 36], [CX - ex + 1.6, 55], [CX - ex + 0.4, 55]]);
  }
  function feWeapon(g, P, S, sx, ty, fl, cast) {
    R(g, P.stfD, sx, ty + 4, 1, 59 - ty - 4); R(g, P.stf, sx - 1, ty + 4, 1, 59 - ty - 4); R(g, P.stfD, sx - 1, 40, 2, 1);
    if (S === "fuego") {
      R(g, P.trimD, sx - 2, ty + 3, 4, 2); R(g, P.trim, sx - 2, ty + 3, 4, 1);
      Poly(g, "#d8481a", [[sx - 2, ty + 3], [sx - 3, ty - 1], [sx - 1, ty - 3 - fl], [sx, ty - 1], [sx + 1, ty - 4 + fl], [sx + 3, ty], [sx + 2, ty + 3]]);
      Poly(g, "#ff8a22", [[sx - 1, ty + 3], [sx - 1.6, ty], [sx, ty - 2], [sx + 1.2, ty - 2 + fl], [sx + 2, ty + 3]]); Poly(g, "#ffd24a", [[sx - 0.6, ty + 3], [sx, ty], [sx + 1, ty + 3]]);
    } else if (S === "hielo") {
      R(g, "#5a7a9a", sx - 2, ty + 4, 4, 1); Poly(g, "#2a6ac8", [[sx, ty - 5], [sx + 3, ty], [sx, ty + 5], [sx - 3, ty]]); Poly(g, "#7fd8ff", [[sx, ty - 3.6], [sx + 1.8, ty], [sx, ty + 3.6], [sx - 1.8, ty]]); R(g, "#ffffff", sx - 0.6, ty - 2, 1, 2.4);
    } else if (S === "oscuridad") {
      R(g, "#3a2050", sx - 3, ty + 2, 1, 3); R(g, "#3a2050", sx + 2, ty + 2, 1, 3); El(g, "#5a1a98", sx, ty, 3.2, 3.2); El(g, "#b36bff", sx, ty, 2.2, 2.2); R(g, "#f0c8ff", sx, ty - 1, 1, 1);
    } else if (S === "luz") {
      for (let i = 0; i < 8; i++) { const a = i * M.PI / 4; R(g, i % 2 ? P.trim : "#fff6c0", sx + M.cos(a) * 4.6 - 0.5, ty + M.sin(a) * 4.6 - 0.5, 1, 1); }
      El(g, P.trimD, sx, ty, 3.4, 3.4); El(g, P.trim, sx, ty, 2.8, 2.8); El(g, "#fffbe0", sx, ty, 1.6, 1.6);
    } else {
      R(g, P.stfD, sx - 2, ty + 1, 1, 4); R(g, P.stfD, sx + 1, ty + 1, 1, 4); R(g, P.stf, sx - 3, ty - 2, 1, 4); R(g, P.stf, sx + 2, ty - 2, 1, 4);
      El(g, "#3a9a2a", sx, ty, 2.6, 2.6); El(g, "#8aff60", sx, ty, 1.7, 1.7); R(g, "#f4ffd0", sx - 0.6, ty - 1, 1, 1);
    }
  }
  function feHairBack(g, L, hx, side) {
    const { c, d, l } = hairCols(L), hs = L.hs, f = L.g === 1; if (hs === 5) return;
    const hw = side ? 5 : 5.6, len = hs === 1 ? (f ? 27 : 23) : hs === 2 ? 22 : hs === 0 && f ? 19 : 14.5;
    Poly(g, d, [[hx - hw, 8], [hx + hw, 8], [hx + hw + 0.4, len], [hx - hw - 0.4, len]]); Poly(g, c, [[hx - hw + 0.4, 7], [hx + hw - 0.4, 7], [hx + hw, len - 0.8], [hx - hw, len - 0.8]]); R(g, l, hx - hw + 1, 8, 1, M.max(2, len - 10));
    if (hs === 2) for (const sx of side ? [hx - 5] : [hx - 7, hx + 5]) { for (let i = 0; i < 5; i++) R(g, i % 2 ? c : l, sx, 15 + i * 2, 2, 2); R(g, "#f0c040", sx, 25, 2, 1); }
    if (hs === 3) { Poly(g, c, [[hx - hw, 10], [hx - hw - 3, 6], [hx - hw + 1, 8]]); Poly(g, c, [[hx + hw, 10], [hx + hw + 3, 6], [hx + hw - 1, 8]]); }
    if (hs === 4) { El(g, d, hx, 4.5, 2.8, 2.8); El(g, c, hx, 4.3, 2.4, 2.4); R(g, l, hx - 1, 3.2, 1, 1); }
  }
  function feHead(g, S, P, L, view, o, hx) {            // cabeza chica: cara minima, un solo ojo, pelo y sombrero por escuela
    const f = L.g === 1, skin = OPT.skin[L.s], skinD = sh(skin, -34), eye = OPT.eyes[L.e], { c, d, l } = hairCols(L), dark = S === "oscuridad", side = view === "right", back = view === "up" || view === "ur";
    R(g, skinD, hx - 1.5, 15, 3, 3);                                           // cuello
    if (!back) {
      if (dark) {                                                              // capucha con la cara en sombras
        const hp = [[hx - 6, 19], [hx - 6.4, 11], [hx - 3.6, 5], [hx + 1, 3.4], [hx + 5, 5.4], [hx + 6.6, 11], [hx + 6, 19], [hx + 4, 17], [hx + 4.2, 12], [hx + 2.4, 9], [hx - 2.4, 9], [hx - 4.2, 12], [hx - 4, 17]];
        Poly(g, "#0e0816", [[hx - 4.4, 10], [hx + 4.4, 10], [hx + 4.6, 17], [hx - 4.4, 17]]); Poly(g, sh(CAPE.oscuridad, 6), hp); R(g, P.glow, hx - 4.6, 10.4, 1, 6); R(g, P.glow, hx + 3.8, 10.4, 1, 6); R(g, P.glow, hx - 3.2, 9, 6.4, 1);
        Poly(g, sh(CAPE.oscuridad, -45), [[hx + 2, 5], [hx + 5, 5.4], [hx + 6.6, 11], [hx + 6, 18], [hx + 4.6, 12]]);
        if (!o.bl) { R(g, P.glow, side ? hx + 1.4 : hx - 2.4, 12.4, 1.4, 1.6); R(g, "#ffffff", side ? hx + 1.4 : hx - 2.4, 12.4, 1, 1); if (!side) { R(g, P.glow, hx + 1.2, 12.4, 1.4, 1.6); R(g, "#ffffff", hx + 1.2, 12.4, 1, 1); } }
        return;
      }
      const fx = side ? hx + 1.2 : hx + 0.4;
      Poly(g, skin, [[fx - 4.2, 8], [fx + 4.2, 8], [fx + 4.6, 12], [fx + 3.4, 15.4], [fx - 3, 15.8], [fx - 4.4, 12]]); Poly(g, skinD, [[fx + 3.2, 9], [fx + 4.6, 12], [fx + 3.4, 15.4], [fx + 2.2, 15.6]]); R(g, skinD, fx - 3, 14.6, 4, 1);
      const ex = side ? fx + 2 : fx + 1.6;
      if (o.bl) R(g, "#2a1a26", ex, 12.4, 2, 1); else { R(g, "#2a1a26", ex, 11, 1, 2); R(g, eye, ex, 12.4, 1, 1); R(g, "#2a1a26", ex + 1, 11.4, 1, 1); }
      if (!side && (L.hs === 5 || L.hs === 3)) { if (o.bl) R(g, "#2a1a26", fx - 3, 12.4, 2, 1); else { R(g, "#2a1a26", fx - 2.6, 11, 1, 2); R(g, eye, fx - 2.6, 12.4, 1, 1); } }
      R(g, f ? "#d0707a" : "#a0504a", side ? fx + 3.4 : fx + 0.6, 14, 1, 1);
      if (side) R(g, skin, fx + 4.4, 12, 1, 1.4);
      if (L.x === 1) Poly(g, c, [[fx - 3.4, 13.6], [fx + 3.8, 13.4], [fx + 2.6, 17.4], [fx - 0.4, 18.6], [fx - 3, 16.4]]);
      if (L.x === 2) R(g, "#c04040", fx + 2.4, 9.4, 1, 4);
      if (L.x === 3) { R(g, P.trim, fx - 3, 12.6, 2, 1); R(g, P.trim, fx + 1.4, 12.6, 2, 1); }
      if (L.x === 4) R(g, "#f0c040", fx - 4.4, 14, 1, 2);
      if (L.hs !== 5) {                                                        // flequillo sobre el lado izquierdo (tapa el otro ojo)
        const top = S === "luz" ? 8.4 : 6.4;
        Poly(g, c, [[fx - 4.8, 13.4], [fx - 4.8, 8], [fx - 1.8, top], [fx + 3, top + 0.6], [fx + 5, 9], [fx + 5, 10.4], [fx + 2, 9.6], [fx - 0.6, 11.2], [fx - 1.4, 13.6], [fx - 3, 11.8]]);
        R(g, l, fx - 3.2, 8, 3, 1); R(g, d, fx + 2.4, 9, 2.6, 1);
      }
    } else {                                                                    // espalda de la cabeza
      El(g, d, hx, 11.6, 5.8, 5.4); El(g, c, hx, 11.2, 5.4, 5); R(g, l, hx - 4, 8, 2, 1); if (L.hs === 5) El(g, skin, hx, 11.6, 5, 4.8);
      if (L.hs === 1) { Poly(g, d, [[hx - 6, 14], [hx + 6, 14], [hx + 6.4, f ? 27 : 23], [hx - 6.4, f ? 27 : 23]]); Poly(g, c, [[hx - 5.4, 14], [hx + 5.4, 14], [hx + 5.8, f ? 26.4 : 22.4], [hx - 5.8, f ? 26.4 : 22.4]]); R(g, l, hx - 3, 16, 1, 6); }
    }
    if (view === "ur") { R(g, skin, hx + 4.2, 9.6, 1.8, 4.6); R(g, skinD, hx + 4.2, 12.6, 1.8, 1.6); }
    // sombreros y adornos
    if (S === "fuego") {                                                       // sombrero largo y doblado
      const ox = side ? 0.8 : 0;
      Poly(g, P.hatD, [[hx - 7 + ox, 9.6], [hx + 7 + ox, 9.2], [hx + 5.4 + ox, 5.4], [hx + 8 + ox, 0.4], [hx + 9.6 + ox, -2], [hx + 3 + ox, 2.4], [hx - 3 + ox, 5.6]]);
      Poly(g, P.hat, [[hx - 6.4 + ox, 9], [hx + 6 + ox, 8.6], [hx + 4.6 + ox, 5.6], [hx + 7 + ox, 1], [hx + 8.6 + ox, -1.2], [hx + 3 + ox, 3.2], [hx - 2.6 + ox, 5.8]]); Poly(g, P.hatL, [[hx - 6 + ox, 8.6], [hx - 2 + ox, 5.8], [hx + 3 + ox, 3.8], [hx - 1 + ox, 7.6]]);
      R(g, P.trimD, hx - 7 + ox, 8.4, 14, 2); R(g, P.trim, hx - 7 + ox, 8.4, 14, 1.2); if (!back) R(g, P.trimL, hx - 6 + ox, 8.4, 4, 0.6);
    } else if (S === "hielo") {                                                // gorro azul con piel blanca
      Poly(g, P.hatD, [[hx - 5.8, 9], [hx + 5.8, 9], [hx + 4.6, 4.2], [hx, 2.4], [hx - 4.6, 4.2]]); Poly(g, P.hat, [[hx - 5.4, 8.6], [hx + 4.8, 8.6], [hx + 3.8, 4.6], [hx, 3.2], [hx - 4, 4.6]]); R(g, P.hatL, hx - 3.6, 4.8, 2, 3);
      El(g, "#cfe4f6", hx, 8.8, 6.6, 1.9); El(g, "#ffffff", hx, 8.2, 6.2, 1.4); for (const x of [-4, -1, 2, 4.4]) R(g, "#9ac4e8", hx + x, 9, 1, 1);
      El(g, "#ffffff", hx, 2.4, 2, 2);
    } else if (S === "luz") {                                                  // panuelo blanco con adorno dorado
      Poly(g, "#d8d4c4", [[hx - 6.4, 11], [hx - 5.6, 4.6], [hx + 5.6, 4.6], [hx + 6.4, 11], [hx + 5, 9.4], [hx - 5, 9.4]]); Poly(g, "#fbf8ee", [[hx - 5.8, 10], [hx - 5, 5], [hx + 5, 5], [hx + 5.4, 8], [hx + 4, 8.6], [hx - 4, 8.6]]);
      R(g, P.trimD, hx - 5.6, 8, 11.2, 1.6); R(g, P.trim, hx - 5.6, 8, 11.2, 1); if (!back) { R(g, "#6ac8ff", hx - 0.6 + (side ? 1 : 0), 6.8, 1.6, 2.6); R(g, "#ffffff", hx - 0.6 + (side ? 1 : 0), 7, 1, 1); }
      El(g, P.trim, hx, 3.2, 2.2, 1.2); R(g, "#fff6c0", hx - 1, 2.8, 2, 1);
    } else if (S === "druida") {                                               // corona de hojas con astas
      for (const s2 of [-1, 1]) { const bx = hx + s2 * 5; R(g, "#5a3a1c", bx, 5, 1, 4); R(g, "#7a5230", bx + s2, 2.6, 1, 3); R(g, "#7a5230", bx + 2 * s2, 0.6, 1, 3); R(g, "#7a5230", bx - s2 * 0.6, 3.4, 1, 1.4); }
      R(g, "#4a2a14", hx - 6, 8.4, 12, 1.2); for (let x = -5.6, i = 0; x < 5.6; x += 2.4, i++) { Poly(g, i % 2 ? "#74b850" : "#3a9a2a", [[hx + x, 9], [hx + x + 1.2, 6.4 - (i % 3 === 0 ? 1 : 0)], [hx + x + 2.4, 9]]); }
      if (!back) { R(g, "#f2a3b8", hx + 1, 7.2, 1.6, 1.6); R(g, "#ffe27a", hx + 1.6, 7.6, 1, 1); }
    }
  }
  function feCollar(g, P, S, hx, back) {
    g.save(); g.translate(hx, 0); g.scale(0.78, 1); g.translate(-hx, 0); feCollar0(g, P, S, hx, back); g.restore();
  }
  function feCollar0(g, P, S, hx, back) {
    if (S === "hielo") { El(g, "#cfe4f6", hx, 18.4, 7.4, 2.6); El(g, "#ffffff", hx, 17.8, 7, 2); for (const x of [-4, -1, 2.4, 5]) R(g, "#9ac4e8", hx + x, 19, 1, 1); return; }
    if (S === "oscuridad") { Poly(g, P.glow, [[hx - 7, 17.6], [hx + 7, 17.6], [hx + 8.4, 21], [hx + 5, 22.4], [hx - 5, 22.4], [hx - 8.4, 21]]); Poly(g, sh(CAPE.oscuridad, 10), [[hx - 6, 18], [hx + 6, 18], [hx + 6.6, 20.6], [hx - 6.6, 20.6]]); return; }
    if (S === "druida") { Poly(g, "#3a7a2a", [[hx - 6.4, 18], [hx, 17.4], [hx - 0.4, 21.4]]); Poly(g, "#74b850", [[hx + 6.4, 18], [hx, 17.4], [hx + 0.4, 21.4]]); return; }
    if (!back) { Poly(g, P.trimD, [[hx - 4, 17.6], [hx + 4, 17.6], [hx + 3, 20.4], [hx, 21.4], [hx - 3, 20.4]]); Poly(g, P.trim, [[hx - 3.6, 17.6], [hx + 3.6, 17.6], [hx + 2.6, 19.8], [hx, 20.6], [hx - 2.6, 19.8]]); }
  }
  function feBody(g, S, P, L, o, view) {                 // silueta esbelta (~5.5 cabezas): hombros angostos, tunica casi recta, brazos finos
    const tq = view === "right", back = view === "up" || view === "ur", fr0 = view === "down" || view === "up", st = o.st, skin = OPT.skin[L.s], cast = o.cast, k = fr0 ? 1 : 0.9;
    const sw = st === 1 ? 1 : st === 2 ? -1 : 0, bob = st >= 3 ? -1 : 0, hx = fr0 ? CX : CX + 0.8;   // ciclo: 1 contacto A, 3 paso, 2 contacto B, 4 paso (el cuerpo sube en los pasos)
    const tw = 6 * k, ww = 4 * k, hw = 6.8 * k;           // medio ancho: hombros, cintura, ruedo
    El(g, "#16161f", CX, 59.4, 10, 2.1);    // sombra negra solida en el piso
    if (S !== "oscuridad" && !back) { g.save(); g.translate(0, 3); feHairBack(g, L, hx, false); g.restore(); }
    const bare = S === "druida", bc = bare ? skin : P.boot, bh = bare ? sh(skin, 22) : P.bootL, bd = bare ? sh(skin, -40) : sh(P.boot, -30);
    const dxs = fr0 ? 0 : 1, sp = fr0 ? 0.7 : 3;
    // pies por cuadro [dx, dy] (izq, der): en contacto uno va adelante apoyado y el otro atras con el talon arriba; en el paso el que oscila se levanta
    const FT = { 1: [[sp, 0], [-sp, -1]], 2: [[-sp, -1], [sp, 0]], 3: [[0, -2], [0, 0]], 4: [[0, 0], [0, -2]] }[st] || [[0, 0], [0, 0]];
    const feet = [[CX - 4.6 + dxs + FT[0][0], FT[0][1]], [CX + 1.4 + dxs + FT[1][0], FT[1][1]]];
    const drawFeet = () => { for (const [fx, fy] of feet) { const y = (st ? 55.6 : 56.4) + fy; R(g, bd, fx, y + 2.4, 3.6, 1.6); R(g, bc, fx, y, 3.6, 2.8); R(g, bh, fx, y, 1.2, 2.4); } };
    if (!st) drawFeet();                              // quieto: las botas asoman bajo la tunica; caminando se dibujan por delante para que se vea el paso
    g.save(); g.translate(0, bob);
    feCape(g, P, S, view, sw * 0.6 + (fr0 ? 0 : -1.2), o.v || {});
    // tunica: cuello fino, hombros con pendiente, cintura marcada, ruedo que se abre de a poco
    const sx = (fr0 || !st ? 0 : -1.2) + sw * (fr0 ? 0.5 : 0.4);   // de costado el ruedo queda atras al caminar
    Poly(g, P.robe, [[CX - 2, 20], [CX + 2, 20], [CX + tw, 22.6], [CX + ww, 33], [CX + (ww + hw) / 2, 45], [CX + hw + sx, 57], [CX - hw + sx, 57], [CX - (ww + hw) / 2, 45], [CX - ww, 33], [CX - tw, 22.6]]);
    Poly(g, P.robeL, [[CX - tw, 22.6], [CX - tw + 1.6, 22.2], [CX - ww + 1.2, 33], [CX - hw + 2 + sx, 56], [CX - hw + sx, 57], [CX - (ww + hw) / 2, 45], [CX - ww, 33]]);
    Poly(g, P.robeD, [[CX + tw - 1.8, 22.4], [CX + tw, 22.6], [CX + ww, 33], [CX + hw + sx, 57], [CX + hw - 2.4 + sx, 57], [CX + ww - 1.2, 34]]);
    R(g, P.robeD, CX, 36, 1, 20); Poly(g, P.robeD, [[CX - 3, 46], [CX - 2.2, 46], [CX - 2.8, 56], [CX - 3.6, 56]]);
    const hemY = 55, x0 = CX - hw, x1 = CX + hw;
    if (S === "fuego") { R(g, P.trim, x0 + sx, hemY, x1 - x0, 1.4); for (let x = x0 + 0.6 + sx, i = 0; x < x1 - 2; x += 2.4, i++) Poly(g, P.trim, [[x, hemY], [x + 1.2, hemY - 2 - (i % 2)], [x + 2.4, hemY]]); if (!back) for (const y of [25.4, 28.4]) { R(g, P.trim, CX - 0.4, y, 1.4, 1.2); } }
    else if (S === "hielo") { R(g, "#e8f4ff", x0 + sx, hemY, x1 - x0, 2); R(g, "#ffffff", x0 + sx, hemY, x1 - x0, 1); if (!back) { R(g, P.trim, CX - 0.2, 24.6, 1, 4.4); R(g, P.trim, CX - 1.6, 26, 3.6, 1); } }
    else if (S === "oscuridad") { for (let x = x0 + 1 + sx; x < x1 - 1; x += 2.8) R(g, P.glow, x, hemY, 1, 2.4); R(g, P.trim, x0 + sx, hemY - 1, x1 - x0, 1); if (!back) { R(g, P.glow, CX - 0.4, 44, 1, 2); R(g, P.glow, CX - 1.4, 46, 3, 1); R(g, P.glow, CX - 0.4, 48, 1, 3); R(g, P.glow, CX + 1.6, 49, 1, 1); R(g, P.glow, CX - 2.4, 47, 1, 1); } }
    else if (S === "luz") { R(g, P.trim, x0 + sx, hemY, x1 - x0, 1.4); if (!back) { Poly(g, "#6ab0e8", [[CX - tw + 0.4, 22.6], [CX - tw + 2.6, 22], [CX + ww + 1, 32], [CX + ww - 0.4, 33.4]]); Poly(g, P.trim, [[CX - tw + 2.6, 22], [CX - tw + 3.6, 22.2], [CX + ww + 1.4, 33], [CX + ww + 1, 32]]); } }
    else { for (let x = x0 + 0.4 + sx, i = 0; x < x1 - 2; x += 2.6, i++) Poly(g, i % 2 ? "#74b850" : "#3a7a2a", [[x, hemY], [x + 2.6, hemY], [x + 1.3, hemY + 3]]); if (!back) Poly(g, "#6a4420", [[CX - tw + 0.6, 22.6], [CX - tw + 2, 22.2], [CX + ww + 0.6, 32.4], [CX + ww - 0.8, 33]]); }
    R(g, P.belt, CX - ww - 0.6, 32.4, ww * 2 + 1.2, 1.4); if (!back) R(g, P.trim, CX - 1, 32.2, 2, 1.8);
    // brazos finos pegados al cuerpo
    const ty = cast ? 12 : 17;
    const arm = (xs, xh, up) => {
      const d = xh > xs ? 1 : -1, pts = up ? [[xs, 22.4], [xs + 2.4 * d, 22], [xh + 1.2 * d, 15.6], [xh - 1.2 * d, 15], [xs - 0.4 * d, 26]] : [[xs, 22.8], [xs + 2.2 * d, 24.4], [xh + 0.6 * d, 34.4], [xh - 1.8 * d, 35.2], [xs - 0.4 * d, 28]];
      Poly(g, P.robe, pts); Poly(g, P.robeD, [[pts[1][0], pts[1][1] + 1.6], [pts[2][0], pts[2][1]], [pts[3][0], pts[3][1]], [pts[1][0] - 1.2 * d, pts[1][1] + 1.8]]);
      const cy = up ? 15.4 : 34; R(g, P.trim, xh - 1.8, cy, 3, 1);
      const hy = up ? 13 : 35.6; El(g, skin, xh, hy + 1, 1.5, 1.6); R(g, sh(skin, -30), xh + 0.4, hy + 1.6, 1, 1);
    };
    if (back) { feWeapon(g, P, S, CX - 8.6, ty, o.fl, cast); arm(CX - tw + 0.6, CX - 8.2, cast); arm(CX + tw - 0.6, CX + 7.6, false); }
    else if (tq) { arm(CX - tw * 0.5, CX - 5.6, false); feWeapon(g, P, S, CX + 9, ty, o.fl, cast); arm(CX + tw - 0.6, CX + 8.6, cast); }
    else { arm(CX - tw + 0.6, CX - 8, false); feWeapon(g, P, S, CX + 8.6, ty, o.fl, cast); arm(CX + tw - 0.6, CX + 8.2, cast); }
    g.save(); g.translate(0, 3); feCollar(g, P, S, hx, back); feHead(g, S, P, L, view, o, hx); g.restore();
    g.restore();
    if (st) drawFeet();
  }

  // ---------- cuadros en cache + contorno de tinta ----------
  function ink(c) {
    const w = c.width, h = c.height, id = c.getContext("2d").getImageData(0, 0, w, h), d = id.data, W2 = w + 2, H2 = h + 2, out = new ImageData(W2, H2), o = out.data;
    const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h) ? 0 : d[(y * w + x) * 4 + 3];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (d[i + 3] < 200) continue; const j = ((y + 1) * W2 + x + 1) * 4; o[j] = d[i]; o[j + 1] = d[i + 1]; o[j + 2] = d[i + 2]; o[j + 3] = 255; }
    for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) {
      if (at(x, y) >= 200) continue; let best = -1;
      for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) if (at(x + dx, y + dy) >= 200) best = ((y + dy) * w + x + dx) * 4;
      if (best < 0) continue; const j = ((y + 1) * W2 + x + 1) * 4;
      o[j] = d[best] * 0.16 + 14; o[j + 1] = d[best + 1] * 0.14 + 12; o[j + 2] = d[best + 2] * 0.18 + 20; o[j + 3] = 255;
    }
    return mk(W2, H2, g => g.putImageData(out, 0, 0));
  }
  const cache = {}; let n = 0;
  function frame(school, L, v, view, st, cast, fl, bl) {
    const key = [school, L.g, L.s, L.e, L.hs, L.hc, L.x, v.b || "", v.h || "", v.w || "", view, st, cast ? 1 : 0, fl, bl].join("|");
    if (cache[key]) return cache[key];
    if (++n > 700) { for (const k in cache) delete cache[k]; n = 0; }
    const S = school, P = pal(S, v);
    const body = mk(FW, FH, g => feBody(g, S, P, L, { st, cast, fl, bl, v }, view));
    const id = body.getContext("2d").getImageData(0, 0, FW, FH), d = id.data, sid = new ImageData(FW, FH);
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 0 && d[i + 3] < 200) { sid.data[i] = d[i]; sid.data[i + 1] = d[i + 1]; sid.data[i + 2] = d[i + 2]; sid.data[i + 3] = d[i + 3]; d[i + 3] = 0; }
    const shd = mk(FW, FH, g => g.putImageData(sid, 0, 0)), solid = mk(FW, FH, g => g.putImageData(id, 0, 0));
    const im = mk(FW + 2, FH + 2, g => { g.drawImage(shd, 1, 1); g.drawImage(ink(solid), 0, 0); }); im.ax = CX + 1; im.ay = 61; im.k = 0.86;
    return (cache[key] = im);
  }
  // ---------- hojas PULIDAS A MANO (assets/sprites/pulido/<escuela>.png): si existe, reemplaza al dibujo por codigo de esa escuela ----------
  // formato: 4 columnas (quieto, paso 1, paso 2, lanzar) x 4 filas (frente, 3/4 frontal, 3/4 trasero, espalda), cuadros de 42 x 66 (se descarga desde tools/taller.html)
  const PUL = {};
  const pulReady = Promise.all(Object.keys(BASE).map(k => new Promise(res => { const im = new Image(); im.onload = () => { PUL[k] = im; res(); }; im.onerror = () => res(); im.src = "assets/sprites/pulido/" + k + ".png?v=" + Date.now(); })));
  function drawPul(g, im, o) {
    const dir = o.dir || "down", t = o.t || 0, flip = /left$/.test(dir), row = dir === "down" ? 0 : dir === "up" ? 3 : dir.indexOf("up") === 0 ? 2 : 1;
    const col = o.cast ? 3 : o.moving ? (M.floor(t / 150) % 2 ? 1 : 2) : 0, fw = im.width / 4, fh = im.height / 4, s = (o.scale || SCALE) * 0.86;
    g.save(); g.imageSmoothingEnabled = false; g.translate(o.x, o.y);
    if (o.dead) { g.translate(0, -5); g.rotate(-M.PI / 2); g.globalAlpha *= 0.92; }
    if (flip) g.scale(-1, 1);
    g.drawImage(im, col * fw, row * fh, fw, fh, -(fw / 2) * s, -(fh - 5) * s, fw * s, fh * s); g.restore();
  }
  const has = school => enabled && !!BASE[school];
  const SCALE = 0.75, TOP = 47;
  function draw(g, school, look, vis, o) {
    if (PUL[school]) return drawPul(g, PUL[school], o);
    const L = norm(look), v = vis || {}, dir = o.dir || "down", flip = /left$/.test(dir), view = dir === "up" ? "up" : dir === "down" ? "down" : dir.indexOf("up") === 0 ? "ur" : "right", t = o.t || 0;
    const st = o.moving ? [1, 3, 2, 4][M.floor(t / 130) % 4] : 0, fl = M.floor(t / 180) % 2, bl = (t % 4800) > 4650 ? 1 : 0;
    const im = frame(school, L, v, view, st, !!o.cast, fl, bl), s = (o.scale || SCALE) * (im.k || 1);
    g.save(); g.imageSmoothingEnabled = false; g.translate(o.x, o.y);
    if (o.dead) { g.translate(0, -5); g.rotate(-M.PI / 2); g.globalAlpha *= 0.92; }
    if (flip) g.scale(-1, 1);
    g.drawImage(im, -im.ax * s, -im.ay * s, im.width * s, im.height * s); g.restore();
  }
  const CM = window.ChibiMago;                                  // estilo chibi (client/chibi.js): reemplaza al dibujo anterior
  window.ArcPixel = CM
    ? { ready: pulReady, draw: CM.draw, frameOf: (school, look, vis, view, st, cast) => CM.frame(school, look, view === "up" ? "back" : view === "down" ? "front" : "side", st ? (st % 2 ? 1 : 2) : 0, cast), has, OPT: CM.OPT, DEF: CM.DEF, LEN, norm: CM.norm, random: CM.random, setEnabled, SCALE: 0.75, TOP: CM.TOP, get enabled() { return enabled; } }
    : { ready: pulReady, draw, frameOf: (school, look, vis, view, st, cast, fl) => frame(school, norm(look), vis || {}, view, st, !!cast, fl || 0, 0), has, OPT, DEF, LEN, norm, random, setEnabled, SCALE, TOP, get enabled() { return enabled; } };
})();
