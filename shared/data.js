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
    druida:    { name: "Druida",    title: "Druida",        color: "#74d44e", glow: "#d0ffb0", robe: "#3f7a32", hat: "#2a5a22", desc: "Raíces, veneno y regeneración. Gana por desgaste." },
    tormenta:  { name: "Tormenta",  title: "Mago de Tormenta", color: "#5a86ff", glow: "#fff27a", robe: "#2c3a86", hat: "#1c2458", desc: "Rayos veloces que saltan y empujan. Pega y se escabulle." }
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
        { count: 1, tier: 1, hp: 1.3, power: 1.3 }, { count: 1, tier: 2, hp: 2.6, power: 2.2, def: 0.25 }, { count: 1, tier: 3, hp: 2.2, power: 3, ranged: 1 }, { count: 1, tier: 4, hp: 4.5, power: 4.4, def: 0.2, steal: 0.25 }],
        d: ["Levanta un esqueleto que pelea a tu lado (uno solo)", "Tu esbirro pasa a ser un guerrero con espada y escudo", "Tu esbirro se vuelve un hechicero que ataca a distancia", "Tu esbirro es el Segador de almas: su guadaña te cura"] },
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
    ],
    tormenta: [
      { n: "Chispa", kind: "proj", mana: 7, cd: 0.5, speed: 235, r: 3, range: 180, ranks: [
        { dmg: 14 }, { dmg: 18 }, { dmg: 22, jump: 1 }, { dmg: 27, jump: 2 }],
        d: ["Un rayo muy veloz", "Chispa más potente", "Además salta a otro enemigo cercano", "Salta a 2 enemigos"] },
      { n: "Onda de trueno", kind: "aoe_s", mana: 18, cd: 6, delay: 0.15, ranks: [
        { r: 40, dmg: 14, push: 28 }, { r: 48, dmg: 18, push: 34 }, { r: 56, dmg: 23, push: 40, fx: { stun: { dur: 0.5 } } }, { r: 66, dmg: 30, push: 48, fx: { stun: { dur: 0.9 } } }],
        d: ["Un estampido que empuja a los que te rodean", "Más grande y empuja más lejos", "Además aturde un instante", "Estampido enorme que aturde"] },
      { n: "Relámpago", kind: "aoe_t", mana: 26, cd: 8, charge: 0.8, range: 160, delay: 0.25, ranks: [
        { r: 26, dmg: 40 }, { r: 30, dmg: 52 }, { r: 34, dmg: 66, fx: { stun: { dur: 0.6 } } }, { r: 42, dmg: 84, fx: { stun: { dur: 1 } } }],
        d: ["Un rayo cae donde apuntás", "Relámpago más fuerte", "Además aturde", "Relámpago devastador"] },
      { n: "Paso del rayo", kind: "dash", mana: 14, cd: 8, range: 95, ranks: [
        { dmg: 10 }, { dmg: 16 }, { dmg: 22, fx: { stun: { dur: 0.5 } } }, { dmg: 30, fx: { stun: { dur: 0.8 } } }],
        d: ["Saltás como un rayo: para escapar o entrar", "Daña más a lo que atravesás", "Además aturde", "El salto del trueno"] }
    ]
  };
  const MINIONS = [null, "Esqueleto", "Esqueleto guerrero", "Esqueleto hechicero", "Segador de almas"];   // el esbirro segun el rango
  // ---------- subclases: desde el nivel 10. Conservan los poderes 1 y 2; cambian el 3 y/o el 4 ----------
  const SUB_LVL = 10, RESPEC_PRICE = 500;
  const SUBS = {
    oscuridad: { nigromante: { n: "Nigromante", desc: "Manda a los muertos: tu esqueleto que evoluciona y, además, alzás al monstruo caído." },
                 invocador: { n: "Invocador", desc: "Pacta con demonios: no necesita cadáveres y puede abrir un portal al abismo." } },
    luz: { sacerdote: { n: "Sacerdote", desc: "Cura y protege: escudos sagrados para los aliados y resurrección." },
           monje: { n: "Monje", desc: "Pelea cuerpo a cuerpo: embiste con luz y golpea en ráfaga, curándose." } },
    fuego: { piromante: { n: "Piromante", desc: "Daño en área: meteoros y muros de fuego que cortan el paso." },
             fenix: { n: "Guardián del Fénix", desc: "Aguanta y renace: vuela dejando llamas y se levanta una vez al caer." } },
    hielo: { criomante: { n: "Criomante", desc: "Control: prisiones de hielo y ventiscas que congelan grupos." },
             caballero: { n: "Caballero de escarcha", desc: "Pelea de cerca: filo helado y una coraza que enfría al que pega." } },
    druida: { cambiaformas: { n: "Cambiaformas", desc: "La bestia: rugido que paraliza y forma animal." },
              bosque: { n: "Guardián del bosque", desc: "Aliados y cura: un ent que pelea por vos y un bosque sagrado." } },
    tormenta: { tempestario: { n: "Tempestario", desc: "Daño en área: rayos que saltan en cadena y nubes de tormenta." },
                trueno: { n: "Invocador del trueno", desc: "Llama a un ave de tormenta que pelea a tu lado." } }
  };
  const L = [10, 14, 20, 26];
  const L3 = [10, 15, 20, 28];
  const SUB_SPELLS = {
    tempestario: {
      2: { n: "Rayo en cadena", kind: "chain", mana: 24, cd: 6, range: 150, lv: [10, 14, 20, 26],
        ranks: [{ dmg: 34, jumps: 2 }, { dmg: 44, jumps: 3 }, { dmg: 56, jumps: 4 }, { dmg: 72, jumps: 6 }],
        d: ["Un rayo que salta entre 3 enemigos", "Salta entre 4", "Salta entre 5, más fuerte", "Salta entre 7 enemigos"] },
      3: { n: "Tormenta eléctrica", kind: "storm", mana: 36, cd: 20, charge: 1, range: 140, lv: [10, 15, 20, 28],
        ranks: [{ r: 46, dmg: 12, dur: 4, freeze: 0.3 }, { r: 54, dmg: 16, dur: 5, freeze: 0.4 }, { r: 64, dmg: 21, dur: 5, freeze: 0.5 }, { r: 78, dmg: 28, dur: 6, freeze: 0.7 }],
        d: ["Una nube que descarga rayos sobre la zona", "Más grande y dura", "Rayos más fuertes", "La gran tempestad"] } },
    trueno: {
      2: { n: "Ave de tormenta", kind: "summon", prefix: "t", mana: 28, cd: 12, lv: [10, 14, 20, 26],
        ranks: [{ tier: 1, hp: 1.3, power: 1.5, ranged: 1, spd: 90 }, { tier: 2, hp: 2.2, power: 2.2, ranged: 1, spd: 92 }, { tier: 3, hp: 3.2, power: 3, ranged: 1, spd: 94 }, { tier: 4, hp: 4.4, power: 4, ranged: 1, spd: 96 }],
        d: ["Un polluelo de tormenta que dispara chispas", "Crece: halcón del trueno", "Águila de tormenta", "El gran ave del trueno"] } },
    piromante: { 3: { n: "Muro de fuego", kind: "wall", mana: 28, cd: 14, range: 130, lv: L3,
      ranks: [{ len: 70, dps: 14, dur: 5 }, { len: 90, dps: 19, dur: 6 }, { len: 110, dps: 25, dur: 7 }, { len: 140, dps: 34, dur: 8 }],
      d: ["Levanta un muro de fuego que quema al que lo cruza", "Muro más largo y ardiente", "Quema mucho más durante 7 s", "Muro enorme durante 8 s"] } },
    fenix: {
      2: { n: "Alas de fuego", kind: "dash", mana: 16, cd: 7, range: 100, lv: L,
        ranks: [{ dmg: 18, fx: { burn: { dps: 3, dur: 2 } }, trail: { dps: 8, dur: 3 } }, { dmg: 24, fx: { burn: { dps: 4, dur: 2 } }, trail: { dps: 11, dur: 3.5 } }, { dmg: 32, fx: { burn: { dps: 5, dur: 3 } }, trail: { dps: 15, dur: 4 } }, { dmg: 44, fx: { burn: { dps: 7, dur: 3 } }, trail: { dps: 20, dur: 5 } }],
        d: ["Volás hacia adelante dejando un rastro de llamas", "Rastro más ardiente", "Quema mucho más", "El vuelo del fénix"] },
      3: { n: "Renacer", kind: "rebirth", mana: 35, cd: 60, lv: L3,
        ranks: [{ hp: 0.35, dur: 20, dmg: 40 }, { hp: 0.5, dur: 25, dmg: 60 }, { hp: 0.65, dur: 30, dmg: 85 }, { hp: 0.85, dur: 40, dmg: 130 }],
        d: ["Si caés en los próximos 20 s, renacés con 35% de vida", "Renacés con 50% y estallás", "Renacés con 65%", "Renacés casi entero en una gran explosión"] } },
    criomante: { 3: { n: "Ventisca", kind: "storm", mana: 34, cd: 18, charge: 1, range: 140, lv: L3,
      ranks: [{ r: 46, dmg: 7, dur: 4, fx: { slow: { m: 0.5, dur: 1.5 } }, freeze: 1 }, { r: 54, dmg: 10, dur: 5, fx: { slow: { m: 0.4, dur: 1.5 } }, freeze: 1.3 }, { r: 62, dmg: 13, dur: 5, fx: { slow: { m: 0.35, dur: 1.5 } }, freeze: 1.6 }, { r: 76, dmg: 18, dur: 6, fx: { slow: { m: 0.3, dur: 1.5 } }, freeze: 2 }],
      d: ["Una tormenta que frena y congela", "Más grande y dura", "Congela más tiempo", "Ventisca devastadora"] } },
    caballero: {
      2: { n: "Filo helado", kind: "cleave", mana: 10, cd: 3, lv: L,
        ranks: [{ dmg: 30, r: 36, fx: { root: { dur: 0.7 } } }, { dmg: 40, r: 40, fx: { root: { dur: 0.9 } } }, { dmg: 54, r: 44, fx: { root: { dur: 1.1 } } }, { dmg: 72, r: 50, fx: { root: { dur: 1.4 } } }],
        d: ["Tajo de hielo cercano que congela", "Tajo más amplio", "Congela más tiempo", "Tajo glacial"] },
      3: { n: "Coraza glacial", kind: "self", mana: 26, cd: 20, lv: L3,
        ranks: [{ shield: { amt: 60, dur: 8 }, thorns: { dmg: 6 } }, { shield: { amt: 90, dur: 9 }, thorns: { dmg: 10 } }, { shield: { amt: 120, dur: 10 }, thorns: { dmg: 15 } }, { shield: { amt: 170, dur: 12 }, thorns: { dmg: 24 } }],
        d: ["Armadura de hielo que enfría a quien te pega", "Coraza más dura", "El frío lastima más", "Coraza eterna"] } },
    cambiaformas: { 2: { n: "Rugido", kind: "aoe_s", mana: 14, cd: 10, delay: 0.15, inForm: 1, lv: L,
      ranks: [{ r: 50, dmg: 8, fx: { stun: { dur: 0.7 } } }, { r: 58, dmg: 12, fx: { stun: { dur: 0.9 } } }, { r: 66, dmg: 18, fx: { stun: { dur: 1.2 } } }, { r: 78, dmg: 26, fx: { stun: { dur: 1.5 } } }],
      d: ["Un rugido que paraliza alrededor (también en forma animal)", "Rugido más amplio", "Paraliza más tiempo", "Rugido ancestral"] } },
    bosque: {
      2: { n: "Llamar al ent", kind: "summon", prefix: "e", mana: 28, cd: 14, lv: L,
        ranks: [{ tier: 1, hp: 2.4, power: 1, def: 0.2, taunt: 1, spd: 52 }, { tier: 2, hp: 3.8, power: 1.5, def: 0.3, taunt: 1, spd: 50 }, { tier: 3, hp: 5.5, power: 2.1, def: 0.35, taunt: 1, spd: 48 }, { tier: 4, hp: 7.5, power: 2.9, def: 0.4, taunt: 1, splash: 24, spd: 48 }],
        d: ["Un brote vivo que pelea y atrae a los monstruos", "Crece: ent joven", "Ent de corteza dura", "Ent anciano que golpea en área"] },
      3: { n: "Bosque sagrado", kind: "grove", mana: 36, cd: 24, range: 130, lv: L3,
        ranks: [{ r: 46, hps: 10, dmg: 4, dur: 5, freeze: 0.8 }, { r: 54, hps: 14, dmg: 6, dur: 6, freeze: 1 }, { r: 64, hps: 20, dmg: 9, dur: 7, freeze: 1.2 }, { r: 78, hps: 28, dmg: 13, dur: 8, freeze: 1.5 }],
        d: ["Un claro que cura aliados y enreda enemigos", "Más grande y curativo", "Cura mucho", "Santuario del bosque"] } },
    nigromante: { 3: { n: "Alzar al caído", kind: "revenant", mana: 30, cd: 18, charge: 1, range: 110, lv: L,
      ranks: [{ hp: 0.7, power: 0.9, dur: 20 }, { hp: 0.9, power: 1.1, dur: 25 }, { hp: 1.1, power: 1.3, dur: 30 }, { hp: 1.4, power: 1.6, dur: 40 }],
      d: ["El monstruo caído vuelve como muerto vivo durante 20 s", "Vuelve más fuerte durante 25 s", "Vuelve con toda su fuerza durante 30 s", "Vuelve más fuerte que en vida durante 40 s"] } },
    invocador: {
      2: { n: "Pacto abisal", kind: "summon", mana: 26, cd: 10, lv: L,
        ranks: [{ tier: 1, hp: 1.2, power: 1.6, ranged: 1 }, { tier: 2, hp: 2.4, power: 2.3, spd: 80 }, { tier: 3, hp: 4.5, power: 2.4, def: 0.35 }, { tier: 4, hp: 5.5, power: 3.4, def: 0.4, splash: 22 }],
        d: ["Invoca un diablillo que ataca a distancia", "Invoca un sabueso infernal, veloz y feroz", "Invoca un demonio guardián, muy resistente", "Invoca un guardián mayor que golpea en área"] },
      3: { n: "Portal abisal", kind: "gate", mana: 45, cd: 35, charge: 1.2, range: 110, lv: [10, 15, 20, 28],
        ranks: [{ hp: 5, power: 3, dur: 10, splash: 28 }, { hp: 6, power: 3.6, dur: 12, splash: 32 }, { hp: 7, power: 4.2, dur: 14, splash: 36 }, { hp: 8, power: 5, dur: 18, splash: 42 }],
        d: ["Un señor demonio pelea 10 segundos", "Pelea 12 segundos", "Pelea 14 segundos", "Pelea 18 segundos y arrasa en área"] } },
    sacerdote: { 2: { n: "Escudo sagrado", kind: "ward", mana: 22, cd: 10, range: 130, lv: L,
      ranks: [{ amt: 45, dur: 8, targets: 1 }, { amt: 60, dur: 9, targets: 2 }, { amt: 75, dur: 10, targets: 3 }, { amt: 100, dur: 12, targets: 5 }],
      d: ["Protege con un escudo al aliado más herido (o a vos)", "Escuda a 2 aliados", "Escuda a 3 aliados", "Escudo enorme para todo el grupo"] } },
    monje: {
      2: { n: "Embestida de luz", kind: "dash", mana: 14, cd: 6, range: 90, lv: L,
        ranks: [{ dmg: 22, fx: { stun: { dur: 0.8 } } }, { dmg: 30, fx: { stun: { dur: 1 } } }, { dmg: 40, fx: { stun: { dur: 1.2 } } }, { dmg: 52, fx: { stun: { dur: 1.5 } } }],
        d: ["Saltás hacia adelante y aturdís lo que atravesás", "Embestida más fuerte", "Aturde más tiempo", "Embestida demoledora"] },
      3: { n: "Mil puños", kind: "flurry", mana: 24, cd: 12, lv: [10, 15, 20, 28],
        ranks: [{ hits: 6, dmg: 9, r: 34, steal: 0.3 }, { hits: 8, dmg: 10, r: 36, steal: 0.3 }, { hits: 10, dmg: 12, r: 38, steal: 0.35 }, { hits: 14, dmg: 13, r: 42, steal: 0.4 }],
        d: ["Ráfaga de 6 golpes que te cura", "8 golpes", "10 golpes más fuertes", "14 golpes devastadores"] } }
  };
  // ---------- combos entre escuelas: un aliado prepara al enemigo y otro lo remata ----------
  const COMBOS = {
    choque:     { n: "Choque térmico", mark: "hielo",     hit: "fuego",    color: "#ffb060", how: "Hielo frena o congela y Fuego golpea: estalla en área." },
    eclipse:    { n: "Eclipse",        mark: "oscuridad", hit: "luz",      color: "#e6c8ff", how: "Oscuridad maldice y Luz golpea: daña alrededor y cura al grupo." },
    sobrecarga: { n: "Sobrecarga",     mark: "druida",    hit: "tormenta", color: "#fff27a", how: "Druida atrapa con raíces y Tormenta golpea: el rayo salta a los cercanos." }
  };
  const subOf = (school, sub) => (SUBS[school] && SUBS[school][sub]) ? sub : null;
  const MINION_NAMES = { s1: "Esqueleto", s2: "Esqueleto guerrero", s3: "Esqueleto hechicero", s4: "Segador de almas", d1: "Diablillo", d2: "Sabueso infernal", d3: "Demonio guardián", d4: "Guardián mayor", dl: "Señor demonio", e1: "Brote", e2: "Ent joven", e3: "Ent", e4: "Ent anciano", t1: "Polluelo de tormenta", t2: "Halcón del trueno", t3: "Águila de tormenta", t4: "Ave del trueno" };
  // ---------- mazmorras ----------
  const DUNGEONS = [
    { k: 0, n: "Cripta del Archimago", lv: "6-10", min: 1, boss: "boss", desc: "Elementales, sombras y raíces. La puerta de entrada.", lists: [["fuegoel", "hieloel"], ["sombra", "raiz"], ["fuegoel", "hieloel", "sombra", "raiz"]] },
    { k: 1, n: "Hondonada de Escarcha", lv: "11-16", min: 10, boss: "boss_hielo", desc: "Gólems, ánimas y yetis en la oscuridad helada.", lists: [["murcielago", "yeti"], ["golem", "fantasma"], ["yeti", "fantasma", "golem", "momia"]] },
    { k: 2, n: "Trono del Dragón", lv: "17-30", min: 18, boss: "boss_dragon", desc: "Magma, liches y caballeros del abismo. Solo para los mejores.", lists: [["golem_magma", "liche"], ["caballero_abismal", "ojo"], ["dragon", "caballero_abismal", "liche"]] }
  ];
  const DUN_MODS = [
    { k: "normal", n: "", desc: "" },
    { k: "maldita", n: "Mazmorra maldita", desc: "monstruos con más vida, cofres más ricos" },
    { k: "oro", n: "Fiebre del oro", desc: "los monstruos y cofres dan el doble de oro" },
    { k: "enjambre", n: "Enjambre", desc: "muchos más monstruos, pero más débiles" },
    { k: "bendita", n: "Bendición antigua", desc: "tus poderes golpean un 20% más" }
  ];

  // formas animales del druida: velocidad, reduccion de dano y zarpazo
  const FORMS = [null,
    { n: "Gatito",      spd: 1.2,  red: 0.10, claw: { dmg: 10, r: 16 } },
    { n: "Oso",         spd: 1.3,  red: 0.20, claw: { dmg: 16, r: 20 } },
    { n: "Tigre",       spd: 1.4,  red: 0.30, claw: { dmg: 24, r: 24 } },
    { n: "Tigre alfa",  spd: 1.5,  red: 0.40, claw: { dmg: 34, r: 28 } }];
  function spellFor(school, slot, lvl, sub) {
    const own = sub && subOf(school, sub) && SUB_SPELLS[sub][slot], t = own || (SPELLS[school] && SPELLS[school][slot]); if (!t) return null;
    const steps = t.lv || RANK_LVLS[slot], r = t.lv ? Math.max(0, t.lv.filter(v => lvl >= v).length - 1) : rankOf(lvl, slot) - 1;
    return Object.assign({}, t, t.ranks[r], { rank: r + 1, desc: t.d[r], nl: steps[r + 1] || 0, sub: own ? sub : null, ranks: undefined, d: undefined, lv: undefined });
  }
  const spellsFor = (school, lvl, sub) => [0, 1, 2, 3].map(i => spellFor(school, i, lvl, sub));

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
    gargola:   { n: "Gárgola",            lvl: 11, hp: 380, dmg: 34, spd: 46, aggro: 100, reach: 15, atkcd: 1.0, xp: 240, gold: [20, 38], drop: 0.55, luck: 0.1, color: "#8a8a9a", weak: { druida: 1.4, tormenta: 1.3 }, resist: { fuego: 0.6 } },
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
    murcielago:    { n: "Murciélago cavernario", lvl: 11, hp: 260, dmg: 30, spd: 62, aggro: 105, reach: 13, atkcd: 0.8, xp: 230, gold: [16, 32], drop: 0.45, luck: 0.08, color: "#6a4a8a", weak: { luz: 1.5, tormenta: 1.4 }, resist: { oscuridad: 0.5 } },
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
    boss:      { n: "Archimago corrupto",  lvl: 10, hp: 3600, dmg: 0, spd: 26, aggro: 240, reach: 0, atkcd: 0, xp: 500, gold: [90, 140], drop: 1, color: "#c040ff", boss: true, elem: "oscuridad", shot: 15, zone: 34, adds: "sombra" },
    boss_hielo:  { n: "Coloso de escarcha", base: "ogro", tint: ["#8fd0ff", 0.6], scale: 1.1, lvl: 16, hp: 10000, dmg: 0, spd: 24, aggro: 240, reach: 0, atkcd: 0, xp: 1800, gold: [200, 300], drop: 1, color: "#bfeaff", boss: true, elem: "hielo", shot: 34, zone: 68, fx: { slow: { m: 0.5, dur: 2 } }, adds: "murcielago", weak: { fuego: 1.4 }, resist: { hielo: 0.4 } },
    boss_dragon: { n: "Dragón anciano",     base: "dragon", tint: ["#c01020", 0.4], scale: 1.7, lvl: 22, hp: 27000, dmg: 0, spd: 30, aggro: 260, reach: 0, atkcd: 0, xp: 4200, gold: [400, 600], drop: 1, color: "#ff6a2a", boss: true, elem: "fuego", shot: 70, zone: 135, fx: { burn: { dps: 8, dur: 3 } }, adds: "slime_lava", weak: { hielo: 1.35 }, resist: { fuego: 0.4 } },
    mimico:      { n: "Cofre mímico",       lvl: 9, hp: 320, dmg: 22, spd: 44, aggro: 130, reach: 15, atkcd: 0.9, xp: 220, gold: [60, 100], drop: 0.9, luck: 0.2, color: "#a86a2a" }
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
  // la semilla lleva la dificultad en la ultima cifra, asi el cliente arma el mismo mapa
  function genDungeon(seed) {
    const w = 112, h = 76, t = new Uint8Array(w * h).fill(9), r = mulberry32(seed * 13 + 5), rooms = [], d = seed % 10;
    const floor = (x0, y0, x1, y1) => { for (let yy = y0; yy <= y1; yy++) for (let xx = x0; xx <= x1; xx++) if (xx > 0 && yy > 0 && xx < w - 1 && yy < h - 1) t[yy * w + xx] = 8; };
    const room = (type, cx, cy, rw, rh) => { const rm = { x: Math.floor(cx - rw / 2), y: Math.floor(cy - rh / 2), w: rw, h: rh, type }; rooms.push(rm); floor(rm.x, rm.y, rm.x + rw - 1, rm.y + rh - 1); return rm; };
    const mid = rm => ({ x: rm.x + Math.floor(rm.w / 2), y: rm.y + Math.floor(rm.h / 2) }), pick = (a, b) => a + Math.floor(r() * (b - a + 1));
    const hall = (a, b) => {                                  // pasillo en L de 5 casilleros de ancho
      const p = mid(a), q = mid(b);
      if (Math.abs(p.x - q.x) >= Math.abs(p.y - q.y)) { const m = Math.floor((p.x + q.x) / 2); floor(Math.min(p.x, m), p.y - 2, Math.max(p.x, m), p.y + 2); floor(m - 2, Math.min(p.y, q.y) - 2, m + 2, Math.max(p.y, q.y) + 2); floor(Math.min(m, q.x), q.y - 2, Math.max(m, q.x), q.y + 2); }
      else floor(p.x - 2, Math.min(p.y, q.y), p.x + 2, Math.max(p.y, q.y));
    };
    // recorrido en U: arriba de izquierda a derecha y abajo de vuelta, hasta el jefe
    const main = [room("start", 10, 17 + pick(-2, 2), 11, 11)];
    for (const [type, cx, cy, rw, rh] of [["c", 33, 17, 17, 15], ["c", 61, 17, 19, 16], ["c", 93, 18, 19, 17], ["c", 93, 56, 19, 17], ["c", 64, 57, 19, 17], ["boss", 25, 55, 27, 26]])
      main.push(room(type, cx + (type === "boss" ? 0 : pick(-2, 2)), cy + (type === "boss" ? 0 : pick(-3, 3)), rw - pick(0, 3), rh - pick(0, 3)));
    for (let i = 0; i < main.length - 1; i++) hall(main[i], main[i + 1]);
    // cuartos escondidos a los costados: uno abierto y una camara cerrada con llave
    const [open, locked] = [[1, 2], [2, 1], [1, 5], [5, 1]][Math.floor(r() * 4)];       // de que salas cuelgan (combinaciones que no se tocan)
    const hang = (i, type) => { const a = mid(main[i]), rm = room(type, a.x, 36, 11, 9); const top = a.y < 36; floor(a.x - 1, top ? a.y : rm.y + rm.h - 1, a.x + 1, top ? rm.y : a.y); return { rm, top, x: a.x }; };
    hang(open, "side"); const v = hang(locked, "vault"), door = [];
    const dy = v.top ? v.rm.y - 1 : v.rm.y + v.rm.h;
    for (let x = v.x - 1; x <= v.x + 1; x++) { door.push(dy * w + x); t[dy * w + x] = 11; }
    for (const rm of main) if (rm.type !== "start") for (let i = 0; i < 4; i++) { const px2 = rm.x + 3 + Math.floor(r() * (rm.w - 6)), py2 = rm.y + 3 + Math.floor(r() * (rm.h - 6)); t[py2 * w + px2] = 11; }
    const s0 = main[0], c0 = mid(s0);
    t[c0.y * w + s0.x + 1] = 10;
    return { w, h, t, kind: "dun", seed, d, base: null, rooms, door, entrance: { x: (s0.x + 3.5) * TS, y: (c0.y + 0.5) * TS }, portal: { x: (s0.x + 1.5) * TS, y: (c0.y + 0.5) * TS } };
  }
  function dungeonSpawns(map, rnd, mult) {
    const out = [], D0 = DUNGEONS[map.d] || DUNGEONS[0];
    const put = (rm, list, n) => { for (let k = 0, g = 0; k < n && g < 300; g++) { const tx = rm.x + 2 + Math.floor(rnd() * (rm.w - 4)), ty = rm.y + 2 + Math.floor(rnd() * (rm.h - 4)); if (SOLID[map.t[ty * map.w + tx]]) continue; out.push({ type: list[k % list.length], x: (tx + 0.5) * TS, y: (ty + 0.5) * TS }); k++; } };
    let i = 0;
    for (const rm of map.rooms) {
      if (rm.type === "c") { put(rm, D0.lists[Math.min(2, Math.floor(i / 2))], Math.round((3 + Math.floor(i / 2)) * (mult || 1))); i++; }
      else if (rm.type === "side" || rm.type === "vault") put(rm, D0.lists[2], 2);
      else if (rm.type === "boss") out.push({ type: D0.boss, x: (rm.x + 6) * TS, y: (rm.y + rm.h / 2) * TS });
    }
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
    druida:    ["#3f7a32", "#4aa040", "#74d44e", "#2a5a22", "#6a8a3a", "#8a6a3a", "#5a8a30", "#a0d060", "#4a3418", "#2f8a30"],
    tormenta:  ["#2c3a86", "#3a56c8", "#5a86ff", "#1c2458", "#7aa8ff", "#e0c020", "#4a2a90", "#fff27a", "#34406a", "#8a6aff"]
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
    mimico: SP("Mordisco sorpresa", "blink", "oscuridad", { mul: 1.4 }),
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
  const DEATH_XP = 0.1;                                    // al morir se pierde el 10% de lo que pide el nivel

  // 8 direcciones para dibujar a los magos (dir sigue siendo de 4 para el resto del juego)
  const D8 = ["right", "downright", "down", "downleft", "left", "upleft", "up", "upright"];
  const dir8 = (dx, dy) => (!dx && !dy) ? "down" : D8[(Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8];
  return { dir8, MAXINV: 16, COMBOS, DEATH_XP, TS, MW, MH, SCHOOLS, SPELLS, FORMS, MINIONS, MINION_NAMES, SUBS, SUB_SPELLS, SUB_LVL, RESPEC_PRICE, subOf, DUNGEONS, DUN_MODS, RANK_LVLS, rankOf, spellFor, spellsFor, MOBS, SOLID, SLOTS, SLOT_N, STAT_N, STAT_U, RARITY, migrateItem, itemColor, PALETTE, mulberry32, hash2, genMap, genArena, genDungeon, dungeonSpawns, genMapFor, genWild, wildSpawns, ZONES, genZone, zoneSpawns, inBaseTile, mobSpawns, rollItem, xpNeed, MAXLVL: 30, ARENA_LVL: 20, visOf, BASES, GOLD_MULT, DROP_MULT, BLESS_PRICE, MAX_PLUS, itemStats, itemName, sellPrice, SPECIALS, specialOf };
});
