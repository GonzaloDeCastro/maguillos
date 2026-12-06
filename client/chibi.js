// Mago chibi 17x23 (base: assets/propuesta 3.jpg). Una plantilla + gorro propio por escuela + aspecto personalizable.
// ChibiMago.make(escuela, aspecto) -> {w, h, data: RGBA}   |   ChibiMago.canvas(escuela, aspecto, zoom) -> <canvas> (navegador)
// aspecto = {s: piel, e: color de ojos, es: estilo de ojos, hs: pelo (0 sin, 1 corto, 2 largo), hc: color de pelo, b: barba (0 ninguna, 1 barba, 2 bigote)}
(function (root) {
  "use strict";
  const W = 17, H = 23;
  const OPT = {
    skin: ["#fbcca2", "#f3b98a", "#d99a68", "#b27644", "#8a5a34", "#5e3b22"],
    eyeC: ["#1c1c1a", "#2f74d0", "#2f9a52", "#7a4a22", "#d8381e", "#8a52c0", "#e0a020"],
    eyeS: ["Altos", "Puntito", "Dormilones"],
    hairC: ["#ffffff", "#c8ccd8", "#2a2420", "#6a4020", "#e0b858", "#c8502a", "#5c7ed0", "#d870a8"],
    hairS: ["Sin pelo", "Corto", "Largo"],
    beard: ["Sin barba", "Barba", "Bigote"],
    skull: ["Cara normal", "Calavera"]
  };
  const DEF = { s: 0, e: 0, es: 0, hs: 1, hc: 0, b: 1, sk: 1 };

  // ---- gorros y capuchas: solo relleno (el contorno de las filas 0-9 se calcula solo) ----
  // b color, x sombra, m detalle, k madera/cinta, y hebilla o brillo, e sombra sobre la cara, H pelo, a tinta
  const HATS = {
    // fuego: sombrero de ala ancha coronado por una llama grande
    fuego: [".......m", ".......mm", "......mmmm", ".....mmymmm", "....mmyyymm", "....mmyyymm", "...bbbbbbbbb", "...kkkkkykkk", "...bbbbbbbbbbb", ".bbbbeeeeee"],
    // hielo: capucha redonda forrada de piel blanca, con un cristal arriba
    hielo: ["", "", "", ".......yy", "......bbbb", ".....bbbbbb", "....bbbbbbbb", "....bmmmmmmb", "....bmmmmmmb", "....meeeeeem"],
    // oscuridad: capucha de segador con la punta caida
    oscuridad: ["", "", "", "....bbb", "...bbbbbbb", "...bbbbbbbbb", "....bbbbbbbb", "....bxxxxxxb", "....bxxxxxxb", "....beeeeeeb"],
    // luz: cabeza descubierta con aureola, pelo y una banda de sol
    luz: ["......mmmm", ".....m....m", "......mmmm", "", ".....HHHHHH", "....HHHHHHHH", "...HHHHHHHHHH", "...HHHHHHHHHH", "...HmmmmmmmmH", "...HHeeeeeeHH"],
    // druida: capucha de musgo con astas de ciervo y hojitas
    druida: ["", ".k.k........k.k", "..kk........kk", "...k........k", "....kbbbbbbk", "....bbmbbbbb", "....bbbbbbmb", "....bxxxxxxb", "....bxxxxxxb", "....beeeeeeb"],
    // tormenta: sombrero alto cuya punta es un rayo
    tormenta: ["..........mm", ".........mm", "........mmmm", "..........mm", ".....bbbbmm", "....bbbbbm", "....bbmbbbbb", "...kkkkykkkk", "..bbbbbbbbbbbb", ".bbbbeeeeeebbb"]
  };
  const HOOD = { hielo: "m", oscuridad: "b", druida: "b" };       // tela que enmarca la cara (capuchas ajustadas a la cabeza)
  // ---- cuerpo (filas 10 a 22 de la propuesta 3). w = pelo/barba, g = ojo ----
  const BODY = [
    ".aaawfgfffga..GG.", "...awfgfffga..GG.", "...awwfwwwfa..ss.", "...aawwwwwwa..s..", "..abbbwwwwwbaas..", ".abbbbbwwwbbbffs.", ".abbabbbwbbabffs.",
    ".abbabbbbbbaaas..", ".affakkyykka..s..", "..aaxbbbbbba..s..", "..abbbbbbbba..s..", ".aaaaaaaaaaa..s..", "...kkk...kkk..s.."
  ];
  // ---- paletas y detalles por escuela (tunica y baculo) ----
  const hem = (c, step, start) => { const o = []; for (let x = start || 3; x <= 10; x += step || 1) o.push([x, 20, c]); return o; };
  const SCHOOLS = {
    fuego: { hat: "#c2342a", robe: "#c2342a", gem: "#ffd24a", m: "#ff8a22", y: "#ffd24a", extra: [...hem("#f0b020"), [8, 17, "#f0b020"], [8, 18, "#ff8a22"], [8, 19, "#f0b020"], [15, 8, "#e8481c"], [14, 9, "#e8481c"], [15, 9, "#ff8a22"], [14, 10, "#ff8a22"], [15, 10, "#ffd24a"], [14, 11, "#ffd24a"], [15, 11, "#fff4b8"], [16, 7, "#ffb030"], [13, 8, "#ffd24a"], [12, 3, "#ffb030"], [3, 5, "#ff8a22"], [13, 1, "#ffd24a"]] },
    hielo: { hat: "#5aa0dc", robe: "#6aaae4", gem: "#8fe0ff", m: "#f2faff", y: "#8fe0ff", extra: [...hem("#f2faff"), [3, 14, "#f2faff"], [4, 14, "#f2faff"], [5, 14, "#f2faff"], [11, 14, "#f2faff"], [2, 15, "#f2faff"], [3, 15, "#f2faff"], [11, 15, "#f2faff"], [8, 17, "#f2faff"], [8, 19, "#f2faff"], [15, 8, "#cfeeff"], [14, 9, "#8fe0ff"], [15, 9, "#8fe0ff"], [14, 10, "#4aa8e8"], [15, 10, "#f2faff"], [14, 11, "#4aa8e8"], [15, 11, "#8fe0ff"], [16, 9, "#f2faff"], [13, 8, "#f2faff"], [2, 6, "#f2faff"], [13, 4, "#cfeeff"], [1, 3, "#cfeeff"]] },
    oscuridad: { hat: "#2e2640", robe: "#2e2640", gem: "#d8d8c8", m: "#e4e0cc", y: "#6aff6a", extra: [[4, 20, "#150a22"], [6, 20, "#150a22"], [8, 20, "#150a22"], [10, 20, "#150a22"], [3, 19, "#150a22"], [10, 19, "#150a22"], [4, 17, "#5a4a78"], [7, 16, "#5a4a78"], [10, 17, "#5a4a78"], [14, 10, "#e4e0cc"], [15, 10, "#e4e0cc"], [14, 11, "#1c1428"], [15, 11, "#1c1428"], [15, 9, "#2aaa40"], [14, 9, "#6aff6a"], [15, 8, "#8aff8a"], [14, 8, "#2aaa40"], [2, 8, "#8a6ac8"], [13, 5, "#6aff6a"], [1, 5, "#5a4a78"]] },
    luz: { hat: "#d8b840", robe: "#f1ece0", out: "#b09a5a", gem: "#ffffff", m: "#f0b020", y: "#fff6c0", extra: [...hem("#f0b020"), [6, 15, "#f0b020"], [10, 15, "#f0b020"], [8, 17, "#f0b020"], [8, 18, "#f0b020"], [8, 19, "#f0b020"], [14, 9, "#f0b020"], [15, 9, "#f0b020"], [13, 10, "#f0b020"], [14, 10, "#ffffff"], [15, 10, "#fffbe0"], [16, 10, "#f0b020"], [13, 11, "#f0b020"], [14, 11, "#fffbe0"], [15, 11, "#ffffff"], [16, 11, "#f0b020"], [14, 12, "#f0b020"], [15, 12, "#f0b020"], [3, 2, "#fff6c0"], [12, 1, "#fff6c0"], [13, 5, "#fff6c0"]] },
    druida: { hat: "#7a5a34", robe: "#4f7f3a", gem: "#8aff60", m: "#8aff60", y: "#c8ffa0", extra: [[4, 16, "#4aa040"], [5, 17, "#3f7a30"], [9, 19, "#4aa040"], [10, 18, "#3f7a30"], [6, 20, "#4aa040"], [3, 20, "#3f7a30"], [8, 20, "#4aa040"], [10, 20, "#3f7a30"], [3, 14, "#4aa040"], [4, 14, "#4aa040"], [11, 14, "#4aa040"], [13, 9, "#4aa040"], [16, 9, "#4aa040"], [13, 10, "#6a4420"], [16, 10, "#6a4420"], [14, 10, "#8aff60"], [15, 10, "#c8ffa0"], [14, 11, "#4aa040"], [15, 11, "#8aff60"], [14, 9, "#6a4420"], [15, 9, "#6a4420"], [11, 19, "#e04a5a"], [13, 6, "#8aff60"], [1, 6, "#4aa040"]] }
    , tormenta: { hat: "#34428c", robe: "#3a4ea8", gem: "#fff27a", m: "#ffe23a", y: "#fffbc0", extra: [...hem("#ffe23a", 2), [8, 16, "#ffe23a"], [7, 17, "#ffe23a"], [8, 17, "#fffbc0"], [8, 18, "#ffe23a"], [7, 19, "#ffe23a"], [15, 6, "#fffbc0"], [15, 7, "#ffe23a"], [14, 8, "#ffe23a"], [13, 9, "#ffe23a"], [14, 9, "#fffbc0"], [15, 9, "#ffe23a"], [14, 10, "#ffe23a"], [13, 11, "#ffe23a"], [16, 7, "#7aa8ff"], [12, 11, "#7aa8ff"]] }
  };

  const hx = s => { const n = parseInt(s.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255, 255]; };
  const mul = (c, k) => [Math.round(c[0] * k), Math.round(c[1] * k), Math.round(c[2] * k), 255];
  const clampI = (v, n) => Math.max(0, Math.min(n - 1, v | 0));
  function norm(l) { const o = Object.assign({}, DEF, l || {}); o.s = clampI(o.s, OPT.skin.length); o.e = clampI(o.e, OPT.eyeC.length); o.es = clampI(o.es, OPT.eyeS.length); o.hs = (o.hs | 0) % 3; if (l && l.es === undefined) o.es = (l.f | 0) % 3; o.hc = clampI(o.hc, OPT.hairC.length); o.b = clampI(o.b, 3); o.sk = l && l.sk !== undefined ? (l.sk ? 1 : 0) : 1; return o; }
  function random(rnd) { rnd = rnd || Math.random; return { s: Math.floor(rnd() * 6), e: Math.floor(rnd() * 7), es: Math.floor(rnd() * 3), hs: Math.floor(rnd() * 3), hc: Math.floor(rnd() * 8), b: Math.floor(rnd() * 3), sk: rnd() < 0.8 ? 1 : 0 }; }

  // ---- gorros del equipo: k = tipo (0 sombrero, 1 capucha, 2 corona), t = rareza (0 comun, 1 raro, 2 epico) ----
  // 1 oro, 2 gema de la escuela, 3 blanco, 4 oro oscuro
  const GEARHATS = [
    [ ["", "", "", "........bb", ".......bbb", "......bbbbb", "......bbbbb", ".....kkkkkkk", "....bbbbbbbb", ".bbbbeeeeeebbb"],
      ["", ".........bbb", "........bbb.33", ".......bbbb.33", "......bbbbb.3", "......bbbbbb3", ".....bbbbbbb", ".....kk11kkk", "....bbbbbbbb", ".bbbbeeeeeebbbb"],
      [".........212", "........bbb2", ".......bbbb", ".......bbbbb", "......bbb1bb", "......bb121b", ".....bbbb1bbb", ".....11122111", "...bbbbbbbbbbb", "11bbbeeeeeebbb11"] ],
    [ ["", "", "", "......bbbb", ".....bbbbbb", "....bbbbbbbb", "....bbbbbbbb", "....bxxxxxxb", "....bxxxxxxb", "....beeeeeeb"],
      ["", "", ".......11", "......bbbb", ".....bbbbbb", "....bbb11bbb", "....b111111b", "....b1xxxx1b", "....b1xxxx1b", "....1eeeeee1"],
      ["", ".33..........33", "..33........33", "..433.bbbb.334", "...4bbbbbbbb4", "....bbb22bbb", "....bb2332bb", "....bxx22xxb", "....b1xxxx1b", "....1eeeeee1"] ],
    [ ["", "", "", "", "", ".....HHHHHH", "....HHHHHHHH", "...H11122111H", "...HHHHHHHHHH", "...HHeeeeeeHH"],
      ["", "", "", "", "....1..11..1", "....11.11.11", "....11111111", "...H11221211H", "...HHHHHHHHHH", "...HHeeeeeeHH"],
      [".......22", ".......33", "....1......1", "....1..11..1", ".3..11.11.11..3", ".33.11111111.33", ".33312211221333", "..3H11111111H3", "...HHHH22HHHH", "...HHeeeeeeHH"] ]
  ];
  const hoodOf = (school, gear) => gear && gear.hm ? (gear.hm.k === 1 ? "b" : null) : HOOD[school];

  function grid(school, L, view, gear) {
    const g = []; for (let y = 0; y < H; y++) g.push(new Array(W).fill("."));
    const set = (x, y, c) => { if (x >= 0 && x < W && y >= 0 && y < H) g[y][x] = c; };
    const hm = gear && gear.hm, hoodCh = hoodOf(school, gear), hat = (hm ? GEARHATS[hm.k][hm.t] : HATS[school]).slice(), FILL = "bxmkyeH1234";
    if ((hm ? hm.k === 2 : school === "luz") && !L.hs) for (let y = 0; y < hat.length; y++) hat[y] = hat[y].replace(/H/g, "f");
    hat.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] !== ".") set(x, y, r[x]); });
    for (let y = 0; y < 10; y++) for (let x = 0; x < W; x++) {                        // contorno automatico del gorro
      if (g[y][x] !== ".") continue;
      for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) { const nx = x + dx, ny = y + dy; if (ny >= 0 && ny < 10 && nx >= 0 && nx < W && FILL.indexOf(g[ny][nx]) >= 0) { g[y][x] = "a"; break; } }
    }
    BODY.forEach((r, i) => { for (let x = 0; x < W; x++) if (r[x] !== ".") set(x, 10 + i, r[x]); });
    // ojos
    for (let y = 10; y <= 11; y++) for (let x = 5; x <= 10; x++) set(x, y, "f");
    const E = (x, y, c) => set(x, y, c || "E"), es = L.es;
    if (es === 0) { for (const x of [6, 10]) { E(x, 10); E(x, 11); } }
    else if (es === 1) { E(6, 11); E(10, 11); }
    else { for (const x of [5, 6, 9, 10]) E(x, 11); }
    // pelo (mechon al costado)
    set(4, 10, L.hs ? "H" : "f"); set(4, 11, L.hs ? "H" : "f"); set(4, 12, L.hs === 2 ? "H" : "f"); if (L.hs === 2) set(4, 13, "H");
    // barba / bigote
    const full = L.b === 1, mus = L.b === 2;
    set(5, 12, full ? "H" : "f"); for (const x of [7, 8, 9]) set(x, 12, full || mus ? "H" : "f");
    for (let x = 5; x <= 10; x++) set(x, 13, full ? "H" : "f");
    for (let x = 6; x <= 10; x++) set(x, 14, full ? "H" : (x === 6 || x === 10 ? "b" : "e"));
    for (let x = 7; x <= 9; x++) set(x, 15, full ? "H" : "b"); set(8, 16, full ? "H" : "b");
    if (hoodCh) for (let y = 10; y <= 13; y++) { set(1, y, "."); set(2, y, "."); set(3, y, "a"); set(4, y, hoodCh); set(11, y, hoodCh); set(12, y, "a"); set(13, y, "."); }
    if (school === "luz" && L.hs === 2) for (let y = 10; y <= 13; y++) { set(2, y, "a"); set(3, y, "H"); set(11, y, "H"); set(12, y, "a"); }
    if (school === "oscuridad" && L.sk !== 0) {                                          // cara de calavera
      for (let y = 10; y <= 13; y++) for (let x = 5; x <= 10; x++) set(x, y, "f");
      for (const x of [5, 6, 9, 10]) { set(x, 10, "S"); set(x, 11, "S"); }
      set(6, 11, "E"); set(9, 11, "E"); set(7, 12, "S"); set(8, 12, "S"); for (const x of [6, 8, 10]) set(x, 13, "e");
      for (let x = 6; x <= 10; x++) set(x, 14, x === 6 || x === 10 ? "b" : "e"); for (let x = 7; x <= 9; x++) set(x, 15, "b"); set(8, 16, "b");
    }
    for (const [x, y] of [[12, 15], [12, 16], [2, 17], [3, 17]]) set(x, y, "m");           // puños de las mangas
    for (const [x, y] of [[6, 19], [6, 20], [9, 20]]) set(x, y, "x");                      // pliegues de la tunica
    if (!(school === "oscuridad" && L.sk !== 0)) for (const x of [6, 10]) if (g[12][x] === "f") set(x, 12, "p");   // mejillas
    if (view === "back") backView(g, school, L, set, hoodCh, hm); else if (view === "side") sideView(g, school, L, set, hoodCh);
    else if (view === "q") quarterView(g, school, L, set, hoodCh); else if (view === "qb") { backView(g, school, L, set, hoodCh, hm); quarterBack(g, school, L, set, hoodCh); }
    return g;
  }
  // ---- espalda: sin cara ni barba, pelo o capucha por detras ----
  function backView(g, school, L, set, hood, hm) {
    const top = hood ? "b" : (L.hs ? "H" : "f");
    for (let y = 10; y <= 13; y++) for (let x = 5; x <= 10; x++) set(x, y, hood ? "b" : (y === 13 ? (school === "luz" && L.hs === 2 ? "H" : "e") : top));
    if (!hood) for (let y = 10; y <= 12; y++) set(4, y, top);
    for (let x = 5; x <= 10; x++) if (g[9][x] === "e") set(x, 9, hood || (hm ? hm.k === 0 : school === "fuego" || school === "tormenta") ? "b" : top);
    if (hood) for (let y = 0; y <= 13; y++) for (let x = 0; x < W; x++) { if (g[y][x] === "x" || (school === "hielo" && g[y][x] === "m")) g[y][x] = "b"; }
    for (let x = 6; x <= 10; x++) set(x, 14, "b"); for (let x = 7; x <= 9; x++) set(x, 15, "b"); set(8, 16, "b");
    if (g[6][8] === "y") set(8, 6, "k"); set(7, 18, "k"); set(8, 18, "k");
  }
  // ---- 3/4 de frente (mira abajo a la derecha): la cara se corre hacia el lado al que mira, el ojo lejano queda cerca del centro ----
  function quarterView(g, school, L, set, hood) {
    const FACE = "fEHpeSg";
    for (let y = 10; y <= 13; y++) {
      const r = g[y].slice();
      for (let x = 6; x <= 11; x++) if (FACE.indexOf(r[x - 1]) >= 0) g[y][x] = r[x - 1];
      if (g[y][11] === "E" || g[y][11] === "S") { g[y][10] = g[y][11]; g[y][11] = "f"; }     // el ojo cercano no pega con el borde
      set(12, y, hood || "a"); if (hood) set(13, y, "a");
      if (school === "luz" && L.hs === 2) { set(12, y, "H"); set(13, y, "a"); }
    }
    if (L.hs && !hood && !(school === "oscuridad" && L.sk !== 0)) { set(5, 10, "H"); set(5, 11, "H"); }   // pelo del lado lejano
    if (school === "oscuridad" && L.sk !== 0) {                                       // calavera en 3/4: cuencas redibujadas
      for (let y = 10; y <= 13; y++) for (let x = 5; x <= 11; x++) set(x, y, "f");
      for (const x of [6, 7, 9, 10]) { set(x, 10, "S"); set(x, 11, "S"); } set(7, 11, "E"); set(10, 11, "E"); set(9, 12, "S"); set(10, 12, "S"); for (const x of [7, 9, 11]) set(x, 13, "e");
    }
    for (let y = 14; y <= 16; y++) {                                                  // barba y cuello tambien se corren
      const r = g[y].slice();
      for (let x = 6; x <= 11; x++) { const sh = "He"; g[y][x] = sh.indexOf(r[x - 1]) >= 0 && x - 1 >= 6 ? r[x - 1] : sh.indexOf(r[x]) >= 0 ? "b" : r[x]; }
    }
  }
  // ---- 3/4 de espalda (mira arriba a la derecha): se asoma la mejilla y la punta de la barba ----
  function quarterBack(g, school, L, set, hood) {
    if (hood) { set(11, 11, "x"); set(11, 12, "x"); return; }
    for (const y of [11, 12]) set(10, y, "f"); set(10, 10, L.hs ? "H" : "f"); set(11, 11, "f"); set(12, 11, "a");
    if (L.b === 1 && !(school === "oscuridad" && L.sk !== 0)) { set(10, 13, "H"); set(11, 12, "H"); set(12, 12, "a"); set(10, 14, "H"); }
  }
  // ---- costado (mira a la derecha) ----
  function sideView(g, school, L, set, hood) {
    const skull = school === "oscuridad" && L.sk !== 0;
    for (let y = 14; y <= 21; y++) for (let x = 0; x <= 2; x++) set(x, y, "."); for (let y = 14; y <= 20; y++) set(3, y, "a");   // se esconde el brazo de atras
    if (school === "luz" && L.hs === 2) for (let y = 10; y <= 13; y++) { set(11, y, "a"); set(12, y, "."); }
    for (let y = 10; y <= 12; y++) for (let x = 4; x <= 10; x++) set(x, y, "f"); for (let x = 5; x <= 10; x++) set(x, 13, "f");
    const es = L.es;
    if (skull) { for (const x of [8, 9]) { set(x, 10, "S"); set(x, 11, "S"); } set(9, 11, "E"); }
    else if (es === 0) { set(9, 10, "E"); set(9, 11, "E"); } else if (es === 1) set(9, 11, "E");
    else { set(8, 11, "E"); set(9, 11, "E"); }
    if (!hood) { set(11, 11, "f"); set(12, 11, "a"); }
    if (L.hs && !hood && !skull) { for (const x of [4, 5, 6]) { set(x, 10, "H"); set(x, 11, "H"); } set(4, 12, "H"); set(5, 12, "H"); if (L.hs === 2) { set(6, 12, "H"); set(4, 13, "H"); set(5, 13, "H"); } }
    else if (!hood) set(5, 11, "e");
    if (hood) for (let y = 10; y <= 13; y++) { set(3, y, "a"); for (let x = 4; x <= 6; x++) set(x, y, hood); }
    const full = L.b === 1 && !skull, mus = L.b === 2 && !skull;
    if (skull) for (const x of [7, 9]) set(x, 13, "e");
    if (full) { for (let x = 6; x <= 10; x++) { set(x, 12, "H"); set(x, 13, "H"); } if (!hood) { set(11, 12, "H"); set(12, 12, "a"); } }
    else if (mus) { set(9, 12, "H"); set(10, 12, "H"); if (!hood) { set(11, 12, "H"); set(12, 12, "a"); } }
    for (let x = 6; x <= 10; x++) set(x, 14, full && x >= 7 ? "H" : (x === 6 || x === 10 ? "b" : "e"));
    for (let x = 7; x <= 9; x++) set(x, 15, full && x >= 8 ? "H" : "b"); set(8, 16, "b"); set(9, 16, full ? "H" : "b");
    if (full) set(10, 14, "H");
  }
  function make(school, look, view, vis, ph) {
    vis = vis || {};
    const L = norm(look), S = SCHOOLS[school], g = grid(school, L, view, vis), data = new Uint8ClampedArray(W * H * 4), hood = !!hoodOf(school, vis), bone = hx("#e8e4d0"), skull = school === "oscuridad" && L.sk !== 0;
    const hatC = hx(vis.h || S.hat), robeC = hx(vis.b || S.robe), skin = skull ? bone : hx(OPT.skin[L.s]), hair = hx(OPT.hairC[L.hc]), brown = [124, 80, 45, 255];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const ch = g[y][x]; if (ch === "." || (vis.wm && (ch === "s" || ch === "G"))) continue;
      const isHat = y <= 9 || (hood && y <= 13 && (x <= 4 || x >= 11)), b = isHat ? hatC : robeC;
      let c;
      switch (ch) {
        case "a": c = (!isHat && S.out && !vis.b) ? hx(S.out) : mul(b, 0.66); break;
        case "b": {                                                // volumen: luz en el borde izquierdo, sombra a la derecha y abajo
          const l = g[y][x - 1], r = g[y][x + 1], d = g[y + 1] && g[y + 1][x]; c = b;
          if (!l || l === "a" || l === ".") c = mul(c, 1.17); else if (r === "a" || r === "." || !r) c = mul(c, 0.84);
          if (d === "a") c = mul(c, 0.88); break;
        }
        case "x": c = mul(b, 0.8); break;
        case "e": c = mul(skin, 0.94); c = [c[0], Math.round(c[1] * 0.93), Math.round(c[2] * 0.9), 255]; break;
        case "f": c = skin; break; case "E": c = hx(OPT.eyeC[L.e]); break; case "W": c = [255, 255, 255, 255]; break;
        case "H": {                                               // pelo y barba con algo de volumen
          const r = g[y][x + 1], d = g[y + 1] && g[y + 1][x]; c = hair; if (r !== "H") c = mul(c, 0.86); if (d !== "H") c = mul(c, 0.9); break;
        }
        case "p": c = [Math.min(255, skin[0] + 6), Math.round(skin[1] * 0.86), Math.round(skin[2] * 0.88), 255]; break; case "S": c = [28, 20, 40, 255]; break; case "G": c = hx(S.gem); break; case "k": c = brown; break; case "s": c = vis.w ? hx(vis.w) : brown; if (y % 3 === 0) c = mul(c, 1.22); else if (y % 3 === 2) c = mul(c, 0.9); break;
        case "y": c = hx(S.y); break; case "m": c = (school === "luz" && vis.h && y <= 9) ? hx(vis.h) : hx(S.m); break; case "1": c = [244, 196, 60, 255]; break; case "2": c = hx(S.gem); break; case "3": c = [250, 248, 238, 255]; break; case "4": c = [168, 118, 34, 255]; break;
        default: c = [255, 0, 255, 255];
      }
      data.set(c, (y * W + x) * 4);
    }
    for (const [x, y, c] of S.extra) {
      const isW = x >= 13 && y >= 7 && y <= 12;                                                // adornos propios de cada pieza: los tapa el equipo
      if ((isW && vis.wm) || (!isW && y <= 9 && vis.hm) || (!isW && y >= 13 && vis.bm)) continue;
      const glint = x >= 13 && y <= 12;                                                         // cabeza del baculo
      let col = hx(c); if (ph && glint) col = [Math.min(255, col[0] + 45), Math.min(255, col[1] + 45), Math.min(255, col[2] + 45), 255];
      const yy = ph && y <= 9 && (x <= 3 || x >= 12) && !glint ? y - 1 : y;                      // destellos flotantes: suben y bajan
      data.set(col, (yy * W + x) * 4);
    }
    return { w: W, h: H, data };
  }
  function canvas(school, look, zoom) {
    const im = make(school, look), z = zoom || 1, c = document.createElement("canvas"), g = c.getContext("2d"), t = document.createElement("canvas");
    t.width = W; t.height = H; t.getContext("2d").putImageData(new ImageData(im.data, W, H), 0, 0);
    c.width = W * z; c.height = H * z; g.imageSmoothingEnabled = false; g.drawImage(t, 0, 0, c.width, c.height); return c;
  }

  // ---- cuadros animados: vista (front/back/side), paso (0 quieto, 1 y 2 caminando), lanzar ----
  // MX / MY = margen alrededor del mago para capas, alas, armas grandes y auras
  const MX = 4, MY = 6, PW = 19 + MX * 2, PH = 25 + MY + 1, AX = 8.5 + MX, AY = 25 + MY, cache = {};

  // ---- piezas de equipo que se pintan sobre el mago (coordenadas de la grilla 17x23) ----
  const GOLD = [244, 196, 60, 255], GOLD2 = [168, 118, 34, 255], WHITE = [255, 252, 240, 255], DARK = [34, 24, 40, 255], WOOD = [124, 80, 45, 255], PAGE = [244, 236, 214, 255];
  function dress(out, school, vis, view, step, cast, ph, oy) {
    const S = SCHOOLS[school], gem = hx(S.gem), robe = hx(vis.b || S.robe), shaft = vis.w ? hx(vis.w) : WOOD;
    const idx = (x, y) => { const X = x + 1 + MX, Y = y + oy + MY; return X < 0 || X >= PW || Y < 0 || Y >= PH ? -1 : (Y * PW + X) * 4; };
    const piece = (fn, behind, noLine) => {                    // junta los pixeles de la pieza y le dibuja el contorno
      const px = new Map(), p = (x, y, c) => px.set(x + "," + y, [x, y, c]), box = (x0, y0, x1, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) p(x, y, c); };
      fn(p, box);
      if (!noLine) for (const [x, y] of px.values()) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const i = idx(x + dx, y + dy); if (i >= 0 && !out[i + 3] && !px.has((x + dx) + "," + (y + dy))) out.set(DARK, i); }
      for (const [x, y, c] of px.values()) { const i = idx(x, y); if (i >= 0 && (!behind || !out[i + 3] || (out[i] === DARK[0] && out[i + 2] === DARK[2]))) out.set(c, i); }
    };
    const b = vis.bm, w = vis.wm, r = vis.rm, back = view === "back" || view === "qb";
    if (b && b.k === 1) {                                      // MANTO: capa
      const c1 = mul(robe, 0.55), c2 = mul(robe, 0.75), edge = b.t ? GOLD : c2;
      piece((p, box) => {
        for (let y = 14; y <= 22; y++) { const k = Math.floor((y - 14) / 3), x0 = (back ? 3 : 1) - k, x1 = (back ? 12 : 13) + k; for (let x = x0; x <= x1; x++) p(x, y, x === x0 || x === x1 ? edge : (x + (step ? 1 : 0)) % 3 === 0 ? c2 : c1); }
        for (let x = (back ? 1 : -1); x <= (back ? 14 : 15); x++) if (b.t === 2 ? (x + ph) % 2 === 0 : b.t === 1) p(x, 22, b.t === 2 && x % 4 === 0 ? gem : GOLD);
        if (back && b.t) { box(7, 16, 8, 18, GOLD); p(7, 17, gem); p(8, 17, gem); }
      }, !back);
      if (b.t === 2) piece(p => { for (const [x, y] of [[2, 10], [2, 11], [2, 12], [2, 13], [3, 12], [3, 13], [13, 10], [13, 11], [13, 12], [13, 13], [12, 12], [12, 13]]) p(x, y, y === 10 ? GOLD : mul(robe, 0.8)); }, true);
      if (!back) piece(p => { p(7, 14, GOLD); p(8, 14, gem); p(9, 14, GOLD); if (b.t) { p(4, 14, GOLD); p(11, 14, GOLD); } }, false, true);
    } else if (b && b.k === 2) {                               // HABITO: largo, con estola y cuerda; el epico trae alas
      if (b.t === 2) piece(p => {
        const f = ph ? 1 : 0, wing = [[0, 13], [-1, 12], [-2, 11], [-3, 10], [-4, 9], [-4, 10], [-4, 11], [-3, 11], [-3, 12], [-3, 13], [-2, 12], [-2, 13], [-2, 14], [-1, 13], [-1, 14], [-1, 15], [0, 14], [0, 15], [1, 14], [1, 15], [0, 16], [-4, 12], [-3, 14], [-2, 15], [-1, 16]];
        for (const [x, y] of wing) { const yy = y - (x < -1 ? f : 0), c = x <= -3 ? gem : y >= 14 ? [214, 226, 240, 255] : WHITE; p(x, yy, c); p(16 - x, yy, c); }
      }, true);
      piece((p, box) => {
        box(3, 20, 11, step ? 20 : 22, mul(robe, 0.9)); if (!step) box(3, 22, 11, 22, b.t ? GOLD : mul(robe, 0.7));
        if (!back) { box(7, 16, 8, step ? 20 : 21, b.t === 2 ? WHITE : mul(robe, 1.35)); if (b.t) for (const y of [17, 19, 21]) { if (step && y > 20) continue; p(7, y, b.t === 2 ? GOLD : gem); p(8, y, b.t === 2 ? GOLD : gem); } }
        for (let x = 3; x <= 11; x++) p(x, 18, x % 2 ? GOLD2 : [196, 164, 110, 255]); if (!back) { p(10, 19, GOLD2); p(10, 20, GOLD2); }
      }, false, true);
      if (b.t) piece((p, box) => { box(2, 14, 3, 15, GOLD); box(11, 14, 12, 15, GOLD); p(2, 14, WHITE); p(11, 14, WHITE); });
    } else if (b) {                                            // TUNICA: ribetes, cinturon y hombreras
      piece((p, box) => {
        for (let x = 3; x <= 11; x++) p(x, 20, b.t ? GOLD : mul(robe, 1.3));
        if (!back) for (const x of [5, 6, 10]) p(x, 14, mul(robe, 1.35));
        if (b.t) { for (let x = 4; x <= 10; x++) p(x, 18, [96, 60, 34, 255]); p(7, 18, gem); p(8, 18, GOLD); }
        if (b.t === 2) for (let y = 15; y <= 20; y++) { p(7, y, GOLD); p(8, y, y % 2 ? GOLD2 : GOLD); }
      }, false, true);
      if (b.t === 2) piece((p, box) => { box(1, 14, 3, 15, GOLD); box(11, 14, 13, 15, GOLD); p(1, 13, GOLD); p(13, 13, GOLD); p(2, 14, gem); p(12, 14, gem); });
    }
    if (w) {                                                   // ARMA (la oscuridad usa libros)
      const lift = cast ? -2 : 0, t = w.t, spark = (p, x, y) => { p(x - 2 - ph, y - 1, gem); p(x + 3 + ph, y + 1, WHITE); p(x + ph, y - 3, gem); };
      if (school === "oscuridad") {
        const cover = vis.w ? hx(vis.w) : [90, 40, 130, 255];
        if (w.k === 0) piece((p, box) => { box(13, 14 + lift, 16, 19 + lift, cover); box(16, 15 + lift, 16, 19 + lift, PAGE); box(13, 14 + lift, 13, 19 + lift, mul(cover, 0.7)); p(14, 16 + lift, t ? GOLD : PAGE); p(15, 16 + lift, t ? gem : PAGE); if (t) { p(14, 14 + lift, GOLD); p(14, 19 + lift, GOLD); } });
        else if (w.k === 1) piece((p, box) => { box(12, 14 + lift, 17, 17 + lift, PAGE); box(14, 14 + lift, 14, 17 + lift, [190, 176, 150, 255]); for (let x = 12; x <= 17; x++) p(x, 18 + lift, t ? GOLD : cover); for (const [x, y] of [[12, 15], [13, 16], [16, 15], [17, 16]]) p(x, y + lift, cover); });
        else piece((p, box) => { const y = 9 + lift + ph; box(12, y, 17, y + 3, PAGE); box(14, y, 14, y + 3, cover); for (let x = 12; x <= 17; x++) p(x, y + 4, cover); p(13, y + 1, gem); p(16, y + 2, gem); });
        if (t >= 1) piece(p => { p(15, 11 + lift - ph, gem); if (t === 2) { spark(p, 14, 9 + lift); p(14, 6 + lift + ph, [220, 220, 210, 255]); p(15, 6 + lift + ph, [220, 220, 210, 255]); } }, false, true);
      } else if (w.k === 0) {                                  // BACULO
        piece((p, box) => {
          for (let y = 8 + lift; y <= 22 + lift; y++) { p(14, y, y % 3 ? shaft : mul(shaft, 1.3)); }
          if (t === 0) box(13, 6 + lift, 15, 8 + lift, gem);
          else if (t === 1) { box(13, 5 + lift, 15, 7 + lift, gem); for (const [x, y] of [[12, 6], [12, 7], [12, 8], [16, 6], [16, 7], [16, 8], [13, 8], [15, 8], [14, 8]]) p(x, y + lift, GOLD); p(14, 5 + lift, WHITE); }
          else { for (const [x, y] of [[13, 1], [12, 2], [11, 3], [11, 4], [11, 5], [12, 6], [13, 7], [14, 7], [15, 7], [16, 6], [17, 5], [17, 4], [17, 3], [16, 2], [15, 1]]) p(x, y + lift, GOLD); box(13, 3 + lift, 15, 5 + lift, gem); p(13, 3 + lift, WHITE); p(14, 6 + lift, GOLD2); }
        });
        if (t === 2) piece(p => spark(p, 14, 2 + lift), false, true);
      } else if (w.k === 1) {                                  // VARA con orbe flotante
        piece((p, box) => { for (let y = 13 + lift; y <= 19 + lift; y++) p(14, y, shaft); p(14, 12 + lift, GOLD); if (t) { p(13, 12 + lift, GOLD); p(15, 12 + lift, GOLD); } });
        piece((p, box) => { const y = 8 + lift + (ph ? 1 : 0) - t; box(13, y, 15, y + (t ? 2 : 1), gem); if (t) { p(14, y - 1, gem); p(14, y + 3, gem); } p(13, y, WHITE); });
        if (t === 2) piece(p => { const y = 7 + lift; p(ph ? 11 : 12, y - 1 + ph * 3, gem); p(ph ? 17 : 16, y + 3 - ph * 3, WHITE); p(14, y - 4 + ph, gem); }, false, true);
      } else {                                                 // CETRO
        piece((p, box) => {
          for (let y = 11 + lift; y <= 21 + lift; y++) p(14, y, y % 4 ? GOLD2 : GOLD); p(14, 22 + lift, gem);
          if (t === 0) { for (const [x, y] of [[14, 8], [13, 9], [14, 9], [15, 9], [14, 10]]) p(x, y + lift, GOLD); p(14, 9 + lift, gem); }
          else if (t === 1) { box(13, 7 + lift, 15, 10 + lift, GOLD); box(14, 8 + lift, 14, 9 + lift, gem); for (const [x, y] of [[12, 7], [11, 6], [16, 7], [17, 6]]) p(x, y + lift, WHITE); }
          else { for (const [x, y] of [[14, 3], [14, 4], [11, 7], [12, 7], [16, 7], [17, 7], [14, 11], [12, 5], [16, 5], [12, 9], [16, 9]]) p(x, y + lift, GOLD); box(13, 5 + lift, 15, 9 + lift, GOLD); box(14, 6 + lift, 14, 8 + lift, gem); p(13, 7 + lift, gem); p(15, 7 + lift, gem); }
        });
        if (t === 2) piece(p => spark(p, 14, 4 + lift), false, true);
      }
    }
    if (r) {                                                   // ANILLO (chispa que orbita), AMULETO (collar) o SELLO (runas a los pies)
      const c = r.c ? hx(r.c) : gem, n = r.t + 1;
      if (r.k === 1) piece(p => { for (const [x, y] of [[5, 14], [6, 15], [10, 14], [9, 15], [7, 16], [9, 16]]) p(x, y, GOLD); p(8, 16, c); p(8, 17, c); if (r.t) { p(7, 17, GOLD); p(9, 17, GOLD); } if (r.t === 2) p(8, 18, WHITE); }, false, true);
      else if (r.k === 2) piece(p => { for (let i = 0; i < 4 + r.t * 3; i++) { const a = i / (4 + r.t * 3) * 6.283 + ph * 0.35, x = Math.round(7.5 + Math.cos(a) * 9), y = Math.round(22.4 + Math.sin(a) * 1.8); p(x, y, i % 2 ? c : WHITE); } }, true, true);
      else piece(p => { const spots = [[-1, 13], [16, 18], [0, 19], [16, 14], [-2, 16], [17, 11]]; for (let i = 0; i < n; i++) { const [x, y] = spots[(i * 2 + ph) % spots.length]; p(x, y, c); p(x, y - 1, WHITE); if (r.t) p(x + 1, y, c); } }, false, true);
    }
    if (vis.lv) piece(p => {                                   // maestria (25) y leyenda (30)
      const y = -4 + ph; for (const [x, yy] of [[8, y - 1], [7, y], [8, y], [9, y], [8, y + 1]]) p(x, yy, vis.lv > 1 ? GOLD : WHITE);
      if (vis.lv > 1) for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + ph * 0.3; p(Math.round(7.5 + Math.cos(a) * 11), Math.round(22 + Math.sin(a) * 2.4), i % 2 ? GOLD : [255, 240, 160, 255]); }
    }, true, true);
  }
  function frameData(school, look, view, step, cast, vis, ph) {
    const im = make(school, look, view, vis, ph), out = new Uint8ClampedArray(PW * PH * 4), L = norm(look), S = SCHOOLS[school];
    const put = (x, y, c) => { x += MX; y += MY; if (x >= 0 && x < PW && y >= 0 && y < PH) out.set(c, (y * PW + x) * 4); };
    const oy = step ? 1 : 2, brown = [124, 80, 45, 255];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4; if (!im.data[i + 3]) continue;
      if (step && y === 22 && (x <= 5 || (x >= 9 && x <= 11)) && x !== 14) continue;           // las botas se redibujan
      put(x + 1, y + oy + (cast && x >= 13 ? -2 : 0), [im.data[i], im.data[i + 1], im.data[i + 2], 255]);
    }
    if (step) { const L0 = step === 1 ? 2 : 4, R0 = step === 1 ? 10 : 8; for (let k = 0; k < 3; k++) { put(L0 + k + 1, 22 + oy, brown); put(R0 + k + 1, 22 + oy, brown); } }
    dress(out, school, vis || {}, view, step, cast, ph | 0, oy);
    if (cast) { const g = hx(S.gem), w = [255, 255, 255, 255]; for (const [x, y, c] of [[13, 4, g], [17, 5, w], [16, 2, g], [14, 1, w], [18, 8, g]]) put(x + 1, y + 2, c); }
    return out;
  }
  // ---------- acabado fino: cada celda pasa a ser 2x2 y se le agrega volumen y detalle ----------
  // Emblema de cada escuela para la hebilla (o = borde, a = claro, b = color)
  const EMBLEM = {
    fuego:     ["..a...", ".aab..", ".abab.", "abaabb", "abbbbb", ".bbbb."],
    hielo:     ["..a...", "a.a.a.", ".aaa..", "aaaaa.", ".aaa..", "a.a.a."],
    oscuridad: [".aaaa.", "aaaaaa", "a.aa.a", "aaaaaa", ".a..a.", ".aaaa."],
    luz:       ["..a...", ".aba..", "abbba.", ".aba..", "..a...", "......"],
    druida:    ["....aa", "..aaba", ".aabaa", ".abaa.", "abaa..", "b....."],
    tormenta:  ["...aa.", "..aa..", ".aaaa.", "...ab.", "..ab..", ".b...."]
  };
  const EMB = { fuego: ["#ffd24a", "#ff5a1a"], hielo: ["#f2feff", "#4aa8e8"], oscuridad: ["#e8e4d0", "#6a4ab0"], luz: ["#ffffff", "#f0b020"], druida: ["#c8ffa0", "#3f9a30"], tormenta: ["#fffbc0", "#ffc81a"] };
  function refine(px, school, look, view, vis, step, blink, ph) {
    const L = norm(look), S = SCHOOLS[school], W2 = PW * 2, H2 = PH * 2, out = new Uint8ClampedArray(W2 * H2 * 4);
    const key = (x, y) => { if (x < 0 || y < 0 || x >= PW || y >= PH) return -1; const i = (y * PW + x) * 4; return px[i + 3] ? (px[i] << 16) | (px[i + 1] << 8) | px[i + 2] : -1; };
    const C = new Int32Array(W2 * H2).fill(-1), at = (x, y) => x < 0 || y < 0 || x >= W2 || y >= H2 ? -1 : C[y * W2 + x];
    // 1) suavizado de diagonales (Scale2x)
    for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
      const P = key(x, y), A = key(x, y - 1), B = key(x + 1, y), Cc = key(x - 1, y), Dd = key(x, y + 1);
      C[y * 2 * W2 + x * 2] = Cc === A && Cc !== Dd && A !== B ? A : P;
      C[y * 2 * W2 + x * 2 + 1] = A === B && A !== Cc && B !== Dd ? B : P;
      C[(y * 2 + 1) * W2 + x * 2] = Dd === Cc && Dd !== B && Cc !== A ? Cc : P;
      C[(y * 2 + 1) * W2 + x * 2 + 1] = B === Dd && B !== A && Dd !== Cc ? B : P;
    }
    const num = c => (c[0] << 16) | (c[1] << 8) | c[2], rgb = n => [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    const lum = n => { const [r, g, b] = rgb(n); return r * 0.3 + g * 0.59 + b * 0.11; };
    const dark = n => n >= 0 && lum(n) < 46;
    const skull = school === "oscuridad" && L.sk !== 0;
    const skinC = num(skull ? hx("#e8e4d0") : hx(OPT.skin[L.s])), hairC = hx(OPT.hairC[L.hc]), hairs = new Set([num(hairC), num(mul(hairC, 0.86)), num(mul(hairC, 0.9)), num(mul(mul(hairC, 0.86), 0.9))]);
    const robe = hx(vis.b || S.robe), hat = hx(vis.h || S.hat);
    const family = base => new Set([base, mul(base, 1.17), mul(base, 0.84), mul(base, 0.88), mul(base, 0.8), mul(mul(base, 1.17), 0.88), mul(mul(base, 0.84), 0.88)].map(num));
    const robes = family(robe), hats = family(hat), eyeC = num(hx(OPT.eyeC[L.e]));
    const oyy = (step ? 1 : 2) + MY, G = (gx, gy) => [(gx + 1 + MX) * 2, (gy + oyy) * 2];      // celda de la grilla -> pixel fino
    const [, headY] = G(0, 9), [midX] = G(8, 0), [, beltY] = G(0, 18);
    // 2) volumen y textura segun el material
    const R = new Float32Array(W2 * H2).fill(1), col = new Int32Array(C);
    for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
      const i = y * W2 + x, c = C[i]; if (c < 0 || dark(c)) continue;
      let k = 1;
      const up = at(x, y - 1), dn = at(x, y + 1), lf = at(x - 1, y), rt = at(x + 1, y);
      if (up !== c) k *= up < 0 || dark(up) ? 1.2 : 1.05;
      if (dn !== c) k *= dn < 0 || dark(dn) ? 0.76 : 0.9;
      if (lf !== c && (lf < 0 || dark(lf))) k *= 1.12;
      if (rt !== c && (rt < 0 || dark(rt))) k *= 0.8;
      if (hairs.has(c) && y > headY) {                       // mechones de pelo y barba
        const wave = (x + Math.floor(y / 3) * (x < midX ? 1 : -1) + 64) % 4;
        if (wave === 0) k *= 0.86; else if (wave === 2 && (y % 3) === 0) k *= 1.1;
        if (y > beltY - 6) k *= 0.94;
      } else if (robes.has(c)) {                             // pliegues de la tela
        const fold = (x - midX + 80) % 7; if (y > beltY && fold === 0) k *= 0.8; else if (y > beltY && fold === 1) k *= 1.1;
        k *= 1.07 - Math.max(0, Math.min(1, (y - headY) / 34)) * 0.15;
        if ((x + y * 3) % 11 === 0) k *= 0.95;
      } else if (hats.has(c)) {
        k *= 1.12 - Math.max(0, Math.min(1, (y - (headY - 18)) / 22)) * 0.2;
        if (x < midX - 3 && (x + y) % 9 === 0) k *= 1.12;
      } else if (c === 0xf4c43c && (x * 7 + y * 3 + ph * 5) % 13 === 0) k *= 1.35;      // destellos del oro
      R[i] = k;
    }
    for (let i = 0; i < W2 * H2; i++) if (col[i] >= 0) { const [r, g, b] = rgb(col[i]), k = R[i]; out.set([r * k, g * k, b * k * (k < 1 ? 1.04 : 0.97), 255], i * 4); }
    const put = (x, y, c, a) => { if (x < 0 || y < 0 || x >= W2 || y >= H2) return; const i = (y * W2 + x) * 4; if (a !== undefined && out[i + 3]) { out[i] += (c[0] - out[i]) * a; out[i + 1] += (c[1] - out[i + 1]) * a; out[i + 2] += (c[2] - out[i + 2]) * a; } else if (a === undefined) out.set([c[0], c[1], c[2], 255], i); };
    // 3) contorno teñido del color vecino (en vez de negro plano)
    for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
      const c = at(x, y); if (c < 0 || !dark(c)) continue;
      for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) { const n = at(x + dx, y + dy); if (n >= 0 && !dark(n)) { put(x, y, mul(rgb(n), 0.45), 0.55); break; } }
    }
    // 4) cara: brillo en los ojos, parpadeo, nariz y cejas
    const eyes = [];
    for (let y = headY; y < beltY; y++) for (let x = 0; x < W2; x++) if (at(x, y) === eyeC && at(x - 1, y) !== eyeC && at(x, y - 1) !== eyeC && (at(x - 2, y) === skinC || at(x + 2, y) === skinC || at(x + 3, y) === skinC || at(x, y - 2) === skinC)) eyes.push([x, y]);
    const eyeSkin = rgb(skinC);
    for (const [x, y] of eyes) {
      let w = 1; while (at(x + w, y) === eyeC && w < 6) w++; let h = 1; while (at(x, y + h) === eyeC && h < 6) h++;
      if (blink) { for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) put(x + xx, y + yy, yy === h - 2 || (h < 3 && yy === h - 1) ? mul(eyeSkin, 0.45) : mul(eyeSkin, 0.96)); continue; }
      put(x, y, [255, 255, 255]); if (h > 2) put(x + w - 1, y + h - 1, mul(rgb(eyeC), 1.9));
      if (!skull) for (let xx = -1; xx <= w; xx++) put(x + xx, y - 2, L.hs || L.b ? mul(hairC, 0.72) : mul(eyeSkin, 0.6), 0.75);   // cejas
    }
    if (eyes.length >= 2 && (view === "front" || view === "q") && !skull) {
      const nx = view === "q" ? Math.max(...eyes.map(e => e[0])) + 2 : Math.round((eyes[0][0] + eyes[eyes.length - 1][0]) / 2), ny = eyes[0][1] + 3;
      for (const [dx, dy, k] of [[0, 0, 1.08], [1, 0, 0.92], [0, 1, 0.88], [1, 1, 0.74]]) put(nx + dx, ny + dy, mul(eyeSkin, k));
    }
    // luz de contorno (arriba a la izquierda) del color de la escuela
    const rim = hx(S.y);
    for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) { const c = at(x, y); if (c < 0 || dark(c)) continue; const lf = at(x - 1, y), up = at(x, y - 1); if (lf < 0 || dark(lf) || up < 0) put(x, y, rim, y < headY ? 0.34 : 0.24); }
    finery(put, at, skinC, skull, G, school, vis, view, ph, L, headY, midX);
    // 5) emblema de la escuela en la hebilla
    if ((view === "front" || view === "q") && !(vis.bm && vis.bm.k === 2)) {
      const [ex, ey] = G(view === "q" ? 8 : 7, 17), [light, base] = EMB[school].map(hx);
      EMBLEM[school].forEach((row, j) => [...row].forEach((ch, i) => { if (ch === ".") return; put(ex + i - 0, ey + j, ch === "a" ? light : base); }));
      for (let i = -1; i <= 6; i++) { if (EMBLEM[school].some(r => r[i] && r[i] !== ".")) put(ex + i, ey + 6, [20, 12, 24], 0.45); }
    }
    return out;
  }

  // Remate del baculo de cada escuela (si no hay arma equipada), en pixeles finos: 1..4 = colores. Dos cuadros = se mueve.
  const TOPS = {
    fuego: { c: ["#fff6c0", "#ffd24a", "#ff8a1a", "#d8301a"], f: [
      ["....4.....", "...44.....", "...434..4.", "..43344...", "..433334..", ".43322334.", ".43221234.", "4332112334", "4321111234", ".43211234.", "..433334..", "...4444..."],
      [".....4....", ".4...44...", ".....434..", "....43334.", "..4433334.", ".43322334.", "4332212334", "4321112334", "4321111234", ".43211234.", "..433334..", "...4444..."]] },
    hielo: { c: ["#ffffff", "#d8f6ff", "#7fd0f4", "#2a6ab0"], f: [
      ["....44....", "...4114...", "..412234..", "..412234..", ".41122334.", ".41122334.", "4.412234.4", "4..4223..4", ".4..43..4.", "....44...."],
      ["....44....", "...4214...", "..421134..", "..421234..", ".42112334.", ".42212334.", "..421234..", "4..4223..4", "4...43...4", ".4..44..4."]] },
    oscuridad: { c: ["#f4f0dc", "#c8c4b0", "#6aff6a", "#2a1840"], f: [
      ["..444444..", ".41111124.", "4111111224", "4114414424", "4143443424", "4114414424", ".41144124.", "..412124..", "..424244..", "...4444..."],
      ["..444444..", ".41111124.", "4111111224", "4114414424", "4113443124", "4114414424", ".41144124.", "..412124..", "..424244..", "...4444..."]] },
    luz: { c: ["#ffffff", "#fff3a0", "#f4b818", "#a86a0c"], f: [
      ["....33....", ".3..33..3.", "..3.44.3..", "...4224...", "3342112433", "3342111433", "...4224...", "..3.44.3..", ".3..33..3.", "....33...."],
      ["....22....", "..........", ".2..44..2.", "...4224...", "2.421124.2", "2.421114.2", "...4224...", ".2..44..2.", "..........", "....22...."]] },
    druida: { c: ["#e8ffb0", "#8aff60", "#3f9a30", "#6a4420"], f: [
      ["....33....", "..33223...", ".3221123..", "32211123.3", "3221122333", "43222233.3", "4.43334...", "44..44..4.", ".444..444.", "...4444..."],
      [".....33...", "...332233.", "..3221123.", ".32211123.", "3.32211223", "3343222233", "...43334.4", "4...44..44", ".444..444.", "...4444..."]] },
    tormenta: { c: ["#ffffff", "#fff27a", "#5a86ff", "#22307a"], f: [
      ["...4444...", "..433334..", ".43322334.", "4332123334", "4333112334", "4332111234", "4333221334", ".43323334.", "..431334..", "...4444..."],
      ["...4444...", "..433334..", ".43333234.", "4332221334", "4321112334", "4333211234", "4333321334", ".43322334.", "..433134..", "...4444..."]] }
  };
  function finery(put, at, skinC, skull, G, school, vis, view, ph, L, headY, midX) {
    const S = SCHOOLS[school], T = TOPS[school], gold = hx("#ffd24a"), goldD = hx("#a86a14"), light = hx(S.y), accent = hx(S.m), robe = hx(vis.b || S.robe);
    const mark = (x, y, c, a) => { if (at(x, y) >= 0) put(x, y, c, a); };
    const front = view === "front" || view === "q"; if (view === "q") midX += 2;
    if (!vis.bm) {                                                    // ribete bordado, cuello y puños
      const [x0, hemY] = G(3, 20), [x1] = G(11, 0);
      for (let x = x0; x < x1 + 2; x++) { mark(x, hemY - 2, mul(robe, 0.55)); const up = (x % 4 < 2) ? 0 : 1; mark(x, hemY - 4 + up, accent); if (x % 4 === 2) mark(x, hemY - 5, light); }
      if (front && L.b !== 1) { const [, ny] = G(0, 14); for (let i = 0; i < 6; i++) for (const x of [midX - 7 + i, midX + 7 - i]) { mark(x, ny + i, accent); mark(x, ny + i + 1, mul(accent, 0.6)); } }
      for (const gx of [2, 12]) { const [cx, cy] = G(gx, 15); for (let k = 0; k < 4; k++) { mark(cx - 1 + k, cy - 1, gold); mark(cx - 1 + k, cy, goldD); } }
    }
    if (!vis.hm && view !== "back" && view !== "qb") {                                 // detalle del gorro de cada escuela
      if (school === "fuego") { const [bx, by] = G(8, 7); for (let k = -9; k <= 9; k += 4) mark(bx + k, by + 1, gold); for (const [dx, dy, c] of [[0, -1, "#a86a14"], [1, -1, "#a86a14"], [-1, 0, "#ffd24a"], [0, 0, "#ffffff"], [1, 0, "#ff5a1a"], [2, 0, "#ffd24a"], [0, 1, "#c8301a"], [1, 1, "#8a1a10"], [0, 2, "#a86a14"], [1, 2, "#a86a14"]]) put(bx + dx, by + dy, hx(c)); }
      if (school === "hielo") { const [bx, by] = G(8, 6); for (let k = -8; k <= 9; k += 3) mark(bx + k, by + 2 + (k & 1), hx("#bfe0f8")); for (const [dx, dy] of [[0, -3], [0, -2], [0, -1], [0, 0], [-2, -2], [2, -2], [-1, -1], [1, -1], [-1, -3], [1, -3], [0, -4], [-3, -2], [3, -2]]) mark(bx + dx, by + dy - 1, hx(dx === 0 && dy === -2 ? "#ffffff" : "#d8f6ff")); }
      if (school === "druida") for (const [gx, gy] of [[5, 5], [10, 6], [4, 8], [11, 4]]) { const [x, y] = G(gx, gy); for (const [dx, dy, c] of [[0, 0, "#74d44e"], [1, 0, "#a8f070"], [2, 0, "#74d44e"], [1, -1, "#74d44e"], [1, 1, "#3f8a30"], [2, 1, "#3f8a30"]]) mark(x + dx, y + dy, hx(c)); }
      if (school === "tormenta") { const [bx, by] = G(8, 7); for (let k = -9; k <= 9; k += 3) mark(bx + k, by + 1 + (k & 1), hx("#ffe23a")); for (const [dx, dy] of [[1, -3], [0, -2], [-1, -1], [0, -1], [1, -1], [0, 0], [-1, 1]]) mark(bx + dx, by + dy - 1, hx(dy === -1 ? "#ffffff" : "#ffe23a")); }
      if (school === "oscuridad") { const [bx, by] = G(8, 6); for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1], [-1, 0], [2, 0], [0, -1], [1, 2]]) mark(bx + dx, by + dy, hx(dy === 0 ? "#b88aff" : "#6a3ab0")); }
    }
    for (let x = 0; x < PW * 2; x++) for (let y = headY; y < headY + 3; y++) if (at(x, y) === skinC) put(x, y, [106, 58, 48], 0.3 - (y - headY) * 0.08);   // sombra del gorro
    if (front && L.b && !skull) {                                     // bigote con puntas
      const [, my] = G(0, 12), hair = hx(OPT.hairC[L.hc]);
      for (const [dx, dy] of [[-1, 0], [-2, 0], [-3, 0], [-4, 1], [-5, 1], [-6, 0], [2, 0], [3, 0], [4, 0], [5, 1], [6, 1], [7, 0]]) { put(midX + dx, my + dy, hair); put(midX + dx, my + dy + 1, mul(hair, 0.92)); put(midX + dx, my + dy + 2, mul(hair, 0.7)); }
    }
    if (!vis.wm) {                                                    // remate del baculo, empuñadura y chispas
      const [wx, wy] = G(13, 7), rows = T.f[ph % T.f.length], cols = T.c.map(hx);
      rows.forEach((row, j) => [...row].forEach((ch, i) => { if (ch >= "1" && ch <= "4") put(wx + i - 1, wy + j, cols[ch - 1]); }));
      const [sx, sy] = G(14, 14); for (let k = 0; k < 3; k++) { put(sx, sy + k * 2, goldD); put(sx + 1, sy + k * 2, gold); }
      for (let k = 0; k < 3; k++) { const a = ph * 1.7 + k * 2.1; put(Math.round(wx + 4 + Math.cos(a) * 8), Math.round(wy + 4 + Math.sin(a) * 6), cols[k % 2]); }
    }
    if ((view === "back" || view === "qb") && !(vis.bm && vis.bm.k)) {                   // emblema grande en la espalda
      const [ex, ey] = G(6, 16), [a, b] = EMB[school].map(hx);
      EMBLEM[school].forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== ".") mark(ex + i + 1, ey + j, ch === "a" ? a : b); }));
    }
  }

  function frame(school, look, view, step, cast, vis, ph, blink) {
    vis = vis || {}; ph = ph | 0; const gk = m => m ? m.k + "" + m.t + (m.c || "") : "-"; const L = norm(look), key = [vis.h || "", vis.b || "", vis.w || "", gk(vis.hm), gk(vis.bm), gk(vis.wm), gk(vis.rm), vis.lv || 0, ph, blink ? 1 : 0, school, L.s, L.e, L.es, L.hs, L.hc, L.b, L.sk, view, step, cast ? 1 : 0].join("|");
    if (cache[key]) return cache[key];
    if (Object.keys(cache).length > 800) for (const k in cache) delete cache[k];
    const c = document.createElement("canvas"); c.width = PW * 2; c.height = PH * 2; c.px = frameData(school, look, view, step, cast, vis, ph);
    c.getContext("2d").putImageData(new ImageData(refine(c.px, school, look, view, vis, step, blink, ph), PW * 2, PH * 2), 0, 0);
    c.ax = AX; c.ay = AY; c.oy = step ? 1 : 2; return (cache[key] = c);
  }
  const SC0 = 0.75, SIZE = 1, TOP = 31;   // SIZE = zoom del mago en el mundo (pixeles de pantalla por celda)
  // ---- brillo propio de cada escuela para las piezas +5, +6 y +7 ----
  const AURA = { fuego: ["#ff2a10", "#ff8a1a", "#ffe040"], hielo: ["#3aa0ff", "#bff0ff", "#ffffff"], oscuridad: ["#b36bff", "#1a0630", "#e6b0ff"], luz: ["#ffc81a", "#fff3a0", "#ffffff"], druida: ["#1f8a2a", "#74d44e", "#d8ff90"], tormenta: ["#2a4aff", "#8ab0ff", "#fff27a"] };
  const glowing = vis => [["head", vis && vis.hm], ["body", vis && vis.bm], ["weapon", vis && vis.wm]].filter(([, m]) => m && m.p >= 5).map(([r, m]) => ({ r, p: m.p }));
  // Las siluetas y resplandores se arman una sola vez por cuadro y color: despues cada mago cuesta un par de dibujos.
  function maskOf(fr, regions, color) {                      // silueta de las piezas que brillan, pintada de un color
    const key = regions + color; fr.masks = fr.masks || {}; if (fr.masks[key]) return fr.masks[key];
    const out = new ImageData(PW, PH), n = parseInt(color.slice(1), 16);
    for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
      const i = (y * PW + x) * 4; if (!fr.px[i + 3]) continue;
      const gx = x - MX - 1, gy = y - MY - fr.oy, part = gx >= 12 && gy >= 5 && gy <= 22 && (gx >= 13 || gy >= 13) ? "weapon" : gy <= 9 ? "head" : gy >= 13 && gy <= 22 ? "body" : "";
      if (part && regions.indexOf(part) >= 0) out.data.set([n >> 16, (n >> 8) & 255, n & 255, 255], i);
    }
    const c = document.createElement("canvas"); c.width = PW; c.height = PH; c.getContext("2d").putImageData(out, 0, 0); return (fr.masks[key] = c);
  }
  function haloOf(fr, regions, color, rings) {               // la silueta corrida en todas direcciones (2 celdas de margen)
    const key = "h" + regions + color + rings; fr.masks = fr.masks || {}; if (fr.masks[key]) return fr.masks[key];
    const m = maskOf(fr, regions, color), c = document.createElement("canvas"); c.width = PW + 4; c.height = PH + 4; const g = c.getContext("2d");
    for (let ring = rings; ring >= 1; ring--) { g.globalAlpha = 1 / ring; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) g.drawImage(m, 2 + dx * ring, 2 + dy * ring); }
    return (fr.masks[key] = c);
  }
  const regionsOf = list => list.map(q => q.r).join(",");
  function halo(g, fr, school, list, s, t) {                 // resplandor por detras del mago
    const lv = Math.max(...list.map(q => q.p)) - 4, col = AURA[school][Math.floor(t / 260) % 3];
    g.globalAlpha = Math.min(1, (0.14 + 0.11 * lv) * (s < 2 ? 1.9 : 1)) * (0.75 + 0.25 * Math.sin(t / 170));
    g.drawImage(haloOf(fr, regionsOf(list), col, Math.min(lv, 2)), (-fr.ax - 2) * s, (-fr.ay - 2) * s, (PW + 4) * s, (PH + 4) * s);
    g.globalAlpha = 1;
  }
  function shine(g, fr, school, list, s, t) {                // destello sobre las piezas, barrido de luz y particulas propias
    const cols = AURA[school], lv = Math.max(...list.map(q => q.p)) - 4, regions = regionsOf(list), i = Math.floor(t / 200) % 3;
    g.globalCompositeOperation = "lighter"; g.globalAlpha = (0.015 + 0.025 * lv) * (0.6 + 0.4 * Math.sin(t / 130 + lv));
    g.drawImage(maskOf(fr, regions, cols[school === "oscuridad" && i === 1 ? 0 : i]), -fr.ax * s, -fr.ay * s, PW * s, PH * s);
    if (lv >= 2) { const row = Math.floor(t / 45) % (PH + 24); if (row < PH - 3) { g.globalAlpha = 0.28; g.drawImage(maskOf(fr, regions, "#ffffff"), 0, row, PW, 3, -fr.ax * s, (row - fr.ay) * s, PW * s, 3 * s); } }
    g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
    const top = Math.max(...list.map(q => q.p)); if (top < 6) return;
    const n = top >= 7 ? 12 : 5, px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x * s), Math.round(y * s), Math.max(1, w * s), Math.max(1, h * s)); };
    for (let i = 0; i < n; i++) {
      const k = (t / 1100 + i * 0.618) % 1, c = cols[i % 3], bx = Math.sin(i * 2.4) * 9, sway = Math.sin(t / 220 + i * 1.7) * 1.4;
      g.globalAlpha = Math.sin(k * Math.PI);
      if (school === "fuego") { const y = -2 - k * 24; px(bx + sway, y, 1, 1.8, c); px(bx + sway, y + 1.8, 1, 0.8, "#ff2a10"); }                    // brasas que suben
      else if (school === "hielo") { const y = -26 + k * 24; px(bx + sway, y, 1, 1, c); if (i % 2) { px(bx + sway - 1, y, 3, 0.5, "#ffffff"); px(bx + sway, y - 1, 0.5, 3, "#ffffff"); } }   // copos que caen
      else if (school === "oscuridad") { const a = t / 600 + i * 0.52, rr = 9 + Math.sin(t / 300 + i) * 2; px(Math.cos(a) * rr, -11 + Math.sin(a) * rr * 0.9, 1.6, 1.6, i % 2 ? "#12041f" : c); }   // sombras que orbitan
      else if (school === "luz") { const y = -3 - ((i * 7) % 22); if (k > 0.25 && k < 0.75) { px(bx - 1, y, 3, 0.6, c); px(bx, y - 1, 0.6, 3, c); } }                                     // destellos en cruz
      else if (school === "tormenta") { if (k < 0.4) { const x = bx * 1.1, y = -4 - ((i * 5) % 22); px(x, y, 0.7, 2, c); px(x - 1, y + 2, 1.7, 0.7, "#ffffff"); px(x - 1, y + 2.5, 0.7, 2, c); } }                  // chispazos
      else { const y = -1 - k * 22, x = bx + Math.sin(k * 7 + i) * 3; px(x, y, 1.8, 0.9, c); px(x + 0.5, y + 0.9, 1, 0.8, cols[0]); }                // hojas en espiral
    }
    g.globalAlpha = 1;
  }

  // g, escuela, aspecto, equipo (no se usa), {x, y (pies), dir, t, moving, cast, scale, dead}
  // subclases: colores propios y un adorno que se reconoce de lejos
  const SUBLOOK = { tempestario: { h: "#4a2a90", b: "#52359e" }, trueno: { h: "#16607a", b: "#1c7490" }, piromante: { h: "#7a1008", b: "#9a1a0c" }, fenix: { h: "#d8861a", b: "#e0701a" }, criomante: { h: "#bfe8ff", b: "#9ad4f6" }, caballero: { h: "#56708e", b: "#40587a" }, cambiaformas: { h: "#6a4422", b: "#7a5430" }, bosque: { h: "#24582a", b: "#2c6a32" }, nigromante: { h: "#1e3a30", b: "#27493c" }, invocador: { h: "#4a0e1c", b: "#661428" }, sacerdote: { h: "#f6f2e6", b: "#f6f2e6" }, monje: { h: "#a84a10", b: "#d8701a" } };
  function emblem(g, fr, sub, view, s, t) {                // coordenadas en celdas del dibujo (17 x 23)
    const P = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect((x + 1 + MX - fr.ax) * s, (y + fr.oy + MY - fr.ay) * s, w * s + 0.3, h * s + 0.3); };
    const glow = (c, x, y) => { P(c, x, y, 1.4, 1.4); g.globalAlpha = 0.35; P(c, x - 0.7, y - 0.7, 2.8, 2.8); g.globalAlpha = 1; };
    const orbit = (n, col, sp) => { for (let i = 0; i < n; i++) { const a = t / sp + i * 6.283 / n; glow(col, 7.5 + Math.cos(a) * 10, 15 + Math.sin(a) * 3); } };
    if (sub === "tempestario") {                           // nubes de tormenta sobre el sombrero
      const bob = Math.sin(t / 380) * 0.5;
      for (const [x, y, w] of [[-1, 0, 7], [1, -1.5, 4], [10, 1, 7], [12, -0.5, 4]]) { P("#3a3a56", x, y + bob, w, 2.6); P("#7a7aa0", x + 0.6, y + bob, w - 1.4, 1); }
      if (Math.floor(t / 130) % 5 === 0) { const x = Math.floor(t / 650) % 2 ? 2 : 13; P("#fff27a", x, 2.5, 1, 2); P("#ffffff", x - 1, 4.5, 1.8, 0.8); P("#fff27a", x - 1, 5, 0.9, 2.4); }
      orbit(2, "#c8a8ff", 380);
    } else if (sub === "trueno") {                         // alas de ave y pluma central
      for (const [x, d] of [[3, -1], [12, 1]]) for (let i = 0; i < 4; i++) { const lift = Math.sin(t / 220) * 0.4 * i; P("#0c3a4a", x + d * (i * 1.4) - 0.2, 6 - i * 1.5 + lift, 1.8, 4.4 - i * 0.5); P(i % 2 ? "#e8faff" : "#5ad8f0", x + d * (i * 1.4), 6.2 - i * 1.5 + lift, 1.3, 3.8 - i * 0.5); }
      P("#fff27a", 7.2, -2, 1.4, 4.4); P("#ffffff", 7.6, -1.6, 0.6, 3);
      orbit(2, "#9af0ff", 520);
    } else if (sub === "piromante") {                             // corona de llamas
      for (let i = 0; i < 5; i++) { const h = 2 + (i % 2 ? 0 : 1.4) + Math.sin(t / 90 + i * 2) * 0.8; P("#e8300c", 4 + i * 1.8, 5 - h, 1.6, h); P("#ffb020", 4.4 + i * 1.8, 5.6 - h * 0.7, 0.8, h * 0.6); }
      P("#ffd24a", 4, 5, 9, 1); orbit(2, "#ff7a1a", 420);
    } else if (sub === "fenix") {                          // plumas doradas a los lados y gema solar
      for (const [x, d] of [[3, -1], [12, 1]]) for (let i = 0; i < 3; i++) { P(i % 2 ? "#ffd24a" : "#ff6a1a", x + d * i * 1.2, 5 - i * 1.4, 1.4, 4 - i * 0.6); P("#fff3a0", x + d * i * 1.2, 5 - i * 1.4, 1.4, 1); }
      if ((view !== "back" && view !== "qb")) { P("#8a1a08", 6.5, 5.5, 3, 3); glow("#ffe45a", 7.2, 6.2); }
    } else if (sub === "criomante") {                      // tiara y cristales flotantes
      for (const [x, h] of [[5, 2.4], [7.2, 4.4], [9.4, 2.4]]) { P("#2f7ac0", x - 0.2, 5 - h, 1.8, h + 0.6); P("#e8fbff", x + 0.2, 5.4 - h, 0.9, h); }
      orbit(4, "#bff0ff", 700);
    } else if (sub === "caballero") {                      // yelmo, hombreras y espada de hielo
      P("#1c2838", 3.5, 3.5, 9, 5.4); P("#7a94b0", 4, 4, 8, 4); P("#c8dcf0", 4.5, 4.4, 3, 1.2); P("#1c2838", 7.5, 1.5, 1.4, 2.4); P("#8fe0ff", 7.7, 0.5, 1, 2.4);
      if ((view !== "back" && view !== "qb")) { P("#0c1420", 5, 7, 6, 1.2); P("#8fe0ff", 6, 7.2, 1, 0.8); P("#8fe0ff", 9, 7.2, 1, 0.8); }
      for (const x of [2.5, 11]) { P("#1c2838", x, 11.5, 3.6, 3); P("#a8c0d8", x + 0.4, 12, 2.8, 1.8); }
      P("#1c4a70", 0.4, 7, 2, 11); P("#bff0ff", 0.9, 7.5, 1, 9.5); P("#c8a24a", -0.4, 17, 3.6, 1.2); P("#6a4a2a", 0.9, 18, 1, 2.5);
    } else if (sub === "cambiaformas") {                   // orejas de bestia y collar de colmillos
      for (const [x, d] of [[3.5, 0], [10.5, 1]]) { P("#1a0e06", x - 0.4, 2, 3, 4); P("#a86a2a", x, 2.6, 2.2, 3); P("#f0c090", x + 0.6, 3.4, 1, 1.8); }
      if ((view !== "back" && view !== "qb")) for (let i = 0; i < 4; i++) P("#f4efe0", 5 + i * 1.7, 14 + (i === 1 || i === 2 ? 0.8 : 0), 0.8, 1.6);
    } else if (sub === "bosque") {                         // corona de flores y mariposas
      for (let i = 0; i < 6; i++) { P("#1e4a1c", 3.5 + i * 1.5, 4.2 + (i % 2) * 0.6, 1.8, 1.8); P(["#fff3a0", "#ffb0d0", "#e8fbff"][i % 3], 4 + i * 1.5, 4.5 + (i % 2) * 0.6, 0.9, 0.9); }
      orbit(3, "#b8ff6a", 900);
    } else if (sub === "nigromante") {                            // calavera en el gorro y fuegos verdes que lo rondan
      if ((view !== "back" && view !== "qb")) { P("#140c18", 5.5, 4.5, 5, 5); P("#e8e4d0", 6, 5, 4, 3); P("#e8e4d0", 7, 8, 2, 1); P("#1a3a24", 6.5, 6, 1, 1); P("#1a3a24", 8.5, 6, 1, 1); }
      for (let i = 0; i < 3; i++) { const a = t / 600 + i * 2.1; glow("#8affb0", 7.5 + Math.cos(a) * 10, 15 + Math.sin(a) * 3); }
    } else if (sub === "invocador") {                      // cuernos y brasas
      for (const [x, d] of [[3.5, -1], [11.5, 1]]) { P("#14080a", x - 0.5, 3.5, 2, 5); P("#14080a", x + d * 1.2 - 0.5, 1.5, 2, 3); P("#e8d0a8", x, 4, 1, 4); P("#e8d0a8", x + d * 1.2, 2, 1, 2.5); P("#fff0d0", x + d * 2, 0.8, 1, 1.4); }
      for (let i = 0; i < 3; i++) { const a = -t / 500 + i * 2.1; glow(i % 2 ? "#ff5a2a" : "#ff2a6a", 7.5 + Math.cos(a) * 10, 17 + Math.sin(a) * 3); }
    } else if (sub === "sacerdote") {                      // mitra blanca y dorada y estola
      P("#8a6a14", 4.5, -0.5, 7, 7); P("#fffaf0", 5, 1, 6, 5); P("#fffaf0", 6, 0, 4, 1); P("#f0b820", 5, 5, 6, 1.4); P("#f0b820", 7.4, 0.5, 1.2, 4.5); P("#f0b820", 6, 2, 4, 1.2);
      if ((view !== "back" && view !== "qb")) { P("#f0b820", 5.5, 13, 1.4, 8); P("#f0b820", 9.1, 13, 1.4, 8); P("#c02a3a", 5.5, 17, 1.4, 1.4); P("#c02a3a", 9.1, 17, 1.4, 1.4); }
    } else if (sub === "monje") {                          // vincha, cinta y puños encendidos
      P("#3a0808", 3.5, 7, 9, 2.4); P("#e8302a", 4, 7.4, 8, 1.4); P("#e8302a", 2, 8, 2, 1.2); P("#e8302a", 1, 9.5 + Math.sin(t / 150), 2, 1.2);
      P("#f0c850", 4, 17, 8, 1.4);
      for (const x of [2, 13]) glow("#fff3a0", x + Math.sin(t / 130 + x) * 0.3, 15 + Math.cos(t / 170 + x) * 0.4);
    }
  }
  const VIEW8 = { down: "front", downright: "q", downleft: "q", right: "side", left: "side", upright: "qb", upleft: "qb", up: "back" };
  function draw(g, school, look, vis, o) {
    const sl = vis && vis.sub && SUBLOOK[vis.sub]; if (sl) vis = Object.assign({}, vis, sl);
    const dir = o.dir || "down", t = o.t || 0, flip = /left$/.test(dir), view = VIEW8[dir] || "front";
    const step = o.moving ? [1, 0, 2, 0][Math.floor(t / 120) % 4] : 0, blink = !o.moving && !o.cast && t % 4300 > 4150, fr = frame(school, look, view, step, !!o.cast, vis, Math.floor(t / 420) % 2, blink), s = (o.scale || SC0) * (SIZE / SC0);
    g.save(); g.imageSmoothingEnabled = false; g.translate(o.x, o.y);
    if (o.dead) { g.translate(0, -5); g.rotate(-Math.PI / 2); g.globalAlpha *= 0.92; }
    if (flip) g.scale(-1, 1);
    const lit = o.dead ? [] : glowing(vis), ring = !o.dead && vis && vis.rm && vis.rm.p >= 5 ? vis.rm.p - 4 : 0;
    if (ring) { const cols = AURA[school]; for (let i = 0; i < ring; i++) { g.globalAlpha = 0.5 + 0.3 * Math.sin(t / 180 + i * 2); g.strokeStyle = cols[i]; g.lineWidth = Math.max(1, s * 0.8); g.beginPath(); g.ellipse(0, -0.5 * s, (8 + i * 2.4) * s, (2.6 + i * 0.8) * s, 0, 0, 7); g.stroke(); } g.globalAlpha = 1; }
    if (lit.length) halo(g, fr, school, lit, s, t);
    g.drawImage(fr, -fr.ax * s, -fr.ay * s, PW * s, PH * s);
    if (sl) emblem(g, fr, vis.sub, view, s, t);
    if (lit.length) shine(g, fr, school, lit, s, t);
    g.restore();
  }
  const api = { AURA, refine, make, canvas, frame, frameData, PW, PH, draw, TOP, norm, random, OPT, DEF, SCHOOLS: Object.keys(SCHOOLS), W, H, HATS };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.ChibiMago = api;
})(typeof window !== "undefined" ? window : globalThis);
