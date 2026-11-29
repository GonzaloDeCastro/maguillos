// El esbirro del mago oscuro: uno solo, que cambia con el rango (1 esqueleto, 2 guerrero, 3 hechicero, 4 segador).
// y los ents del druida (e1..e4). Los demonios del invocador estan en demonios.js. ArcEsbirro.get(clave, cuadro, atacando) -> canvas mirando a la derecha, con .gw/.gh = tamaño en el juego.
(function () {
  "use strict";
  const cache = {};
  // se dibuja al doble de detalle (48 x 64) y en el juego ocupa la mitad
  const W = 56, H = 68;
  const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const P = (g, c, pts) => { g.fillStyle = c; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill(); };
  const E = (g, c, x, y, rx, ry) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
  const L = (g, c, x1, y1, x2, y2, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = "round"; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
  const BONE = "#e6e0cc", BONE_D = "#a8a08a", BONE_L = "#fffbea", DARK = "#1a1220";

  function skull(g, x, y, eye) {                            // craneo de perfil tres cuartos, con ojos que brillan
    E(g, BONE, x, y, 8, 7.5); E(g, BONE_L, x - 2, y - 3, 4, 2.5); R(g, BONE_D, x - 7, y + 1, 3, 4);
    R(g, BONE, x - 3, y + 5, 10, 5); R(g, BONE_D, x - 3, y + 9, 9, 1);
    for (let i = 0; i < 4; i++) R(g, DARK, x - 1 + i * 2, y + 7, 1, 2);
    R(g, DARK, x - 1, y - 2, 4, 4); R(g, DARK, x + 5, y - 2, 3, 4); R(g, DARK, x + 3, y + 2, 2, 2);
    R(g, eye, x, y - 1, 2, 2); R(g, eye, x + 5, y - 1, 2, 2);
  }
  function legs(g, step, bone, boot) {
    const a = step ? 4 : 0;
    for (const [hx, fx] of [[23, 20 - a], [31, 33 + a]]) {
      const kx = (hx + fx) / 2 + 2;
      L(g, bone, hx, 45, kx, 55, 3); L(g, bone, kx, 55, fx, 64, 3); E(g, BONE_L, kx, 55, 2.2, 2.2);
      R(g, boot || BONE_D, fx - 2, 63, 8, 3);
    }
  }
  function torso(g) {                                       // columna, costillas y cadera
    R(g, BONE_D, 25, 28, 4, 16);
    for (let i = 0; i < 4; i++) { const y = 29 + i * 3.4, w = 14 - i * 1.6; R(g, BONE, 27 - w / 2, y, w, 2); R(g, BONE_L, 27 - w / 2, y, 3, 1); }
    P(g, BONE, [[21, 42], [33, 42], [30, 47], [24, 47]]); R(g, DARK, 26, 43, 2, 2);
  }
  const arm = (g, c, sx, sy, ex, ey, hx, hy) => { L(g, c, sx, sy, ex, ey, 3); L(g, c, ex, ey, hx, hy, 3); E(g, BONE, hx, hy, 2.4, 2.4); };

  const ART = [null,
    (g, step, atk) => {                                     // 1: esqueleto raso, con un hueso como garrote
      arm(g, BONE_D, 21, 30, 16, 38, 18, 45); legs(g, step, BONE); torso(g);
      P(g, "#5a3a7a", [[20, 41], [34, 41], [33, 46], [30, 44], [28, 51], [24, 45], [22, 49]]);
      skull(g, 28, 18, "#6aff8a");
      const hx = atk ? 46 : 40, hy = atk ? 36 : 40; arm(g, BONE, 33, 30, 37, 38, hx, hy);
      const tx = atk ? 54 : 45, ty = atk ? 40 : 24; L(g, BONE_D, hx, hy, tx, ty, 4); E(g, BONE, tx, ty, 3.6, 3.6); E(g, BONE_L, tx - 1, ty - 1, 1.6, 1.6);
    },
    (g, step, atk) => {                                     // 2: guerrero con yelmo, escudo y espada
      legs(g, step, BONE, "#4a4652"); torso(g);
      P(g, "#3a2056", [[19, 41], [35, 41], [34, 53], [30, 48], [27, 55], [23, 48], [20, 52]]); R(g, "#6a6678", 20, 40, 15, 3); R(g, "#c8a24a", 25, 40, 4, 3);
      E(g, "#6a6678", 21, 30, 6, 4.5); E(g, "#9a96a8", 20, 29, 3, 2);
      skull(g, 28, 18, "#6aff8a");
      P(g, "#6a6678", [[18, 17], [20, 9], [28, 7], [36, 10], [37, 15], [28, 13], [21, 16], [21, 24], [18, 23]]); P(g, "#9a96a8", [[21, 11], [28, 8], [33, 10], [25, 11]]);
      P(g, "#7a1a3a", [[22, 9], [17, 1], [27, 4], [30, 7]]);
      const hx = atk ? 45 : 39, hy = atk ? 34 : 39; arm(g, BONE, 33, 30, 37, 39, hx, hy);
      const tx = atk ? 55 : 46, ty = atk ? 40 : 13;                            // espada
      L(g, "#2a2834", hx, hy, tx, ty, 6); L(g, "#c8d4e4", hx, hy, tx, ty, 3.4); L(g, "#ffffff", hx + 1, hy - 1, tx, ty, 1); L(g, "#c8a24a", hx - 3, hy - 3, hx + 4, hy + 2, 2.6);
      arm(g, BONE_D, 21, 30, 16, 38, 17, 41);                                  // escudo por delante
      P(g, "#2a2834", [[6, 31], [25, 31], [24, 46], [15.5, 55], [7, 46]]); P(g, "#5a4a7a", [[8, 33], [23, 33], [22, 45], [15.5, 52], [9, 45]]); P(g, "#7a68a0", [[8, 33], [15, 33], [15, 50], [9, 45]]);
      E(g, BONE, 15.5, 40, 3.6, 3.4); R(g, DARK, 14, 39, 1.5, 1.5); R(g, DARK, 17, 39, 1.5, 1.5); R(g, BONE, 14, 43, 4, 2);
    },
    (g, step, atk) => {                                     // 3: hechicero, con capucha, manto y baculo de calavera
      const s = step ? 2 : 0;
      P(g, "#241238", [[18, 28], [36, 28], [42 + s, 65], [34, 61], [28, 66], [21, 61], [13 - s, 65]]);
      P(g, "#3e2064", [[21, 29], [33, 29], [35 + s, 61], [28, 58], [19 - s, 61]]); P(g, "#543082", [[22, 30], [26, 30], [23, 59], [19 - s, 61]]);
      R(g, "#c8a24a", 20, 43, 15, 2); P(g, "#8affb0", [[27, 46], [30, 50], [27, 54], [24, 50]]);
      for (let i = 0; i < 3; i++) R(g, BONE, 23, 32 + i * 3, 8, 1);
      skull(g, 28, 20, "#b36bff");
      P(g, "#241238", [[17, 25], [16, 12], [24, 3], [37, 8], [40, 17], [35, 13], [24, 13], [21, 20], [23, 29], [18, 31]]); P(g, "#543082", [[20, 11], [25, 6], [34, 9], [24, 10], [19, 18]]);
      const hx = atk ? 45 : 42, hy = atk ? 32 : 39; arm(g, "#3e2064", 33, 31, 37, 39, hx, hy);
      const tx = atk ? 51 : 46, ty = atk ? 12 : 16;                            // baculo
      L(g, "#2a1a14", hx - (tx - hx) * 0.8, 64, tx, ty, 3.4); L(g, "#7a5230", hx - (tx - hx) * 0.8, 64, tx, ty, 1.6);
      E(g, atk ? "rgba(190,120,255,.75)" : "rgba(180,110,255,.4)", tx, ty - 5, atk ? 9 : 7, atk ? 9 : 7); E(g, BONE, tx, ty - 5, 4.4, 4); R(g, DARK, tx - 2, ty - 6, 1.6, 2); R(g, DARK, tx + 1, ty - 6, 1.6, 2); R(g, "#d8a8ff", tx - 2, ty - 6, 1, 1);
      P(g, "#8affb0", [[tx - 4, ty - 9], [tx - 2, ty - 15], [tx, ty - 10], [tx + 3, ty - 14], [tx + 4, ty - 8]]);
    },
    (g, step, atk) => {                                     // 4: segador de almas, flota y empuña una guadaña
      const s = step ? 3 : 0;
      if (!atk) { L(g, "#1c1010", 39, 62, 45, 8, 3.4); L(g, "#7a5a40", 39, 62, 45, 8, 1.4); P(g, "#241238", [[45, 7], [30, 2], [14, 8], [8, 20], [18, 12], [31, 9], [44, 13]]); P(g, "#d8e4f4", [[44, 7], [30, 4], [16, 9], [11, 16], [20, 10], [31, 7]]); }
      P(g, "#120820", [[17, 28], [37, 28], [45, 52], [38, 50], [40 + s, 66], [32, 55], [28, 64 - s], [23, 54], [14 - s, 65], [17, 49], [9, 52]]);
      P(g, "#2e1650", [[20, 29], [34, 29], [38, 48], [32, 47], [31 + s, 57], [27, 50], [22, 56], [21, 46], [15, 48]]);
      P(g, "#4a2878", [[21, 30], [25, 30], [22, 47], [16, 48]]);
      for (let i = 0; i < 4; i++) R(g, BONE, 23 + i * 0.5, 32 + i * 3.2, 9 - i, 1.4);
      E(g, "rgba(140,255,180,.45)", 27, 38, 5, 6); E(g, "#c8ffd8", 27, 38, 2, 2.6);
      for (const [sx, d] of [[18, -1], [36, 1]]) { E(g, "#4a4656", sx, 30, 6, 4); P(g, BONE, [[sx + d * 2, 27], [sx + d * 8, 19], [sx + d * 5, 29]]); }
      skull(g, 28, 18, "#ff5a8a");
      P(g, "#120820", [[16, 23], [15, 10], [25, 2], [38, 7], [41, 18], [36, 11], [24, 11], [20, 19], [22, 29], [17, 30]]); P(g, "#4a2878", [[19, 9], [26, 4], [34, 7], [24, 8], [18, 17]]);
      if (atk) {                                            // el tajo
        arm(g, "#2e1650", 34, 31, 40, 36, 46, 40); L(g, "#1c1010", 30, 36, 55, 44, 3.4); L(g, "#7a5a40", 30, 36, 55, 44, 1.4);
        P(g, "#d8e4f4", [[54, 43], [53, 55], [44, 63], [30, 64], [45, 57], [50, 50], [50, 42]]);
        g.strokeStyle = "rgba(180,255,210,.8)"; g.lineWidth = 2; g.beginPath(); g.arc(30, 38, 24, -0.6, 1.5); g.stroke();
      } else arm(g, "#2e1650", 33, 31, 39, 39, 41, 36);
    }
  ];
  // ---------- ents: arboles vivos ----------
  function ent(g, step, atk, tier) {
    const a = step ? 3 : 0, big = tier >= 3;
    for (const [x, d] of [[22, -a], [35, a]]) { L(g, "#2a1a0a", x, 48, x + d, 63, 8); L(g, "#7a5224", x, 48, x + d, 62, 5); for (const s of [-6, 0, 6]) L(g, "#5a3a18", x + d, 62, x + d + s, 66, 2.4); }
    P(g, "#2a1a0a", [[16, 26], [42, 26], [39, 52], [19, 52]]); P(g, "#7a5224", [[18, 28], [40, 28], [37, 50], [21, 50]]); P(g, "#9a6e38", [[20, 29], [26, 29], [24, 48], [22, 48]]);
    for (const x of [29, 34]) L(g, "#4a2e10", x, 30, x - 1, 48, 1.6);
    const hy = atk ? 30 : 44; L(g, "#2a1a0a", 40, 32, atk ? 50 : 47, hy, 7); L(g, "#7a5224", 40, 32, atk ? 50 : 47, hy, 4.4); for (const s of [-5, 0, 5]) L(g, "#5a3a18", atk ? 50 : 47, hy, (atk ? 55 : 49) + s * 0.4, hy + 7 + s, 2);
    L(g, "#2a1a0a", 18, 32, 10, 44, 7); L(g, "#7a5224", 18, 32, 10, 44, 4.4); for (const s of [-4, 2]) L(g, "#5a3a18", 10, 44, 8 + s, 52, 2);
    R(g, "#2a1a0a", 22, 34, 6, 5); R(g, "#2a1a0a", 32, 34, 6, 5); R(g, "#c8ff6a", 24, 35, 3, 3); R(g, "#c8ff6a", 33, 35, 3, 3); P(g, "#2a1a0a", [[24, 44], [36, 43], [33, 48], [27, 47]]);
    const leaves = (x, y, rx, ry) => { E(g, "#1e4a1c", x, y, rx + 1.4, ry + 1.4); E(g, "#3a8a30", x, y, rx, ry); E(g, "#6cc04a", x - rx * 0.3, y - ry * 0.35, rx * 0.55, ry * 0.45); };
    leaves(29, 19, 14, 9); leaves(17, 24, 8, 6); leaves(42, 24, 8, 6); if (tier >= 2) leaves(29, 9, 9, 7); if (big) { leaves(13, 15, 7, 6); leaves(45, 15, 7, 6); }
    if (tier === 4) for (const [x, y] of [[20, 14], [36, 8], [44, 24], [14, 22], [30, 18]]) { E(g, "#ffd84a", x, y, 2, 2); E(g, "#fff3a0", x - 0.6, y - 0.6, 0.8, 0.8); }
  }
  const SCALE = { e1: 0.34, e2: 0.44, e3: 0.54, e4: 0.64, s1: 0.4, s2: 0.44, s3: 0.45, s4: 0.5 };   // tamaño en el juego

  function get(mk, fr, atk) {
    const t = SCALE[mk] ? mk : "s1", key = t + "|" + (fr ? 1 : 0) + (atk ? "a" : ""); if (cache[key]) return cache[key];
    const raw = document.createElement("canvas"); raw.width = W; raw.height = H; if (t[0] === "e") ent(raw.getContext("2d"), fr, atk, +t[1]); else ART[+t[1]](raw.getContext("2d"), fr, atk);
    const out = ArcRender.finish(raw, "#140a1c", true);
    out.gw = Math.round(out.width * SCALE[t]); out.gh = Math.round(out.height * SCALE[t]);
    return (cache[key] = out);
  }
  window.ArcEsbirro = { get };
})();
