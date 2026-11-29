// Magos estilizados (cuerpo alto y delgado, ~6,5 cabezas), dibujados por codigo pixel a pixel en un lienzo de 24x40.
// Cada escuela tiene su pelo, sombrero/capucha, tunica y arma. La vista "izquierda" es el espejo de la "derecha".
(function () {
  "use strict";
  const W = 24, H = 40;
  const R = (g, c, x, y, w, h) => { g.fillStyle = c; const X = Math.round(x), Y = Math.round(y); g.fillRect(X, Y, Math.max(1, Math.round(x + w) - X), Math.max(1, Math.round(y + h) - Y)); };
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
    hielo:     { skin: "#f8dcc8", hair: "#9fc2ec", iris: "#2a8ae8", robe: "#4a8ad8", trim: "#ffffff", belt: "#2a4a80", hat: "#6aa8e8", boots: "#e8f4ff", rod: "#e8f4ff" },
    oscuridad: { skin: "#d8b8c8", hair: "#241638", iris: "#e060ff", robe: "#3a1a58", trim: "#b36bff", belt: "#150a22", hat: "#2a1244", boots: "#150a22", rod: "#4a2070" },
    luz:       { skin: "#fbe0c4", hair: "#f4d878", iris: "#e8a820", robe: "#f4f0e4", trim: "#f0c040", belt: "#e8b838", hat: "#ffe27a", boots: "#d8c890", rod: "#e8c25a" },
    druida:    { skin: "#e8c498", hair: "#7a4a24", iris: "#4aa040", robe: "#4a8a38", trim: "#c8e890", belt: "#6a4420", hat: "#4aa040", boots: "#8a6a3a", rod: "#6a4a2a" },
    tormenta:  { skin: "#f0d0b0", hair: "#dfe6ff", iris: "#3a7aff", robe: "#34479c", trim: "#ffe23a", belt: "#1c2458", hat: "#2c3880", boots: "#1c2458", rod: "#4a5a9a" }
  };

  // ---------- cuerpo ----------
  function skirt(g, c, side, fr) {
    const sw = fr ? 1 : 0, x0 = side ? 9 : 8.5, x1 = side ? 15 : 15.5, a = side ? 6.5 : 5.5, b = side ? 17 : 18.5;
    Poly(g, sh(c, -45), [[x0, 23], [x1, 23], [b + sw, 37], [a - sw, 37]]); Poly(g, c, [[x0, 23], [x1 - 1.4, 23], [b + sw - 2.2, 37], [a - sw, 37]]);
    Poly(g, sh(c, 36), [[x0 + 0.4, 24], [x0 + 2, 24], [a + 2.4 - sw, 36], [a + 0.4 - sw, 36]]);
    if (!side) { R(g, sh(c, -30), 12, 27, 1, 9); R(g, sh(c, -22), 15, 28, 1, 8); R(g, sh(c, -22), 9, 28, 1, 8); }
  }
  function bodice(g, c, side) {
    const x0 = side ? 9 : 8.5, x1 = side ? 15 : 15.5;
    Poly(g, sh(c, -45), [[x0 - 0.8, 15.6], [x1 + 0.8, 15.6], [x1, 24], [x0, 24]]); Poly(g, c, [[x0 - 0.8, 15.6], [x1 - 0.9, 15.6], [x1 - 1.1, 24], [x0, 24]]); Poly(g, sh(c, 36), [[x0, 16.6], [x0 + 1.6, 16.6], [x0 + 1.2, 23], [x0 + 0.2, 23]]);
  }
  function arms(g, c, skin, trim, side) {
    if (side) { Poly(g, sh(c, -40), [[11, 16], [15, 16.2], [16, 25], [12.4, 25.6]]); Poly(g, c, [[11, 16], [14, 16.2], [14.9, 24.6], [12.4, 25]]); R(g, trim, 12, 23.4, 3, 1); El(g, skin, 14.4, 26.4, 1.3, 1.5); return; }
    Poly(g, sh(c, -40), [[6, 16.4], [8.6, 15.8], [8.4, 25], [5.6, 24.6]]); Poly(g, c, [[6, 16.4], [8, 15.8], [7.7, 24.6], [5.8, 24.3]]); R(g, trim, 5.8, 23.2, 2.6, 1); El(g, skin, 6.8, 26.2, 1.3, 1.5);
    Poly(g, sh(c, -40), [[15.4, 15.8], [18, 16.4], [18.4, 24.6], [15.6, 25]]); Poly(g, c, [[15.4, 15.8], [17.4, 16.4], [17.8, 24.3], [15.8, 24.6]]); R(g, trim, 15.6, 23.2, 2.6, 1); El(g, skin, 17.2, 26.2, 1.3, 1.5);
  }
  function feet(g, c, side, fr, bare, skin) {
    const a = fr ? -1 : 0, b = fr ? 0 : -1, col = bare ? skin : c, bx = side ? [8, 12.6] : [8.2, 13.4];
    R(g, sh(col, -35), bx[0], 37 + a, 3, 3); R(g, col, bx[0], 37 + a, 3, 2); R(g, sh(col, -35), bx[1], 37 + b, 3, 3); R(g, col, bx[1], 37 + b, 3, 2); if (!bare) { R(g, sh(col, 40), bx[0], 37 + a, 1, 2); R(g, sh(col, 40), bx[1], 37 + b, 1, 2); }
  }

  // ---------- cabeza ----------
  function hairBack(school, g, P, dir) {
    const hr = P.hair, hd = sh(hr, -42), hl = sh(hr, 45), side = dir === "right", back = dir === "up", ox = side ? -1.6 : 0;
    if (school === "hielo") { Poly(g, hd, [[7 + ox, 9], [17 + ox, 9], [17.4 + ox, 17], [15.4 + ox, 21], [8.6 + ox, 21], [6.6 + ox, 17]]); Poly(g, hr, [[7.4 + ox, 9], [16.6 + ox, 9], [16.8 + ox, 17], [15 + ox, 20.4], [9 + ox, 20.4], [7.2 + ox, 17]]); R(g, hl, 8.4 + ox, 12, 1, 6); R(g, hd, 15 + ox, 13, 1, 6); }
    else if (school === "luz") { Poly(g, sh(hr, -40), [[6.6 + ox, 9], [17.4 + ox, 9], [18.8 + ox, 26], [5.2 + ox, 26]]); Poly(g, hr, [[7 + ox, 9], [17 + ox, 9], [18 + ox, 25.5], [6 + ox, 25.5]]); R(g, hl, 8.5 + ox, 12, 1, 12); R(g, sh(hr, -25), 13 + ox, 15, 1, 10); R(g, hl, 15 + ox, 18, 1, 6); }
    else if (school === "druida") { Poly(g, hd, [[6.6 + ox, 11], [8.6 + ox, 11], [8.2 + ox, 23], [6 + ox, 23]]); Poly(g, hr, [[6.8 + ox, 11], [8.2 + ox, 11], [7.8 + ox, 22.5], [6.4 + ox, 22.5]]); R(g, "#4aa040", 6 + ox, 17, 3, 1); R(g, "#4aa040", 6 + ox, 22, 3, 1); R(g, hl, 7 + ox, 12, 1, 4); }
    else if (school === "fuego") { Poly(g, hd, [[6.4 + ox, 9], [7.6 + ox, 14.6], [9 + ox, 11]]); Poly(g, hd, [[17.6 + ox, 9], [16.4 + ox, 14.6], [15 + ox, 11]]); }
    El(g, hd, 12 + ox, 9.6, 4.9, 5.2); El(g, hr, 12 + ox, 9.4, 4.6, 4.9); if (back) { El(g, hl, 10.4, 8, 2, 2); R(g, hd, 12, 10, 1, 5); }
  }
  function face(g, P, dir, cast) {
    const sk = P.skin, sd = sh(sk, -28), ink = "#2a1a1a", ir = P.iris, hr = P.hair, hl = sh(hr, 45);
    if (dir === "up") return;
    if (dir === "right") {
      El(g, sd, 13.2, 10.7, 3.4, 4.1); El(g, sk, 13.2, 10.3, 3.3, 3.9); R(g, sh(sk, 16), 14, 8, 2, 1); R(g, sd, 16.4, 11.4, 1, 1);
      R(g, ink, 14.6, 9.6, 1, 1); R(g, ir, 14.6, 10.6, 1, 1); R(g, "#f08a8a", 13.4, 12, 1, 1); R(g, "#b86060", 15.6, 13, 1, 1);
      Poly(g, hr, [[8.4, 7.6], [13, 5.2], [16.4, 7.4], [16.8, 8.8], [14.4, 8], [12.4, 8.6], [10, 10], [8.2, 9.8]]); Poly(g, hl, [[9, 7.4], [12, 5.8], [11.4, 7.4], [9.2, 8.4]]);
      return;
    }
    El(g, sd, 12, 10.7, 3.5, 4.1); El(g, sk, 12, 10.3, 3.4, 3.9); R(g, sh(sk, 14), 11, 8, 2, 1);
    R(g, ink, 10, 9.6, 1, 1); R(g, ir, 10, 10.6, 1, 1); R(g, ink, 13, 9.6, 1, 1); R(g, ir, 13, 10.6, 1, 1);
    R(g, "#f08a8a", 8.8, 12, 1, 1); R(g, "#f08a8a", 14.2, 12, 1, 1); R(g, "#b86060", 11.4, 13, 1.2, 1);
    Poly(g, hr, [[7.2, 9.6], [8.2, 6.6], [12, 4.8], [15.8, 6.6], [16.8, 9.6], [15.6, 8.4], [13.6, 7.6], [12.4, 9], [11.8, 7.4], [10.6, 8.8], [9.2, 8], [8, 9.6]]); Poly(g, hl, [[8.6, 7.4], [11, 5.6], [10.6, 7], [9, 8]]);
  }

  // ---------- armas (en la mano derecha del dibujo) ----------
  function weapon(school, g, P, v, dir, fr, cast, hx) {
    const rod = v.w || P.rod, up = cast ? 3 : 0, hy = 26 - up;
    if (school === "fuego") {                                                      // baculo largo con orbe y llama
      R(g, sh(rod, -35), hx, 8 - up, 2, 31 + up); R(g, sh(rod, 40), hx, 8 - up, 1, 31 + up); R(g, P.trim, hx - 1, hy - 2, 4, 1); R(g, P.trim, hx - 1, 9 - up, 4, 1);
      El(g, "#a82418", hx + 1, 5.2 - up, 3, 3); El(g, "#ff7a2a", hx + 1, 5.2 - up, 2.4, 2.4); El(g, "#ffd24a", hx + 1, 5.4 - up, 1.3, 1.3);
      Poly(g, "#ff5a1a", [[hx - 1, 3 - up], [hx + 3, 3 - up], [hx + 1 + (fr ? 1 : -1), -2 - up + 0]]); Poly(g, "#ffd24a", [[hx, 3 - up], [hx + 2, 3 - up], [hx + 1, 0 - up]]);
      if (cast) { R(g, "#fff3c0", hx - 3, 3 - up, 1, 1); R(g, "#ffb030", hx + 5, 1 - up, 1, 1); R(g, "#ffb030", hx - 2, -1 - up, 1, 1); }
    } else if (school === "hielo") {                                               // varita fina con cristal
      const wx = hx - 1; Poly(g, "#5a4a3a", [[wx, hy - 1], [wx + 1.4, hy - 1], [wx + 4, hy - 9], [wx + 2.6, hy - 9]]); R(g, "#cfe8ff", wx + 1, hy - 5, 1, 1);
      Poly(g, "#2a6ac8", [[wx + 3.4, hy - 16], [wx + 6.2, hy - 11.5], [wx + 3.6, hy - 8], [wx + 1, hy - 11.5]]); Poly(g, "#7fd8ff", [[wx + 3.4, hy - 15], [wx + 5.2, hy - 11.5], [wx + 3.6, hy - 9], [wx + 1.8, hy - 11.5]]); R(g, "#fff", wx + 2.6, hy - 14, 1, 2);
      R(g, "#e8faff", wx + 7, hy - 14 + (fr ? 1 : 0), 1, 1); R(g, "#e8faff", wx - 1, hy - 15, 1, 1); if (cast) { R(g, "#fff", wx + 7, hy - 18, 1, 1); R(g, "#7fd8ff", wx - 2, hy - 12, 1, 1); R(g, "#7fd8ff", wx + 3, hy - 20, 1, 1); }
    } else if (school === "oscuridad") {                                           // grimorio abierto flotando junto a la mano
      const bx = dir === "right" ? 14 : 16, by = 17 - up, cv = v.w || "#4a2070";
      R(g, "#150a22", bx - 1, by - 1, 8, 8); R(g, cv, bx, by, 6, 6); R(g, sh(cv, -35), bx, by, 1, 6); R(g, sh(cv, 30), bx + 1, by, 5, 1); R(g, "#f0e8d8", bx + 1, by + 5, 5, 1); R(g, "#f0e8d8", bx + 5, by + 1, 1, 4);
      R(g, "#d090ff", bx + 3, by + 1, 1, 1); R(g, "#d090ff", bx + 2, by + 2, 3, 1); R(g, "#d090ff", bx + 3, by + 3, 1, 1); R(g, "#e8c8ff", bx + 3, by + 2, 1, 1);
      R(g, "#b36bff", bx + (fr ? 0 : 4), by - 3, 1, 1); R(g, "#6aff8a", bx + (fr ? 5 : 1), by - 5 - (cast ? 1 : 0), 1, 1); if (cast) { R(g, "#f0d0ff", bx - 2, by + 1, 1, 4); R(g, "#f0d0ff", bx + 7, by + 1, 1, 4); R(g, "#b36bff", bx + 2, by - 7, 2, 2); }
    } else if (school === "luz") {                                                 // cetro con sol
      R(g, sh(rod, -35), hx, 11 - up, 2, 28 + up); R(g, sh(rod, 45), hx, 11 - up, 1, 28 + up); R(g, "#fff6c0", hx - 1, hy - 1, 4, 1);
      Poly(g, "#f0c040", [[hx + 1, 1 - up], [hx + 2.6, 6 - up], [hx + 7, 7 - up], [hx + 2.6, 8.4 - up], [hx + 1, 13 - up], [hx - 0.6, 8.4 - up], [hx - 5, 7 - up], [hx - 0.6, 6 - up]]);
      El(g, "#fffbe0", hx + 1, 7 - up, 2, 2); R(g, "#fff", hx + 1, 6 - up, 1, 1); if (cast || fr) { R(g, "#fff", hx + 5, 2 - up, 1, 1); R(g, "#fff", hx - 3, 11 - up, 1, 1); } if (cast) { R(g, "#fffbe0", hx + 1, -2 - up, 1, 2); R(g, "#fffbe0", hx - 7, 4 - up, 1, 1); R(g, "#fffbe0", hx + 9, 4 - up, 1, 1); }
    } else if (school === "tormenta") {                                            // baculo con rayo y orbe
      R(g, sh(rod, -35), hx, 11 - up, 2, 28 + up); R(g, sh(rod, 45), hx, 11 - up, 1, 28 + up);
      El(g, "#22307a", hx + 1, 7 - up, 4, 4); El(g, "#5a86ff", hx + 1, 7 - up, 3, 3); Poly(g, "#fff27a", [[hx + 3, 2 - up], [hx - 1, 8 - up], [hx + 1, 8 - up], [hx - 1, 13 - up], [hx + 4, 6 - up], [hx + 2, 6 - up]]);
      R(g, "#fff", hx + (fr ? 5 : -3), 4 - up, 1, 1); if (cast) { R(g, "#fff27a", hx + 5, -1 - up, 1, 3); R(g, "#fff", hx - 3, 1 - up, 1, 3); }
    } else {                                                                       // druida: baston nudoso con brote
      R(g, sh(rod, -35), hx, 11 - up, 2, 28 + up); R(g, rod, hx, 11 - up, 1, 28 + up); R(g, sh(rod, -35), hx + 1, 6 - up, 2, 6); R(g, rod, hx + 1, 6 - up, 1, 6); R(g, sh(rod, -35), hx - 1, 18, 1, 2); R(g, rod, hx + 2, 22, 1, 2);
      Poly(g, sh(rod, -35), [[hx + 1, 6 - up], [hx - 2, 2 - up], [hx - 1, 1 - up], [hx + 2, 4 - up]]); Poly(g, sh(rod, -35), [[hx + 2, 6 - up], [hx + 6, 2 - up], [hx + 5, 1 - up], [hx + 2, 4 - up]]);
      El(g, "#4aa040", hx - 2, 0.6 - up, 2.4, 1.8); El(g, "#74d44e", hx + 5, 0.6 - up, 2.4, 1.8); El(g, "#a8ff80", hx + 1.5, 2 - up, 1.6, 1.6); R(g, "#fff", hx + 1, 1 - up, 1, 1);
      if (cast) { R(g, "#d0ffb0", hx - 1, -3 - up, 1, 1); R(g, "#74d44e", hx + 4, -3 - up, 1, 1); R(g, "#d0ffb0", hx + 7, 2 - up, 1, 1); }
    }
  }

  // ---------- sombrero / capucha / corona ----------
  function headgear(school, g, P, v, dir, fr, cast) {
    const hat = v.h || P.hat, Lc = sh(hat, 42), Dk = sh(hat, -48), back = dir === "up", side = dir === "right", cx = side ? 11.4 : 12;
    if (school === "fuego") {                                                      // sombrero de ala ancha con punta doblada
      Poly(g, Dk, [[cx - 4.6, 7.2], [cx + 4.6, 7.2], [cx + 2.4, 3.2], [cx + 6, 1.4], [cx + 4.2, 0.2], [cx - 0.6, 2.4]]); Poly(g, hat, [[cx - 4.2, 7], [cx + 4.2, 7], [cx + 2, 3.4], [cx + 5.4, 1.6], [cx + 4.1, 0.8], [cx - 0.2, 2.8]]); Poly(g, Lc, [[cx - 3.6, 6.8], [cx - 1.8, 6.8], [cx - 0.6, 3.6], [cx - 1.6, 3.4]]);
      El(g, Dk, cx, 7.6, 8.6, 1.9); El(g, sh(hat, -10), cx, 7.1, 8.2, 1.5); El(g, Lc, cx - 2, 6.6, 4.5, 0.7); R(g, P.trim, cx - 4, 5.5, 8, 1); R(g, "#ff7a2a", cx - 4, 6.5, 8, 0.8); if (!back) { R(g, "#fff3c0", cx - 1, 5, 2, 2); R(g, "#ff3a1a", cx - 1, 5, 2, 1); }
    } else if (school === "hielo") {                                               // gorro puntiagudo con borde de piel
      Poly(g, Dk, [[cx - 5, 7.6], [cx + 5, 7.6], [cx + 1, 1]]); Poly(g, hat, [[cx - 4.6, 7.4], [cx + 4.6, 7.4], [cx + 0.8, 1.6]]); Poly(g, Lc, [[cx - 3.8, 7.2], [cx - 2, 7.2], [cx - 0.4, 3.6]]);
      El(g, "#cfe0f0", cx, 7.8, 6.6, 1.9); El(g, "#ffffff", cx, 7.3, 6.4, 1.6); for (const x of [-5, -2, 1, 4]) R(g, "#d8ecff", cx + x, 8.2, 2, 1); El(g, "#fff", cx + 1.4, 1, 1.8, 1.8); R(g, "#bfe8ff", cx + 1, 0.4, 1, 1);
    } else if (school === "oscuridad") {                                           // capucha con la cara en sombras y ojos brillantes
      const hd = v.h || "#2a1244";
      Poly(g, sh(hd, -28), [[cx - 6.4, 17], [cx - 5.6, 9], [cx - 3.4, 4.6], [cx, 2], [cx + 3.4, 4.6], [cx + 5.6, 9], [cx + 6.4, 17]]); Poly(g, hd, [[cx - 5.6, 16.6], [cx - 5, 9.4], [cx - 3, 5.4], [cx, 3], [cx + 3, 5.4], [cx + 5, 9.4], [cx + 5.6, 16.6]]); R(g, sh(hd, 30), cx - 4.6, 8, 1, 6);
      if (back) { R(g, sh(hd, -12), cx - 0.6, 5, 1, 12); }
      else if (side) { El(g, "#0a0412", 13.4, 10.6, 3.4, 4); R(g, P.iris, 14.6, 9.6, 1, 2); R(g, "#f0d0ff", 14.6, 9.6, 1, 1); R(g, P.trim, cx - 3, 6.6, 6, 1); }
      else { El(g, "#0a0412", 12, 10.6, 3.5, 4); R(g, P.iris, 10, 9.6, 1, 2); R(g, P.iris, 13, 9.6, 1, 2); R(g, "#f0d0ff", 10, 9.6, 1, 1); R(g, "#f0d0ff", 13, 9.6, 1, 1); R(g, P.trim, cx - 3, 6.6, 6, 1); R(g, "#e8c8ff", cx, 5.6, 1, 1); }
    } else if (school === "luz") {                                                 // aureola y diadema con gema
      El(g, "#f0c040", 12, 3.2, 4.8, 1.7); g.save(); g.globalCompositeOperation = "destination-out"; El(g, "#000", 12, 3.4, 3.4, 0.8); g.restore(); R(g, "#fffbe0", 8.4, 2, 2, 1);
      const cc = v.h || "#ffd84a"; R(g, cc, 7.4, 7.2, 9.2, 1); R(g, sh(cc, -40), 7.4, 8.2, 9.2, 0.8); if (!back) { R(g, "#ff6a8a", cx - 0.4, 6.4, 1.6, 2.6); R(g, "#ffd0d8", cx, 6.4, 0.8, 1); }
    } else if (school === "tormenta") {                                            // sombrero alto con un rayo en la punta
      Poly(g, Dk, [[cx - 4.6, 7.4], [cx + 4.6, 7.4], [cx + 1.6, 1.6], [cx - 1.6, 2]]); Poly(g, hat, [[cx - 4.2, 7.2], [cx + 4.2, 7.2], [cx + 1.2, 2], [cx - 1.2, 2.4]]);
      El(g, Dk, cx, 7.6, 7.6, 1.8); El(g, hat, cx, 7.2, 7.2, 1.4); R(g, P.trim, cx - 4, 5.8, 8, 1);
      Poly(g, "#fff27a", [[cx + 3, -1], [cx - 1, 2.6], [cx + 1, 2.6], [cx - 1, 5.4], [cx + 4, 1.6], [cx + 2, 1.6]]);
    } else {                                                                       // corona de hojas con astas
      const lf = v.h || "#4aa040"; for (const [x, y, c] of [[7.6, 7.6, lf], [9.4, 6, sh(lf, 35)], [11.6, 5.4, lf], [13.8, 5.4, sh(lf, 35)], [15.8, 6.6, lf], [17.2, 8, sh(lf, 35)]]) { El(g, sh(c, -30), x, y + 0.6, 1.8, 1.2); El(g, c, x, y, 1.6, 1.1); }
      if (!back) { El(g, "#ffe27a", cx, 6.2, 1.1, 1.1); R(g, "#fff", cx, 5.6, 1, 1); }
      const br = "#7a5030"; for (const s of [-1, 1]) { const bx = cx + s * 4.6; R(g, br, bx, 3, 1, 4); R(g, br, bx + s * 1, 1, 1, 3); R(g, br, bx + s * 2, -0.01, 1, 2.2); R(g, br, bx + s * 2, 2.2, 1, 1); R(g, sh(br, 40), bx, 3, 1, 1); }
    }
  }

  // ---------- tunica con detalles por escuela ----------
  function details(school, g, P, v, dir, fr) {
    const rb = v.b || P.robe, tr = P.trim, f1 = fr ? 1 : 0, back = dir === "up", side = dir === "right", cx = side ? 12.2 : 12;
    if (school === "fuego") {
      for (let x = 5.4; x < 18.5; x += 2) Poly(g, (Math.round(x) + f1) % 4 ? "#ff9a2a" : "#ffd24a", [[x, 37], [x + 2, 37], [x + 1, 33.6 + (Math.round(x) + f1) % 2]]);
      R(g, tr, 9, 15.4, 6, 1); if (!back) for (const y of [17.5, 19.5, 21.5]) R(g, tr, cx - 0.5, y, 1, 1);
      R(g, P.belt, 8, 23, 8, 1.6); R(g, tr, cx - 1, 22.6, 2.4, 2.4); R(g, "#fff3c0", cx, 23.2, 1, 1); R(g, "#ff5a1a", 5, 36, 14, 1);
    } else if (school === "hielo") {
      El(g, "#e8f4ff", 12, 15.8, 4.4, 1.3); El(g, "#fff", 12, 15.5, 4.1, 1); if (!back) { R(g, "#9ad8ff", cx - 0.5, 18.5, 1, 3); R(g, "#9ad8ff", cx - 1.5, 19.5, 3, 1); R(g, "#fff", cx - 0.5, 19.5, 1, 1); }
      R(g, P.belt, 8, 23, 8, 1.6); R(g, "#7fd8ff", cx - 1, 22.6, 2.4, 2.4); R(g, "#fff", cx, 23.2, 1, 1); for (let x = 5.5; x < 19; x += 2) R(g, "#fff", x, 36 + (Math.round(x) % 4 ? 0 : 1), 2, 1);
    } else if (school === "oscuridad") {
      for (let x = 5.4; x < 18.5; x += 2) Poly(g, sh(rb, -34), [[x, 37], [x + 2, 37], [x + 1 + (Math.round(x) + f1) % 2, 39.6]]);
      R(g, tr, 9, 15.4, 6, 1); R(g, sh(rb, 30), 9, 25, 1, 11); R(g, tr, 14, 26, 1, 6); R(g, tr, 10.4, 29, 1, 4); R(g, "#150a22", 5, 36, 14, 1);
      R(g, P.belt, 8, 23, 8, 1.6); R(g, "#e8e0d0", cx - 1, 22.4, 2.4, 3); R(g, "#150a22", cx - 1, 23.6, 1, 1); R(g, "#150a22", cx + 0.4, 23.6, 1, 1);
      Poly(g, "#150a22", [[5, 16.4], [9, 15.4], [7, 19], [4.6, 19.6]]); R(g, tr, 5, 16.6, 1, 1); if (!side) { Poly(g, "#150a22", [[19, 16.4], [15, 15.4], [17, 19], [19.4, 19.6]]); R(g, tr, 18, 16.6, 1, 1); }
    } else if (school === "luz") {
      R(g, tr, 11.4, 16, 1.4, 21); R(g, "#fffbe0", 11.4, 16, 0.7, 21); R(g, tr, 5.4, 36, 13, 1); R(g, tr, 9, 15.4, 6, 1);
      if (!back) { El(g, "#f0c040", cx, 19.6, 2.1, 2.1); El(g, "#fff6c0", cx, 19.6, 1.2, 1.2); R(g, "#f0c040", cx - 0.4, 16.6, 1, 1); R(g, "#f0c040", cx - 3.2, 19.4, 1, 1); R(g, "#f0c040", cx + 2.4, 19.4, 1, 1); }
      R(g, P.belt, 8, 23, 8, 1.6); R(g, "#fff6c0", 8, 23, 8, 0.6); R(g, tr, cx + 2, 24, 1.6, 8); El(g, tr, 7.6, 16, 1.8, 1.1); El(g, tr, 16.4, 16, 1.8, 1.1);
    } else if (school === "tormenta") {
      R(g, tr, 9, 15.4, 6, 1); if (!back) Poly(g, tr, [[cx + 1, 16.6], [cx - 2, 20.6], [cx, 20.6], [cx - 1, 23], [cx + 2.4, 19], [cx + 0.4, 19]]);
      R(g, P.belt, 8, 23, 8, 1.6); R(g, tr, cx - 1, 22.8, 2.4, 2); for (let x = 5.5; x < 19; x += 2.4) R(g, tr, x, 36 - (Math.round(x) + f1) % 2, 1.4, 1.4);
    } else {
      for (const [x, y] of [[9, 18], [13, 20], [10, 26], [15, 28], [7.6, 31], [12, 33]]) { R(g, "#8ad060", x, y, 2, 1); R(g, "#2a5a24", x + 1, y + 1, 1, 1); }
      El(g, "#3a7a2a", 7, 16.4, 2.6, 1.6); El(g, "#74b850", 7, 16, 2.3, 1.2); if (!side) { El(g, "#3a7a2a", 17, 16.4, 2.6, 1.6); El(g, "#74b850", 17, 16, 2.3, 1.2); }
      R(g, P.belt, 8, 23, 8, 1.6); R(g, "#4aa040", 9, 23, 1, 1); R(g, "#4aa040", 12.4, 24, 1, 1); R(g, "#4aa040", 15, 23, 1, 1); if (!back) { El(g, "#f2a3b8", cx, 23.8, 1.3, 1.3); R(g, "#ffe27a", cx, 23.6, 1, 1); }
      R(g, "#6a8a3a", 5.5, 36, 13, 1); for (let x = 6; x < 19; x += 3) R(g, "#8ad060", x, 36 - (x % 2), 1, 1);
    }
  }

  function drawFacing(g, school, v, dir, fr, cast) {
    const P = Object.assign({}, PAL[school]); if (v.b) P.robe = v.b;
    const side = dir === "right", hx = dir === "up" ? 5 : side ? 15.6 : 17.4;
    if (dir === "up") weapon(school, g, P, v, dir, fr, cast, hx);
    hairBack(school, g, P, dir);
    feet(g, P.boots, side, fr, school === "druida", P.skin);
    skirt(g, P.robe, side, fr); bodice(g, P.robe, side); arms(g, P.robe, P.skin, P.trim, side);
    details(school, g, P, v, dir, fr);
    face(g, P, dir, cast);
    headgear(school, g, P, v, dir, fr, cast);
    if (dir !== "up") weapon(school, g, P, v, dir, fr, cast, hx);
  }
  function draw(g, school, vis, dir, fr, cast) {
    const v = vis || {};
    if (dir === "left") { g.save(); g.translate(W, 0); g.scale(-1, 1); drawFacing(g, school, v, "right", fr, cast); g.restore(); }
    else drawFacing(g, school, v, dir, fr, cast);
  }
  window.ArcMages = { draw, W, H };
})();
