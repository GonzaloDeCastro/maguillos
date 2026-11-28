// Datos del juego (escuelas, hechizos, monstruos, mapa, objetos).
// Funciona igual en el navegador y en Node (el servidor futuro usara este mismo archivo).
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(); else root.ArcData = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const TS = 16, MW = 96, MH = 72;
  // zonas abiertas a las que se llega por una puerta del mundo principal (el numero es la zona z)
  // tiles = [piso, obstaculo, liquido]; mobs = de la entrada (oeste) hacia el fondo (este)
  const ZONES = {
    2: { k: "wild",    name: "Tierras Malditas",     lv: "8-15",  mobs: ["zombi", "arana", "gargola", "ogro", "caballero"] },
    3: { k: "snow",    name: "Cumbres Heladas",      lv: "5-10",  mobs: ["lobo_nieve", "hieloel", "yeti"], tiles: [16, 17, 18], water: 0.76, trees: 0.72, seed: 101,
         lists: [["lobo_nieve"], ["lobo_nieve", "hieloel"], ["hieloel", "lobo_nieve", "yeti"], ["yeti", "hieloel"]] },
    4: { k: "swamp",   name: "Pantano Sombrío",      lv: "7-12",  mobs: ["slime_toxico", "raiz", "zombi", "arana_pantano"], tiles: [19, 20, 21], water: 0.72, trees: 0.72, seed: 211,
         lists: [["slime_toxico"], ["slime_toxico", "raiz"], ["raiz", "zombi", "arana_pantano"], ["arana_pantano", "zombi"]] },
    5: { k: "desert",  name: "Desierto de las Dunas", lv: "9-13",  mobs: ["escorpion", "arana_arena", "momia"], tiles: [22, 23, 24], water: 0.8, trees: 0.75, seed: 307,
         lists: [["escorpion"], ["escorpion", "arana_arena"], ["arana_arena", "momia"], ["momia", "escorpion"]] },
    6: { k: "cave",    name: "Cavernas de Cristal",  lv: "11-15", mobs: ["murcielago", "gargola", "golem"], tiles: [25, 26, 27], water: 0.76, trees: 0.69, seed: 401,
         lists: [["murcielago"], ["murcielago", "gargola"], ["gargola", "golem", "murcielago"], ["golem", "murcielago"]] },
    7: { k: "grave",   name: "Bosque de las Ánimas", lv: "13-16", mobs: ["fantasma", "lobo_sombrio", "liche"], tiles: [28, 29, 30], water: 0.77, trees: 0.7, seed: 503,
         lists: [["fantasma"], ["fantasma", "lobo_sombrio"], ["lobo_sombrio", "liche"], ["liche", "fantasma"]] },
    8: { k: "volcano", name: "Volcán Ardiente",      lv: "15-18", mobs: ["slime_lava", "golem_magma", "dragon"], tiles: [31, 32, 33], water: 0.73, trees: 0.73, seed: 601,
         lists: [["slime_lava"], ["slime_lava", "golem_magma"], ["golem_magma", "dragon"], ["dragon", "golem_magma"]] },
    9: { k: "abyss",   name: "El Abismo",            lv: "17-30", mobs: ["ojo", "caballero_abismal", "dragon_vacio"], tiles: [34, 35, 36], water: 0.75, trees: 0.73, seed: 701,
         lists: [["ojo"], ["ojo", "caballero_abismal"], ["caballero_abismal", "dragon_vacio"], ["dragon_vacio", "ojo"]] }
  };
  const zoneByKind = k => Object.values(ZONES).find(z => z.k === k && z.tiles);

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
      { n: "Llamarada", kind: "proj", mana: 8, cd: 0.6, speed: 170, r: 4, range: 170, ranks: [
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
      { n: "Hoz de sombras", kind: "proj", mana: 8, cd: 0.6, speed: 160, r: 4, range: 165, ranks: [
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
      { n: "Látigo de espinas", kind: "proj", mana: 6, cd: 0.45, speed: 200, r: 3, range: 175, ranks: [
        { dmg: 13 }, { dmg: 17 }, { dmg: 22, fx: { poison: { dps: 3, dur: 2 } } }, { dmg: 27, fx: { poison: { dps: 5, dur: 4 } } }],
        d: ["Azota a distancia con un látigo de espinas", "Látigo más dañino", "Además envenena 2 s", "Veneno más fuerte durante 4 s"] },
      { n: "Raíces", kind: "aoe_t", mana: 16, cd: 8, range: 130, delay: 0.4, ranks: [
        { r: 30, dmg: 6, fx: { root: { dur: 2 } } }, { r: 38, dmg: 9, fx: { root: { dur: 2.6 } } }, { r: 46, dmg: 13, fx: { root: { dur: 3.2 } } }, { r: 56, dmg: 18, fx: { root: { dur: 4 } } }],
        d: ["Atrapa 2 segundos", "Atrapa 2,6 s en un área mayor", "Atrapa 3,2 s", "Atrapa 4 s en un área grande"] },
      { n: "Regeneración", kind: "self", mana: 18, cd: 12, ranks: [
        { hot: { hps: 8, dur: 6 } }, { hot: { hps: 10, dur: 7 } }, { hot: { hps: 14, dur: 8 } }, { hot: { hps: 20, dur: 10 } }],
        d: ["Recuperás vida con el tiempo", "Más vida por segundo", "Cura potente (también a aliados)", "Cura enorme durante 10 s"] },
      { n: "Forma animal", kind: "form", mana: 10, cd: 8, charge: 0.9, ranks: [{ form: 1 }, { form: 2 }, { form: 3 }, { form: 4 }],
        d: ["Te convertís en un gatito ágil", "Oso: grande y fuerte", "Tigre: veloz y muy resistente", "Tigre alfa: la forma definitiva"] }
    ]
  };
  // formas animales del druida: velocidad, reduccion de dano y zarpazo
  const FORMS = [null,
    { n: "Gatito",      spd: 1.2,  red: 0.10, claw: { dmg: 10, r: 16 } },
    { n: "Oso",         spd: 1.3,  red: 0.20, claw: { dmg: 16, r: 20 } },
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
    // Cumbres Heladas y Pantano Sombrio: "base" reutiliza el dibujo de otro monstruo con un tinte
    lobo_nieve:    { n: "Lobo de las nieves", base: "lobo",  tint: ["#7a9ccc", 0.5], lvl: 6,  hp: 130, dmg: 14, spd: 48, aggro: 85,  reach: 13, atkcd: 0.9, xp: 70,  gold: [8, 16],  drop: 0.45, color: "#d8f0ff", weak: { fuego: 1.4 }, resist: { hielo: 0.4 } },
    yeti:          { n: "Yeti",               base: "ogro",  tint: ["#a8c4ec", 0.6], lvl: 10, hp: 420, dmg: 30, spd: 30, aggro: 90,  reach: 19, atkcd: 1.5, xp: 220, gold: [18, 34], drop: 0.55, color: "#eef8ff", weak: { fuego: 1.5 }, resist: { hielo: 0.3 } },
    slime_toxico:  { n: "Slime tóxico",       base: "slime", tint: ["#5ab81a", 0.7],  lvl: 7,  hp: 150, dmg: 17, spd: 28, aggro: 70,  reach: 12, atkcd: 1.1, xp: 80,  gold: [8, 18],  drop: 0.45, color: "#7ac83a", weak: { fuego: 1.3 }, resist: { druida: 0.5 } },
    arana_pantano: { n: "Araña del pantano",  base: "arana", tint: ["#3aa040", 0.45], lvl: 9,  hp: 220, dmg: 24, spd: 50, aggro: 90,  reach: 13, atkcd: 0.9, xp: 150, gold: [14, 26], drop: 0.5,  color: "#3a7a44", weak: { fuego: 1.4 }, resist: { druida: 0.6 } },
    // Desierto, Cavernas, Bosque de las Animas, Volcan y Abismo (hasta el nivel 20)
    escorpion:     { n: "Escorpión",          lvl: 9,  hp: 260,  dmg: 26, spd: 44, aggro: 90,  reach: 15, atkcd: 1.0, xp: 165,  gold: [15, 28], drop: 0.5,  luck: 0.08, color: "#c8782a", weak: { hielo: 1.5 }, resist: { fuego: 0.6 } },
    arana_arena:   { n: "Araña de las dunas", base: "arana", tint: ["#b86a10", 0.45], lvl: 10, hp: 300, dmg: 29, spd: 56, aggro: 95, reach: 13, atkcd: 0.9, xp: 190, gold: [16, 30], drop: 0.5, luck: 0.08, color: "#c8a050", weak: { hielo: 1.4 } },
    momia:         { n: "Momia",              lvl: 11, hp: 430,  dmg: 32, spd: 28, aggro: 90,  reach: 14, atkcd: 1.2, xp: 250,  gold: [20, 38], drop: 0.55, luck: 0.1,  color: "#d8ccA0", weak: { fuego: 1.6 }, resist: { oscuridad: 0.4 } },
    murcielago:    { n: "Murciélago cavernario", lvl: 11, hp: 260, dmg: 30, spd: 62, aggro: 105, reach: 13, atkcd: 0.8, xp: 230, gold: [16, 32], drop: 0.45, luck: 0.08, color: "#6a4a8a", weak: { luz: 1.5 }, resist: { oscuridad: 0.5 } },
    golem:         { n: "Gólem de cristal",   lvl: 14, hp: 850,  dmg: 46, spd: 28, aggro: 90,  reach: 19, atkcd: 1.5, xp: 430,  gold: [32, 58], drop: 0.6,  luck: 0.12, color: "#7a8ab8", weak: { druida: 1.5 }, resist: { hielo: 0.4 } },
    fantasma:      { n: "Ánima en pena",      lvl: 13, hp: 520,  dmg: 42, spd: 46, aggro: 105, reach: 14, atkcd: 1.0, xp: 380,  gold: [28, 50], drop: 0.55, luck: 0.12, color: "#bfe8e0", weak: { luz: 1.7 }, resist: { oscuridad: 0.3 } },
    lobo_sombrio:  { n: "Lobo sombrío",       base: "lobo", tint: ["#2a1848", 0.65], lvl: 13, hp: 560, dmg: 44, spd: 54, aggro: 100, reach: 13, atkcd: 0.9, xp: 390, gold: [28, 52], drop: 0.55, luck: 0.12, color: "#4a3a6a", weak: { luz: 1.5 } },
    liche:         { n: "Liche",              base: "esqueleto", tint: ["#7a3ad0", 0.5], lvl: 15, hp: 720, dmg: 50, spd: 36, aggro: 110, reach: 14, atkcd: 1.0, xp: 500, gold: [38, 68], drop: 0.65, luck: 0.14, color: "#9a6ae0", weak: { luz: 1.6 }, resist: { oscuridad: 0.3 } },
    slime_lava:    { n: "Slime de lava",      base: "slime", tint: ["#ff5a10", 0.75], lvl: 15, hp: 750, dmg: 48, spd: 30, aggro: 85, reach: 13, atkcd: 1.1, xp: 500, gold: [36, 64], drop: 0.55, luck: 0.12, color: "#ff6a1a", weak: { hielo: 1.7 }, resist: { fuego: 0.2 } },
    golem_magma:   { n: "Gólem de magma",     base: "golem", tint: ["#e02800", 0.38], lvl: 17, hp: 1200, dmg: 60, spd: 28, aggro: 95, reach: 19, atkcd: 1.5, xp: 720, gold: [48, 85], drop: 0.65, luck: 0.14, color: "#b8401a", weak: { hielo: 1.6 }, resist: { fuego: 0.2 } },
    dragon:        { n: "Dragón joven",       lvl: 18, hp: 1300, dmg: 64, spd: 42, aggro: 110, reach: 19, atkcd: 1.2, xp: 820,  gold: [55, 95], drop: 0.7,  luck: 0.16, color: "#d8381a", weak: { hielo: 1.5 }, resist: { fuego: 0.4 } },
    ojo:           { n: "Ojo del vacío",      lvl: 17, hp: 900,  dmg: 62, spd: 44, aggro: 115, reach: 15, atkcd: 1.0, xp: 700,  gold: [48, 82], drop: 0.65, luck: 0.14, color: "#8a3ac8", weak: { luz: 1.5 }, resist: { oscuridad: 0.4 } },
    caballero_abismal: { n: "Caballero del abismo", base: "caballero", tint: ["#6a1ac0", 0.5], lvl: 19, hp: 1600, dmg: 72, spd: 40, aggro: 110, reach: 16, atkcd: 1.1, xp: 950, gold: [65, 110], drop: 0.7, luck: 0.18, color: "#5a2a9a", weak: { luz: 1.6 }, resist: { oscuridad: 0.3 } },
    dragon_vacio:  { n: "Dragón del vacío",   base: "dragon", tint: ["#3a10a0", 0.62], lvl: 20, hp: 1900, dmg: 80, spd: 44, aggro: 115, reach: 19, atkcd: 1.2, xp: 1150, gold: [80, 140], drop: 0.75, luck: 0.2, color: "#5a20b8", weak: { luz: 1.5 }, resist: { oscuridad: 0.4 } },
    esbirro:   { n: "Esbirro", lvl: 1, hp: 40, dmg: 8, spd: 40, aggro: 110, reach: 13, atkcd: 1.0, xp: 0, gold: [0, 0], drop: 0, color: "#9a6ae0" },
    boss:      { n: "Archimago corrupto",  lvl: 10, hp: 1100, dmg: 0, spd: 26, aggro: 240, reach: 0, atkcd: 0, xp: 500, gold: [90, 140], drop: 1, color: "#c040ff", boss: true }
  };

  // tiles: 0 pasto, 1 arbol, 2 agua, 3 camino, 4 piso de la base, 5 cerca, 6 flores, 7 estatua
  const SOLID = { 0: false, 1: true, 2: true, 3: false, 4: false, 5: true, 6: false, 7: true, 8: false, 9: true, 10: false, 11: true, 12: false, 13: true, 14: true, 15: true, 16: false, 17: true, 18: true, 19: false, 20: true, 21: true,
    22: false, 23: true, 24: true, 25: false, 26: true, 27: true, 28: false, 29: true, 30: true, 31: false, 32: true, 33: true, 34: false, 35: true, 36: true };

  function mulberry32(a) { return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function hash2(x, y, s) { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 2147483647)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
  function vnoise(x, y, s) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function genMap(seed) {
    const t = new Uint8Array(MW * MH), base = { x: 4, y: 29, w: 14, h: 12 };
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      const f = vnoise(x / 6, y / 6, seed) * 0.65 + vnoise(x / 2.5, y / 2.5, seed + 3) * 0.35, wv = vnoise(x / 9 + 40, y / 9, seed + 7);
      let v = 0;
      if (wv > 0.77) v = 2; else if (f > 0.71) v = 1; else if (hash2(x, y, seed + 11) > 0.93) v = 6;
      if (x < 2 || y < 2 || x >= MW - 2 || y >= MH - 2) v = 1;
      t[y * MW + x] = v;
    }
    const pathY = new Array(MW).fill(35); let py = 35;                                  // camino principal hacia el este
    for (let x = base.x + base.w; x < MW - 2; x++) {
      py += hash2(x, 0, seed + 5) > 0.8 ? 1 : hash2(x, 1, seed + 5) > 0.8 ? -1 : 0; py = clamp(py, 6, MH - 7); pathY[x] = py;
      for (let k = -3; k <= 2; k++) t[(py + k) * MW + x] = k === 0 || k === -1 ? 3 : 0;       // camino con banquinas despejadas
    }
    for (const bx of [31, 63, 81]) { const dir = bx === 63 ? 1 : -1; for (let k = 0; k < 22; k++) { const yy = clamp(pathY[bx] + dir * k, 3, MH - 4); t[yy * MW + bx] = 3; t[yy * MW + bx + 1] = 3; } }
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
    // puertas al norte (Cumbres Heladas) y al sur (Pantano Sombrio), cada una al final de un camino
    const gates = [{ z: 3, x: 47, y: 4, dir: -1 }, { z: 4, x: 47, y: MH - 5, dir: 1 }].map(q => {
      for (let y = pathY[q.x]; y !== q.y + q.dir; y += q.dir) for (let k = -1; k <= 2; k++) t[y * MW + q.x + k] = k === 0 || k === 1 ? 3 : 0;
      for (let y = q.y - 1; y <= q.y + 1; y++) for (let x = q.x - 2; x <= q.x + 3; x++) if (t[y * MW + x] !== 3) t[y * MW + x] = 0;
      t[q.y * MW + q.x] = 10;
      return { z: q.z, x: (q.x + 0.5) * TS, y: (q.y + 0.5) * TS };
    });
    const vendor = { x: (base.x + 9.5) * TS, y: (base.y + 3.6) * TS };      // el mercader de Bless
    return { w: MW, h: MH, t, base, seed, kind: "over", vendor, gates, portal: { x: (base.x + 3.5) * TS, y: (base.y + 6.5) * TS }, portal2: { x: (gx + 0.5) * TS, y: (gy + 0.5) * TS } };
  }
  const inBaseTile = (m, tx, ty) => !!m.base && tx >= m.base.x && tx < m.base.x + m.base.w && ty >= m.base.y && ty < m.base.y + m.base.h;


  // ---- arena (todos contra todos y clanes) ----
  function genArena(seed, kind) {
    const w = 64, h = 44, t = new Uint8Array(w * h), r = mulberry32(seed + 77);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) t[y * w + x] = (x < 2 || y < 2 || x >= w - 2 || y >= h - 2) ? 1 : hash2(x, y, seed + 11) > 0.95 ? 6 : 0;
    const put = (x, y, v) => { if (x < 3 || x >= w - 3 || y < 3 || y >= h - 3) return; t[y * w + x] = v; t[y * w + (w - 1 - x)] = v; };
    for (let i = 0; i < 16; i++) { const cx = 10 + Math.floor(r() * 19), cy = 4 + Math.floor(r() * (h - 9)), v = r() < 0.3 ? 2 : 1, n = 2 + Math.floor(r() * 4); for (let k = 0; k < n; k++) put(cx + Math.floor(r() * 3), cy + Math.floor(r() * 3), v); }
    for (let y = h / 2 - 2; y < h / 2 + 2; y++) for (let x = w / 2 - 3; x < w / 2 + 3; x++) t[y * w + x] = 4;
    const px = (tx, ty) => ({ x: (tx + 0.5) * TS, y: (ty + 0.5) * TS }), spawns = [[], []], dm = [];
    const clear = (x0, y0, x1, y1, v) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) t[y * w + x] = v; };
    if (kind === "team") {
      clear(3, h / 2 - 5, 8, h / 2 + 4, 4); clear(w - 9, h / 2 - 5, w - 4, h / 2 + 4, 4);
      for (let y = h / 2 - 4; y <= h / 2 + 3; y += 2) for (let x = 4; x <= 7; x += 3) { spawns[0].push(px(x, y)); spawns[1].push(px(w - 1 - x, y)); }
    } else {
      for (const [x, y] of [[6, 6], [w - 7, 6], [6, h - 7], [w - 7, h - 7], [w / 2, 5], [w / 2, h - 6], [5, h / 2], [w - 6, h / 2]]) { clear(x - 1, y - 1, x + 1, y + 1, 0); dm.push(px(x, y)); }
    }
    return { w, h, t, kind, seed, base: null, spawns, dmSpawns: dm };
  }

  // ---- mazmorra: cadena de salas con un jefe al final ----
  function genDungeon(seed) {
    const w = 100, h = 52, t = new Uint8Array(w * h).fill(9), r = mulberry32(seed * 13 + 5), rooms = [];
    const defs = [{ w: 10, h: 10, type: "start" }, { w: 16, h: 14, type: "c" }, { w: 16, h: 15, type: "c" }, { w: 18, h: 15, type: "c" }, { w: 20, h: 20, type: "boss" }];
    let x = 3;
    for (const d of defs) { const y = clamp(Math.floor(h / 2 - d.h / 2 + (r() - 0.5) * 8), 2, h - d.h - 2); rooms.push({ x, y, w: d.w, h: d.h, type: d.type }); x += d.w + 3; }
    const floor = (x0, y0, x1, y1) => { for (let yy = y0; yy <= y1; yy++) for (let xx = x0; xx <= x1; xx++) if (xx > 0 && yy > 0 && xx < w - 1 && yy < h - 1) t[yy * w + xx] = 8; };
    for (const rm of rooms) floor(rm.x, rm.y, rm.x + rm.w - 1, rm.y + rm.h - 1);
    for (let i = 0; i < rooms.length - 1; i++) {
      const a = rooms[i], b = rooms[i + 1], ay = a.y + Math.floor(a.h / 2), by = b.y + Math.floor(b.h / 2), ax = a.x + a.w - 1, bx = b.x, mid = Math.floor((ax + bx) / 2);
      floor(ax, ay - 2, mid, ay + 2); floor(mid - 2, Math.min(ay, by) - 2, mid + 2, Math.max(ay, by) + 2); floor(mid, by - 2, bx, by + 2);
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
    const w = 120, h = 80, t = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const f = vnoise(x / 5, y / 5, seed + 21) * 0.65 + vnoise(x / 2.2, y / 2.2, seed + 23) * 0.35, lv = vnoise(x / 8 + 70, y / 8, seed + 27);
      let v = 12; if (lv > 0.75) v = 14; else if (f > 0.72) v = 13; else if (hash2(x, y, seed + 29) > 0.975) v = 15;
      if (x < 2 || y < 2 || x >= w - 2 || y >= h - 2) v = 15; t[y * w + x] = v;
    }
    const y0 = Math.floor(h / 2), carve = (x0, y0b, x1, y1) => { for (let y = y0b; y <= y1; y++) for (let x = x0; x <= x1; x++) if (x > 1 && y > 1 && x < w - 2 && y < h - 2) t[y * w + x] = 12; };
    carve(3, y0 - 4, 10, y0 + 4);
    const pathY = new Array(w).fill(y0); let py = y0;
    for (let x = 10; x < w - 3; x++) { py += hash2(x, 0, seed + 31) > 0.78 ? 1 : hash2(x, 1, seed + 31) > 0.78 ? -1 : 0; py = clamp(py, 7, h - 8); pathY[x] = py; carve(x, py - 2, x, py + 2); }
    [30, 52, 76, 100].forEach((bx, i) => { const dir = i % 2 ? 1 : -1; for (let k = 0; k < 28; k++) { const yy = clamp(pathY[bx] + dir * k, 4, h - 5); carve(bx - 1, yy, bx + 2, yy); } });
    for (const [cx, cy] of [[38, 18], [64, 60], [88, 20], [106, 58]]) carve(cx - 7, cy - 5, cx + 7, cy + 5);             // claros de combate
    t[y0 * w + 4] = 10;
    return { w, h, t, kind: "wild", seed, base: null, portal: { x: 4.5 * TS, y: (y0 + 0.5) * TS }, entrance: { x: 8 * TS, y: (y0 + 0.5) * TS } };
  }
  // ---------- zonas abiertas de la tabla ZONES: camino central y claros amplios ----------
  function genZone(seed, kind) {
    const Z = zoneByKind(kind), w = 96, h = 64, t = new Uint8Array(w * h), sd = seed + Z.seed;
    const [FLOOR, TREE, WATER] = Z.tiles;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const f = vnoise(x / 5, y / 5, sd) * 0.65 + vnoise(x / 2.2, y / 2.2, sd + 2) * 0.35, wv = vnoise(x / 8 + 30, y / 8, sd + 4);
      let v = FLOOR; if (wv > Z.water) v = WATER; else if (f > Z.trees) v = TREE;
      if (x < 2 || y < 2 || x >= w - 2 || y >= h - 2) v = TREE; t[y * w + x] = v;
    }
    const y0 = Math.floor(h / 2), carve = (x0, y0b, x1, y1) => { for (let y = y0b; y <= y1; y++) for (let x = x0; x <= x1; x++) if (x > 1 && y > 1 && x < w - 2 && y < h - 2) t[y * w + x] = FLOOR; };
    carve(3, y0 - 5, 12, y0 + 5);
    let py = y0;
    for (let x = 12; x < w - 3; x++) { py += hash2(x, 0, sd + 6) > 0.78 ? 1 : hash2(x, 1, sd + 6) > 0.78 ? -1 : 0; py = clamp(py, 10, h - 11); carve(x, py - 2, x, py + 2); }
    for (const [cx, cy] of [[30, 16], [48, 48], [66, 16], [82, 46]]) { carve(cx - 7, cy - 5, cx + 7, cy + 5); carve(cx - 2, Math.min(cy, y0), cx + 2, Math.max(cy, y0)); }
    t[y0 * w + 4] = 10;
    return { w, h, t, kind, seed, base: null, portal: { x: 4.5 * TS, y: (y0 + 0.5) * TS }, entrance: { x: 8 * TS, y: (y0 + 0.5) * TS } };
  }
  const farFrom = (out, tx, ty, d) => out.every(o => Math.hypot(o.x / TS - tx, o.y / TS - ty) >= d);   // para que no nazcan amontonados
  function zoneSpawns(map, rnd, n) {
    const out = [], lists = zoneByKind(map.kind).lists;
    for (let g = 0; out.length < n && g < 8000; g++) {
      const tx = 16 + Math.floor(rnd() * (map.w - 20)), ty = 3 + Math.floor(rnd() * (map.h - 6));
      if (SOLID[map.t[ty * map.w + tx]] || !farFrom(out, tx, ty, 4.5)) continue;
      const list = lists[Math.min(3, Math.floor((tx - 16) / ((map.w - 20) / 4)))];
      out.push({ type: list[Math.floor(rnd() * list.length)], x: (tx + 0.5) * TS, y: (ty + 0.5) * TS });
    }
    return out;
  }
  function wildSpawns(map, rnd, n) {
    const out = []; let guard = 0;
    while (out.length < n && guard++ < 6000) {
      const tx = 12 + Math.floor(rnd() * (map.w - 16)), ty = 3 + Math.floor(rnd() * (map.h - 6));
      if (SOLID[map.t[ty * map.w + tx]] || map.t[ty * map.w + tx] === 10 || !farFrom(out, tx, ty, 5)) continue;
      const r = rnd(), type = tx < 40 ? (r < 0.6 ? "zombi" : "arana") : tx < 66 ? (r < 0.35 ? "zombi" : r < 0.7 ? "arana" : "gargola") : tx < 92 ? (r < 0.4 ? "gargola" : r < 0.75 ? "ogro" : "zombi") : (r < 0.45 ? "caballero" : r < 0.8 ? "ogro" : "gargola");
      out.push({ type, x: (tx + 0.5) * TS, y: (ty + 0.5) * TS });
    }
    return out;
  }
  function genMapFor(k, seed) { return k === "dun" ? genDungeon(seed) : k === "over" ? genMap(seed) : k === "wild" ? genWild(seed) : zoneByKind(k) ? genZone(seed, k) : genArena(seed, k); }

  function mobSpawns(map, rnd, n) {
    const out = [], cx = map.base.x + map.base.w / 2, cy = map.base.y + map.base.h / 2;
    let guard = 0;
    while (out.length < n && guard++ < 4000) {
      const tx = 3 + Math.floor(rnd() * (MW - 6)), ty = 3 + Math.floor(rnd() * (MH - 6)), v = map.t[ty * MW + tx];
      if (SOLID[v] || !farFrom(out, tx, ty, 5) || tx > MW - 10 || tx > map.base.x - 4 && tx < map.base.x + map.base.w + 4 && ty > map.base.y - 4 && ty < map.base.y + map.base.h + 4) continue;
      const d = Math.hypot(tx - cx, ty - cy), r = rnd();
      const type = d < 32 ? "slime" : d < 56 ? (r < 0.6 ? "lobo" : "slime") : (r < 0.6 ? "esqueleto" : "lobo");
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
  // economia: los monstruos dan mas oro y pocos objetos; el oro compra Bless, y cada Bless mejora +1 una pieza puesta
  const GOLD_MULT = 3, DROP_MULT = 0.6, BLESS_PRICE = 300, MAX_PLUS = 7;
  const itemStats = it => { const o = {}, n = Math.min(MAX_PLUS, it.plus | 0); for (const k in it.stats) o[k] = it.stats[k] + (n ? Math.max(n, Math.round(it.stats[k] * 0.12 * n)) : 0); return o; };
  const itemName = it => it.name + (it.plus ? " +" + it.plus : "");
  const sellPrice = it => Math.round([15, 60, 200][it.rar | 0] * (1 + (it.lvl || 1) * 0.12) + (it.plus | 0) * 100);   // lo que paga el mercader
  // ---------- poderes raros de los monstruos (nivel 5 o mas): de vez en cuando sorprenden con uno ----------
  // k: blast (golpe donde estas), nova (alrededor suyo), fan (proyectiles), rain (varios golpes), howl (enfurece), summon, blink
  const SP = (n, k, s, o) => Object.assign({ n, k, s, mul: 1.4 }, o);
  const SPECIALS = {
    slime: SP("Salto aplastante", "blast", "druida", { r: 34, fx: { stun: { dur: 0.6 } } }),
    slime_toxico: SP("Charco tóxico", "blast", "druida", { r: 42, mul: 1, fx: { poison: { dps: 8, dur: 4 } } }),
    slime_lava: SP("Erupción de lava", "nova", "fuego", { r: 58, fx: { burn: { dps: 14, dur: 3 } } }),
    lobo: SP("Aullido feroz", "howl", "oscuridad", { r: 110 }),
    lobo_nieve: SP("Aliento helado", "fan", "hielo", { shots: 3, mul: 0.9, fx: { slow: { m: 0.5, dur: 3 } } }),
    lobo_sombrio: SP("Zarpazo desde las sombras", "blink", "oscuridad", { mul: 1.5 }),
    esqueleto: SP("Lluvia de huesos", "rain", "luz", { r: 22, count: 4, mul: 0.9 }),
    liche: SP("Alzar a los muertos", "summon", "oscuridad", { unit: "esqueleto", count: 2 }),
    fuegoel: SP("Estallido ígneo", "nova", "fuego", { r: 56, fx: { burn: { dps: 5, dur: 3 } } }),
    hieloel: SP("Ventisca", "nova", "hielo", { r: 60, mul: 1.1, fx: { slow: { m: 0.4, dur: 3 } } }),
    sombra: SP("Paso sombrío", "blink", "oscuridad", {}),
    raiz: SP("Raíces atrapantes", "blast", "druida", { r: 32, mul: 1, fx: { root: { dur: 1.8 } } }),
    zombi: SP("Nube pútrida", "nova", "druida", { r: 52, mul: 0.8, fx: { poison: { dps: 9, dur: 4 } } }),
    momia: SP("Maldición del faraón", "blast", "oscuridad", { r: 40, mul: 1.1, fx: { curse: { amp: 0.35, dur: 5 } } }),
    arana: SP("Telaraña", "fan", "luz", { shots: 1, mul: 0.7, big: 7, fx: { root: { dur: 2 } } }),
    gargola: SP("Picada de piedra", "blast", "luz", { r: 36, mul: 1.5, fx: { stun: { dur: 0.8 } } }),
    ogro: SP("Terremoto", "nova", "druida", { r: 66, fx: { stun: { dur: 1 } } }),
    yeti: SP("Avalancha", "rain", "hielo", { r: 26, count: 5, mul: 1, fx: { slow: { m: 0.5, dur: 2.5 } } }),
    caballero: SP("Tajo maldito", "fan", "oscuridad", { shots: 3, mul: 0.9, fx: { curse: { amp: 0.25, dur: 4 } } }),
    escorpion: SP("Aguijón venenoso", "fan", "druida", { shots: 1, big: 6, fx: { poison: { dps: 10, dur: 4 } } }),
    murcielago: SP("Chillido ensordecedor", "nova", "oscuridad", { r: 54, mul: 0.8, fx: { stun: { dur: 0.9 } } }),
    golem: SP("Onda de cristal", "nova", "hielo", { r: 68, fx: { root: { dur: 1.4 } } }),
    golem_magma: SP("Lluvia de magma", "rain", "fuego", { r: 26, count: 5, mul: 0.9, fx: { burn: { dps: 14, dur: 3 } } }),
    fantasma: SP("Alarido del más allá", "blink", "oscuridad", { fx: { curse: { amp: 0.3, dur: 5 } } }),
    dragon: SP("Aliento de fuego", "fan", "fuego", { shots: 5, mul: 0.7, fx: { burn: { dps: 12, dur: 3 } } }),
    dragon_vacio: SP("Aliento del vacío", "fan", "oscuridad", { shots: 7, mul: 0.65, fx: { curse: { amp: 0.3, dur: 5 } } }),
    ojo: SP("Mirada del vacío", "fan", "oscuridad", { shots: 3, mul: 0.8, speed: 230, spread: 0.12 }),
    caballero_abismal: SP("Corte del vacío", "blink", "oscuridad", { mul: 1.6 })
  };
  const specialOf = type => { const d = MOBS[type]; return !d || d.boss || d.lvl < 5 ? null : SPECIALS[type] || SPECIALS[d.base] || null; };
  // como se ve un mago segun lo que lleva puesto: color, tipo (0-2) y rareza de cada pieza
  function visOf(equip, school, lvl) {
    const e = equip || {}, col = it => it ? itemColor(it, school) : null;
    const model = it => it ? { k: Math.max(0, BASES[it.slot].indexOf(String(it.name).split(" ")[0])), t: Math.min(2, it.rar | 0), p: Math.min(MAX_PLUS, it.plus | 0) } : null;
    const ring = model(e.ring); if (ring) ring.c = col(e.ring);
    return { h: col(e.head), b: col(e.body), w: col(e.weapon), hm: model(e.head), bm: model(e.body), wm: model(e.weapon), rm: ring, lv: lvl >= 30 ? 2 : lvl >= 25 ? 1 : 0 };
  }
  const itemColor = (it, school) => {
    const pal = PALETTE[school]; if (!it) return null; if (!pal) return it.color;
    let ci = it.ci; if (ci === undefined) { ci = COLORS.indexOf(it.color); if (ci < 0) ci = 0; }
    return pal[((ci % pal.length) + pal.length) % pal.length];
  };
  const migrateItem = it => { if (it && it.v !== 2) { it.rar = [0, 0, 1, 2][it.rar | 0] | 0; it.v = 2; } return it; };      // objetos guardados con las 4 rarezas viejas
  const COLORS = ["#c0392b", "#2c58b8", "#3f9a4a", "#8a4ac8", "#d9a02a", "#2aa8a0", "#d8d8d8", "#3a3a44", "#c86a2a", "#e0609a"];
  const VAL = { pow: b => Math.round(b * 1.6), hp: b => Math.round(b * 5), mp: b => Math.round(b * 3.5), def: b => Math.round(b * 1.2), spd: b => Math.round(b * 0.9) };
  function rollItem(lvl, rnd, minRar, luck) {
    const slot = SLOTS[Math.floor(rnd() * 4)], rr = rnd(), L = luck || 0, rar = Math.max(minRar || 0, rr < 0.015 + L * 0.12 ? 2 : rr < 0.24 + L * 1.1 ? 1 : 0);   // los epicos son la dificultad: 1,5 a 4 %
    const budget = (1 + lvl * 0.7) * RARITY[rar].m, prefs = PREF[slot], stats = {};
    const main = prefs[Math.floor(rnd() * prefs.length)];
    stats[main] = Math.max(1, VAL[main](budget));
    for (let k = 1; k <= rar; k++) { let s2 = main, tries = 0; while (stats[s2] && tries++ < 12) s2 = prefs[Math.floor(rnd() * prefs.length)]; if (!stats[s2]) stats[s2] = Math.max(1, VAL[s2](budget * (k === 1 ? 0.6 : 0.4))); }   // raro: 2 atributos, epico: hasta 3
    const ci = Math.floor(rnd() * COLORS.length);
    return { slot, rar, v: 2, lvl, stats, ci, color: COLORS[ci], name: BASES[slot][Math.floor(rnd() * 3)] + " " + SUFFIX[main] };
  }
  const xpNeed = l => Math.round(30 * Math.pow(l, 1.6));

  return { TS, MW, MH, SCHOOLS, SPELLS, FORMS, RANK_LVLS, rankOf, spellFor, spellsFor, MOBS, SOLID, SLOTS, SLOT_N, STAT_N, STAT_U, RARITY, migrateItem, itemColor, PALETTE, mulberry32, hash2, genMap, genArena, genDungeon, dungeonSpawns, genMapFor, genWild, wildSpawns, ZONES, genZone, zoneSpawns, inBaseTile, mobSpawns, rollItem, xpNeed, MAXLVL: 30, ARENA_LVL: 20, visOf, BASES, GOLD_MULT, DROP_MULT, BLESS_PRICE, MAX_PLUS, itemStats, itemName, sellPrice, SPECIALS, specialOf };
});
