// Arte dibujado por codigo, estilo GBA (pixeles): tiles, magos y monstruos.
(function () {
  "use strict";
  const D = ArcData, TS = D.TS;
  const mk = (w, h, fn) => { const c = document.createElement("canvas"); c.width = w; c.height = h; fn(c.getContext("2d")); return c; };
  const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(v + k))).toString(16).padStart(2, "0"); return "#" + f(n >> 16) + f((n >> 8) & 255) + f(n & 255); };
  const tiles = {};
  function speckle(g, v, base, c1, c2, n) { R(g, base, 0, 0, 16, 16); for (let i = 0; i < n; i++) { const x = Math.floor(D.hash2(i, v, 5) * 15), y = Math.floor(D.hash2(i, v, 9) * 15); R(g, i % 2 ? c1 : c2, x, y, i % 3 ? 1 : 2, 1); } }
  function build() {
    if (tiles.grass) return tiles;
    tiles.grass = [0, 1, 2].map(v => mk(16, 16, g => speckle(g, v, "#78b850", "#68a844", "#8cc860", 11)));
    tiles.flower = [0, 1].map(v => mk(16, 16, g => { speckle(g, v + 7, "#78b850", "#68a844", "#8cc860", 8); [["#ffd84a", 4, 5], ["#ffffff", 10, 9], ["#f2a3b8", 6, 12]].forEach(([c, x, y], i) => { R(g, c, x + v * (i % 2), y, 2, 2); R(g, "#e08a20", x + 0 + v * (i % 2), y, 1, 1); }); }));
    tiles.tree = mk(16, 16, g => { speckle(g, 3, "#78b850", "#68a844", "#8cc860", 6); R(g, "#5a3a20", 7, 10, 3, 6); R(g, "#7a5230", 7, 10, 1, 6); g.fillStyle = "#1f6a2a"; g.beginPath(); g.ellipse(8, 7, 7.5, 7, 0, 0, 7); g.fill(); g.fillStyle = "#2f8a38"; g.beginPath(); g.ellipse(7, 6, 6, 5.5, 0, 0, 7); g.fill(); g.fillStyle = "#4aa850"; g.beginPath(); g.ellipse(5.5, 4.5, 3, 2.6, 0, 0, 7); g.fill(); });
    tiles.water = [0, 1].map(f => mk(16, 16, g => { R(g, "#3a78d0", 0, 0, 16, 16); R(g, "#2f66b8", 0, 12, 16, 4); for (let i = 0; i < 4; i++) { const x = (i * 5 + f * 3) % 14; R(g, "#7ab4f0", x, 3 + i * 3, 4, 1); } }));
    tiles.path = mk(16, 16, g => { speckle(g, 4, "#c8a868", "#b69456", "#d8bc80", 12); });
    tiles.floor = mk(16, 16, g => { R(g, "#c8c0b0", 0, 0, 16, 16); R(g, "#aaa294", 0, 7, 16, 1); R(g, "#aaa294", 7, 0, 1, 16); R(g, "#dcd4c4", 0, 0, 7, 1); R(g, "#dcd4c4", 8, 8, 8, 1); });
    tiles.fence = mk(16, 16, g => { R(g, "#c8c0b0", 0, 0, 16, 16); R(g, "#6a4a2a", 1, 3, 3, 13); R(g, "#6a4a2a", 12, 3, 3, 13); R(g, "#9a7a4a", 0, 6, 16, 3); R(g, "#b8965c", 0, 6, 16, 1); R(g, "#7a5a3a", 0, 11, 16, 2); R(g, "#c8a060", 1, 3, 1, 3); R(g, "#c8a060", 12, 3, 1, 3); });
    tiles.statue = mk(16, 16, g => { R(g, "#c8c0b0", 0, 0, 16, 16); R(g, "#8a8478", 3, 11, 10, 5); R(g, "#a8a296", 3, 11, 10, 1); R(g, "#6e6a60", 5, 5, 6, 7); R(g, "#8a8478", 6, 2, 4, 4); R(g, "#6e6a60", 5, 0, 6, 3); R(g, "#8ad8ff", 7, 8, 2, 2); R(g, "#c8f0ff", 7, 8, 1, 1); });
    return tiles;
  }
  const cache = {};
  function wizard(school, vis, dir, fr) {
    const key = school + "|" + (vis.h || "") + "|" + (vis.b || "") + "|" + (vis.w || "") + "|" + dir + "|" + fr;
    return cache[key] || (cache[key] = mk(16, 24, g => {
      const S = D.SCHOOLS[school], robe = vis.b || S.robe, hat = vis.h || S.hat, rod = vis.w || "#7a5a3a", dark = shade(robe, -45), skin = "#f0c8a0", bob = fr === 1 ? 1 : 0;
      const sx = dir === "left" ? 2 : dir === "right" ? 13 : dir === "up" ? 3 : 13;
      const staff = () => { R(g, rod, sx, 8 + bob, 1, 15); R(g, S.glow, sx - 1, 5 + bob, 3, 3); R(g, S.color, sx, 6 + bob, 1, 1); R(g, "#ffffff", sx, 5 + bob, 1, 1); };
      if (dir === "up") staff();
      R(g, dark, 3, 19, 10, 3); R(g, robe, 4, 12, 8, 8); R(g, robe, 3, 18, 10, 4); R(g, shade(robe, 28), 5, 13, 2, 5);
      R(g, "#d8c080", 4, 17, 8, 1);
      R(g, "#3a2a1a", fr === 1 ? 4 : 5, 22, 3, 2); R(g, "#3a2a1a", fr === 1 ? 10 : 9, 22, 3, 2);
      R(g, robe, 3, 13, 2, 6); R(g, robe, 11, 13, 2, 6); R(g, skin, 3, 19, 2, 1); R(g, skin, 11, 19, 2, 1);
      if (dir === "up") { R(g, "#6a4a2a", 5, 7, 6, 5); }
      else { R(g, skin, 5, 7, 6, 5); R(g, "#6a4a2a", 5, 7, 6, 1); if (dir === "down") { R(g, "#222", 6, 9, 1, 2); R(g, "#222", 9, 9, 1, 2); } else if (dir === "left") R(g, "#222", 6, 9, 1, 2); else R(g, "#222", 9, 9, 1, 2); }
      R(g, hat, 7, 0, 2, 1); R(g, hat, 6, 1, 4, 2); R(g, shade(hat, 18), 6, 1, 1, 2); R(g, hat, 5, 3, 6, 2); R(g, shade(hat, -35), 2, 5, 12, 2); R(g, shade(hat, 30), 2, 5, 12, 1); R(g, S.color, 5, 4, 6, 1);
      if (dir !== "up") staff();
    }));
  }
  function mob(type, fr) {
    const key = "m" + type + fr;
    return cache[key] || (cache[key] = mk(20, 22, g => {
      const c = D.MOBS[type].color;
      if (type === "slime") { const sq = fr ? 1 : 0; g.fillStyle = shade(c, -50); g.beginPath(); g.ellipse(10, 18, 8 + sq, 5 - sq, 0, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.ellipse(10, 17 - sq, 7 + sq, 5, 0, 0, 7); g.fill(); g.fillStyle = shade(c, 50); g.beginPath(); g.ellipse(7.5, 15 - sq, 2.4, 1.6, 0, 0, 7); g.fill(); R(g, "#1a2a1a", 7, 17 - sq, 2, 2); R(g, "#1a2a1a", 12, 17 - sq, 2, 2); }
      else if (type === "lobo") { R(g, shade(c, -45), 3, 12, 14, 7); R(g, c, 3, 11, 14, 6); R(g, shade(c, 40), 4, 11, 8, 1); R(g, c, 14, 8, 6, 6); R(g, shade(c, -45), 14, 6, 2, 3); R(g, shade(c, -45), 18, 6, 2, 3); R(g, "#e8d878", 17, 10, 1, 1); R(g, "#1a1a1a", 19, 12, 1, 1); R(g, shade(c, -60), fr ? 4 : 5, 18, 2, 4); R(g, shade(c, -60), fr ? 12 : 11, 18, 2, 4); R(g, shade(c, -45), 0, 10, 4, 2); }
      else { R(g, "#d8d4c0", 7, 7, 6, 6); R(g, "#1a1a1a", 8, 9, 1, 2); R(g, "#1a1a1a", 11, 9, 1, 2); R(g, "#d8d4c0", 9, 13, 2, 1); R(g, "#f0ecd8", 6, 14, 8, 1); R(g, "#d8d4c0", 6, 16, 8, 1); R(g, "#d8d4c0", 6, 18, 8, 1); R(g, "#b8b4a0", 9, 14, 2, 6); R(g, "#d8d4c0", 5, 14, 1, 5); R(g, "#d8d4c0", 14, 14, 1, 5); R(g, "#b8b4a0", fr ? 6 : 7, 20, 2, 2); R(g, "#b8b4a0", fr ? 12 : 11, 20, 2, 2); R(g, "#7a5a3a", 15, 8, 1, 12); R(g, "#c8c8d0", 15, 6, 1, 3); }
    }));
  }
  window.ArcRender = { build, tiles, wizard, mob, shade };
})();
