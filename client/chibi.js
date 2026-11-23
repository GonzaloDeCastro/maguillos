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
    druida: ["", ".k.k........k.k", "..kk........kk", "...k........k", "....kbbbbbbk", "....bbmbbbbb", "....bbbbbbmb", "....bxxxxxxb", "....bxxxxxxb", "....beeeeeeb"]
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
  };

  const hx = s => { const n = parseInt(s.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255, 255]; };
  const mul = (c, k) => [Math.round(c[0] * k), Math.round(c[1] * k), Math.round(c[2] * k), 255];
  const clampI = (v, n) => Math.max(0, Math.min(n - 1, v | 0));
  function norm(l) { const o = Object.assign({}, DEF, l || {}); o.s = clampI(o.s, OPT.skin.length); o.e = clampI(o.e, OPT.eyeC.length); o.es = clampI(o.es, OPT.eyeS.length); o.hs = (o.hs | 0) % 3; if (l && l.es === undefined) o.es = (l.f | 0) % 3; o.hc = clampI(o.hc, OPT.hairC.length); o.b = clampI(o.b, 3); o.sk = l && l.sk !== undefined ? (l.sk ? 1 : 0) : 1; return o; }
  function random(rnd) { rnd = rnd || Math.random; return { s: Math.floor(rnd() * 6), e: Math.floor(rnd() * 7), es: Math.floor(rnd() * 3), hs: Math.floor(rnd() * 3), hc: Math.floor(rnd() * 8), b: Math.floor(rnd() * 3), sk: rnd() < 0.8 ? 1 : 0 }; }

  function grid(school, L, view) {
    const g = []; for (let y = 0; y < H; y++) g.push(new Array(W).fill("."));
    const set = (x, y, c) => { if (x >= 0 && x < W && y >= 0 && y < H) g[y][x] = c; };
    const hat = HATS[school].slice(), FILL = "bxmkyeH";
    if (school === "luz" && !L.hs) for (let y = 0; y < hat.length; y++) hat[y] = hat[y].replace(/H/g, "f");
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
    if (HOOD[school]) for (let y = 10; y <= 13; y++) { set(1, y, "."); set(2, y, "."); set(3, y, "a"); set(4, y, HOOD[school]); set(11, y, HOOD[school]); set(12, y, "a"); set(13, y, "."); }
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
    if (view === "back") backView(g, school, L, set); else if (view === "side") sideView(g, school, L, set);
    return g;
  }
  // ---- espalda: sin cara ni barba, pelo o capucha por detras ----
  function backView(g, school, L, set) {
    const hood = HOOD[school], top = hood ? "b" : (L.hs ? "H" : "f");
    for (let y = 10; y <= 13; y++) for (let x = 5; x <= 10; x++) set(x, y, hood ? "b" : (y === 13 ? (school === "luz" && L.hs === 2 ? "H" : "e") : top));
    if (!hood) for (let y = 10; y <= 12; y++) set(4, y, top);
    for (let x = 5; x <= 10; x++) if (g[9][x] === "e") set(x, 9, hood || school === "fuego" ? "b" : top);
    if (hood) for (let y = 0; y <= 13; y++) for (let x = 0; x < W; x++) { if (g[y][x] === "x" || (school === "hielo" && g[y][x] === "m")) g[y][x] = "b"; }
    for (let x = 6; x <= 10; x++) set(x, 14, "b"); for (let x = 7; x <= 9; x++) set(x, 15, "b"); set(8, 16, "b");
    if (g[6][8] === "y") set(8, 6, "k"); set(7, 18, "k"); set(8, 18, "k");
  }
  // ---- costado (mira a la derecha) ----
  function sideView(g, school, L, set) {
    const hood = HOOD[school], skull = school === "oscuridad" && L.sk !== 0;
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
    if (hood) for (let y = 10; y <= 13; y++) { set(3, y, "a"); for (let x = 4; x <= 6; x++) set(x, y, HOOD[school]); }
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
    const L = norm(look), S = SCHOOLS[school], g = grid(school, L, view), data = new Uint8ClampedArray(W * H * 4), hood = !!HOOD[school], bone = hx("#e8e4d0"), skull = school === "oscuridad" && L.sk !== 0;
    const hatC = hx(vis.h || S.hat), robeC = hx(vis.b || S.robe), skin = skull ? bone : hx(OPT.skin[L.s]), hair = hx(OPT.hairC[L.hc]), brown = [124, 80, 45, 255];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const ch = g[y][x]; if (ch === ".") continue;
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
        case "y": c = hx(S.y); break; case "m": c = (school === "luz" && vis.h && y <= 9) ? hx(vis.h) : hx(S.m); break; default: c = [255, 0, 255, 255];
      }
      data.set(c, (y * W + x) * 4);
    }
    for (const [x, y, c] of S.extra) {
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
  const PW = 19, PH = 25, AX = 8.5, AY = 25, cache = {};
  function frameData(school, look, view, step, cast, vis, ph) {
    const im = make(school, look, view, vis, ph), out = new Uint8ClampedArray(PW * PH * 4), L = norm(look), S = SCHOOLS[school];
    const put = (x, y, c) => { if (x >= 0 && x < PW && y >= 0 && y < PH) out.set(c, (y * PW + x) * 4); };
    const oy = step ? 1 : 2, brown = [124, 80, 45, 255];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4; if (!im.data[i + 3]) continue;
      if (step && y === 22 && (x <= 5 || (x >= 9 && x <= 11)) && x !== 14) continue;           // las botas se redibujan
      put(x + 1, y + oy + (cast && x >= 13 ? -2 : 0), [im.data[i], im.data[i + 1], im.data[i + 2], 255]);
    }
    if (step) { const L0 = step === 1 ? 2 : 4, R0 = step === 1 ? 10 : 8; for (let k = 0; k < 3; k++) { put(L0 + k + 1, 22 + oy, brown); put(R0 + k + 1, 22 + oy, brown); } }
    if (cast) { const g = hx(S.gem), w = [255, 255, 255, 255]; for (const [x, y, c] of [[13, 4, g], [17, 5, w], [16, 2, g], [14, 1, w], [18, 8, g]]) put(x + 1, y + 2, c); }
    return out;
  }
  function frame(school, look, view, step, cast, vis, ph) {
    vis = vis || {}; ph = ph | 0; const L = norm(look), key = [vis.h || "", vis.b || "", vis.w || "", school, L.s, L.e, L.es, L.hs, L.hc, L.b, L.sk, view, step, cast ? 1 : 0].join("|");
    if (cache[key]) return cache[key];
    if (Object.keys(cache).length > 800) for (const k in cache) delete cache[k];
    const c = document.createElement("canvas"); c.width = PW; c.height = PH; c.getContext("2d").putImageData(new ImageData(frameData(school, look, view, step, cast, vis, ph), PW, PH), 0, 0);
    c.ax = AX; c.ay = AY; return (cache[key] = c);
  }
  const SC0 = 0.75, SIZE = 1, TOP = 27;   // SIZE = zoom del mago en el mundo (pixeles de pantalla por celda)
  // g, escuela, aspecto, equipo (no se usa), {x, y (pies), dir, t, moving, cast, scale, dead}
  function draw(g, school, look, vis, o) {
    const dir = o.dir || "down", t = o.t || 0, flip = /left$/.test(dir), view = dir === "down" ? "front" : dir.indexOf("up") === 0 ? "back" : (dir === "left" || dir === "right" || !/^down/.test(dir)) ? "side" : "side";
    const step = o.moving ? (Math.floor(t / 150) % 2 ? 1 : 2) : 0, fr = frame(school, look, view, step, !!o.cast, vis, Math.floor(t / 420) % 2), s = (o.scale || SC0) * (SIZE / SC0);
    g.save(); g.imageSmoothingEnabled = false; g.translate(o.x, o.y);
    if (o.dead) { g.translate(0, -5); g.rotate(-Math.PI / 2); g.globalAlpha *= 0.92; }
    if (flip) g.scale(-1, 1);
    g.drawImage(fr, -fr.ax * s, -fr.ay * s, fr.width * s, fr.height * s); g.restore();
  }
  const api = { make, canvas, frame, frameData, PW, PH, draw, TOP, norm, random, OPT, DEF, SCHOOLS: Object.keys(SCHOOLS), W, H, HATS };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.ChibiMago = api;
})(typeof window !== "undefined" ? window : globalThis);
