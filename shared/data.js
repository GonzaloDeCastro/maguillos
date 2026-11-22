// Datos del juego (escuelas, hechizos, monstruos, mapa, objetos).
// Funciona igual en el navegador y en Node (el servidor futuro usara este mismo archivo).
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(); else root.ArcData = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const TS = 16, MW = 64, MH = 48;

  const SCHOOLS = {
    fuego:     { name: "Fuego",     title: "Mago de Fuego", color: "#ff7a2a", glow: "#ffd24a", robe: "#b8321f", hat: "#7a1a10", desc: "Daño explosivo y quemaduras. Frágil, pero letal de lejos." },
    hielo:     { name: "Hielo",     title: "Mago de Hielo", color: "#7fd8ff", glow: "#e0f6ff", robe: "#3a78c8", hat: "#244f96", desc: "Ralentiza e inmoviliza al rival. Controla el combate." },
    oscuridad: { name: "Oscuridad", title: "Mago Oscuro",   color: "#b36bff", glow: "#e0b8ff", robe: "#3a2058", hat: "#221036", desc: "Roba vida y maldice a sus enemigos." },
    luz:       { name: "Luz",       title: "Mago de Luz",   color: "#ffe27a", glow: "#fffbe0", robe: "#e8e0c8", hat: "#c9a43c", desc: "Cura, protege y aturde. Muy resistente." },
    druida:    { name: "Druida",    title: "Druida",        color: "#74d44e", glow: "#d0ffb0", robe: "#3f7a32", hat: "#2a5a22", desc: "Raíces, veneno y regeneración. Gana por desgaste." }
  };

  // kind: proj (proyectil) | aoe_t (area en el punto apuntado) | aoe_s (area alrededor del mago) | self (sobre uno mismo)
  const SPELLS = {
    fuego: [
      { n: "Bola de fuego",      kind: "proj",  mana: 8,  cd: 0.6, speed: 170, r: 4, dmg: 18, range: 170, fx: { burn: { dps: 3, dur: 3 } } },
      { n: "Nova ígnea",         kind: "aoe_s", mana: 18, cd: 4,   r: 42, dmg: 16, delay: 0.15, fx: { burn: { dps: 3, dur: 2 } } },
      { n: "Meteoro",            kind: "aoe_t", mana: 30, cd: 9,   r: 34, dmg: 42, range: 150, delay: 0.9, fx: { burn: { dps: 4, dur: 3 } } },
      { n: "Armadura de brasas", kind: "self",  mana: 20, cd: 14,  shield: { amt: 32, dur: 6 } }
    ],
    hielo: [
      { n: "Lanza de hielo",     kind: "proj",  mana: 7,  cd: 0.5, speed: 190, r: 4, dmg: 14, range: 175, fx: { slow: { m: 0.6, dur: 2 } } },
      { n: "Escarcha",           kind: "aoe_t", mana: 16, cd: 5,   r: 38, dmg: 10, range: 130, delay: 0.5, fx: { slow: { m: 0.5, dur: 3 } } },
      { n: "Prisión de hielo",   kind: "proj",  mana: 20, cd: 9,   speed: 150, r: 5, dmg: 8, range: 150, fx: { root: { dur: 1.6 } } },
      { n: "Barrera helada",     kind: "self",  mana: 22, cd: 14,  shield: { amt: 36, dur: 6 } }
    ],
    oscuridad: [
      { n: "Orbe oscuro",        kind: "proj",  mana: 8,  cd: 0.6, speed: 160, r: 4, dmg: 16, range: 165, steal: 0.3 },
      { n: "Maldición",          kind: "proj",  mana: 14, cd: 7,   speed: 150, r: 5, dmg: 6, range: 160, fx: { curse: { amp: 0.25, dur: 5 } } },
      { n: "Drenar almas",       kind: "aoe_s", mana: 24, cd: 8,   r: 46, dmg: 12, delay: 0.2, heal: 0.5 },
      { n: "Pacto sombrío",      kind: "self",  mana: 14, cd: 12,  haste: { m: 1.4, dur: 4 } }
    ],
    luz: [
      { n: "Rayo sagrado",       kind: "proj",  mana: 8,  cd: 0.6, speed: 260, r: 3, dmg: 15, range: 190 },
      { n: "Curación",           kind: "self",  mana: 20, cd: 6,   heal: 38 },
      { n: "Destello",           kind: "aoe_s", mana: 24, cd: 10,  r: 52, dmg: 8, delay: 0.2, fx: { stun: { dur: 0.9 } } },
      { n: "Escudo sagrado",     kind: "self",  mana: 22, cd: 14,  shield: { amt: 40, dur: 6 } }
    ],
    druida: [
      { n: "Espina",             kind: "proj",  mana: 6,  cd: 0.45, speed: 200, r: 3, dmg: 13, range: 175 },
      { n: "Raíces",             kind: "aoe_t", mana: 16, cd: 8,   r: 30, dmg: 6, range: 130, delay: 0.4, fx: { root: { dur: 2 } } },
      { n: "Regeneración",       kind: "self",  mana: 18, cd: 12,  hot: { hps: 8, dur: 6 } },
      { n: "Enjambre",           kind: "proj",  mana: 14, cd: 7,   speed: 130, r: 5, dmg: 4, range: 150, fx: { poison: { dps: 5, dur: 6 } } }
    ]
  };

  const MOBS = {
    slime:     { n: "Slime",     lvl: 1, hp: 34,  dmg: 5,  spd: 26, aggro: 60, reach: 12, atkcd: 1.1, xp: 10, gold: [1, 4],  drop: 0.30, color: "#5ad05a" },
    lobo:      { n: "Lobo",      lvl: 3, hp: 70,  dmg: 10, spd: 48, aggro: 80, reach: 13, atkcd: 0.9, xp: 26, gold: [3, 8],  drop: 0.36, color: "#8a8a94" },
    esqueleto: { n: "Esqueleto", lvl: 5, hp: 110, dmg: 15, spd: 36, aggro: 90, reach: 13, atkcd: 1.0, xp: 50, gold: [6, 14], drop: 0.45, color: "#e8e4d0" },
    // mazmorra: cada uno sufre mas daño de una escuela y resiste a otra (conviene ir con magos distintos)
    fuegoel:   { n: "Elemental de fuego",  lvl: 6, hp: 140, dmg: 17, spd: 34, aggro: 90, reach: 14, atkcd: 1.0, xp: 60, gold: [8, 16], drop: 0.5, color: "#ff7a2a", weak: { hielo: 1.7 }, resist: { fuego: 0.2 } },
    hieloel:   { n: "Elemental de hielo",  lvl: 6, hp: 140, dmg: 17, spd: 34, aggro: 90, reach: 14, atkcd: 1.0, xp: 60, gold: [8, 16], drop: 0.5, color: "#7fd8ff", weak: { fuego: 1.7 }, resist: { hielo: 0.2 } },
    sombra:    { n: "Sombra",              lvl: 7, hp: 130, dmg: 18, spd: 44, aggro: 95, reach: 13, atkcd: 0.9, xp: 66, gold: [8, 18], drop: 0.5, color: "#8a5ac8", weak: { luz: 1.7 }, resist: { oscuridad: 0.2 } },
    raiz:      { n: "Espíritu de raíz",    lvl: 7, hp: 160, dmg: 16, spd: 30, aggro: 85, reach: 14, atkcd: 1.1, xp: 66, gold: [8, 18], drop: 0.5, color: "#6a9a3a", weak: { fuego: 1.6 }, resist: { druida: 0.2 } },
    boss:      { n: "Archimago corrupto",  lvl: 10, hp: 1100, dmg: 0, spd: 26, aggro: 240, reach: 0, atkcd: 0, xp: 500, gold: [90, 140], drop: 1, color: "#c040ff", boss: true }
  };

  // tiles: 0 pasto, 1 arbol, 2 agua, 3 camino, 4 piso de la base, 5 cerca, 6 flores, 7 estatua
  const SOLID = { 0: false, 1: true, 2: true, 3: false, 4: false, 5: true, 6: false, 7: true, 8: false, 9: true, 10: false, 11: true };

  function mulberry32(a) { return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function hash2(x, y, s) { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 2147483647)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
  function vnoise(x, y, s) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function genMap(seed) {
    const t = new Uint8Array(MW * MH), base = { x: 4, y: 17, w: 14, h: 12 };
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      const f = vnoise(x / 6, y / 6, seed) * 0.65 + vnoise(x / 2.5, y / 2.5, seed + 3) * 0.35, wv = vnoise(x / 9 + 40, y / 9, seed + 7);
      let v = 0;
      if (wv > 0.72) v = 2; else if (f > 0.64) v = 1; else if (hash2(x, y, seed + 11) > 0.93) v = 6;
      if (x < 2 || y < 2 || x >= MW - 2 || y >= MH - 2) v = 1;
      t[y * MW + x] = v;
    }
    const pathY = new Array(MW).fill(23); let py = 23;                                  // camino principal hacia el este
    for (let x = base.x + base.w; x < MW - 2; x++) {
      py += hash2(x, 0, seed + 5) > 0.8 ? 1 : hash2(x, 1, seed + 5) > 0.8 ? -1 : 0; py = clamp(py, 6, MH - 7); pathY[x] = py;
      t[py * MW + x] = 3; t[(py - 1) * MW + x] = 3;
    }
    for (const bx of [30, 42, 52]) { const dir = bx % 2 ? 1 : -1; for (let k = 0; k < 15; k++) { const yy = clamp(pathY[bx] + dir * k, 3, MH - 4); t[yy * MW + bx] = 3; t[yy * MW + bx + 1] = 3; } }
    for (let y = base.y - 2; y < base.y + base.h + 2; y++) for (let x = base.x - 2; x < base.x + base.w + 2; x++) {
      const inside = x >= base.x && x < base.x + base.w && y >= base.y && y < base.y + base.h;
      t[y * MW + x] = inside ? 4 : 0;
    }
    for (let x = base.x; x < base.x + base.w; x++) { t[base.y * MW + x] = 5; t[(base.y + base.h - 1) * MW + x] = 5; }   // cerca de la base
    for (let y = base.y; y < base.y + base.h; y++) { t[y * MW + base.x] = 5; t[y * MW + base.x + base.w - 1] = 5; }
    for (let k = 5; k <= 7; k++) { t[(base.y + k) * MW + base.x + base.w - 1] = 4; t[base.y * MW + base.x + k + 1] = 4; t[(base.y + base.h - 1) * MW + base.x + k + 1] = 4; }   // portones
    t[(base.y + 6) * MW + base.x + 7] = 7;
    t[(base.y + 6) * MW + base.x + 3] = 10;                                            // portal de la mazmorra
    return { w: MW, h: MH, t, base, seed, kind: "over", portal: { x: (base.x + 3.5) * TS, y: (base.y + 6.5) * TS } };
  }
  const inBaseTile = (m, tx, ty) => !!m.base && tx >= m.base.x && tx < m.base.x + m.base.w && ty >= m.base.y && ty < m.base.y + m.base.h;


  // ---- arena (todos contra todos y clanes) ----
  function genArena(seed, kind) {
    const w = 48, h = 32, t = new Uint8Array(w * h), r = mulberry32(seed + 77);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) t[y * w + x] = (x < 2 || y < 2 || x >= w - 2 || y >= h - 2) ? 1 : hash2(x, y, seed + 11) > 0.95 ? 6 : 0;
    const put = (x, y, v) => { if (x < 3 || x >= w - 3 || y < 3 || y >= h - 3) return; t[y * w + x] = v; t[y * w + (w - 1 - x)] = v; };
    for (let i = 0; i < 16; i++) { const cx = 9 + Math.floor(r() * 13), cy = 4 + Math.floor(r() * (h - 9)), v = r() < 0.3 ? 2 : 1, n = 2 + Math.floor(r() * 4); for (let k = 0; k < n; k++) put(cx + Math.floor(r() * 3), cy + Math.floor(r() * 3), v); }
    for (let y = h / 2 - 2; y < h / 2 + 2; y++) for (let x = w / 2 - 3; x < w / 2 + 3; x++) t[y * w + x] = 4;
    const px = (tx, ty) => ({ x: (tx + 0.5) * TS, y: (ty + 0.5) * TS }), spawns = [[], []], dm = [];
    const clear = (x0, y0, x1, y1, v) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) t[y * w + x] = v; };
    if (kind === "team") {
      clear(3, 11, 8, 20, 4); clear(w - 9, 11, w - 4, 20, 4);
      for (let y = 12; y <= 19; y += 2) for (let x = 4; x <= 7; x += 3) { spawns[0].push(px(x, y)); spawns[1].push(px(w - 1 - x, y)); }
    } else {
      for (const [x, y] of [[6, 6], [w - 7, 6], [6, h - 7], [w - 7, h - 7], [w / 2, 5], [w / 2, h - 6], [5, h / 2], [w - 6, h / 2]]) { clear(x - 1, y - 1, x + 1, y + 1, 0); dm.push(px(x, y)); }
    }
    return { w, h, t, kind, seed, base: null, spawns, dmSpawns: dm };
  }

  // ---- mazmorra: cadena de salas con un jefe al final ----
  function genDungeon(seed) {
    const w = 72, h = 40, t = new Uint8Array(w * h).fill(9), r = mulberry32(seed * 13 + 5), rooms = [];
    const defs = [{ w: 7, h: 7, type: "start" }, { w: 11, h: 9, type: "c" }, { w: 11, h: 10, type: "c" }, { w: 12, h: 10, type: "c" }, { w: 13, h: 13, type: "boss" }];
    let x = 3;
    for (const d of defs) { const y = clamp(Math.floor(h / 2 - d.h / 2 + (r() - 0.5) * 8), 2, h - d.h - 2); rooms.push({ x, y, w: d.w, h: d.h, type: d.type }); x += d.w + 3; }
    const floor = (x0, y0, x1, y1) => { for (let yy = y0; yy <= y1; yy++) for (let xx = x0; xx <= x1; xx++) if (xx > 0 && yy > 0 && xx < w - 1 && yy < h - 1) t[yy * w + xx] = 8; };
    for (const rm of rooms) floor(rm.x, rm.y, rm.x + rm.w - 1, rm.y + rm.h - 1);
    for (let i = 0; i < rooms.length - 1; i++) {
      const a = rooms[i], b = rooms[i + 1], ay = a.y + Math.floor(a.h / 2), by = b.y + Math.floor(b.h / 2), ax = a.x + a.w - 1, bx = b.x, mid = Math.floor((ax + bx) / 2);
      floor(ax, ay - 1, mid, ay + 1); floor(mid - 1, Math.min(ay, by) - 1, mid + 1, Math.max(ay, by) + 1); floor(mid, by - 1, bx, by + 1);
    }
    for (const rm of rooms) if (rm.type !== "start") for (let i = 0; i < 4; i++) { const px2 = rm.x + 3 + Math.floor(r() * (rm.w - 6)), py2 = rm.y + 2 + Math.floor(r() * (rm.h - 4)); t[py2 * w + px2] = 11; }
    const s0 = rooms[0], cy = s0.y + Math.floor(s0.h / 2);
    t[cy * w + s0.x + 1] = 10;
    return { w, h, t, kind: "dun", seed, base: null, rooms, entrance: { x: (s0.x + 3.5) * TS, y: (cy + 0.5) * TS }, portal: { x: (s0.x + 1.5) * TS, y: (cy + 0.5) * TS } };
  }
  function dungeonSpawns(map, rnd) {
    const out = [], lists = [["fuegoel", "hieloel"], ["sombra", "raiz"], ["fuegoel", "hieloel", "sombra", "raiz"]];
    map.rooms.forEach((rm, i) => {
      if (rm.type === "c") {
        const n = 3 + i, list = lists[i - 1];
        for (let k = 0, g = 0; k < n && g < 200; g++) { const tx = rm.x + 3 + Math.floor(rnd() * (rm.w - 4)), ty = rm.y + 1 + Math.floor(rnd() * (rm.h - 2)); if (SOLID[map.t[ty * map.w + tx]]) continue; out.push({ type: list[k % list.length], x: (tx + 0.5) * TS, y: (ty + 0.5) * TS }); k++; }
      } else if (rm.type === "boss") out.push({ type: "boss", x: (rm.x + rm.w - 4) * TS, y: (rm.y + rm.h / 2) * TS });
    });
    return out;
  }
  function genMapFor(k, seed) { return k === "dun" ? genDungeon(seed) : k === "over" ? genMap(seed) : genArena(seed, k); }

  function mobSpawns(map, rnd, n) {
    const out = [], cx = map.base.x + map.base.w / 2, cy = map.base.y + map.base.h / 2;
    let guard = 0;
    while (out.length < n && guard++ < 4000) {
      const tx = 3 + Math.floor(rnd() * (MW - 6)), ty = 3 + Math.floor(rnd() * (MH - 6)), v = map.t[ty * MW + tx];
      if (SOLID[v] || tx > map.base.x - 4 && tx < map.base.x + map.base.w + 4 && ty > map.base.y - 4 && ty < map.base.y + map.base.h + 4) continue;
      const d = Math.hypot(tx - cx, ty - cy), r = rnd();
      const type = d < 22 ? "slime" : d < 38 ? (r < 0.6 ? "lobo" : "slime") : (r < 0.6 ? "esqueleto" : "lobo");
      out.push({ type, x: (tx + 0.5) * TS, y: (ty + 0.5) * TS });
    }
    return out;
  }

  // ---- objetos ----
  const SLOTS = ["head", "body", "weapon", "ring"];
  const SLOT_N = { head: "Sombrero", body: "Túnica", weapon: "Báculo", ring: "Anillo" };
  const BASES = { head: ["Sombrero", "Capucha", "Corona"], body: ["Túnica", "Manto", "Hábito"], weapon: ["Báculo", "Vara", "Cetro"], ring: ["Anillo", "Amuleto", "Sello"] };
  const STAT_N = { pow: "Poder", hp: "Vida", mp: "Maná", def: "Defensa", spd: "Velocidad" };
  const STAT_U = { pow: "%", hp: "", mp: "", def: "%", spd: "%" };
  const SUFFIX = { pow: "del Sabio", hp: "del Oso", mp: "del Erudito", def: "del Guardián", spd: "del Viento" };
  const PREF = { head: ["mp", "pow", "def"], body: ["hp", "def", "mp"], weapon: ["pow", "pow", "spd"], ring: ["spd", "pow", "mp", "hp"] };
  const RARITY = [{ n: "Común", c: "#d8d8d8", m: 1 }, { n: "Mágico", c: "#6ec8ff", m: 1.5 }, { n: "Raro", c: "#ffd24a", m: 2.1 }, { n: "Épico", c: "#d070ff", m: 3 }];
  const COLORS = ["#c0392b", "#2c58b8", "#3f9a4a", "#8a4ac8", "#d9a02a", "#2aa8a0", "#d8d8d8", "#3a3a44", "#c86a2a", "#e0609a"];
  const VAL = { pow: b => Math.round(b * 1.6), hp: b => Math.round(b * 5), mp: b => Math.round(b * 3.5), def: b => Math.round(b * 1.2), spd: b => Math.round(b * 0.9) };
  function rollItem(lvl, rnd, minRar) {
    const slot = SLOTS[Math.floor(rnd() * 4)], rr = rnd(), rar = Math.max(minRar || 0, rr < 0.70 ? 0 : rr < 0.92 ? 1 : rr < 0.99 ? 2 : 3);
    const budget = (1 + lvl * 0.7) * RARITY[rar].m, prefs = PREF[slot], stats = {};
    const main = prefs[Math.floor(rnd() * prefs.length)];
    stats[main] = Math.max(1, VAL[main](budget));
    if (rar >= 2) { let s2 = main, tries = 0; while (s2 === main && tries++ < 8) s2 = prefs[Math.floor(rnd() * prefs.length)]; if (s2 !== main) stats[s2] = Math.max(1, VAL[s2](budget * 0.6)); }
    return { slot, rar, lvl, stats, color: COLORS[Math.floor(rnd() * COLORS.length)], name: BASES[slot][Math.floor(rnd() * 3)] + " " + SUFFIX[main] };
  }
  const xpNeed = l => Math.round(30 * Math.pow(l, 1.6));

  return { TS, MW, MH, SCHOOLS, SPELLS, MOBS, SOLID, SLOTS, SLOT_N, STAT_N, STAT_U, RARITY, mulberry32, hash2, genMap, genArena, genDungeon, dungeonSpawns, genMapFor, inBaseTile, mobSpawns, rollItem, xpNeed, MAXLVL: 20 };
});
