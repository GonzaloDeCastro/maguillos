// Arte dibujado por codigo, estilo GBA (pixeles): tiles, magos (un estilo propio por escuela), monstruos y cursor.
(function () {
  "use strict";
  const D = ArcData, TS = D.TS;
  const mk = (w, h, fn) => { const c = document.createElement("canvas"); c.width = w; c.height = h; fn(c.getContext("2d")); return c; };
  const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(v + k))).toString(16).padStart(2, "0"); return "#" + f(n >> 16) + f((n >> 8) & 255) + f(n & 255); };
  // contorno oscuro de 1 px y luz arriba/izquierda y sombra abajo: da volumen a todos los dibujos
  function finish(src, outline, shadeIt) {
    const w = src.width, h = src.height;
    const lit = mk(w, h, g => { g.drawImage(src, 0, 0); if (shadeIt) { g.globalCompositeOperation = "source-atop"; const gr = g.createLinearGradient(0, 0, w * 0.35, h); gr.addColorStop(0, "rgba(255,255,255,.16)"); gr.addColorStop(0.5, "rgba(255,255,255,0)"); gr.addColorStop(1, "rgba(0,0,30,.28)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); } });
    const sil = mk(w, h, g => { g.drawImage(src, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = outline; g.fillRect(0, 0, w, h); });
    return mk(w + 2, h + 2, g => { for (const [dx, dy] of [[0, 1], [2, 1], [1, 0], [1, 2]]) g.drawImage(sil, dx, dy); g.drawImage(lit, 1, 1); });
  }
  const scaled = (c, k) => mk(Math.round(c.width * k), Math.round(c.height * k), g => { g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, c.width, c.height, 0, 0, Math.round(c.width * k), Math.round(c.height * k)); });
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
    // mazmorra
    tiles.dfloor = [0, 1].map(v => mk(16, 16, g => { R(g, "#3a3446", 0, 0, 16, 16); R(g, "#2f2a3a", 0, 7, 16, 1); R(g, "#2f2a3a", 7, 0, 1, 16); for (let i = 0; i < 6; i++) R(g, i % 2 ? "#443d52" : "#2a2634", Math.floor(D.hash2(i, v, 21) * 15), Math.floor(D.hash2(i, v, 23) * 15), 2, 1); if (v) { R(g, "#241f2e", 3, 10, 4, 1); R(g, "#241f2e", 6, 11, 1, 3); } }));
    tiles.dwall = mk(16, 16, g => { R(g, "#241c30", 0, 0, 16, 16); for (let r = 0; r < 4; r++) { R(g, "#3a2e4a", 0, r * 4, 16, 3); R(g, "#4e4064", 0, r * 4, 16, 1); const o = r % 2 ? 4 : 0; R(g, "#1a1424", o + 7, r * 4, 1, 3); R(g, "#1a1424", o + 15 - 8 * (o ? 1 : 0), r * 4, 1, 3); } });
    tiles.portal = [0, 1, 2].map(f => mk(16, 16, g => { R(g, "#3a3446", 0, 0, 16, 16); g.fillStyle = "#1a1040"; g.beginPath(); g.ellipse(8, 8, 7, 7, 0, 0, 7); g.fill(); for (let r = 0; r < 3; r++) { g.strokeStyle = ["#b36bff", "#6ab4ff", "#ffffff"][r]; g.globalAlpha = 0.9 - r * 0.2; g.lineWidth = 1; g.beginPath(); g.arc(8, 8, 6 - r * 1.8, f * 1.1 + r, f * 1.1 + r + 4.2); g.stroke(); } g.globalAlpha = 1; R(g, "#fff", 7 + (f === 1 ? 1 : 0), 7, 2, 2); R(g, "#b36bff", 0, 0, 2, 2); R(g, "#b36bff", 14, 14, 2, 2); }));
    tiles.crystal = mk(16, 16, g => { R(g, "#3a3446", 0, 0, 16, 16); g.fillStyle = "#6a3aa8"; g.beginPath(); g.moveTo(8, 0); g.lineTo(13, 6); g.lineTo(11, 15); g.lineTo(5, 15); g.lineTo(3, 6); g.closePath(); g.fill(); g.fillStyle = "#b36bff"; g.beginPath(); g.moveTo(8, 1); g.lineTo(10, 6); g.lineTo(8, 14); g.lineTo(6, 6); g.closePath(); g.fill(); R(g, "#f0d8ff", 7, 3, 1, 4); });
    return tiles;
  }

  // ---------- magos: un estilo por escuela ----------
  const cache = {};
  const SKIN = "#f0c8a0";
  function common(g, o) {                                  // piernas, tunica, brazos y pies
    const { robe, dark, bob, fr, skin } = o;
    R(g, dark, 3, 19, 10, 3); R(g, robe, 4, 12, 8, 8); R(g, robe, 3, 18, 10, 4); R(g, shade(robe, 28), 5, 13, 2, 5);
    R(g, o.boots || "#3a2a1a", fr === 1 ? 4 : 5, 22, 3, 2); R(g, o.boots || "#3a2a1a", fr === 1 ? 10 : 9, 22, 3, 2);
    R(g, robe, 3, 13, 2, 6); R(g, robe, 11, 13, 2, 6); R(g, skin || SKIN, 3, 19, 2, 1); R(g, skin || SKIN, 11, 19, 2, 1);
  }
  function face(g, dir, skin, hairC) {
    if (dir === "up") { R(g, hairC, 5, 7, 6, 5); return; }
    R(g, skin, 5, 7, 6, 5);
    if (dir === "down") { R(g, "#222", 6, 9, 1, 2); R(g, "#222", 9, 9, 1, 2); } else if (dir === "left") R(g, "#222", 6, 9, 1, 2); else R(g, "#222", 9, 9, 1, 2);
  }
  const WZ = {
    fuego(g, S, v, dir, fr, cast) {                          // sombrero alto con llama, tunica con borde de fuego, baston con llama
      const robe = v.b || S.robe, hat = v.h || S.hat, rod = v.w || "#6a4a2a", bob = fr === 1 ? 1 : 0, sx = dir === "left" ? 2 : dir === "right" ? 13 : dir === "up" ? 3 : 13, up = cast ? 3 : 0;
      const staff = () => { R(g, rod, sx, 9 + bob - up, 1, 14 + up); R(g, "#ff7a2a", sx - 1, 5 + bob - up, 3, 4); R(g, "#ffd24a", sx, 6 + bob - up, 1, 2); R(g, "#ff3a1a", sx, 4 + bob - up - fr, 1, 2); if (cast) { R(g, "#fff3c0", sx, 5 - up, 1, 2); R(g, "#ffb030", sx - 2, 6 - up, 1, 1); R(g, "#ffb030", sx + 2, 6 - up, 1, 1); } };
      if (dir === "up") staff(); common(g, { robe, dark: shade(robe, -45), bob, fr });
      for (let x = 3; x < 13; x++) R(g, (x + fr) % 2 ? "#ff9a2a" : "#ffd24a", x, 21, 1, 1); R(g, "#ffb030", 4, 17, 8, 1);
      R(g, "#ff5a1a", 3, 12, 2, 1); R(g, "#ff5a1a", 11, 12, 2, 1); R(g, "#5a2a14", 4, 16, 8, 1); R(g, "#ffd24a", 7, 16, 2, 2); R(g, "#ff3a1a", 7, 17, 2, 1);
      face(g, dir, SKIN, "#5a2a14");
      R(g, "#ffb030", 7, 0, 2, 1 + fr); R(g, hat, 6, 1 + fr, 4, 2 - fr); R(g, shade(hat, 18), 6, 2, 1, 1); R(g, hat, 5, 3, 6, 2); R(g, "#ff9a2a", 5, 4, 6, 1); R(g, shade(hat, -35), 2, 5, 12, 2); R(g, shade(hat, 30), 2, 5, 12, 1);
      if (dir !== "up") staff();
    },
    hielo(g, S, v, dir, fr, cast) {                          // sombrero con piel blanca, cuello de piel, varita pequena de cristal
      const robe = v.b || S.robe, hat = v.h || S.hat, rod = v.w || "#e8f4ff", bob = fr === 1 ? 1 : 0, side = dir === "left" ? -1 : 1, hx = dir === "left" ? 3 : 12;
      common(g, { robe, dark: shade(robe, -45), bob, fr });
      R(g, "#f4fbff", 4, 12, 8, 2); R(g, "#d8ecff", 3, 14, 1, 2); R(g, "#d8ecff", 12, 14, 1, 2); for (let x = 3; x < 13; x += 2) R(g, "#f4fbff", x, 21, 1, 1); R(g, "#7fd8ff", 4, 17, 8, 1);
      R(g, "#9ad8ff", 3, 12, 2, 2); R(g, "#9ad8ff", 11, 12, 2, 2); R(g, "#ffffff", 7, 15, 2, 1); R(g, "#7fd8ff", 7, 14, 1, 1); R(g, "#7fd8ff", 8, 16, 1, 1); R(g, "#b8e4ff", 4, 20, 2, 1);
      face(g, dir, SKIN, "#d8e8f8");
      R(g, "#e0f6ff", 7, 0, 2, 1); R(g, hat, 6, 1, 4, 2); R(g, shade(hat, 25), 6, 1, 1, 2); R(g, hat, 5, 3, 6, 2); R(g, "#f4fbff", 3, 4, 10, 2); R(g, "#ffffff", 4, 4, 1, 1); R(g, "#ffffff", 8, 4, 1, 1); R(g, "#ffffff", 11, 4, 1, 1); R(g, shade(hat, -35), 2, 6, 12, 1);
      const wy = cast ? 9 : 13, wx = hx + (dir === "up" ? -1 : 0);                 // la varita es chica: se sostiene en la mano
      R(g, "#6a5a4a", wx, wy + 4, 1, 3); R(g, rod, wx + side, wy + 2, 1, 3); R(g, "#7fd8ff", wx + 2 * side, wy, 1, 3); R(g, "#e0f6ff", wx + 2 * side, wy, 1, 1);
      R(g, "#c8f0ff", wx + 2 * side + (fr ? 2 : -2) * side, wy + 1, 1, 1); if (cast) { R(g, "#ffffff", wx + 3 * side, wy - 2, 1, 1); R(g, "#7fd8ff", wx + side, wy - 2, 1, 1); }
    },
    oscuridad(g, S, v, dir, fr, cast) {                      // capucha con ojos brillantes, capa raida, grimorio
      const robe = v.b || S.robe, hood = v.h || S.hat, cover = v.w || "#4a2070", bob = fr === 1 ? 1 : 0, bx = dir === "left" ? 1 : dir === "right" ? 9 : dir === "up" ? 2 : 9, by = (cast ? 10 : 14) + bob;
      common(g, { robe, dark: shade(robe, -30), bob, fr, skin: "#cfa890" });
      for (let x = 3; x < 13; x++) if ((x * 7 + fr) % 3 === 0) R(g, "#150a22", x, 22, 1, 1); R(g, shade(robe, 22), 4, 17, 8, 1); R(g, "#150a22", 3, 21, 1, 1); R(g, "#150a22", 12, 21, 1, 1);
      R(g, hood, 6, 1, 4, 1); R(g, hood, 5, 2, 6, 2); R(g, hood, 4, 4, 8, 8); R(g, shade(hood, 22), 4, 4, 1, 7); R(g, shade(hood, -25), 11, 5, 1, 6);
      if (dir !== "up") { R(g, "#0c0614", 5, 6, 6, 5); if (dir === "down") { R(g, "#e0b0ff", 6, 8, 1, 1); R(g, "#e0b0ff", 9, 8, 1, 1); } else R(g, "#e0b0ff", dir === "left" ? 6 : 9, 8, 1, 1); }
      R(g, "#150a22", 5, 12, 6, 1); R(g, "#e8e0d0", 7, 15, 2, 2); R(g, "#150a22", 7, 16, 1, 1); R(g, "#150a22", 8, 16, 1, 1); R(g, "#8a50c0", 3, 12, 2, 1); R(g, "#8a50c0", 11, 12, 2, 1);
      R(g, cover, bx, by, 6, 5); R(g, shade(cover, -35), bx, by, 1, 5); R(g, "#f0e8d8", bx + 1, by + 4, 5, 1); R(g, "#d090ff", bx + 3, by + 1, 1, 1); R(g, "#d090ff", bx + 2, by + 2, 3, 1); R(g, "#d090ff", bx + 3, by + 3, 1, 1);
      R(g, "#b36bff", bx + (fr ? 1 : 4), by - 3 - (cast ? 1 : 0), 1, 1); R(g, "#e0b0ff", bx + (fr ? 4 : 1), by - 2, 1, 1); if (cast) { R(g, "#f0d0ff", bx - 1, by + 1, 1, 3); R(g, "#f0d0ff", bx + 6, by + 1, 1, 3); }
    },
    luz(g, S, v, dir, fr, cast) {                            // aureola, diadema dorado, tunica blanca con oro, cetro con estrella
      const robe = v.b || S.robe, circ = v.h || "#ffd84a", rod = v.w || "#e8c25a", bob = fr === 1 ? 1 : 0, sx = dir === "left" ? 2 : dir === "right" ? 13 : dir === "up" ? 3 : 13, up = cast ? 2 : 0;
      const sc = () => { R(g, rod, sx, 11 + bob - up, 1, 11 + up); R(g, "#ffe27a", sx - 1, 9 + bob - up, 3, 1); R(g, "#ffe27a", sx, 8 + bob - up, 1, 3); R(g, "#ffffff", sx, 9 + bob - up, 1, 1); if (cast || fr) R(g, "#ffffff", sx + 2, 7 - up, 1, 1); if (cast) { R(g, "#fffbe0", sx - 2, 9 - up, 1, 1); R(g, "#fffbe0", sx, 6 - up, 1, 1); } };
      if (dir === "up") sc(); common(g, { robe, dark: shade(robe, -40), bob, fr, boots: "#c8b890" });
      R(g, "#e8c25a", 3, 21, 10, 1); R(g, "#e8c25a", 3, 12, 2, 1); R(g, "#e8c25a", 11, 12, 2, 1); R(g, "#f4dc8a", 7, 13, 2, 8); R(g, "#e8c25a", 4, 17, 8, 1);
      face(g, dir, SKIN, "#f0d070");
      R(g, "#f0d070", 5, 5, 6, 3); R(g, "#f0d070", 4, 6, 1, 4); R(g, "#f0d070", 11, 6, 1, 4);
      R(g, circ, 5, 6, 6, 1); if (dir !== "up") R(g, "#ff6a8a", 8, 6, 1, 1);
      R(g, "#ffe27a", 3, 13, 3, 1); R(g, "#ffe27a", 10, 13, 3, 1); R(g, "#ffffff", 7, 15, 2, 1); R(g, "#ffd84a", 7, 14, 2, 1); R(g, "#ffd84a", 7, 16, 2, 1);
      const hy = 1 + (fr ? 0 : 0); R(g, "#ffe27a", 6, hy, 4, 1); R(g, "#ffe27a", 5, hy + 1, 1, 1); R(g, "#ffe27a", 10, hy + 1, 1, 1); R(g, "#ffe27a", 6, hy + 2, 4, 1); R(g, "#fffbe0", 7, hy, 2, 1);
      if (dir !== "up") sc();
    },
    druida(g, S, v, dir, fr, cast) {                         // corona de hojas con astas, tunica de hojas, pies descalzos, baston nudoso
      const robe = v.b || S.robe, hat = v.h || "#4aa040", rod = v.w || "#6a4a2a", bob = fr === 1 ? 1 : 0, sx = dir === "left" ? 2 : dir === "right" ? 13 : dir === "up" ? 3 : 13, up = cast ? 2 : 0;
      const staff = () => { R(g, rod, sx, 10 + bob - up, 1, 13 + up); R(g, rod, sx + 1, 13 + bob, 1, 2); R(g, rod, sx - 1, 8 + bob - up, 1, 3); R(g, "#4aa040", sx - 2, 6 + bob - up, 2, 2); R(g, "#74d44e", sx + 1, 7 + bob - up, 2, 2); R(g, "#d0ffb0", sx, 7 + bob - up, 1, 1); if (cast) { R(g, "#d0ffb0", sx - 1, 4 - up, 1, 1); R(g, "#74d44e", sx + 2, 5 - up, 1, 1); } };
      if (dir === "up") staff(); common(g, { robe, dark: shade(robe, -40), bob, fr, boots: SKIN });
      for (const [x, y] of [[5, 15], [9, 14], [7, 19], [11, 18], [4, 20]]) R(g, "#8ad060", x, y, 2, 1); R(g, "#3a5a28", 4, 17, 8, 1); R(g, "#74d44e", 6, 17, 1, 1); R(g, "#74d44e", 10, 17, 1, 1); R(g, "#6a8a3a", 3, 21, 10, 1);
      R(g, "#5a8a30", 3, 12, 3, 2); R(g, "#5a8a30", 10, 12, 3, 2); R(g, "#74d44e", 4, 12, 1, 1); R(g, "#7a5030", 4, 8, 1, 6); R(g, "#7a5030", 11, 8, 1, 6); R(g, "#7a5030", 5, 5, 6, 3);
      face(g, dir, SKIN, "#7a5030");
      R(g, "#8a6a3a", 4, 4, 1, 2); R(g, "#8a6a3a", 3, 3, 1, 2); R(g, "#8a6a3a", 2, 2, 1, 1); R(g, "#8a6a3a", 4, 2, 1, 1); R(g, "#8a6a3a", 11, 4, 1, 2); R(g, "#8a6a3a", 12, 3, 1, 2); R(g, "#8a6a3a", 13, 2, 1, 1); R(g, "#8a6a3a", 11, 2, 1, 1);
      R(g, hat, 5, 5, 6, 1); R(g, shade(hat, 30), 6, 4, 1, 1); R(g, shade(hat, 30), 9, 4, 1, 1); R(g, hat, 7, 4, 2, 1); R(g, "#d0ffb0", 8, 5, 1, 1);
      if (dir !== "up") staff();
    }
  };
  // ---------- hojas de sprites propias (assets/sprites/magos/<escuela>.png): 4 columnas x 3 filas (4 con la fila "caido") ----------
  const SHEET_CELL = 56;                                    // alto en pantalla (en pixeles del juego) del cuadro de la hoja; el mago ocupa ~88 % de ese alto
  const sheets = {};
  function loadSheets() {
    return Promise.all(Object.keys(D.SCHOOLS).map(k => new Promise(res => { const im = new Image(); im.onload = () => { sheets[k] = im; res(); }; im.onerror = () => res(); im.src = "assets/sprites/magos/" + k + ".png"; })));
  }
  function shrink(src, tw, th) {                            // reduce por mitades (calidad alta) hasta llegar al tamano final
    let cur = src;
    while (cur.width / 2 >= tw && cur.height / 2 >= th) { const c = cur; cur = mk(Math.round(c.width / 2), Math.round(c.height / 2), g => { g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high"; g.drawImage(c, 0, 0, c.width, c.height, 0, 0, Math.round(c.width / 2), Math.round(c.height / 2)); }); }
    return mk(tw, th, g => { g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high"; g.drawImage(cur, 0, 0, cur.width, cur.height, 0, 0, tw, th); });
  }
  // ---------- capas (assets/sprites/magos/capas/<escuela>_{cuerpo,tunica,cabeza,gorro,baculo}.png): el equipo cambia el color de tunica y sombrero ----------
  const layers = {}, PARTS = ["cuerpo", "tunica", "cabeza", "gorro", "baculo"];
  function loadLayers() {
    return Promise.all(Object.keys(D.SCHOOLS).map(k => Promise.all(PARTS.map(pt => new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = "assets/sprites/magos/capas/" + k + "_" + pt + ".png"; }))).then(list => {
      if (list[0] && list[1] && list[3]) layers[k] = list;
    })));
  }
  function tintReds(c, hex) {                              // gira el matiz de los rojos (tela) hacia el color del objeto, sin tocar dorados ni piel
    try {
      const n = parseInt(hex.slice(1), 16), r = (n >> 16) / 255, g2 = ((n >> 8) & 255) / 255, b2 = (n & 255) / 255, mx = Math.max(r, g2, b2), mn = Math.min(r, g2, b2), d = mx - mn;
      let th = 0; if (d) th = mx === r ? ((g2 - b2) / d + 6) % 6 : mx === g2 ? (b2 - r) / d + 2 : (r - g2) / d + 4; th *= 60;
      const ts = mx ? d / mx : 0, ctx = c.getContext("2d"), id = ctx.getImageData(0, 0, c.width, c.height), q = id.data;
      for (let i = 0; i < q.length; i += 4) {
        if (!q[i + 3]) continue; const R0 = q[i] / 255, G0 = q[i + 1] / 255, B0 = q[i + 2] / 255, M = Math.max(R0, G0, B0), m = Math.min(R0, G0, B0), dd = M - m; if (!dd || dd / M < 0.3) continue;
        let h = M === R0 ? ((G0 - B0) / dd + 6) % 6 : M === G0 ? (B0 - R0) / dd + 2 : (R0 - G0) / dd + 4; h *= 60; if (h > 22 && h < 338) continue;     // solo rojos
        const sat = Math.min(1, dd / M * Math.max(0.5, Math.min(1.25, ts / 0.65))), hh = ((th + (h > 180 ? h - 360 : h)) % 360 + 360) % 360 / 60, ch = M * sat, x = ch * (1 - Math.abs(hh % 2 - 1)), mm = M - ch;
        const [rr, gg, bb] = hh < 1 ? [ch, x, 0] : hh < 2 ? [x, ch, 0] : hh < 3 ? [0, ch, x] : hh < 4 ? [0, x, ch] : hh < 5 ? [x, 0, ch] : [ch, 0, x];
        q[i] = (rr + mm) * 255; q[i + 1] = (gg + mm) * 255; q[i + 2] = (bb + mm) * 255;
      }
      ctx.putImageData(id, 0, 0);
    } catch (e) {}
    return c;
  }
  function frameFrom(key, cw, ch, flip, drawCell) {
    const RES = 2, tw = Math.round(cw * SHEET_CELL / ch), th = SHEET_CELL;                 // se guarda al doble de resolucion; el juego lo dibuja a tamano normal
    const cell = mk(cw, ch, drawCell);
    try { const d = cell.getContext("2d"), id = d.getImageData(0, 0, cw, ch), q = id.data; for (let i = 3; i < q.length; i += 4) q[i] = q[i] < 110 ? 0 : 255; d.putImageData(id, 0, 0); } catch (e) {}      // limpia los pixeles semitransparentes del borde
    const small = shrink(cell, tw * RES, th * RES);
    try {                                                   // al achicar quedan bordes tenues: los solidifico y avivo un poco el color
      const d = small.getContext("2d"), id = d.getImageData(0, 0, tw * RES, th * RES), q = id.data;
      for (let i = 0; i < q.length; i += 4) { const a = q[i + 3]; if (a < 45) { q[i + 3] = 0; continue; } q[i + 3] = Math.min(255, a * 1.6); for (let k = 0; k < 3; k++) q[i + k] = Math.max(0, Math.min(255, (q[i + k] - 110) * 1.18 + 118)); }
      d.putImageData(id, 0, 0);
    } catch (e) {}
    const out = flip ? mk(tw * RES, th * RES, g => { g.translate(tw * RES, 0); g.scale(-1, 1); g.drawImage(small, 0, 0); }) : small;
    out.gw = tw; out.gh = th; out.ax = Math.round(tw / 2); out.ay = th - 1; return (cache[key] = out);
  }
  function sheetFrame(school, dir, fr, cast, mv) {
    const im = sheets[school], cw = Math.floor(im.width / 4), rows = (im.height / 3) / cw > 1.75 ? 4 : 3, ch = Math.floor(im.height / rows);
    const row = dir === "up" ? 2 : dir === "down" ? 0 : 1, col = cast ? 3 : mv ? (fr ? 2 : 1) : 0, flip = dir === "left";
    const key = "S" + school + row + col + (flip ? "f" : ""); if (cache[key]) return cache[key];
    return frameFrom(key, cw, ch, flip, g => g.drawImage(im, col * cw, row * ch, cw, ch, 0, 0, cw, ch));
  }
  function layerFrame(school, vis, dir, fr, cast, mv) {
    const L = layers[school], cw = Math.floor(L[0].width / 4), ch = Math.floor(L[0].height / 3), v = vis || {};
    const row = dir === "up" ? 2 : dir === "down" ? 0 : 1, col = cast ? 3 : mv ? (fr ? 2 : 1) : 0, flip = dir === "left";
    const key = "L" + school + row + col + (flip ? "f" : "") + "|" + (v.b || "") + "|" + (v.h || ""); if (cache[key]) return cache[key];
    return frameFrom(key, cw, ch, flip, g => {
      L.forEach((im, i) => {
        if (!im) return; const tint = i === 1 ? v.b : i === 3 ? v.h : null;
        if (!tint) { g.drawImage(im, col * cw, row * ch, cw, ch, 0, 0, cw, ch); return; }
        const t = mk(cw, ch, tg => tg.drawImage(im, col * cw, row * ch, cw, ch, 0, 0, cw, ch)); g.drawImage(tintReds(t, tint), 0, 0);
      });
    });
  }
  function wizard(school, vis, dir, fr, cast, mv) {
    if (layers[school]) return layerFrame(school, vis, dir, fr, cast, mv);
    if (sheets[school]) return sheetFrame(school, dir, fr, cast, mv);
    const key = school + "|" + (vis.h || "") + "|" + (vis.b || "") + "|" + (vis.w || "") + "|" + dir + "|" + fr + "|" + (cast ? 1 : 0);
    return cache[key] || (cache[key] = finish(mk(24, 40, g => ArcMages.draw(g, school, vis || {}, dir, fr, cast)), "#150c22", true));
  }

  // ---------- monstruos ----------
  function mob(type, fr) {
    const key = "m" + type + fr;
    return cache[key] || (cache[key] = finish(scaled(type === "boss" ? mk(32, 36, g => {
      const c = "#c040ff"; g.fillStyle = "rgba(180,64,255,.18)"; g.beginPath(); g.ellipse(16, 20, 15, 16, 0, 0, 7); g.fill();
      R(g, "#2a1040", 8, 14, 16, 20); R(g, "#3a1858", 7, 22, 18, 12); R(g, "#1a0a2a", 6, 31, 20, 4); for (let x = 6; x < 26; x += 3) R(g, "#1a0a2a", x, 35, 2, 1);
      R(g, "#4a2070", 11, 15, 4, 14); R(g, "#5a2c88", 7, 15, 3, 10); R(g, "#5a2c88", 22, 15, 3, 10); R(g, "#cfa890", 6, 24, 2, 2); R(g, "#cfa890", 24, 24, 2, 2);
      R(g, "#3a1858", 10, 5, 12, 10); R(g, "#0c0614", 12, 8, 8, 5); R(g, "#ff40ff", 13 + fr, 10, 2, 1); R(g, "#ff40ff", 18 - fr, 10, 2, 1);
      R(g, "#2a1040", 9, 3, 14, 3); R(g, "#6a2a98", 9, 3, 14, 1); R(g, "#c8c0a0", 8, 0, 2, 5); R(g, "#c8c0a0", 22, 0, 2, 5); R(g, "#c8c0a0", 7, 0, 1, 2); R(g, "#c8c0a0", 24, 0, 1, 2);
      R(g, "#6a4a2a", 27, 8, 2, 26); g.fillStyle = c; g.beginPath(); g.arc(28, 6, 3.4, 0, 7); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(27, 5, 1.2, 0, 7); g.fill();
    }) : mk(20, 22, g => {
      const c = D.MOBS[type].color;
      if (type === "slime") { const sq = fr ? 1 : 0; g.fillStyle = shade(c, -50); g.beginPath(); g.ellipse(10, 18, 8 + sq, 5 - sq, 0, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.ellipse(10, 17 - sq, 7 + sq, 5, 0, 0, 7); g.fill(); g.fillStyle = shade(c, 50); g.beginPath(); g.ellipse(7.5, 15 - sq, 2.4, 1.6, 0, 0, 7); g.fill(); R(g, "#1a2a1a", 7, 17 - sq, 2, 2); R(g, "#1a2a1a", 12, 17 - sq, 2, 2); }
      else if (type === "lobo") { R(g, shade(c, -45), 3, 12, 14, 7); R(g, c, 3, 11, 14, 6); R(g, shade(c, 40), 4, 11, 8, 1); R(g, c, 14, 8, 6, 6); R(g, shade(c, -45), 14, 6, 2, 3); R(g, shade(c, -45), 18, 6, 2, 3); R(g, "#e8d878", 17, 10, 1, 1); R(g, "#1a1a1a", 19, 12, 1, 1); R(g, shade(c, -60), fr ? 4 : 5, 18, 2, 4); R(g, shade(c, -60), fr ? 12 : 11, 18, 2, 4); R(g, shade(c, -45), 0, 10, 4, 2); }
      else if (type === "esqueleto") { R(g, "#d8d4c0", 7, 7, 6, 6); R(g, "#1a1a1a", 8, 9, 1, 2); R(g, "#1a1a1a", 11, 9, 1, 2); R(g, "#d8d4c0", 9, 13, 2, 1); R(g, "#f0ecd8", 6, 14, 8, 1); R(g, "#d8d4c0", 6, 16, 8, 1); R(g, "#d8d4c0", 6, 18, 8, 1); R(g, "#b8b4a0", 9, 14, 2, 6); R(g, "#d8d4c0", 5, 14, 1, 5); R(g, "#d8d4c0", 14, 14, 1, 5); R(g, "#b8b4a0", fr ? 6 : 7, 20, 2, 2); R(g, "#b8b4a0", fr ? 12 : 11, 20, 2, 2); R(g, "#7a5a3a", 15, 8, 1, 12); R(g, "#c8c8d0", 15, 6, 1, 3); }
      else if (type === "fuegoel") { g.fillStyle = "#8a1a08"; g.beginPath(); g.ellipse(10, 15, 7, 7, 0, 0, 7); g.fill(); g.fillStyle = "#ff5a1a"; g.beginPath(); g.moveTo(3, 18); g.lineTo(5, 7 - fr * 2); g.lineTo(8, 12); g.lineTo(10, 2 + fr * 2); g.lineTo(13, 12); g.lineTo(15, 6 - fr * 2); g.lineTo(17, 18); g.closePath(); g.fill(); g.fillStyle = "#ffb030"; g.beginPath(); g.ellipse(10, 15, 4.5, 5, 0, 0, 7); g.fill(); g.fillStyle = "#fff3a0"; g.beginPath(); g.ellipse(10, 16, 2.4, 3, 0, 0, 7); g.fill(); R(g, "#3a0a00", 7, 13, 2, 2); R(g, "#3a0a00", 12, 13, 2, 2); }
      else if (type === "hieloel") { const o = fr; g.fillStyle = "#3a78c8"; g.beginPath(); g.moveTo(10, 1); g.lineTo(17, 8); g.lineTo(14, 20); g.lineTo(6, 20); g.lineTo(3, 8); g.closePath(); g.fill(); g.fillStyle = "#7fd8ff"; g.beginPath(); g.moveTo(10, 2); g.lineTo(13, 8); g.lineTo(10, 19); g.lineTo(7, 8); g.closePath(); g.fill(); g.fillStyle = "#cfefff"; g.beginPath(); g.moveTo(10, 3); g.lineTo(11, 8); g.lineTo(10, 12); g.lineTo(9, 8); g.closePath(); g.fill(); R(g, "#1a3a78", 7, 11, 2, 2); R(g, "#1a3a78", 11, 11, 2, 2); R(g, "#cfefff", 2 + o, 14, 2, 2); R(g, "#cfefff", 16 - o, 5, 1, 2); }
      else if (type === "sombra") { g.fillStyle = "#2a1848"; g.beginPath(); g.moveTo(10, 1); g.lineTo(16, 7); g.lineTo(17, 21); for (let x = 17; x > 3; x -= 3) { g.lineTo(x - 1.5, 17 + ((x + fr) % 2) * 3); g.lineTo(x - 3, 21); } g.lineTo(3, 7); g.closePath(); g.fill(); g.fillStyle = "#4a2a78"; g.beginPath(); g.moveTo(10, 2); g.lineTo(14, 8); g.lineTo(13, 18); g.lineTo(7, 18); g.lineTo(6, 8); g.closePath(); g.fill(); R(g, "#0c0614", 6, 7, 8, 5); R(g, "#e0b0ff", 7 + fr, 9, 2, 1); R(g, "#e0b0ff", 11 - fr, 9, 2, 1); }
      else if (type === "esbirro") { R(g, "#b89ae8", 7, 7, 6, 6); R(g, "#6aff8a", 8, 9, 1, 2); R(g, "#6aff8a", 11, 9, 1, 2); R(g, "#b89ae8", 9, 13, 2, 1); R(g, "#d8c8f8", 6, 14, 8, 1); R(g, "#b89ae8", 6, 16, 8, 1); R(g, "#b89ae8", 6, 18, 8, 1); R(g, "#8a6ac0", 9, 14, 2, 6); R(g, "#b89ae8", 5, 14, 1, 5); R(g, "#b89ae8", 14, 14, 1, 5); R(g, "#8a6ac0", fr ? 6 : 7, 20, 2, 2); R(g, "#8a6ac0", fr ? 12 : 11, 20, 2, 2); g.fillStyle = "rgba(106,255,138,.25)"; g.beginPath(); g.ellipse(10, 12, 9, 11, 0, 0, 7); g.fill(); }
      else if (type === "raiz") { R(g, "#4a3418", 6, 10, 8, 10); R(g, "#6a4a22", 7, 10, 3, 10); for (const [x, y, w, h] of [[2, 12, 5, 2], [13, 12, 5, 2], [3, 17, 4, 2], [13, 17, 4, 2], [4, 20, 3, 1], [13, 20, 3, 1]]) R(g, "#5a3e1c", x, y, w, h); g.fillStyle = "#4aa040"; g.beginPath(); g.ellipse(10, 7, 7, 5.5, 0, 0, 7); g.fill(); g.fillStyle = "#74d44e"; g.beginPath(); g.ellipse(8, 5.5, 3.5, 2.5, 0, 0, 7); g.fill(); R(g, "#3a2a10", 7, 11, 2, 2); R(g, "#3a2a10", 11, 11, 2, 2); R(g, "#ffe27a", 7 + fr, 11, 1, 1); R(g, "#ffe27a", 11 + fr, 11, 1, 1); R(g, "#2a6a28", 3 + fr, 8, 2, 1); R(g, "#2a6a28", 15 - fr, 6, 2, 1); }
    }), 1.25), "#180c1c", true));
  }


  // ---------- formas animales del druida (se dibujan mirando a la derecha) ----------
  const BEAST = [null, { w: 14, h: 12, c: "#e8b878", s: "#b8864a" }, { w: 18, h: 14, c: "#a89070", s: "#5a4a32" }, { w: 22, h: 16, c: "#f09030", s: "#2a1604" }, { w: 26, h: 18, c: "#eef4ff", s: "#6a3ab8", glow: 1 }];
  function beast(form, fr) {
    const B = BEAST[form], key = "b" + form + fr, c = B.c, st = B.s;
    return cache[key] || (cache[key] = finish(scaled(mk(B.w + 2, B.h + 2, g => {
      const W = B.w, H = B.h, bh = Math.round(H * 0.45), by = H - 4 - bh, bx = 3, bw = W - bx - Math.round(W * 0.3), hs = Math.round(H * 0.5), hx = bx + bw - 1, hy = by - Math.round(hs * 0.3);
      if (B.glow) { g.fillStyle = "rgba(180,120,255,.25)"; g.beginPath(); g.ellipse(W / 2 + 1, H / 2 + 1, W / 2 + 1, H / 2, 0, 0, 7); g.fill(); }
      R(g, shade(c, -40), 0, by - 1 + fr, 3, 2); R(g, st, 0, by - 1 + fr, 1, 2);                      // cola
      R(g, shade(c, -40), bx, by + 1, bw, bh); R(g, c, bx, by, bw, bh - 1);
      for (let x = bx + 2; x < bx + bw - 1; x += 3) R(g, st, x, by, 1, bh - 1);                         // rayas
      R(g, shade(c, -60), bx + 1, H - 4, 2, 4 - fr); R(g, shade(c, -60), bx + bw - 3, H - 4, 2, 3 + fr); R(g, shade(c, -60), bx + 4, H - 4, 2, 3 + fr); R(g, shade(c, -60), bx + bw - 6, H - 4, 2, 4 - fr);
      R(g, c, hx, hy, hs, hs); R(g, shade(c, -40), hx, hy + hs - 1, hs, 1); R(g, c, hx, hy - 2, 2, 2); R(g, c, hx + hs - 3, hy - 2, 2, 2); R(g, st, hx + 1, hy + 1, 1, 2); R(g, st, hx + 3, hy, 1, 2);
      R(g, B.glow ? "#e0a0ff" : "#ffe27a", hx + hs - 3, hy + 2, 1, 1); R(g, "#f0a0a0", hx + hs - 1, hy + hs - 3, 1, 1);
    }), 1.5), "#180c1c", true));
  }

  // ---------- iconos de objetos: se distingue sombrero, tunica, baculo y anillo ----------
  function itemIcon(slot, color, rarC) {
    const key = "i" + slot + color + rarC, dk = shade(color, -55), lt = shade(color, 55);
    return cache[key] || (cache[key] = finish(mk(14, 14, g => {
      if (slot === "head") {                                  // sombrero de mago con ala y cinta
        R(g, dk, 1, 10, 12, 2); R(g, color, 2, 9, 10, 1); R(g, color, 4, 6, 6, 3); R(g, color, 5, 3, 4, 3); R(g, color, 6, 1, 2, 2); R(g, lt, 5, 3, 1, 5); R(g, "#ffd84a", 4, 8, 6, 1); R(g, dk, 8, 4, 1, 4);
      } else if (slot === "body") {                           // tunica con mangas
        R(g, color, 4, 1, 6, 2); R(g, lt, 5, 1, 2, 1); R(g, color, 3, 3, 8, 9); R(g, color, 1, 4, 2, 6); R(g, color, 11, 4, 2, 6); R(g, dk, 3, 11, 8, 2); R(g, dk, 6, 3, 2, 3); R(g, lt, 4, 4, 1, 6); R(g, "#ffd84a", 3, 8, 8, 1); R(g, "#f0c8a0", 1, 10, 2, 1); R(g, "#f0c8a0", 11, 10, 2, 1);
      } else if (slot === "weapon") {                         // baculo en diagonal con orbe
        for (let i = 0; i < 10; i++) R(g, i % 3 ? "#7a5230" : "#a07040", 2 + i, 12 - i, 1, 2); R(g, dk, 9, 3, 2, 2);
        g.fillStyle = color; g.beginPath(); g.arc(10, 3, 3, 0, 7); g.fill(); g.fillStyle = lt; g.beginPath(); g.arc(9, 2, 1.2, 0, 7); g.fill(); R(g, "#fff", 9, 2, 1, 1);
      } else {                                                // anillo con gema
        g.strokeStyle = "#ffd84a"; g.lineWidth = 2; g.beginPath(); g.arc(7, 8, 4, 0, 7); g.stroke(); g.strokeStyle = "#a07a1a"; g.lineWidth = 1; g.beginPath(); g.arc(7, 8.5, 4.6, 0.2, 2.9); g.stroke();
        R(g, dk, 5, 1, 4, 4); R(g, color, 5, 2, 4, 2); R(g, color, 6, 1, 2, 4); R(g, lt, 6, 2, 1, 1); R(g, "#fff", 6, 2, 1, 1);
      }
    }), rarC || "#150c22", false));
  }
  // ---------- cursor: reticulo arcano del color de tu escuela ----------
  function cursorUrl(school) {
    const S = D.SCHOOLS[school], c = document.createElement("canvas"); c.width = c.height = 32; const g = c.getContext("2d");
    g.translate(16, 16); g.lineCap = "round";
    const ring = (r, w, col, a) => { g.globalAlpha = a; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); };
    ring(12, 4, "#000", 0.35); ring(12, 1.6, S.color, 1); ring(8, 1, S.glow, 0.7);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 12 : 14.5; g.globalAlpha = 1; g.fillStyle = i % 2 ? S.glow : S.color; g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, i % 2 ? 1 : 1.5, 0, 7); g.fill(); }
    g.globalAlpha = 1; g.fillStyle = "#000"; g.beginPath(); for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + i * Math.PI / 4, r = i % 2 ? 2.2 : 6; g.lineTo(Math.cos(a) * (r + 1.2), Math.sin(a) * (r + 1.2)); } g.closePath(); g.fill();
    g.fillStyle = "#fff"; g.beginPath(); for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + i * Math.PI / 4, r = i % 2 ? 2.2 : 6; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill();
    g.fillStyle = S.color; g.beginPath(); g.arc(0, 0, 1.6, 0, 7); g.fill();
    return c.toDataURL();
  }
  window.ArcRender = { build, tiles, wizard, mob, beast, shade, cursorUrl, itemIcon, loadSheets: () => Promise.all([loadSheets(), loadLayers()]) };
})();
