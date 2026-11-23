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

  // Cada escuela tiene SIEMPRE 4 poderes. Cada poder tiene 4 rangos que mejoran de forma relacionada y se desbloquean por nivel.
  // kind: proj (proyectil) | aoe_t (area en el punto apuntado) | aoe_s (area alrededor del mago) | self (sobre uno mismo)
  //       heal (cura aliados / lluvia) | revive (resucita aliados caidos) | raise (levanta cadaveres como esbirros) | form (forma animal)
  const RANK_LVLS = [[1, 4, 8, 14], [1, 6, 10, 16], [1, 8, 12, 18], [1, 10, 15, 20]];   // nivel al que cada poder (0-3) pasa a rango 1..4
  const rankOf = (lvl, slot) => { const L = RANK_LVLS[slot || 0]; let r = 1; for (let i = 1; i < L.length; i++) if (lvl >= L[i]) r = i + 1; return r; };
  const SPELLS = {
    fuego: [
      { n: "Bola de fuego", kind: "proj", mana: 8, cd: 0.6, speed: 170, r: 4, range: 170, ranks: [
        { dmg: 18, fx: { burn: { dps: 3, dur: 1 } } }, { dmg: 21, fx: { burn: { dps: 3, dur: 2 } } }, { dmg: 25, fx: { burn: { dps: 4, dur: 3 } } }, { dmg: 30, fx: { burn: { dps: 5, dur: 4 } }, splash: 24 }],
        d: ["Quema al enemigo durante 1 segundo", "Quema durante 2 segundos", "Quema durante 3 segundos", "Explota en área y quema 4 segundos"] },
      { n: "Nova ígnea", kind: "aoe_s", mana: 18, cd: 4, delay: 0.15, ranks: [
        { r: 36, dmg: 16, fx: { burn: { dps: 3, dur: 1 } } }, { r: 44, dmg: 20, fx: { burn: { dps: 3, dur: 2 } } }, { r: 52, dmg: 25, fx: { burn: { dps: 4, dur: 3 } } }, { r: 62, dmg: 32, fx: { burn: { dps: 5, dur: 4 } } }],
        d: ["Explosión de fuego alrededor tuyo", "Explosión más grande que quema 2 s", "Gran explosión que quema 3 s", "Explosión enorme que quema 4 s"] },
      { n: "Meteoro", kind: "aoe_t", mana: 30, cd: 9, charge: 1.3, range: 150, delay: 0.9, ranks: [
        { r: 34, dmg: 42, meteors: 1, fx: { burn: { dps: 4, dur: 3 } } }, { r: 34, dmg: 46, meteors: 2, spread: 28, fx: { burn: { dps: 4, dur: 3 } } }, { r: 36, dmg: 50, meteors: 3, spread: 38, fx: { burn: { dps: 4, dur: 3 } } }, { r: 36, dmg: 56, meteors: 5, spread: 52, fx: { burn: { dps: 5, dur: 4 } } }],
        d: ["Un meteoro cae donde apuntás", "Dos meteoros", "Tres meteoros", "Lluvia de cinco meteoros"] },
      { n: "Armadura de brasas", kind: "self", mana: 20, cd: 14, ranks: [
        { shield: { amt: 32, dur: 6 } }, { shield: { amt: 46, dur: 7 } }, { shield: { amt: 62, dur: 8 }, aura: { dps: 4, r: 30 } }, { shield: { amt: 80, dur: 10 }, aura: { dps: 7, r: 36 } }],
        d: ["Escudo de brasas", "Escudo más fuerte y duradero", "Además quema a quien se acerque", "Escudo enorme y aura de fuego potente"] }
    ],
    hielo: [
      { n: "Lanza de hielo", kind: "proj", mana: 7, cd: 0.5, speed: 190, r: 4, range: 175, ranks: [
        { dmg: 14, shots: 1, fx: { slow: { m: 0.6, dur: 2 } } }, { dmg: 16, shots: 2, fx: { slow: { m: 0.5, dur: 2.5 } } }, { dmg: 18, shots: 3, fx: { slow: { m: 0.45, dur: 3 } } }, { dmg: 20, shots: 3, fx: { slow: { m: 0.4, dur: 3 }, root: { dur: 0.6 } } }],
        d: ["Una lanza que ralentiza", "Dos lanzas", "Tres lanzas en abanico", "Tres lanzas que además congelan"] },
      { n: "Escarcha", kind: "aoe_t", mana: 16, cd: 5, charge: 1, range: 130, delay: 0.5, ranks: [
        { r: 38, dmg: 10, fx: { slow: { m: 0.5, dur: 3 } } }, { r: 46, dmg: 14, fx: { slow: { m: 0.4, dur: 4 } } }, { r: 54, dmg: 18, fx: { slow: { m: 0.3, dur: 5 } } }, { r: 62, dmg: 24, fx: { slow: { m: 0.3, dur: 5 }, root: { dur: 1 } } }],
        d: ["Zona de hielo que ralentiza", "Zona más grande y lenta", "Ralentiza muchísimo durante 5 s", "Congela a todos los que pisan la zona"] },
      { n: "Prisión de hielo", kind: "proj", mana: 20, cd: 9, speed: 150, r: 5, range: 150, ranks: [
        { dmg: 8, fx: { root: { dur: 1.6 } } }, { dmg: 12, fx: { root: { dur: 2.2 } }, splash: 20 }, { dmg: 16, fx: { root: { dur: 3 } }, splash: 28 }, { dmg: 22, fx: { root: { dur: 4 } }, splash: 36 }],
        d: ["Inmoviliza 1,6 segundos", "Inmoviliza 2,2 s y alcanza a los cercanos", "Inmoviliza 3 s en un área mayor", "Inmoviliza 4 s en un área grande"] },
      { n: "Barrera helada", kind: "self", mana: 22, cd: 14, ranks: [
        { shield: { amt: 36, dur: 6 } }, { shield: { amt: 52, dur: 7 } }, { shield: { amt: 72, dur: 8 } }, { shield: { amt: 96, dur: 10 } }],
        d: ["Escudo de hielo", "Escudo más fuerte", "Escudo muy resistente", "Escudo enorme"] }
    ],
    oscuridad: [
      { n: "Orbe oscuro", kind: "proj", mana: 8, cd: 0.6, speed: 160, r: 4, range: 165, ranks: [
        { dmg: 16, steal: 0.3 }, { dmg: 20, steal: 0.4 }, { dmg: 25, steal: 0.5 }, { dmg: 31, steal: 0.6 }],
        d: ["Daña y te devuelve 30 % en vida", "Roba 40 % del daño", "Roba 50 % del daño", "Roba 60 % del daño"] },
      { n: "Maldición", kind: "proj", mana: 14, cd: 7, speed: 150, r: 5, range: 160, ranks: [
        { dmg: 6, fx: { curse: { amp: 0.25, dur: 5 } } }, { dmg: 8, fx: { curse: { amp: 0.3, dur: 6 } } }, { dmg: 10, fx: { curse: { amp: 0.35, dur: 8 } }, splash: 26 }, { dmg: 12, fx: { curse: { amp: 0.4, dur: 10 } }, splash: 40 }],
        d: ["El enemigo recibe 25 % más de daño", "30 % más de daño durante 6 s", "Maldice también a los cercanos", "40 % más de daño en un área grande"] },
      { n: "Levantar muertos", kind: "raise", mana: 24, cd: 6, range: 110, ranks: [
        { count: 1, cap: 2, power: 0.6 }, { count: 1, cap: 3, power: 0.75 }, { count: 2, cap: 4, power: 0.9 }, { count: 3, cap: 6, power: 1.1 }],
        d: ["Levanta 1 cadáver como esbirro (máx. 2)", "Esbirros más fuertes (máx. 3)", "Levanta 2 a la vez (máx. 4)", "Levanta 3 a la vez (máx. 6)"] },
      { n: "Drenar almas", kind: "aoe_s", mana: 24, cd: 8, charge: 1, delay: 0.2, ranks: [
        { r: 46, dmg: 12, heal: 0.5 }, { r: 54, dmg: 16, heal: 0.6 }, { r: 62, dmg: 20, heal: 0.7 }, { r: 72, dmg: 26, heal: 0.8 }],
        d: ["Daña alrededor y te cura 50 %", "Área mayor, cura 60 %", "Área grande, cura 70 %", "Área enorme, cura 80 %"] }
    ],
    luz: [
      { n: "Rayo sagrado", kind: "proj", mana: 8, cd: 0.6, speed: 260, r: 3, range: 190, ranks: [
        { dmg: 15 }, { dmg: 19 }, { dmg: 24 }, { dmg: 30 }],
        d: ["Rayo veloz de luz", "Rayo más potente", "Rayo muy potente", "Rayo devastador"] },
      { n: "Curación", kind: "heal", mana: 20, cd: 6, range: 120, ranks: [
        { amt: 38, targets: 1 }, { amt: 42, targets: 2 }, { mana: 26, cd: 9, rain: { r: 44, dur: 4, hps: 12 } }, { mana: 30, cd: 10, rain: { r: 58, dur: 6, hps: 18 } }],
        d: ["Cura a 1 aliado (o a vos)", "Cura a 2 aliados a la vez", "Lluvia de luz que cura por zona", "Gran lluvia que cura más y más lejos"] },
      { n: "Destello", kind: "aoe_s", mana: 24, cd: 10, delay: 0.2, ranks: [
        { r: 52, dmg: 8, fx: { stun: { dur: 0.9 } } }, { r: 60, dmg: 12, fx: { stun: { dur: 1.2 } } }, { r: 68, dmg: 16, fx: { stun: { dur: 1.6 } } }, { r: 76, dmg: 22, fx: { stun: { dur: 2 } } }],
        d: ["Aturde 0,9 segundos", "Aturde 1,2 s en un área mayor", "Aturde 1,6 s", "Aturde 2 s en un área enorme"] },
      { n: "Resurrección", kind: "revive", mana: 40, cd: 25, charge: 1.5, range: 110, ranks: [
        { count: 1, hp: 0.4, radius: 40 }, { count: 1, hp: 0.6, radius: 50 }, { count: 2, hp: 0.7, radius: 70 }, { count: 5, hp: 0.8, radius: 100 }],
        d: ["Revive a 1 aliado caído con 40 % de vida", "Lo revive con 60 % de vida", "Revive a 2 aliados caídos", "Revive a todo el grupo cercano (hasta 5)"] }
    ],
    druida: [
      { n: "Espina", kind: "proj", mana: 6, cd: 0.45, speed: 200, r: 3, range: 175, ranks: [
        { dmg: 13 }, { dmg: 17 }, { dmg: 22, fx: { poison: { dps: 3, dur: 2 } } }, { dmg: 27, fx: { poison: { dps: 5, dur: 4 } } }],
        d: ["Lanza una espina", "Espina más dañina", "Además envenena 2 s", "Veneno más fuerte durante 4 s"] },
      { n: "Raíces", kind: "aoe_t", mana: 16, cd: 8, range: 130, delay: 0.4, ranks: [
        { r: 30, dmg: 6, fx: { root: { dur: 2 } } }, { r: 38, dmg: 9, fx: { root: { dur: 2.6 } } }, { r: 46, dmg: 13, fx: { root: { dur: 3.2 } } }, { r: 56, dmg: 18, fx: { root: { dur: 4 } } }],
        d: ["Atrapa 2 segundos", "Atrapa 2,6 s en un área mayor", "Atrapa 3,2 s", "Atrapa 4 s en un área grande"] },
      { n: "Regeneración", kind: "self", mana: 18, cd: 12, ranks: [
        { hot: { hps: 8, dur: 6 } }, { hot: { hps: 10, dur: 7 } }, { hot: { hps: 14, dur: 8 } }, { hot: { hps: 20, dur: 10 } }],
        d: ["Recuperás vida con el tiempo", "Más vida por segundo", "Cura potente (también a aliados)", "Cura enorme durante 10 s"] },
      { n: "Forma animal", kind: "form", mana: 10, cd: 8, charge: 0.9, ranks: [{ form: 1 }, { form: 2 }, { form: 3 }, { form: 4 }],
        d: ["Te convertís en un gatito ágil", "Gato montés: más grande y fuerte", "Tigre: veloz y muy resistente", "Tigre alfa: la forma definitiva"] }
    ]
  };
  // formas animales del druida: velocidad, reduccion de dano y zarpazo
  const FORMS = [null,
    { n: "Gatito",      spd: 1.2,  red: 0.10, claw: { dmg: 10, r: 16 } },
    { n: "Gato montés", spd: 1.3,  red: 0.20, claw: { dmg: 16, r: 20 } },
    { n: "Tigre",       spd: 1.4,  red: 0.30, claw: { dmg: 24, r: 24 } },
    { n: "Tigre alfa",  spd: 1.5,  red: 0.40, claw: { dmg: 34, r: 28 } }];
  function spellFor(school, slot, lvl) {
    const t = SPELLS[school] && SPELLS[school][slot]; if (!t) return null; const r = rankOf(lvl, slot) - 1;
    return Object.assign({}, t, t.ranks[r], { rank: r + 1, desc: t.d[r], nl: RANK_LVLS[slot][r + 1] || 0, ranks: undefined, d: undefined });
  }
  const spellsFor = (school, lvl) => [0, 1, 2, 3].map(i => spellFor(school, i, lvl));

  const MOBS = {
    slime:     { n: "Slime",     lvl: 1, hp: 34,  dmg: 5,  spd: 26, aggro: 60, reach: 12, atkcd: 1.1, xp: 10, gold: [1, 4],  drop: 0.30, color: "#ff9ec0" },
    lobo:      { n: "Lobo",      lvl: 3, hp: 70,  dmg: 10, spd: 48, aggro: 80, reach: 13, atkcd: 0.9, xp: 26, gold: [3, 8],  drop: 0.36, color: "#8a8a94" },
    esqueleto: { n: "Esqueleto", lvl: 5, hp: 110, dmg: 15, spd: 36, aggro: 90, reach: 13, atkcd: 1.0, xp: 50, gold: [6, 14], drop: 0.45, color: "#e8e4d0" },
    // mazmorra: cada uno sufre mas daño de una escuela y resiste a otra (conviene ir con magos distintos)
    fuegoel:   { n: "Elemental de fuego",  lvl: 6, hp: 140, dmg: 17, spd: 34, aggro: 90, reach: 14, atkcd: 1.0, xp: 60, gold: [8, 16], drop: 0.5, color: "#ff7a2a", weak: { hielo: 1.7 }, resist: { fuego: 0.2 } },
    hieloel:   { n: "Elemental de hielo",  lvl: 6, hp: 140, dmg: 17, spd: 34, aggro: 90, reach: 14, atkcd: 1.0, xp: 60, gold: [8, 16], drop: 0.5, color: "#7fd8ff", weak: { fuego: 1.7 }, resist: { hielo: 0.2 } },
    sombra:    { n: "Sombra",              lvl: 7, hp: 130, dmg: 18, spd: 44, aggro: 95, reach: 13, atkcd: 0.9, xp: 66, gold: [8, 18], drop: 0.5, color: "#8a5ac8", weak: { luz: 1.7 }, resist: { oscuridad: 0.2 } },
    raiz:      { n: "Espíritu de raíz",    lvl: 7, hp: 160, dmg: 16, spd: 30, aggro: 85, reach: 14, atkcd: 1.1, xp: 66, gold: [8, 18], drop: 0.5, color: "#6a9a3a", weak: { fuego: 1.6 }, resist: { druida: 0.2 } },
    // Tierras Malditas (segunda zona): monstruos de nivel 8 a 15 para llegar al nivel maximo
    zombi:     { n: "Zombi",              lvl: 8,  hp: 240, dmg: 24, spd: 30, aggro: 90,  reach: 14, atkcd: 1.2, xp: 130, gold: [12, 24], drop: 0.5, luck: 0.08, color: "#8aa870", weak: { luz: 1.6, fuego: 1.25 }, resist: { oscuridad: 0.3 } },
    arana:     { n: "Araña gigante",      lvl: 9,  hp: 220, dmg: 27, spd: 58, aggro: 100, reach: 13, atkcd: 0.9, xp: 160, gold: [14, 28], drop: 0.5, luck: 0.08, color: "#3a2a44", weak: { fuego: 1.4 }, resist: { druida: 0.7 } },
    gargola:   { n: "Gárgola",            lvl: 11, hp: 380, dmg: 34, spd: 46, aggro: 100, reach: 15, atkcd: 1.0, xp: 240, gold: [20, 38], drop: 0.55, luck: 0.1, color: "#8a8a9a", weak: { druida: 1.4 }, resist: { fuego: 0.6 } },
    ogro:      { n: "Ogro",               lvl: 13, hp: 700, dmg: 46, spd: 34, aggro: 95,  reach: 19, atkcd: 1.5, xp: 380, gold: [30, 55], drop: 0.6, luck: 0.1, color: "#7a9a50" },
    caballero: { n: "Caballero maldito",  lvl: 15, hp: 900, dmg: 52, spd: 40, aggro: 110, reach: 16, atkcd: 1.1, xp: 520, gold: [40, 70], drop: 0.65, luck: 0.12, color: "#50505c", weak: { luz: 1.6 }, resist: { oscuridad: 0.3 } },
    esbirro:   { n: "Esbirro", lvl: 1, hp: 40, dmg: 8, spd: 40, aggro: 110, reach: 13, atkcd: 1.0, xp: 0, gold: [0, 0], drop: 0, color: "#9a6ae0" },
    boss:      { n: "Archimago corrupto",  lvl: 10, hp: 1100, dmg: 0, spd: 26, aggro: 240, reach: 0, atkcd: 0, xp: 500, gold: [90, 140], drop: 1, color: "#c040ff", boss: true }
  };

  // tiles: 0 pasto, 1 arbol, 2 agua, 3 camino, 4 piso de la base, 5 cerca, 6 flores, 7 estatua
  const SOLID = { 0: false, 1: true, 2: true, 3: false, 4: false, 5: true, 6: false, 7: true, 8: false, 9: true, 10: false, 11: true, 12: false, 13: true, 14: true, 15: true };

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
    const gx = MW - 4, gy = pathY[gx]; t[gy * MW + gx] = 10;                           // puerta hacia las Tierras Malditas (extremo este del camino)
    return { w: MW, h: MH, t, base, seed, kind: "over", portal: { x: (base.x + 3.5) * TS, y: (base.y + 6.5) * TS }, portal2: { x: (gx + 0.5) * TS, y: (gy + 0.5) * TS } };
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
  // ---------- Tierras Malditas: zona abierta de monstruos dificiles (tierra de ceniza, arboles muertos, lava) ----------
  function genWild(seed) {
    const w = 84, h = 56, t = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const f = vnoise(x / 5, y / 5, seed + 21) * 0.65 + vnoise(x / 2.2, y / 2.2, seed + 23) * 0.35, lv = vnoise(x / 8 + 70, y / 8, seed + 27);
      let v = 12; if (lv > 0.7) v = 14; else if (f > 0.66) v = 13; else if (hash2(x, y, seed + 29) > 0.955) v = 15;
      if (x < 2 || y < 2 || x >= w - 2 || y >= h - 2) v = 15; t[y * w + x] = v;
    }
    const y0 = Math.floor(h / 2), carve = (x0, y0b, x1, y1) => { for (let y = y0b; y <= y1; y++) for (let x = x0; x <= x1; x++) if (x > 1 && y > 1 && x < w - 2 && y < h - 2) t[y * w + x] = 12; };
    carve(3, y0 - 4, 10, y0 + 4);
    const pathY = new Array(w).fill(y0); let py = y0;
    for (let x = 10; x < w - 3; x++) { py += hash2(x, 0, seed + 31) > 0.78 ? 1 : hash2(x, 1, seed + 31) > 0.78 ? -1 : 0; py = clamp(py, 7, h - 8); pathY[x] = py; carve(x, py - 1, x, py + 1); }
    for (const bx of [24, 40, 56, 70]) { const dir = bx % 16 === 8 ? 1 : -1; for (let k = 0; k < 18; k++) { const yy = clamp(pathY[bx] + dir * k, 4, h - 5); carve(bx, yy, bx + 1, yy); } }
    for (const [cx, cy] of [[30, 14], [48, 40], [62, 16], [74, 38]]) carve(cx - 4, cy - 3, cx + 4, cy + 3);          // claros de combate
    t[y0 * w + 4] = 10;
    return { w, h, t, kind: "wild", seed, base: null, portal: { x: 4.5 * TS, y: (y0 + 0.5) * TS }, entrance: { x: 8 * TS, y: (y0 + 0.5) * TS } };
  }
  function wildSpawns(map, rnd, n) {
    const out = []; let guard = 0;
    while (out.length < n && guard++ < 6000) {
      const tx = 12 + Math.floor(rnd() * (map.w - 16)), ty = 3 + Math.floor(rnd() * (map.h - 6));
      if (SOLID[map.t[ty * map.w + tx]] || map.t[ty * map.w + tx] === 10) continue;
      const r = rnd(), type = tx < 28 ? (r < 0.6 ? "zombi" : "arana") : tx < 46 ? (r < 0.35 ? "zombi" : r < 0.7 ? "arana" : "gargola") : tx < 64 ? (r < 0.4 ? "gargola" : r < 0.75 ? "ogro" : "zombi") : (r < 0.45 ? "caballero" : r < 0.8 ? "ogro" : "gargola");
      out.push({ type, x: (tx + 0.5) * TS, y: (ty + 0.5) * TS });
    }
    return out;
  }
  function genMapFor(k, seed) { return k === "dun" ? genDungeon(seed) : k === "over" ? genMap(seed) : k === "wild" ? genWild(seed) : genArena(seed, k); }

  function mobSpawns(map, rnd, n) {
    const out = [], cx = map.base.x + map.base.w / 2, cy = map.base.y + map.base.h / 2;
    let guard = 0;
    while (out.length < n && guard++ < 4000) {
      const tx = 3 + Math.floor(rnd() * (MW - 6)), ty = 3 + Math.floor(rnd() * (MH - 6)), v = map.t[ty * MW + tx];
      if (SOLID[v] || tx > MW - 10 || tx > map.base.x - 4 && tx < map.base.x + map.base.w + 4 && ty > map.base.y - 4 && ty < map.base.y + map.base.h + 4) continue;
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
  const RARITY = [{ n: "Común", c: "#d8d8d8", m: 1 }, { n: "Raro", c: "#6ec8ff", m: 1.9 }, { n: "Épico", c: "#d070ff", m: 3 }];
  // el color de cada objeto sale de la paleta de la escuela de quien lo lleva: de lejos se sabe que tipo de mago es
  const PALETTE = {
    fuego:     ["#b8321f", "#d9481c", "#ff6a1a", "#ff8a2a", "#ffb030", "#e8a020", "#8a1a10", "#ff4a30", "#c86a10", "#ffd24a"],
    hielo:     ["#3a78c8", "#5ab0e8", "#8fd8ff", "#2a5aa8", "#bfeaff", "#e8f6ff", "#4a98d8", "#7fc8f0", "#244f96", "#a0d8f8"],
    oscuridad: ["#3a2058", "#5a2c88", "#7a40b0", "#221036", "#9a5ad0", "#4a2a78", "#b36bff", "#2a1848", "#6a3aa8", "#1a0c2a"],
    luz:       ["#e8e0c8", "#fff6d8", "#ffe27a", "#f0d070", "#ffffff", "#c9a43c", "#fff0a0", "#e8c25a", "#fffbe0", "#d8c890"],
    druida:    ["#3f7a32", "#4aa040", "#74d44e", "#2a5a22", "#6a8a3a", "#8a6a3a", "#5a8a30", "#a0d060", "#4a3418", "#2f8a30"]
  };
  const itemColor = (it, school) => {
    const pal = PALETTE[school]; if (!it) return null; if (!pal) return it.color;
    let ci = it.ci; if (ci === undefined) { ci = COLORS.indexOf(it.color); if (ci < 0) ci = 0; }
    return pal[((ci % pal.length) + pal.length) % pal.length];
  };
  const migrateItem = it => { if (it && it.v !== 2) { it.rar = [0, 0, 1, 2][it.rar | 0] | 0; it.v = 2; } return it; };      // objetos guardados con las 4 rarezas viejas
  const COLORS = ["#c0392b", "#2c58b8", "#3f9a4a", "#8a4ac8", "#d9a02a", "#2aa8a0", "#d8d8d8", "#3a3a44", "#c86a2a", "#e0609a"];
  const VAL = { pow: b => Math.round(b * 1.6), hp: b => Math.round(b * 5), mp: b => Math.round(b * 3.5), def: b => Math.round(b * 1.2), spd: b => Math.round(b * 0.9) };
  function rollItem(lvl, rnd, minRar, luck) {
    const slot = SLOTS[Math.floor(rnd() * 4)], rr = Math.min(0.999, rnd() + (luck || 0)), rar = Math.max(minRar || 0, rr < 0.74 ? 0 : rr < 0.95 ? 1 : 2);
    const budget = (1 + lvl * 0.7) * RARITY[rar].m, prefs = PREF[slot], stats = {};
    const main = prefs[Math.floor(rnd() * prefs.length)];
    stats[main] = Math.max(1, VAL[main](budget));
    for (let k = 1; k <= rar; k++) { let s2 = main, tries = 0; while (stats[s2] && tries++ < 12) s2 = prefs[Math.floor(rnd() * prefs.length)]; if (!stats[s2]) stats[s2] = Math.max(1, VAL[s2](budget * (k === 1 ? 0.6 : 0.4))); }   // raro: 2 atributos, epico: hasta 3
    const ci = Math.floor(rnd() * COLORS.length);
    return { slot, rar, v: 2, lvl, stats, ci, color: COLORS[ci], name: BASES[slot][Math.floor(rnd() * 3)] + " " + SUFFIX[main] };
  }
  const xpNeed = l => Math.round(30 * Math.pow(l, 1.6));

  return { TS, MW, MH, SCHOOLS, SPELLS, FORMS, RANK_LVLS, rankOf, spellFor, spellsFor, MOBS, SOLID, SLOTS, SLOT_N, STAT_N, STAT_U, RARITY, migrateItem, itemColor, PALETTE, mulberry32, hash2, genMap, genArena, genDungeon, dungeonSpawns, genMapFor, genWild, wildSpawns, inBaseTile, mobSpawns, rollItem, xpNeed, MAXLVL: 20 };
});
