// Magos estilo "chibi" a la Ragnarok Online: cabeza grande, ojos grandes con brillo, pelo con volumen, ropa con detalles.
// Se dibuja por codigo (pixel a pixel) en un lienzo de 24x32. Cada escuela tiene su pelo, sombrero/capucha, tunica y arma.
(function () {
  "use strict";
  const W = 24, H = 32;
  const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const sh = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(v + k))).toString(16).padStart(2, "0"); return "#" + f(n >> 16) + f((n >> 8) & 255) + f(n & 255); };
  function El(g, c, cx, cy, rx, ry) { for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) { const dy = (y + 0.5 - cy) / ry; if (Math.abs(dy) > 1) continue; const hw = Math.sqrt(1 - dy * dy) * rx, x0 = Math.round(cx - hw), x1 = Math.round(cx + hw); if (x1 > x0) R(g, c, x0, y, x1 - x0, 1); } }
  function Poly(g, c, pts) {
    let a = 1e9, b = -1e9; for (const p of pts) { a = Math.min(a, p[1]); b = Math.max(b, p[1]); }
    for (let y = Math.floor(a); y < Math.ceil(b); y++) {
      const yy = y + 0.5, xs = [];
      for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; if ((p[1] <= yy && q[1] > yy) || (q[1] <= yy && p[1] > yy)) xs.push(p[0] + (yy - p[1]) / (q[1] - p[1]) * (q[0] - p[0])); }
      xs.sort((u, v) => u - v); for (let i = 0; i + 1 < xs.length; i += 2) { const x0 = Math.round(xs[i]), x1 = Math.round(xs[i + 1]); if (x1 > x0) R(g, c, x0, y, x1 - x0, 1); }
    }
  }
  const PAL = {
    fuego:     { skin: "#f6d0a8", hair: "#c8441a", iris: "#e8501a", robe: "#c0301c", trim: "#ffd24a", belt: "#5a2a14", hat: "#a82418", boots: "#4a2414", rod: "#6a4a2a" },
    hielo:     { skin: "#f8dcc8", hair: "#cfe6ff", iris: "#2a8ae8", robe: "#4a8ad8", trim: "#ffffff", belt: "#2a4a80", hat: "#6aa8e8", boots: "#e8f4ff", rod: "#e8f4ff" },
    oscuridad: { skin: "#d8b8c8", hair: "#241638", iris: "#e060ff", robe: "#3a1a58", trim: "#b36bff", belt: "#150a22", hat: "#2a1244", boots: "#150a22", rod: "#4a2070" },
    luz:       { skin: "#fbe0c4", hair: "#f4d878", iris: "#e8a820", robe: "#f4f0e4", trim: "#f0c040", belt: "#e8b838", hat: "#ffe27a", boots: "#d8c890", rod: "#e8c25a" },
    druida:    { skin: "#e8c498", hair: "#7a4a24", iris: "#4aa040", robe: "#4a8a38", trim: "#c8e890", belt: "#6a4420", hat: "#4aa040", boots: "#8a6a3a", rod: "#6a4a2a" }
  };

  // ---- partes comunes ----
  function robeShape(g, c, dir, fr) {
    const sw = fr ? 1 : 0, L = dir === "right" ? 6 : 5, Rr = dir === "right" ? 18 : 19;
    Poly(g, sh(c, -40), [[8, 17], [16, 17], [Rr + sw, 30], [L - sw, 30]]);                       // sombra base
    Poly(g, c, [[8, 17], [15.2, 17], [Rr + sw - 1, 30], [L - sw, 30]]);
    Poly(g, sh(c, 38), [[9, 18], [11, 18], [10, 29], [7, 29]]);                                   // luz a la izquierda
  }
  function arms(g, c, skin, dir, cast, hand) {
    if (dir === "right") { Poly(g, sh(c, -15), [[11, 18], [15, 18], [16, 25], [12, 26]]); Poly(g, c, [[11, 18], [14, 18], [15, 24], [12, 25]]); El(g, skin, 15, 25.5, 1.8, 1.8); return; }
    const up = cast ? 3 : 0;
    Poly(g, sh(c, -15), [[3, 19], [8, 18], [7, 26], [3, 25]]); Poly(g, c, [[3.5, 19], [7.5, 18.5], [6.5, 25], [3.5, 24.5]]); El(g, skin, 4.5, 26, 1.8, 1.7);
    Poly(g, sh(c, -15), [[16, 18], [21, 19], [21, 25 - up], [17, 26 - up]]); Poly(g, c, [[16.5, 18.5], [20.5, 19], [20.5, 24.5 - up], [17.5, 25.5 - up]]); El(g, skin, hand.x, 26 - up, 1.8, 1.7);
  }
  function feet(g, c, dir, fr, bare, skin) {
    const a = fr ? -1 : 0, b = fr ? 0 : -1, col = bare ? skin : c;
    if (dir === "right") { R(g, sh(col, -30), 8, 30 + a, 4, 2); R(g, col, 8, 30 + a, 4, 1); R(g, sh(col, -30), 12, 30 + b, 4, 2); R(g, col, 12, 30 + b, 4, 1); return; }
    R(g, sh(col, -30), 7, 30 + a, 4, 2); R(g, col, 7, 30 + a, 4, 1); R(g, sh(col, -30), 13, 30 + b, 4, 2); R(g, col, 13, 30 + b, 4, 1);
  }
  function eyes(g, P, dir, cast) {
    const ink = "#2a1a1a", ir = P.iris, one = (x, y) => { R(g, ink, x, y, 2, 1); R(g, ir, x, y + 1, 2, 2); R(g, sh(ir, -50), x, y + 2, 2, 1); R(g, "#fff", x, y + 1, 1, 1); };
    if (dir === "down") { one(8, 11); one(14, 11); R(g, "#f08a8a", 7, 14, 2, 1); R(g, "#f08a8a", 15, 14, 2, 1); R(g, "#a04040", 11, 15, 2, 1); }
    else if (dir === "right") { one(15, 11); R(g, "#f08a8a", 14, 14, 2, 1); R(g, "#a04040", 17, 15, 1, 1); R(g, sh(P.skin, -35), 19, 13, 1, 1); }
    if (cast) { R(g, "#fff", 9, 10, 1, 1); }
  }
  function head(g, P, dir, hairStyle, cast) {
    const skin = P.skin, hr = P.hair, hl = sh(P.hair, 45), hd = sh(P.hair, -40);
    if (dir === "up") { El(g, hd, 12, 11.5, 7.4, 6.8); El(g, hr, 12, 11, 7, 6.4); El(g, hl, 10, 8.5, 3, 2); return; }
    if (dir === "right") {
      El(g, hd, 10.5, 11.5, 7.2, 6.8); El(g, hr, 10.5, 11, 6.8, 6.4);                                // melena atras
      El(g, sh(skin, -25), 14, 12.4, 5, 4.9); El(g, skin, 14, 12, 4.9, 4.6); El(g, sh(skin, 18), 15, 10.4, 2.4, 1.4);
      Poly(g, hr, [[8, 6], [17, 6.5], [18.5, 9], [16, 9.5], [14, 8], [11, 9.5], [8, 10]]); Poly(g, hl, [[9, 6.5], [13, 6.5], [11, 8], [9, 8.5]]);
      eyes(g, P, dir, cast); return;
    }
    El(g, hd, 12, 11.5, 7.4, 6.8); El(g, hr, 12, 11, 7, 6.4);                                          // pelo detras de la cara
    El(g, sh(skin, -25), 12, 12.4, 5.6, 4.9); El(g, skin, 12, 12, 5.5, 4.6); El(g, sh(skin, 15), 12, 10.2, 3.2, 1.2);
    Poly(g, hr, [[5, 8], [12, 5.5], [19, 8], [18.5, 10.5], [16, 9], [13.5, 10.2], [12, 8.6], [10.5, 10.2], [8, 9], [5.5, 10.5]]);   // flequillo
    Poly(g, hl, [[7, 7], [11, 6], [10, 8], [7.5, 8.8]]);
    eyes(g, P, dir, cast);
  }

  // ---- armas ----
  function weapon(school, g, P, v, dir, fr, cast, hx) {
    const rod = v.w || P.rod, up = cast ? 3 : 0, y0 = 25 - up, bob = 0;
    if (school === "fuego") {                                                      // baculo con llama
      R(g, sh(rod, -30), hx, y0 - 17, 2, 22 + up); R(g, sh(rod, 35), hx, y0 - 17, 1, 22 + up); R(g, "#ffd24a", hx - 1, y0 - 1, 4, 1);
      El(g, "#a82418", hx + 1, y0 - 19, 3.4, 3.4); El(g, "#ff7a2a", hx + 1, y0 - 19, 2.7, 2.7); El(g, "#ffd24a", hx + 1, y0 - 19, 1.5, 1.5);
      Poly(g, "#ff5a1a", [[hx - 1.5, y0 - 21], [hx + 3.5, y0 - 21], [hx + 1 + (fr ? 1 : -1), y0 - 26]]); Poly(g, "#ffd24a", [[hx, y0 - 21], [hx + 2, y0 - 21], [hx + 1, y0 - 24]]);
      if (cast) { R(g, "#fff3c0", hx - 2, y0 - 20, 1, 1); R(g, "#ffb030", hx + 4, y0 - 22, 1, 1); R(g, "#ffb030", hx - 3, y0 - 23, 1, 1); }
    } else if (school === "hielo") {                                               // varita pequena de cristal
      const s = dir === "right" ? 1 : 1, wx = hx + 1; Poly(g, "#6a5a4a", [[wx, y0 - 1], [wx + 1.5, y0 - 1], [wx + 3.5, y0 - 9], [wx + 2, y0 - 9]]); R(g, "#cfe8ff", wx + 1, y0 - 4, 1, 1);
      Poly(g, "#2a6ac8", [[wx + 2.8, y0 - 14], [wx + 5.2, y0 - 10], [wx + 3, y0 - 7], [wx + 0.6, y0 - 10]]); Poly(g, "#7fd8ff", [[wx + 2.8, y0 - 13], [wx + 4.4, y0 - 10], [wx + 3, y0 - 8], [wx + 1.4, y0 - 10]]); R(g, "#fff", wx + 2, y0 - 12, 1, 2);
      R(g, "#e8faff", wx + 6, y0 - 12 + (fr ? 1 : 0), 1, 1); R(g, "#e8faff", wx - 1, y0 - 13, 1, 1); if (cast) { R(g, "#fff", wx + 6, y0 - 15, 1, 1); R(g, "#7fd8ff", wx - 2, y0 - 10, 1, 1); R(g, "#7fd8ff", wx + 3, y0 - 17, 1, 1); }
    } else if (school === "oscuridad") {                                           // grimorio
      const bx = dir === "right" ? 14 : dir === "up" ? 15 : 14, by = 18 - up + 3, cv = v.w || "#4a2070";
      R(g, "#150a22", bx - 1, by - 1, 9, 8); R(g, cv, bx, by, 8, 6); R(g, sh(cv, -35), bx, by, 1, 6); R(g, "#f0e8d8", bx + 1, by + 5, 7, 1); R(g, sh(cv, 30), bx + 1, by, 7, 1);
      R(g, "#d090ff", bx + 4, by + 1, 1, 1); R(g, "#d090ff", bx + 3, by + 2, 3, 1); R(g, "#d090ff", bx + 4, by + 3, 1, 1); R(g, "#e8c8ff", bx + 4, by + 2, 1, 1);
      R(g, "#b36bff", bx + (fr ? 1 : 5), by - 3, 1, 1); R(g, "#6aff8a", bx + (fr ? 6 : 2), by - 4 - (cast ? 1 : 0), 1, 1); if (cast) { R(g, "#f0d0ff", bx - 2, by + 1, 1, 4); R(g, "#f0d0ff", bx + 9, by + 1, 1, 4); R(g, "#b36bff", bx + 3, by - 6, 2, 2); }
    } else if (school === "luz") {                                                 // cetro con sol
      R(g, sh(rod, -30), hx, y0 - 14, 2, 19 + up); R(g, sh(rod, 40), hx, y0 - 14, 1, 19 + up); R(g, "#fff6c0", hx - 1, y0 + 2, 4, 1);
      Poly(g, "#f0c040", [[hx + 1, y0 - 24], [hx + 2.6, y0 - 19], [hx + 7, y0 - 18], [hx + 2.6, y0 - 16.6], [hx + 1, y0 - 12], [hx - 0.6, y0 - 16.6], [hx - 5, y0 - 18], [hx - 0.6, y0 - 19]]);
      El(g, "#fffbe0", hx + 1, y0 - 18, 2, 2); R(g, "#fff", hx + 1, y0 - 19, 1, 1); if (cast || fr) { R(g, "#fff", hx + 5, y0 - 23, 1, 1); R(g, "#fff", hx - 3, y0 - 14, 1, 1); } if (cast) { R(g, "#fffbe0", hx + 1, y0 - 27, 1, 2); R(g, "#fffbe0", hx - 6, y0 - 21, 1, 1); R(g, "#fffbe0", hx + 8, y0 - 21, 1, 1); }
    } else {                                                                       // druida: baston nudoso
      const w = 2; R(g, sh(rod, -35), hx, y0 - 8, w, 14 + up); R(g, rod, hx, y0 - 8, 1, 14 + up); R(g, sh(rod, -35), hx + 1, y0 - 15, 2, 8); R(g, rod, hx + 1, y0 - 15, 1, 8); R(g, sh(rod, -35), hx - 1, y0 - 4, 1, 2); R(g, rod, hx + 2, y0 - 2, 1, 2);
      Poly(g, sh(rod, -35), [[hx + 1, y0 - 15], [hx - 2, y0 - 19], [hx - 1, y0 - 20], [hx + 2, y0 - 17]]); Poly(g, sh(rod, -35), [[hx + 2, y0 - 15], [hx + 6, y0 - 19], [hx + 5, y0 - 20], [hx + 2, y0 - 17]]);
      El(g, "#4aa040", hx - 2, y0 - 20, 2.4, 1.8); El(g, "#74d44e", hx + 5, y0 - 20, 2.4, 1.8); El(g, "#a8ff80", hx + 1.5, y0 - 19, 1.6, 1.6); R(g, "#fff", hx + 1, y0 - 20, 1, 1);
      if (cast) { R(g, "#d0ffb0", hx - 1, y0 - 24, 1, 1); R(g, "#74d44e", hx + 4, y0 - 24, 1, 1); R(g, "#d0ffb0", hx + 7, y0 - 18, 1, 1); }
    }
  }

  // ---- sombrero / capucha / corona ----
  function headgear(school, g, P, v, dir, fr, cast) {
    const hat = v.h || P.hat, L = sh(hat, 40), D = sh(hat, -45), back = dir === "up", side = dir === "right", cx = side ? 11 : 12;
    if (school === "fuego") {
      Poly(g, D, [[cx - 6, 7.6], [cx + 6, 7.6], [cx + 3, 1.5], [cx + 6.5, -0.5 + 1], [cx + 1.5, 1]]); Poly(g, hat, [[cx - 5.5, 7.2], [cx + 5.5, 7.2], [cx + 2.4, 2], [cx + 5.4, 0.8], [cx + 0.8, 1.6]]); Poly(g, L, [[cx - 4.5, 7], [cx - 2, 7], [cx - 0.6, 3.5], [cx - 1.8, 4]]);
      El(g, D, cx, 7.6, 9.6, 2.5); El(g, sh(hat, -8), cx, 7.1, 9.2, 2.1); El(g, L, cx - 2, 6.4, 5, 0.9); R(g, P.trim, cx - 5, 5, 10, 1); R(g, "#ff7a2a", cx - 5, 6, 10, 1); if (!back) { R(g, "#fff3c0", cx - 1, 5, 2, 2); R(g, "#ff3a1a", cx - 1, 5, 2, 1); }
    } else if (school === "hielo") {
      Poly(g, D, [[cx - 6, 8], [cx + 6, 8], [cx + 1, 1.2], [cx + 5, 3.8], [cx + 4.4, 5.6], [cx - 1, 0.2]]); Poly(g, hat, [[cx - 5.5, 7.6], [cx + 5.5, 7.6], [cx + 1, 1.8], [cx + 4.2, 4], [cx - 0.5, 1]]); Poly(g, L, [[cx - 4.5, 7.4], [cx - 2, 7.4], [cx - 1, 3.4], [cx - 2.4, 4.4]]);
      El(g, "#cfe0f0", cx, 8, 8.2, 2.2); El(g, "#ffffff", cx, 7.5, 8, 1.9); for (const x of [-6, -3, 0, 3, 6]) R(g, "#d8ecff", cx + x - 0.5, 8.5 + (x % 2 ? 0 : 1), 2, 1); El(g, "#fff", cx + 5, 3.7, 1.6, 1.6); R(g, "#bfe8ff", cx + 5, 3, 1, 1);
    } else if (school === "oscuridad") {
      const hd = v.h || "#2a1244";
      Poly(g, sh(hd, -25), [[cx - 8, 15], [cx - 7.5, 8], [cx - 4, 3], [cx, 0.6], [cx + 4, 3], [cx + 7.5, 8], [cx + 8, 15]]); Poly(g, hd, [[cx - 7, 14.5], [cx - 6.6, 8.4], [cx - 3.6, 3.8], [cx, 1.6], [cx + 3.6, 3.8], [cx + 6.6, 8.4], [cx + 7, 14.5]]); R(g, sh(hd, 28), cx - 6, 7, 1, 6);
      if (back) { R(g, sh(hd, -10), cx - 1, 3, 2, 12); } else if (side) { El(g, "#0a0412", 14.6, 12, 4.6, 4.6); R(g, P.iris, 16, 11, 2, 2); R(g, "#fff", 16, 11, 1, 1); R(g, "#f0d0ff", 17, 12, 1, 1); R(g, P.trim, cx - 5, 6, 8, 1); }
      else { El(g, "#0a0412", 12, 12, 5, 4.8); R(g, P.iris, 8, 11, 2, 2); R(g, P.iris, 14, 11, 2, 2); R(g, "#fff", 8, 11, 1, 1); R(g, "#fff", 14, 11, 1, 1); R(g, "#f0d0ff", 9, 12, 1, 1); R(g, "#f0d0ff", 15, 12, 1, 1); R(g, P.trim, cx - 4, 6, 8, 1); R(g, "#e8c8ff", cx, 5, 1, 1); }
    } else if (school === "luz") {
      El(g, "#f0c040", 12, 3.6, 6.2, 2.1); g.save(); g.globalCompositeOperation = "destination-out"; El(g, "#000", 12, 3.8, 4.4, 0.9); g.restore(); R(g, "#fffbe0", 8, 2, 3, 1); R(g, "#fff", 9, 2, 1, 1);
      const cc = v.h || "#ffd84a"; R(g, cc, 6, 7, 12, 1); R(g, sh(cc, -40), 6, 8, 12, 1); if (!back) { R(g, "#ff6a8a", cx, 6, 2, 3); R(g, "#ffd0d8", cx, 6, 1, 1); }
    } else {
      const lf = v.h || "#4aa040";
      for (const [x, y, c] of [[5, 7, lf], [7, 5, sh(lf, 35)], [10, 4, lf], [13, 4, sh(lf, 35)], [16, 5, lf], [18, 7, sh(lf, 35)]]) { El(g, sh(c, -30), x + 0.5, y + 1, 2, 1.4); El(g, c, x + 0.5, y + 0.6, 1.8, 1.2); }
      if (!back) { El(g, "#ffe27a", cx, 5.5, 1.3, 1.3); R(g, "#fff", cx, 5, 1, 1); }
      const br = "#7a5030"; for (const s of [-1, 1]) { const bx = cx + s * 6; R(g, br, bx, 4, 1, 3); R(g, br, bx + s, 2, 1, 3); R(g, br, bx + 2 * s, 0, 1, 3); R(g, br, bx + s * 2, 3, 2 * s > 0 ? 2 : -1, 1); R(g, sh(br, 40), bx, 4, 1, 1); }
    }
  }

  // ---- tunica con detalles por escuela ----
  function robeDetails(school, g, P, v, dir, fr) {
    const rb = v.b || P.robe, tr = P.trim, fr1 = fr ? 1 : 0, back = dir === "up", cx = dir === "right" ? 12 : 12;
    if (school === "fuego") {
      for (let x = 5; x < 19; x += 2) { Poly(g, (x + fr1) % 4 ? "#ff9a2a" : "#ffd24a", [[x, 30], [x + 2, 30], [x + 1, 27.5 + (x + fr1) % 2]]); }
      R(g, tr, 8, 17, 8, 1); if (!back) { for (const y of [19, 21]) { R(g, tr, cx - 1, y, 2, 1); } R(g, "#ffe890", cx - 1, 19, 1, 1); }
      R(g, P.belt, 7, 23, 11, 2); R(g, tr, cx - 1, 23, 3, 2); R(g, "#fff3c0", cx, 23, 1, 1); R(g, tr, 3, 24, 4, 1); R(g, tr, 17, 24, 4, 1);
    } else if (school === "hielo") {
      El(g, "#e8f4ff", 12, 18, 5.5, 1.7); El(g, "#fff", 12, 17.6, 5.2, 1.3); if (!back) { R(g, "#9ad8ff", cx - 1, 20, 2, 1); R(g, "#9ad8ff", cx, 19, 1, 3); R(g, "#fff", cx, 20, 1, 1); }
      R(g, P.belt, 7, 23, 11, 2); R(g, "#7fd8ff", cx - 1, 23, 3, 2); R(g, "#fff", cx, 23, 1, 1);
      for (let x = 5; x < 20; x += 2) R(g, "#fff", x, 29 + (x % 4 ? 0 : 1), 2, 1); R(g, "#f4fbff", 3, 24, 4, 1); R(g, "#f4fbff", 17, 24, 4, 1);
    } else if (school === "oscuridad") {
      for (let x = 5; x < 19; x += 2) Poly(g, sh(rb, -30), [[x, 30], [x + 2, 30], [x + 1 + (x + fr1) % 2, 32]]);
      R(g, tr, 8, 17, 8, 1); R(g, sh(rb, 28), 8, 19, 1, 9); R(g, tr, 15, 19, 1, 5); if (!back) { R(g, tr, cx - 1, 20, 1, 3); R(g, tr, cx + 1, 20, 1, 3); }
      R(g, P.belt, 7, 23, 11, 2); R(g, "#e8e0d0", cx - 1, 23, 3, 3); R(g, "#150a22", cx - 1, 24, 1, 1); R(g, "#150a22", cx + 1, 24, 1, 1); Poly(g, "#150a22", [[3, 18], [8, 17], [6, 20], [3, 21]]); R(g, tr, 3, 18, 1, 1);
      if (dir !== "right") Poly(g, "#150a22", [[21, 18], [16, 17], [18, 20], [21, 21]]);
    } else if (school === "luz") {
      R(g, tr, 11, 17, 2, 12); R(g, "#fffbe0", 11, 17, 1, 12); R(g, tr, 5, 29, 14, 1); R(g, tr, 8, 17, 8, 1);
      if (!back) { El(g, "#f0c040", cx, 21, 2.4, 2.4); El(g, "#fff6c0", cx, 21, 1.4, 1.4); R(g, "#f0c040", cx, 17.6 + 1, 1, 1); R(g, "#f0c040", cx - 3, 21, 1, 1); R(g, "#f0c040", cx + 3, 21, 1, 1); }
      R(g, P.belt, 7, 24, 11, 2); R(g, "#fff6c0", 7, 24, 11, 1); R(g, tr, cx + 2, 26, 2, 5); R(g, tr, 3, 24, 4, 1); R(g, tr, 17, 24, 4, 1);
      if (!back) { El(g, tr, 8, 18, 2, 1.4); El(g, tr, 16, 18, 2, 1.4); }
    } else {
      for (const [x, y] of [[8, 19], [13, 20], [10, 24], [15, 26], [7, 27], [12, 28]]) { R(g, "#8ad060", x, y, 2, 1); R(g, "#2a5a24", x + 1, y + 1, 1, 1); }
      El(g, "#3a7a2a", 6.5, 18.5, 3.4, 2); El(g, "#74b850", 6.5, 18, 3, 1.5); if (dir !== "right") { El(g, "#3a7a2a", 17.5, 18.5, 3.4, 2); El(g, "#74b850", 17.5, 18, 3, 1.5); }
      R(g, P.belt, 7, 23, 11, 2); R(g, "#4aa040", 8, 23, 1, 1); R(g, "#4aa040", 12, 24, 1, 1); R(g, "#4aa040", 16, 23, 1, 1); if (!back) { El(g, "#f2a3b8", cx, 24, 1.4, 1.4); R(g, "#ffe27a", cx, 24, 1, 1); }
      R(g, "#6a8a3a", 5, 29, 14, 1); for (let x = 6; x < 19; x += 3) R(g, "#8ad060", x, 30 - (x % 2), 1, 1);
    }
  }

  function drawFacing(g, school, v, dir, fr, cast) {
    const P = Object.assign({}, PAL[school]); if (v.b) P.robe = v.b;
    const rob = P.robe, hx = dir === "up" ? 4 : dir === "right" ? 16 : 19;
    const bob = fr === 1 ? 1 : 0;
    g.save(); g.translate(0, 0);
    if (dir === "up") weapon(school, g, P, v, dir, fr, cast, hx);
    feet(g, P.boots, dir, fr, school === "druida", P.skin);
    g.save(); g.translate(0, bob ? 0 : 0);
    robeShape(g, rob, dir, fr); arms(g, rob, P.skin, dir, cast && school !== "oscuridad", { x: dir === "up" ? 3.5 : 19.5 });
    robeDetails(school, g, P, v, dir, fr);
    head(g, P, dir, 0, cast);
    headgear(school, g, P, v, dir, fr, cast);
    g.restore();
    if (dir !== "up") weapon(school, g, P, v, dir, fr, cast, dir === "right" ? 17 : 19);
    g.restore();
  }
  function draw(g, school, vis, dir, fr, cast) {
    const v = vis || {};
    if (dir === "left") { g.save(); g.translate(W, 0); g.scale(-1, 1); drawFacing(g, school, v, "right", fr, cast); g.restore(); }
    else drawFacing(g, school, v, dir, fr, cast);
  }
  window.ArcMages = { draw, W, H };
})();
