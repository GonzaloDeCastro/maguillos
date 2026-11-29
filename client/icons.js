// Iconos de los poderes (20 poderes + zarpazo y volver a mago), dibujados por codigo en 24x24 y mostrados con pixeles nitidos.
// ArcIcons.get(escuela, 0..3) -> canvas · ArcIcons.url(escuela, 0..3) -> data URL · indice 4 = zarpazo, 5 = volver a mago
(function () {
  "use strict";
  const D = ArcData, cache = {};
  const mk = (w, h, fn) => { const c = document.createElement("canvas"); c.width = w; c.height = h; fn(c.getContext("2d")); return c; };
  const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const E = (g, c, x, y, rx, ry) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
  const P = (g, c, pts) => { g.fillStyle = c; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill(); };
  const L = (g, c, x1, y1, x2, y2, w) => { g.strokeStyle = c; g.lineWidth = w || 1; g.lineCap = "round"; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
  const star = (g, c, x, y, r, n, inner) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, rr = i % 2 ? r * inner : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); };

  const ART = {
    fuego: [
      g => { P(g, "#c8300c", [[2, 22], [9, 9], [21, 3], [19, 15], [8, 19]]); P(g, "#ff7a1a", [[3, 21], [10, 11], [19, 5], [17, 14], [9, 18]]); P(g, "#ffd24a", [[4, 20], [12, 12], [18, 7], [15, 14]]); P(g, "#fff3a0", [[6, 18], [14, 10], [13, 14]]); R(g, "#ffd24a", 20, 18, 2, 2); R(g, "#ff7a1a", 6, 5, 2, 2); },
      g => { g.strokeStyle = "#ff7a1a"; g.lineWidth = 2.4; g.beginPath(); g.arc(12, 12, 7, 0, 7); g.stroke(); g.strokeStyle = "#ffd24a"; g.lineWidth = 1; g.beginPath(); g.arc(12, 12, 7, 0, 7); g.stroke(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; L(g, i % 2 ? "#ff5a1a" : "#ffd24a", 12 + Math.cos(a) * 8, 12 + Math.sin(a) * 8, 12 + Math.cos(a) * 11, 12 + Math.sin(a) * 11, 1.6); } E(g, "#ffb030", 12, 12, 3.4, 3.4); E(g, "#fff3a0", 12, 12, 1.6, 1.6); },
      g => { P(g, "#ff5a1a", [[2, 3], [13, 11], [11, 14], [4, 9]]); P(g, "#ffb030", [[3, 3], [10, 11], [9, 13], [5, 8]]); E(g, "#2a1a14", 15, 15, 5.4, 5.4); E(g, "#5a4a42", 14, 14, 4, 4); E(g, "#8a7a70", 13, 13, 1.8, 1.4); R(g, "#ff7a1a", 11, 13, 1, 1); R(g, "#ffd24a", 18, 11, 1, 1); R(g, "#ff3a1a", 17, 20, 2, 1); },
      g => { P(g, "#7a1a10", [[12, 2], [20, 5], [19, 14], [12, 22], [5, 14], [4, 5]]); P(g, "#c8300c", [[12, 4], [18, 6], [17, 13], [12, 19], [7, 13], [6, 6]]); P(g, "#ff7a1a", [[12, 8], [15, 12], [12, 17], [9, 12]]); P(g, "#ffd24a", [[12, 11], [13.4, 13.4], [12, 15.4], [10.6, 13.4]]); R(g, "#ffb030", 6, 3, 1, 1); R(g, "#ffd24a", 19, 4, 1, 1); R(g, "#ff7a1a", 3, 12, 1, 1); },
    ],
    hielo: [
      g => { L(g, "#2a5aa8", 4, 21, 18, 7, 3.4); L(g, "#8fd8ff", 4, 21, 18, 7, 2); L(g, "#ffffff", 5, 20, 15, 10, 0.8); P(g, "#dff8ff", [[16, 4], [21, 3], [20, 8], [17, 8]]); P(g, "#ffffff", [[18, 4], [21, 3], [19.6, 6]]); R(g, "#cfefff", 3, 18, 1, 1); R(g, "#cfefff", 20, 14, 1, 1); },
      g => { for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3, x = Math.cos(a) * 9, y = Math.sin(a) * 9; L(g, "#7fd8ff", 12 - x, 12 - y, 12 + x, 12 + y, 2.2); L(g, "#ffffff", 12 - x, 12 - y, 12 + x, 12 + y, 0.8); for (const s of [-1, 1]) { const bx = 12 + x * 0.62 * s, by = 12 + y * 0.62 * s; L(g, "#bff0ff", bx, by, bx + Math.cos(a + 1) * 3, by + Math.sin(a + 1) * 3, 1); L(g, "#bff0ff", bx, by, bx + Math.cos(a - 1) * 3, by + Math.sin(a - 1) * 3, 1); } } E(g, "#fff", 12, 12, 1.6, 1.6); },
      g => { R(g, "#1e4a8a", 4, 5, 16, 16); R(g, "#7fd8ff", 5, 6, 14, 14); R(g, "#bff0ff", 6, 7, 5, 12); R(g, "#dff8ff", 6, 7, 2, 8); for (const x of [8, 12, 16]) R(g, "#2a5aa8", x, 5, 1, 16); R(g, "#2a5aa8", 4, 11, 16, 1); R(g, "#2a5aa8", 4, 16, 16, 1); P(g, "#fff", [[17, 7], [19, 7], [18, 9]]); R(g, "#4a2a30", 10, 12, 4, 3); R(g, "#e8c8a0", 11, 10, 2, 2); },
      g => { P(g, "#1e4a8a", [[12, 2], [20, 5], [19, 14], [12, 22], [5, 14], [4, 5]]); P(g, "#5ab4e8", [[12, 4], [18, 6], [17, 13], [12, 19], [7, 13], [6, 6]]); P(g, "#9fe4ff", [[12, 4], [18, 6], [17, 13], [12, 19]]); for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; L(g, "#ffffff", 12 - Math.cos(a) * 5, 11 - Math.sin(a) * 5, 12 + Math.cos(a) * 5, 11 + Math.sin(a) * 5, 1.1); } R(g, "#fff", 7, 5, 1, 1); },
    ],
    oscuridad: [
      g => { E(g, "#14081e", 12, 12, 9, 9); P(g, "#b36bff", [[4, 6], [14, 2], [22, 10], [20, 20], [17, 11], [11, 7]]); P(g, "#e0b8ff", [[7, 6], [14, 4], [20, 10], [20, 15], [16, 9], [11, 6]]); L(g, "#4a2a30", 4, 21, 14, 10, 2.4); L(g, "#8affb0", 5, 20, 8, 17, 1); R(g, "#6aff8a", 6, 12, 1, 1); },
      g => { P(g, "#14081e", [[1, 12], [7, 6], [17, 6], [23, 12], [17, 18], [7, 18]]); P(g, "#e0d0f0", [[3.4, 12], [8, 8], [16, 8], [20.6, 12], [16, 16], [8, 16]]); E(g, "#b36bff", 12, 12, 4.4, 4.4); E(g, "#6aff8a", 12, 12, 2.6, 2.6); R(g, "#0c0614", 11.2, 9.6, 1.6, 4.8); R(g, "#fff", 10, 10, 1, 1); L(g, "#b36bff", 4, 4, 8, 7, 1.2); L(g, "#b36bff", 20, 4, 16, 7, 1.2); L(g, "#b36bff", 12, 2, 12, 5, 1.2); },
      g => { R(g, "#241a30", 2, 18, 20, 4); R(g, "#3a2c4a", 2, 18, 20, 1); E(g, "#4a3a2a", 12, 19, 8, 1.6); for (const [x, h] of [[7, 8], [10, 11], [13, 12], [16, 9]]) { R(g, "#e8e0d0", x, 18 - h, 2, h); R(g, "#b8b098", x + 1.4, 18 - h, 0.6, h); E(g, "#e8e0d0", x + 1, 18 - h, 1.2, 1.2); } E(g, "#e8e0d0", 13, 8, 2.2, 1.6); R(g, "#6aff8a", 5, 6, 1, 1); R(g, "#6aff8a", 19, 9, 1, 1); R(g, "#b36bff", 11, 3, 1, 1); },
      g => { g.strokeStyle = "#5a2c88"; g.lineWidth = 2.6; g.beginPath(); for (let i = 0; i < 40; i++) { const a = i * 0.34, r = 1.2 + i * 0.24; g.lineTo(12 + Math.cos(a) * r, 12 + Math.sin(a) * r); } g.stroke(); g.strokeStyle = "#b36bff"; g.lineWidth = 1; g.beginPath(); for (let i = 0; i < 40; i++) { const a = i * 0.34, r = 1.2 + i * 0.24; g.lineTo(12 + Math.cos(a) * r, 12 + Math.sin(a) * r); } g.stroke(); E(g, "#6aff8a", 12, 12, 2.4, 2.4); E(g, "#e8ffe0", 12, 12, 1, 1); P(g, "#6aff8a", [[18, 4], [20, 7], [18, 9], [17, 6]]); R(g, "#6aff8a", 4, 18, 1, 2); },
    ],
    luz: [
      g => { L(g, "#fff6a0", 2, 22, 20, 4, 3.2); L(g, "#ffffff", 2, 22, 20, 4, 1.4); star(g, "#ffe27a", 18, 6, 6, 4, 0.35); star(g, "#ffffff", 18, 6, 3.4, 4, 0.4); R(g, "#ffe27a", 4, 14, 1, 1); R(g, "#ffe27a", 8, 18, 1, 1); },
      g => { R(g, "#e8e0c8", 9, 3, 6, 18); R(g, "#e8e0c8", 3, 9, 18, 6); R(g, "#ffe27a", 10, 4, 4, 16); R(g, "#ffe27a", 4, 10, 16, 4); R(g, "#ffffff", 11, 5, 2, 14); R(g, "#ffffff", 5, 11, 14, 2); R(g, "#7aff8a", 3, 3, 1, 1); R(g, "#7aff8a", 20, 20, 1, 1); R(g, "#7aff8a", 20, 3, 1, 1); },
      g => { for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; L(g, i % 2 ? "#ffe27a" : "#ffffff", 12 + Math.cos(a) * 7, 12 + Math.sin(a) * 7, 12 + Math.cos(a) * 11.4, 12 + Math.sin(a) * 11.4, i % 2 ? 1.2 : 2); } E(g, "#ffb800", 12, 12, 6.4, 6.4); E(g, "#ffe27a", 12, 12, 5, 5); E(g, "#ffffff", 12, 12, 2.8, 2.8); },
      g => { E(g, "#fff6a0", 12, 7, 3, 3); E(g, "#c8a020", 12, 7, 1.6, 1.6); R(g, "#ffe27a", 11, 9, 2, 12); R(g, "#ffe27a", 6, 12, 12, 2); R(g, "#ffffff", 11.6, 10, 0.8, 10); P(g, "#fff6d8", [[10, 12], [2, 8], [1, 13], [5, 15], [8, 14]]); P(g, "#fff6d8", [[14, 12], [22, 8], [23, 13], [19, 15], [16, 14]]); L(g, "#e8c25a", 3, 11, 9, 13, 0.6); L(g, "#e8c25a", 21, 11, 15, 13, 0.6); },
    ],
    druida: [
      g => { g.strokeStyle = "#1e1204"; g.lineWidth = 4; g.lineCap = "round"; g.beginPath(); g.moveTo(3, 21); g.bezierCurveTo(16, 22, 3, 8, 13, 9); g.bezierCurveTo(19, 10, 17, 5, 20, 4); g.stroke(); g.strokeStyle = "#8a6030"; g.lineWidth = 2; g.stroke(); for (const [x, y, d] of [[8, 20, -1], [9, 12, -1], [15, 10, 1]]) P(g, "#d8f0a0", [[x - 1, y], [x + 1, y + d * 4], [x + 2, y]]); P(g, "#86e058", [[22, 2], [16, 3], [20, 8]]); E(g, "#74d44e", 12, 16, 2.6, 1.6); },
      g => { for (const [x, c] of [[6, "#4a3418"], [10, "#6a4a22"], [14, "#4a3418"], [18, "#6a4a22"]]) { g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); g.moveTo(x, 22); g.quadraticCurveTo(x + (x % 8 ? 5 : -5), 14, x + 1, 6 + (x % 3)); g.stroke(); } L(g, "#3a2810", 3, 21, 21, 21, 2); for (const [x, y] of [[7, 6], [13, 4], [19, 9], [4, 13]]) { E(g, "#4aa040", x, y, 2.4, 1.6); E(g, "#74d44e", x - 0.6, y - 0.5, 1.2, 0.8); } },
      g => { P(g, "#2f6a28", [[3, 19], [4, 9], [12, 3], [20, 6], [19, 15], [11, 21]]); P(g, "#4aa040", [[5, 18], [6, 10], [12, 5], [18, 7], [17, 14], [11, 19]]); P(g, "#74d44e", [[7, 11], [12, 6], [16, 8]]); L(g, "#2f6a28", 4, 20, 17, 8, 1); R(g, "#ffffff", 14, 12, 6, 2); R(g, "#ffffff", 16, 10, 2, 6); R(g, "#7aff8a", 15, 12.4, 4, 1.2); R(g, "#7aff8a", 16.4, 11, 1.2, 4); },
      g => { E(g, "#3f7a32", 12, 15, 6.4, 5.4); E(g, "#74d44e", 11.4, 14.4, 5.2, 4.2); E(g, "#a0e870", 10, 13, 2.6, 1.6); for (const [x, y, r] of [[5, 8, 2.4], [9.5, 4.6, 2.2], [14.5, 4.6, 2.2], [19, 8, 2.4]]) { E(g, "#3f7a32", x, y, r + 0.6, r + 0.8); E(g, "#74d44e", x - 0.3, y - 0.3, r - 0.2, r); E(g, "#e8c0a0", x, y + 0.2, 1, 1.2); } E(g, "#e8c0a0", 12, 15.6, 2.2, 1.8); },
    ]
  };
  const EXTRA = [
    g => { P(g, "#3a1010", [[3, 3], [7, 3], [21, 21], [17, 21]]); for (const o of [0, 6, 12]) { P(g, "#ffffff", [[3 + o * 0.4 + 1, 4], [5 + o * 0.4 + 1, 4], [13 + o * 0.4 + 1, 20], [11 + o * 0.4 + 1, 20]]); } L(g, "#ff6a5a", 5, 3, 20, 20, 1); },
    g => { P(g, "#2a1a44", [[12, 2], [16, 12], [21, 15], [3, 15], [8, 12]]); E(g, "#2a1a44", 12, 17, 9.6, 2.8); P(g, "#b36bff", [[12, 3], [15, 12], [9, 12]]); R(g, "#ffe27a", 8, 13, 8, 1.4); E(g, "#ffe27a", 12, 8, 1, 1); R(g, "#fff", 11.4, 7, 1, 1); },
  ];
  const SCH_BG = { fuego: ["#3a0e08", "#7a2a10"], hielo: ["#0a1e3a", "#235a96"], oscuridad: ["#10061c", "#3a1a5a"], luz: ["#4a3a10", "#a08a30"], druida: ["#0e2410", "#2a5a24"] };
  const SUBART = {
    piromante3: g => { for (const [x, h] of [[4, 11], [8, 16], [12, 13], [16, 17], [20, 10]]) { P(g, "#e8300c", [[x - 3, 21], [x, 21 - h], [x + 3, 21]]); P(g, "#ff9a1a", [[x - 2, 21], [x, 23 - h], [x + 2, 21]]); P(g, "#ffe45a", [[x - 1, 21], [x, 28 - h], [x + 1, 21]]); } R(g, "#3a1004", 2, 21, 20, 2); },
    fenix2: g => { for (const s of [-1, 1]) { P(g, "#e8300c", [[12, 13], [12 + s * 6, 3], [12 + s * 11, 6], [12 + s * 8, 11], [12 + s * 10, 14], [12 + s * 5, 15]]); P(g, "#ffb020", [[12, 13], [12 + s * 6, 6], [12 + s * 8, 8], [12 + s * 5, 12]]); } E(g, "#ffe45a", 12, 13, 2.6, 5); L(g, "#ff6a1a", 8, 21, 16, 21, 2); },
    fenix3: g => { E(g, "#ff6a1a", 12, 12, 9, 9); E(g, "#3a1004", 12, 12, 6.6, 6.6); P(g, "#ffe45a", [[12, 3], [16, 11], [21, 9], [16, 16], [14, 20], [12, 16], [10, 20], [8, 16], [3, 9], [8, 11]]); E(g, "#fff8d0", 12, 10, 2, 2.4); },
    criomante3: g => { for (const [y, w] of [[6, 14], [11, 18], [16, 12]]) { g.strokeStyle = "#bff0ff"; g.lineWidth = 1.6; g.beginPath(); g.ellipse(12, y, w / 2, 3, 0, 0.4, 5.4); g.stroke(); } for (const [x, y] of [[5, 4], [18, 8], [9, 12], [16, 18], [6, 19], [20, 15], [12, 3]]) R(g, "#ffffff", x, y, 2, 2); },
    caballero2: g => { P(g, "#1c4a70", [[3, 21], [5, 15], [17, 3], [21, 3], [21, 7], [9, 19]]); P(g, "#bff0ff", [[5, 19], [6, 16], [18, 4], [20, 4], [20, 6], [8, 18]]); L(g, "#c8a24a", 4, 15, 9, 20, 2); g.strokeStyle = "#e8fbff"; g.lineWidth = 1.2; g.beginPath(); g.arc(8, 10, 11, -0.4, 1.2); g.stroke(); },
    caballero3: g => { P(g, "#1c3a5a", [[4, 4], [9, 2], [12, 5], [15, 2], [20, 4], [18, 18], [12, 22], [6, 18]]); P(g, "#8fc8f0", [[6, 6], [9, 4], [12, 7], [15, 4], [18, 6], [16, 17], [12, 20], [8, 17]]); P(g, "#e8fbff", [[7, 6], [11, 7], [10, 17], [8, 15]]); for (const [x, y] of [[2, 9], [22, 9], [3, 16], [21, 16]]) R(g, "#ffffff", x - 1, y, 2, 2); },
    cambiaformas2: g => { E(g, "#a86a2a", 10, 12, 8, 8); P(g, "#a86a2a", [[3, 8], [4, 2], [9, 5]]); P(g, "#a86a2a", [[11, 5], [16, 2], [17, 8]]); P(g, "#2a0804", [[6, 13], [14, 13], [12, 19], [8, 19]]); for (const x of [7, 12]) P(g, "#fff", [[x, 13], [x + 1.6, 13], [x + 0.8, 16]]); R(g, "#ffe45a", 6, 9, 2, 2); R(g, "#ffe45a", 12, 9, 2, 2); g.strokeStyle = "#d0ffb0"; g.lineWidth = 1.2; for (const r of [4, 7]) { g.beginPath(); g.arc(16, 15, r, -0.7, 0.7); g.stroke(); } },
    bosque2: g => { R(g, "#7a5224", 9, 12, 6, 9); L(g, "#7a5224", 9, 15, 4, 12, 2); L(g, "#7a5224", 15, 15, 20, 12, 2); E(g, "#2f7a24", 12, 8, 8, 6); E(g, "#6cc04a", 10, 6, 4, 3); R(g, "#c8ff6a", 10, 14, 1.6, 1.6); R(g, "#c8ff6a", 13, 14, 1.6, 1.6); L(g, "#5a3a18", 10, 21, 7, 23, 1.6); L(g, "#5a3a18", 14, 21, 17, 23, 1.6); },
    bosque3: g => { E(g, "#2a6a24", 12, 17, 10, 4); for (const [x, y, r] of [[6, 11, 4], [18, 11, 4], [12, 7, 5]]) { R(g, "#7a5224", x - 1, y, 2, 17 - y); E(g, "#3a8a30", x, y, r, r); E(g, "#86e058", x - 1, y - 1, r * 0.5, r * 0.5); } for (const [x, y] of [[8, 18], [15, 19], [12, 16]]) R(g, "#fff3a0", x, y, 1.6, 1.6); },
    nigromante3: g => { E(g, "#6aff8a", 12, 7, 7, 5); E(g, "#14081e", 12, 8, 5.4, 4.4); E(g, "#e8e4d0", 12, 8, 4.2, 3.6); R(g, "#14081e", 10, 7, 1.6, 1.8); R(g, "#14081e", 13, 7, 1.6, 1.8); R(g, "#e8e4d0", 10.5, 11, 3, 2); P(g, "#3a2c1c", [[2, 22], [6, 17], [12, 15], [18, 17], [22, 22]]); for (const x of [6, 17]) { R(g, "#8aa870", x, 13, 2, 5); R(g, "#8aa870", x - 1, 11, 1, 3); R(g, "#8aa870", x + 1, 10, 1, 3); R(g, "#8aa870", x + 2, 11, 1, 3); } },
    invocador2: g => { E(g, "#c8303a", 12, 14, 6.4, 6); P(g, "#2a1a14", [[7, 10], [3, 3], [10, 8]]); P(g, "#2a1a14", [[17, 10], [21, 3], [14, 8]]); R(g, "#fff35a", 9, 12, 2, 2); R(g, "#fff35a", 13, 12, 2, 2); R(g, "#2a0808", 9, 17, 6, 1.6); R(g, "#fff", 10, 17, 1, 1); R(g, "#fff", 13, 17, 1, 1); g.strokeStyle = "#ff5a8a"; g.lineWidth = 1; g.beginPath(); g.arc(12, 13, 10, 0.3, 2.8); g.stroke(); },
    invocador3: g => { E(g, "#ff5a2a", 12, 12, 9, 10); E(g, "#2a0414", 12, 12, 7, 8); g.strokeStyle = "#ffb030"; g.lineWidth = 1.2; g.beginPath(); g.arc(12, 12, 5, 0, 4.4); g.stroke(); g.beginPath(); g.arc(12, 12, 2.4, 2.4, 7); g.stroke(); R(g, "#fff35a", 8, 9, 2, 1.4); R(g, "#fff35a", 14, 9, 2, 1.4); for (const [x, y] of [[3, 3], [20, 4], [3, 20], [21, 19]]) R(g, "#ff8a2a", x, y, 1.6, 1.6); },
    sacerdote2: g => { P(g, "#8a6a14", [[12, 2], [21, 5], [19, 15], [12, 22], [5, 15], [3, 5]]); P(g, "#ffe27a", [[12, 4], [19, 6.4], [17, 14], [12, 19.6], [7, 14], [5, 6.4]]); R(g, "#fff", 10.8, 7, 2.4, 9); R(g, "#fff", 8, 9.4, 8, 2.4); },
    monje2: g => { for (const [y, w] of [[7, 9], [12, 12], [17, 8]]) L(g, "#ffe27a", 2, y, 2 + w, y, 1.6); E(g, "#c8701a", 16, 12, 6, 5.6); E(g, "#f0b878", 17, 11.4, 4.6, 4.2); for (let i = 0; i < 3; i++) R(g, "#a8683a", 16 + i * 1.8, 9, 0.7, 4); star(g, "#fff6c0", 21, 5, 4, 4, 0.35); },
    monje3: g => { for (const [x, y] of [[7, 7], [16, 9], [10, 17]]) { star(g, "#ff8a2a", x + 2, y - 2, 5, 6, 0.45); E(g, "#c8701a", x, y, 4, 3.6); E(g, "#f0b878", x + 0.4, y - 0.4, 3, 2.6); R(g, "#a8683a", x, y - 2, 0.7, 3); R(g, "#a8683a", x + 1.6, y - 2, 0.7, 3); } }
  };
  function get(school, slot, sub) {
    const k = school + "|" + slot + (sub || ""); if (cache[k]) return cache[k];
    const cv = mk(24, 24, g => {
      const bg = SCH_BG[school] || SCH_BG.fuego, gr = g.createLinearGradient(0, 0, 0, 24); gr.addColorStop(0, bg[1]); gr.addColorStop(1, bg[0]); g.fillStyle = gr; g.fillRect(0, 0, 24, 24);
      g.globalAlpha = 0.25; E(g, "#ffffff", 12, 11, 10, 9); g.globalAlpha = 1;
      const fn = slot >= 4 ? EXTRA[slot - 4] : (sub && SUBART[sub + slot]) || (ART[school] || ART.fuego)[slot]; if (fn) fn(g);
      g.strokeStyle = "rgba(0,0,0,.55)"; g.lineWidth = 1; g.strokeRect(0.5, 0.5, 23, 23); g.strokeStyle = (D.SCHOOLS[school] || {}).color || "#fff"; g.globalAlpha = 0.8; g.strokeRect(1.5, 1.5, 21, 21); g.globalAlpha = 1;
    });
    return (cache[k] = cv);
  }
  const urls = {};
  const url = (school, slot, sub) => { const key = sub && SUBART[sub + slot] ? sub : school, k = key + "|" + slot + (key !== school ? "|" + school : ""); return urls[k] || (urls[k] = get(school, slot, key !== school ? sub : null).toDataURL()); };
  window.ArcIcons = { get, url };
})();
