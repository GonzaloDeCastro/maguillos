// Iconos de objetos 16x16 (sombrero, tunica, baculo, anillo) en el mismo estilo chibi que los magos. Solo usa g.fillStyle y g.fillRect.
// ItemArt.paint(g, slot, color, rar)  (rar: 0 comun, 1 raro, 2 epico)
(function (root) {
  "use strict";
  const sh = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(v + k))).toString(16).padStart(2, "0"); return "#" + f(n >> 16) + f((n >> 8) & 255) + f(n & 255); };
  const GOLD = "#ffd84a", GOLD_D = "#b8841a", WOOD = "#7c502d", WOOD_L = "#a87444", WOOD_D = "#4e3018", SKIN = "#f3c9a0";
  function paint(g, slot, color, rar, rarC) {
    const R = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, P = (c, x, y) => R(c, x, y, 1, 1), Row = (c, y, x0, x1) => R(c, x0, y, x1 - x0 + 1, 1);
    const dk = sh(color, -62), mid = sh(color, -28), lt = sh(color, 52), rc = rarC || "#fff";
    const disc = (cx, cy, r, c) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + 0.5) P(c, cx + x, cy + y); };
    if (slot === "head") {                                     // sombrero de mago con la punta curvada, cinta y hebilla
      P(color, 3, 3); P(color, 3, 4); P(mid, 3, 5); Row(color, 1, 4, 7); Row(color, 2, 5, 8); Row(color, 3, 5, 9); Row(color, 4, 6, 9); Row(color, 5, 6, 10); Row(color, 6, 5, 10); Row(color, 7, 5, 11);
      P(lt, 4, 1); P(lt, 5, 2); P(lt, 6, 3); P(lt, 6, 4); P(lt, 6, 5); P(lt, 5, 6); P(lt, 5, 7);
      P(mid, 8, 3); P(mid, 9, 4); P(mid, 10, 5); P(dk, 10, 6); P(dk, 11, 7); P(dk, 9, 3);
      Row(WOOD, 8, 4, 11); P(WOOD_L, 5, 8); P(WOOD_L, 6, 8); Row(WOOD_D, 8, 10, 11); P(GOLD, 7, 8); P(GOLD, 8, 8); P(GOLD_D, 8, 8);
      Row(color, 9, 2, 13); Row(lt, 9, 2, 5); Row(dk, 10, 3, 12); Row(mid, 10, 3, 6); P(dk, 1, 9); P(dk, 14, 9); P(color, 2, 10);
      if (rar >= 1) { P(rc, 8, 8); P("#fff", 8, 8); P(rc, 12, 1); P("#fff", 12, 2); P(rc, 11, 2); P(rc, 13, 2); P(rc, 12, 3); }
      if (rar >= 2) { Row(GOLD, 9, 6, 9); P(rc, 3, 6); P(rc, 2, 5); }
    } else if (slot === "body") {                              // tunica con cuello, mangas con puños, cinturon y ribete
      Row(color, 2, 5, 10); R(color, 4, 3, 8, 10); R(color, 3, 11, 10, 2); R(color, 2, 4, 2, 5); R(color, 12, 4, 2, 5);
      R(lt, 5, 3, 1, 5); R(lt, 3, 5, 1, 3); R(lt, 2, 4, 1, 4); R(dk, 11, 4, 1, 8); R(dk, 13, 4, 1, 5); R(mid, 10, 3, 1, 8);
      R(dk, 6, 2, 4, 1); P(dk, 7, 3); P(dk, 8, 3); P(SKIN, 7, 2); P(SKIN, 8, 2);
      R(WOOD, 4, 8, 8, 1); P(WOOD_L, 5, 8); P(WOOD_L, 10, 8); P(GOLD, 7, 8); P(GOLD, 8, 8); P(GOLD_D, 8, 8); R(GOLD, 8, 9, 1, 3); R(GOLD, 6, 9, 1, 2);
      R(dk, 6, 10, 1, 2); R(dk, 10, 11, 1, 1); R(mid, 5, 11, 1, 1);
      R(GOLD, 2, 9, 2, 1); R(GOLD, 12, 9, 2, 1); R(SKIN, 2, 10, 2, 1); R(SKIN, 12, 10, 2, 1);
      R(GOLD, 3, 13, 10, 1); P(GOLD_D, 12, 13); P(GOLD_D, 11, 13);
      if (rar >= 1) { P(rc, 6, 4); P(rc, 9, 5); P(rc, 5, 12); }
      if (rar >= 2) { P(rc, 8, 4); P("#fff", 8, 4); R(rc, 4, 13, 1, 1); R(rc, 11, 13, 1, 1); }
    } else if (slot === "weapon") {                            // baculo en diagonal con garra, gema y vendas
      for (let i = 0; i < 11; i++) { const x = 2 + i, y = 14 - i; R(i % 2 ? WOOD : WOOD_L, x, y, 2, 1); P(WOOD_D, x, y + 1); }
      for (const i of [2, 5, 8]) { R(GOLD, 2 + i, 14 - i, 2, 2); P(GOLD_D, 2 + i, 15 - i); }
      R(GOLD, 9, 4, 4, 1); P(GOLD, 8, 3); P(GOLD, 13, 3); P(GOLD_D, 9, 5);
      disc(11, 2, 2, color); P(dk, 13, 3); P(dk, 12, 4); P(dk, 10, 4); P(lt, 10, 1); P("#fff", 10, 1); P(lt, 11, 1); P(mid, 12, 3);
      if (rar >= 1) { P(rc, 14, 0); P(rc, 8, 1); P("#fff", 15, 2); P(rc, 15, 1); P(rc, 15, 3); }
      if (rar >= 2) { P(rc, 11, 0); P(rc, 13, 0); P(rc, 9, 2); P(rc, 13, 1); }
    } else {                                                   // anillo con gema facetada
      for (let y = 7; y <= 14; y++) for (let x = 3; x <= 12; x++) { const dx = x - 7.5, dy = y - 10.5, d = Math.sqrt(dx * dx + dy * dy); if (d <= 4.6 && d >= 2.7) P(d > 4.0 ? GOLD_D : GOLD, x, y); }
      P("#fff6c0", 4, 9); P("#fff6c0", 5, 8); P("#fff6c0", 10, 8);
      Row(GOLD_D, 6, 5, 10); Row(GOLD, 6, 6, 9);                                          // engaste
      Row(color, 3, 6, 9); Row(color, 4, 5, 10); Row(color, 5, 6, 9); Row(lt, 3, 6, 7); P(lt, 5, 4); R(dk, 8, 4, 2, 1); R(dk, 8, 5, 1, 1); P("#fff", 6, 3);
      P(GOLD, 5, 3); P(GOLD, 10, 3); P(GOLD, 4, 5);
      if (rar >= 1) { P(rc, 2, 8); P(rc, 13, 8); P(rc, 7, 1); P("#fff", 7, 1); }
      if (rar >= 2) { P(rc, 4, 1); P(rc, 11, 1); P(rc, 7, 0); R(rc, 6, 13, 3, 1); }
    }
  }
  const api = { paint, sh };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.ItemArt = api;
})(typeof window !== "undefined" ? window : globalThis);
