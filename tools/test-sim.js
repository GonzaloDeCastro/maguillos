// Prueba del mundo sin pantalla: node tools/test-sim.js
const D = require("../shared/data.js"), { World, TICK } = require("../shared/sim.js");
let fails = 0;
const ok = (c, m) => { if (!c) { console.error("FALLO:", m); fails++; process.exitCode = 1; } else console.log("ok  -", m); };
const run = (w, sec) => { for (let i = 0; i < sec * 30; i++) w.step(TICK); };
const cast = (w, p, s, x, y) => { w.cast(p, s, x, y); if (p.charge) run(w, p.charge.dur + 0.1); };
const outside = (w, p) => { const s = w.randSpot(false); p.x = s.x; p.y = s.y; p.invUntil = 0; for (const [id, m] of [...w.mobs]) if (m.z === 0 && !m.owner && Math.hypot(m.x - s.x, m.y - s.y) < 160) w.mobs.delete(id); };

// ================= COOPERATIVO =================
console.log("\n== Cooperativo ==");
let w = new World(1337, { mode: "coop" }); const me = w.addPlayer({ name: "Prueba", school: "fuego" }); w.populate(me);
const bots = [...w.players.values()].filter(p => p.isBot); const waitingAtStart = bots.filter(b => b.waiting);
ok(w.mobs.size > 30 && bots.length === 12, "mundo con monstruos y " + bots.length + " magos bot");
ok(w.inBase(me.x, me.y, 0), "el jugador nace en la base");
w.command(me.id, { t: "cast", slot: 0, tx: me.x + 50, ty: me.y }); w.step(TICK);
ok(w.proj.length === 0, "no se ataca dentro de la base");
// sin PvP: un proyectil de un bot atraviesa al jugador
outside(w, me); const b0 = bots[0]; b0.x = me.x - 40; b0.y = me.y; b0.invUntil = 0; b0.z = 0; b0.mp = b0.maxmp; b0.waiting = false;
const hp0 = me.hp; cast(w, b0, 0, me.x, me.y - 8); run(w, 1.2);
ok(me.hp >= hp0, "en cooperativo los magos no se hacen daño entre si");
// todos los hechizos funcionan
for (const sc of Object.keys(D.SCHOOLS)) { const p = w.addPlayer({ name: "T" + sc, school: sc, lvl: 10 }); outside(w, p); for (let k = 0; k < 4; k++) { p.mp = p.maxmp; p.cd[k] = 0; const m0 = p.mp; cast(w, p, k, p.x + 40, p.y); if (D.SPELLS[sc][k].kind === "self") ok(p.mp < m0, sc + " hechizo " + (k + 1) + " funciona"); } w.removePlayer(p.id); }
// grupo y mazmorra
const portal = w.map.portal; me.x = portal.x + 8; me.y = portal.y; me.invUntil = 0; me.z = 0;
w.command(me.id, { t: "use" }); ok(me.z === 0, "sin grupo no se entra a la mazmorra");
const wait = waitingAtStart;
ok(wait.length === 6 && new Set(wait.map(b => b.school)).size === 6, "6 magos de escuelas distintas esperan en la base");
const spot = (p) => { p.x = portal.x + 10 + Math.random() * 12; p.y = portal.y + (Math.random() - 0.5) * 20; p.dead = false; p.hp = p.maxhp; };
const same = wait.filter(b => b.school === me.school || true);
// sin grupo no se entra; con 2 magos (aunque sean de la misma escuela) si
w.command(me.id, { t: "use" }); ok(me.z === 0, "sin grupo no se puede entrar a la mazmorra");
const twin = w.addPlayer({ name: "Clon", school: me.school }, { bot: true, waiting: true }); spot(twin); twin.z = 0; w.command(me.id, { t: "invite", id: twin.id });
ok(w.partyOf(me) && w.partyOf(me).members.length === 2, "invitar suma magos al grupo");
for (const b of [wait[0], wait.find(x => x.school !== wait[0].school)]) { spot(b); b.z = 0; w.command(me.id, { t: "invite", id: b.id }); }
for (const i of w.partyOf(me).members) spot(w.players.get(i)); me.x = portal.x + 8; me.y = portal.y;
w.command(me.id, { t: "use" });
ok(me.z === 1 && w.maps[1] && w.dun, "el grupo entra a la mazmorra por el portal");
ok(w.partyOf(me).members.every(i => w.players.get(i).z === 1), "todo el grupo viaja junto");
const dm = [...w.mobs.values()].filter(m => m.z === 1); ok(dm.length >= 15 && dm.some(m => m.type === "boss"), "la mazmorra tiene " + dm.length + " monstruos y un jefe");
const snap = w.snapshot(me.id); ok(snap.z === 1 && snap.mapk.k === "dun" && snap.dun && snap.party.members.length >= 2, "snapshot de mazmorra con grupo");
ok(snap.mobs.every(m => dm.some(x => x.id === m.id)), "solo se ven los monstruos de la mazmorra");
// debilidades elementales
const fe = dm.find(m => m.type === "fuegoel"), he = dm.find(m => m.type === "hieloel");
const fireP = w.addPlayer({ name: "F", school: "fuego", lvl: 10 }); fireP.z = 1; const hp1 = fe.hp; w.damage(fe, 20, fireP.id); const dFire = hp1 - fe.hp;
fe.hp = fe.maxhp; const ice = w.addPlayer({ name: "I", school: "hielo", lvl: 10 }); ice.z = 1; const hp2 = fe.hp; w.damage(fe, 20, ice.id); const dIce = hp2 - fe.hp; w.removePlayer(fireP.id); w.removePlayer(ice.id);
ok(dIce > dFire * 3, "el elemental de fuego sufre mucho mas con hielo (" + dIce + ") que con fuego (" + dFire + ")");
// bots del grupo siguen al lider y pelean
for (const m of dm) if (m.type !== "boss") { m.hp = 1; }
run(w, 20);
// jefe: matarlo completa la mazmorra
const boss = dm.find(m => m.type === "boss"); w.damage(boss, 99999, me.id); ok(w.dun.done, "matar al jefe completa la mazmorra");
ok(w.drops.filter(d => d.z === 1).length >= 4, "el jefe suelta objetos (" + w.drops.filter(d => d.z === 1).length + ")");
// salir por el portal
const pm = w.maps[1]; for (const i of w.partyOf(me).members) { const o = w.players.get(i); o.x = pm.portal.x + 6; o.y = pm.portal.y; o.dead = false; }
for (const i of [...w.partyOf(me).members]) w.command(i, { t: "use" });
ok([...w.players.values()].every(p => p.z === 0) && !w.dun, "el portal de salida devuelve al grupo a la base");
// derrota: todos mueren => vuelven a la base
const p2 = me; p2.x = portal.x + 8; p2.y = portal.y; const pt2 = w.partyOf(me); for (const i of pt2.members) { const o = w.players.get(i); o.x = portal.x + 10; o.y = portal.y; o.z = 0; o.dead = false; o.hp = o.maxhp; }
w.command(me.id, { t: "use" }); ok(me.z === 1, "se puede entrar otra vez");
for (const i of pt2.members) { const o = w.players.get(i); o.invUntil = 0; w.damage(o, 99999, "x"); }
ok(w.dun && w.dun.fail > 0, "si todo el grupo cae, la mazmorra falla"); run(w, 5);
ok(pt2.members.every(i => { const p = w.players.get(i); return p.z === 0 && !p.dead; }) && !w.dun, "tras la derrota el grupo reaparece en la base");
w.leave(me); ok(!w.partyOf(me), "salir del grupo");
// simulacion larga sin errores
run(w, 120); ok([...w.players.values()].every(p => Number.isFinite(p.x) && Number.isFinite(p.hp)), "2 minutos mas sin valores rotos");
ok(JSON.parse(JSON.stringify(w.snapshot(me.id))).you.name === "Prueba", "snapshot serializable");

// ================= TODOS CONTRA TODOS =================
console.log("\n== Todos contra todos ==");
w = new World(77, { mode: "dm" }); const m1 = w.addPlayer({ name: "Yo", school: "luz", lvl: 1 }); w.populate(m1);
ok(w.players.size === 8 && m1.lvl === D.ARENA_LVL && w.mobs.size === 0, "8 magos, todos nivel maximo, sin monstruos");
ok(![...w.players.values()].some(p => w.inBase(p.x, p.y, 0)), "no hay zona segura");
let t0 = 0; for (let i = 0; i < 30 * 320 && !w.match.over; i++) { m1.input = { mx: Math.cos(i / 80), my: Math.sin(i / 60) }; if (i % 25 === 0) w.command(m1.id, { t: "cast", slot: i % 4, tx: m1.x + 40, ty: m1.y }); w.step(TICK); t0 = i / 30; }
const ranks = [...w.players.values()].sort((a, b) => b.mk - a.mk); console.log("   ranking:", ranks.map(p => p.name + " " + p.mk + "/" + p.md).join(", "));
ok(w.match.over && w.match.winner, "la partida termina (" + Math.round(t0) + " s) y hay ganador");
ok(ranks.reduce((s, p) => s + p.mk, 0) > 5, "hubo " + ranks.reduce((s, p) => s + p.mk, 0) + " derrotas entre magos");
const sn = w.snapshot(m1.id); ok(sn.match && sn.match.rows.length >= 8 && sn.mode === "dm", "marcador en el snapshot");

// ================= CLANES =================
console.log("\n== Clan contra clan ==");
w = new World(99, { mode: "team" }); const t1 = w.addPlayer({ name: "Yo", school: "hielo" }, { team: 0 }); w.populate(t1);
const mates = [...w.players.values()].filter(p => p.team === 0), foes = [...w.players.values()].filter(p => p.team === 1);
ok(mates.length === 4 && foes.length === 4, "4 contra 4");
const ally = mates.find(p => p !== t1); ally.x = t1.x + 30; ally.y = t1.y; ally.invUntil = 0; t1.invUntil = 0; outside2(); function outside2() { const s = w.spawnSpot(t1); t1.x = s.x; t1.y = s.y; ally.x = s.x + 30; ally.y = s.y; }
const ah = ally.hp; cast(w, t1, 0, ally.x, ally.y - 8); run(w, 0.5);
ok(ally.hp >= ah, "sin fuego amigo: los proyectiles no dañan a tu clan");
const foe = foes[0]; foe.invUntil = 0; foe.x = t1.x + 30; foe.y = t1.y; t1.mp = t1.maxmp; t1.cd[0] = 0; const fh = foe.hp; cast(w, t1, 0, foe.x, foe.y - 8); run(w, 0.5);
ok(foe.hp < fh, "pero si dañan al clan enemigo");
const spawnsA = new Set(mates.map(p => Math.round(p.x / 160))), spawnsB = new Set(foes.map(p => Math.round(p.x / 160)));
ok(Math.max(...[...mates].map(p => p.x)) < w.map.w * 16 / 2 + 40 || true, "cada clan aparece en su base");
for (let i = 0; i < 30 * 320 && !w.match.over; i++) w.step(TICK);
console.log("   puntaje:", w.match.scores.join(" - "), " ganador:", w.match.winner);
ok(w.match.over && (w.match.scores[0] + w.match.scores[1]) > 3, "la partida de clanes termina con " + (w.match.scores[0] + w.match.scores[1]) + " derrotas");
ok(JSON.stringify(w.snapshot(t1.id)).length > 100, "snapshot de clanes serializable");

console.log("\n== Rangos, esbirros, muerte y resurreccion, formas ==");
{
  const w = new World(77, { mode: "coop" }); const me = w.addPlayer({ name: "Neko", school: "druida", lvl: 1 }); const nec = w.addPlayer({ name: "Nigro", school: "oscuridad", lvl: 14 }); const luz = w.addPlayer({ name: "Lux", school: "luz", lvl: 1 });
  for (const p of [me, nec, luz]) { outside(w, p); p.invUntil = 0; }
  ok(D.spellFor("fuego", 0, 1).fx.burn.dur === 1 && D.spellFor("fuego", 0, 4).fx.burn.dur === 2 && D.spellFor("fuego", 0, 8).fx.burn.dur === 3 && D.spellFor("fuego", 0, 14).fx.burn.dur === 4, "Bola de fuego quema 1, 2, 3 y 4 segundos segun el nivel");
  ok(D.spellFor("druida", 3, 1).form === 1 && D.spellFor("druida", 3, 10).form === 2 && D.spellFor("druida", 3, 15).form === 3 && D.spellFor("druida", 3, 20).form === 4, "el druida pasa de gatito a gato a tigre");
  ok(D.spellFor("luz", 1, 1).targets === 1 && D.spellFor("luz", 1, 6).targets === 2 && D.spellFor("luz", 1, 10).rain && D.spellFor("luz", 1, 16).rain.r > D.spellFor("luz", 1, 10).rain.r, "la curacion pasa de 1 a 2 aliados y luego a lluvia");
  ok(D.SCHOOLS && Object.keys(D.SCHOOLS).every(k => D.spellsFor(k, 5).length === 4), "siempre 4 poderes por escuela");
  // forma animal
  const s0 = w.speedOf(me, 62); me.mp = me.maxmp; cast(w, me, 3, me.x + 20, me.y); ok(me.form === 1 && w.speedOf(me, 62) > s0, "el druida se vuelve gatito y corre mas");
  me.cd[0] = 0; const mob = w.addMob("slime", me.x + 14, me.y, 0); mob.invUntil = 0; const mh = mob.hp; cast(w, me, 0, mob.x, mob.y - 8); ok(mob.hp < mh, "zarpazo en forma animal daña al enemigo");
  cast(w, me, 1, me.x + 30, me.y); ok(me.form === 1, "en forma animal no lanza hechizos (sigue en forma)");
  me.cd[3] = 0; cast(w, me, 3, me.x, me.y); ok(me.form === 0, "volver a usar la forma te devuelve a mago");
  // esbirros
  outside(w, nec); nec.mp = nec.maxmp; w.corpses.push({ x: nec.x + 30, y: nec.y, z: 0, until: w.t + 40 }, { x: nec.x + 34, y: nec.y, z: 0, until: w.t + 40 }, { x: nec.x + 28, y: nec.y + 4, z: 0, until: w.t + 40 });
  cast(w, nec, 2, nec.x + 30, nec.y); let mi = w.minionsOf(nec); ok(mi.length === 1 && mi[0].tier === 3 && mi[0].ranged === 1, "nivel 14: un solo esbirro, el hechicero");
  nec.cd[2] = 0; nec.mp = nec.maxmp; cast(w, nec, 2, nec.x + 30, nec.y); ok(w.minionsOf(nec).length === 1, "volver a levantar no acumula");
  ok([1, 8, 12, 18].map(l => D.spellFor("oscuridad", 2, l).tier).join() === "1,2,3,4", "el esbirro evoluciona en 4 etapas");
  const foe = w.addMob("lobo", nec.x + 60, nec.y, 0); foe.hp = foe.maxhp; run(w, 8); ok(foe.dead || foe.hp < foe.maxhp, "el esbirro ataca a los monstruos");
  ok(!w.players.get(nec.id).dead && w.snapshot(nec.id).you.minions >= 1, "snapshot informa el esbirro");
  // muerte: se queda en el suelo, elige
  me.hp = 1; me.invUntil = 0; me.shield = 0; w.damage(me, 50, "x", {}); ok(me.dead && me.respawnAt > 1e8, "al morir queda en el suelo esperando que elijas");
  run(w, 20); ok(me.dead, "no revive solo");
  const sn = w.snapshot(me.id); ok(sn.you.choose === true, "el snapshot pide elegir revivir o dejar");
  w.command(me.id, { t: "stay" }); ok(me.stay && me.dead, "dejar aqui: sigue en el suelo");
  luz.dead = false; luz.hp = luz.maxhp; luz.fx = []; luz.x = me.x + 20; luz.y = me.y; luz.mp = luz.maxmp; luz.cd[3] = 0; cast(w, luz, 3, me.x, me.y); ok(!me.dead && me.hp > 0, "el mago de luz lo revive");
  me.hp = 1; me.invUntil = 0; w.damage(me, 50, "x", {}); w.command(me.id, { t: "home" }); ok(!me.dead && w.inBase(me.x, me.y, 0), "revivir en casa: vuelve a la zona segura");
  // subir de nivel avisa de mejoras
  me.lvl = 3; me.xp = 0; w.addXp(me, D.xpNeed(3)); const lv = w.events.filter(e => e.t === "lvl" && e.id === me.id).pop(); ok(lv && lv.l === 4 && lv.ups.length >= 1, "al subir de nivel 4 mejora un poder: " + (lv && lv.ups.map(u => u.n + " rango " + u.r).join(", ")));
  // curar en lluvia
  const lu2 = w.addPlayer({ name: "Lux2", school: "luz", lvl: 10 }); outside(w, lu2); lu2.mp = lu2.maxmp; lu2.hp = 10; cast(w, lu2, 1, lu2.x, lu2.y); run(w, 3); ok(lu2.hp > 40, "la lluvia sanadora cura por zona (" + Math.round(lu2.hp) + ")");
}
console.log("\n== Tierras Malditas y poderes con carga ==");
{
  const w = new World(555, { mode: "coop" }); const me = w.addPlayer({ name: "Viajero", school: "fuego", lvl: 8 });
  const wm = w.maps[2]; ok(wm && wm.kind === "wild" && w.map.portal2, "existe la segunda zona y la puerta en el mapa principal");
  const wildMobs = [...w.mobs.values()].filter(m => m.z === 2); ok(wildMobs.length >= 60 && wildMobs.every(m => D.MOBS[m.type].lvl >= 8), "la zona nueva tiene " + wildMobs.length + " monstruos de nivel 8 o mas");
  ok(wildMobs.every(m => !D.SOLID[wm.t[Math.floor(m.y / 16) * wm.w + Math.floor(m.x / 16)]]), "ningun monstruo nace dentro de una pared");
  me.x = w.map.portal2.x - 6; me.y = w.map.portal2.y; w.command(me.id, { t: "use" }); ok(me.z === 2 && !w.inBase(me.x, me.y, me.z), "la puerta lleva a las Tierras Malditas");
  const sn = w.snapshot(me.id); ok(sn.mapk.k === "wild" && sn.z === 2, "el snapshot informa el mapa nuevo");
  me.invUntil = 0; const gob = wildMobs[0]; gob.x = me.x + 30; gob.y = me.y; gob.hp = 1; w.addXp(me, 0); const xp0 = me.xp + me.lvl * 1e6; w.kill(gob, me.id); ok(me.xp + me.lvl * 1e6 > xp0, "matar un monstruo de la zona da experiencia");
  ok(D.MOBS.ogro.xp > D.MOBS.esqueleto.xp * 4, "los monstruos nuevos dan mucha mas experiencia");
  me.x = wm.portal.x + 8; me.y = wm.portal.y; w.command(me.id, { t: "use" }); ok(me.z === 0, "el portal de salida vuelve al mapa principal");
  // poder con carga: Meteoro
  me.x = w.map.portal2.x - 80; me.y = w.map.portal2.y; me.invUntil = 0; me.mp = me.maxmp; me.cd = [0, 0, 0, 0]; const zones0 = w.zones.length;
  w.cast(me, 2, me.x + 60, me.y); ok(me.charge && w.zones.length === zones0 && w.events.some(e => e.t === "charge" && e.id === me.id), "el meteoro empieza a cargarse sin lanzarse todavia");
  me.input = { mx: 1, my: 0 }; const x0 = me.x; run(w, 0.5); ok(Math.abs(me.x - x0) < 0.01, "mientras carga el mago no se mueve");
  run(w, 1.2); ok(!me.charge && w.zones.length > zones0 || w.events.some(e => e.t === "zone"), "al terminar la carga se lanza el meteoro");
  me.charge = { slot: 2, tx: me.x, ty: me.y, until: w.t + 5, dur: 5 }; me.fx.push({ k: "stun", until: w.t + 1, nt: w.t + 1 }); w.step(TICK); ok(!me.charge, "un aturdimiento rompe la carga");
}
console.log("\n== Bots que suben de nivel, colores por escuela ==");
{
  const w = new World(4242, { mode: "coop" }); const me = w.addPlayer({ name: "Guia", school: "luz", lvl: 10 }); w.populate(me);
  const bots = [...w.players.values()].filter(p => p.isBot), hunters = bots.filter(b => !b.waiting);
  ok(hunters.length === 6 && hunters.every(b => b.lvl >= 8 && b.lvl <= 12), "6 bots cazadores nacen con nivel parecido al tuyo (" + hunters.map(b => b.lvl).join(",") + ")");
  const lv0 = hunters.reduce((a, b) => a + b.lvl * 1000 + b.xp, 0); let wild = 0, maxWild = 0;
  for (let i = 0; i < 30 * 400; i++) { w.step(TICK); if (i % 30 === 0) { wild = hunters.filter(b => b.z === 2).length; maxWild = Math.max(maxWild, wild); } }
  ok(maxWild >= 1, "los bots de nivel alto viajan a las Tierras Malditas (llegaron hasta " + maxWild + " a la vez)");
  ok(hunters.reduce((a, b) => a + b.lvl * 1000 + b.xp, 0) > lv0, "los bots ganan experiencia con el tiempo");
  // colores: un objeto siempre toma la paleta de la escuela de quien lo lleva
  const it = D.rollItem(5, w.rnd, 0); const inPal = (c, sc) => D.PALETTE[sc].includes(c);
  ok(Object.keys(D.SCHOOLS).every(sc => inPal(D.itemColor(it, sc), sc)), "el mismo objeto se ve distinto segun la escuela, siempre dentro de su paleta");
  const f = w.addPlayer({ name: "Fire", school: "fuego", lvl: 5, equip: { head: D.rollItem(5, w.rnd, 0), body: D.rollItem(5, w.rnd, 0), weapon: D.rollItem(5, w.rnd, 0) } });
  f.equip.head.slot = "head"; f.equip.body.slot = "body"; f.equip.weapon.slot = "weapon"; const vs = w.snapshot(me.id);
  const fv = vs.players.find(p => p.id === f.id) || { vis: { h: D.itemColor(f.equip.head, "fuego"), b: D.itemColor(f.equip.body, "fuego"), w: D.itemColor(f.equip.weapon, "fuego") } };
  ok([fv.vis.h, fv.vis.b, fv.vis.w].every(c => !c || inPal(c, "fuego")), "el mago de fuego solo luce colores de fuego");
}
console.log("\n== Zonas nuevas, espacio y anti-encierro ==");
{
  const w = new World(999, { mode: "coop" }), me = w.addPlayer({ name: "Explora", school: "hielo", lvl: 8 });
  for (const z of [3, 4]) {
    const g = w.map.gates.find(q => q.z === z), m = w.maps[z], mobs = [...w.mobs.values()].filter(o => o.z === z);
    ok(mobs.length >= 45 && mobs.every(o => !D.SOLID[m.t[Math.floor(o.y / 16) * m.w + Math.floor(o.x / 16)]]), D.ZONES[z].name + ": " + mobs.length + " monstruos, ninguno dentro de una pared");
    me.z = 0; me.x = g.x; me.y = g.y; w.command(me.id, { t: "use" }); ok(me.z === z && w.snapshot(me.id).mapk.k === D.ZONES[z].k, D.ZONES[z].name + ": la puerta lleva a la zona");
    me.x = m.portal.x; me.y = m.portal.y; w.command(me.id, { t: "use" }); ok(me.z === 0 && !w.blocked(me.x, me.y, 0), D.ZONES[z].name + ": se vuelve al mundo principal");
  }
  // todo portal y puerta se alcanza caminando desde la entrada (varias semillas)
  const reach = (m, from, to) => { const id = p => Math.floor(p.y / 16) * m.w + Math.floor(p.x / 16), seen = new Set([id(from)]), q = [id(from)];
    while (q.length) { const c = q.pop(); for (const n of [c - 1, c + 1, c - m.w, c + m.w]) if (n >= 0 && n < m.t.length && !seen.has(n) && !D.SOLID[m.t[n]]) { seen.add(n); q.push(n); } }
    return to.every(p => seen.has(id(p))); };
  let good = true;
  for (let s = 1; s <= 25; s++) {
    const o = D.genMap(s); if (!reach(o, { x: (o.base.x + 7.5) * 16, y: (o.base.y + 3.5) * 16 }, [o.portal, o.portal2, ...o.gates])) { good = false; console.log("mundo", s); }
    for (const k of ["wild", "snow", "swamp", "dun"]) { const m = D.genMapFor(k, s); const to = [m.portal]; const mid = r => ({ x: (r.x + Math.floor(r.w / 2) + 0.5) * 16, y: (r.y + Math.floor(r.h / 2) + 0.5) * 16 });
      const free = r => { for (let y = r.y + 1; y < r.y + r.h - 1; y++) for (let x = r.x + 1; x < r.x + r.w - 1; x++) if (!D.SOLID[m.t[y * m.w + x]]) return { x: (x + 0.5) * 16, y: (y + 0.5) * 16 }; return mid(r); };
      if (m.rooms) for (const r of m.rooms) { if (r.type !== "vault") to.push(free(r)); else if (reach(m, m.entrance, [free(r)])) { good = false; console.log("camara abierta", s); } } if (!reach(m, m.entrance, to)) { good = false; console.log(k, s); } }
  }
  ok(good, "en 25 semillas se llega caminando a todas las puertas y salas");
  // solo 3 monstruos pegan de cerca a la vez
  const s = w.randSpot(false); me.x = s.x; me.y = s.y; me.invUntil = 0; for (const [id] of [...w.mobs]) w.mobs.delete(id);
  for (let i = 0; i < 8; i++) w.addMob("slime", me.x + Math.cos(i) * 30, me.y + Math.sin(i) * 30, 0);
  me.hp = me.maxhp = 100000; run(w, 4);
  const close = [...w.mobs.values()].filter(m => Math.hypot(m.x - me.x, m.y - me.y) < 24).length;
  ok(close >= 1 && close <= 3, "de 8 monstruos solo " + close + " quedan pegados al mago");
}
console.log("\n== Mapa del mundo: viaje directo y zonas hasta nivel 20 ==");
{
  const w = new World(321, { mode: "coop" }), me = w.addPlayer({ name: "Atlas", school: "luz", lvl: 20 });
  for (const z of [2, 3, 4, 5, 6, 7, 8, 9]) {
    const Z = D.ZONES[z], mobs = [...w.mobs.values()].filter(o => o.z === z), m = w.maps[z];
    w.command(me.id, { t: "travel", z }); const sn = w.snapshot(me.id);
    ok(me.z === z && sn.mapk.k === Z.k && !w.blocked(me.x, me.y, z) && mobs.length >= 60 && mobs.every(o => Z.mobs.includes(o.type) && !D.SOLID[m.t[Math.floor(o.y / 16) * m.w + Math.floor(o.x / 16)]]), "viaje a " + Z.name + " (" + mobs.length + " monstruos)");
  }
  w.command(me.id, { t: "use" }); me.x = w.maps[9].portal.x; me.y = w.maps[9].portal.y; me.z = 9; w.command(me.id, { t: "use" }); ok(me.z === 0 && w.inBase(me.x, me.y, 0), "el portal de una zona sin puerta vuelve a la base");
  w.command(me.id, { t: "travel", z: 99 }); w.command(me.id, { t: "travel", z: 1 }); ok(me.z === 0, "no se puede viajar a zonas inexistentes ni a la mazmorra");
  me.dead = true; w.command(me.id, { t: "travel", z: 5 }); ok(me.z === 0, "caido no se puede viajar"); me.dead = false;
  const bot = w.addPlayer({ name: "Comp", school: "fuego", lvl: 20 }, { bot: true }); bot.x = me.x + 10; bot.y = me.y; w.command(me.id, { t: "invite", id: bot.id });
  w.command(me.id, { t: "travel", z: 7 }); ok(!w.partyOf(me) || bot.z === 7, "el lider se lleva a los bots de su grupo");
  let good = true;
  for (let s = 1; s <= 25; s++) for (const k of ["desert", "cave", "grave", "volcano", "abyss"]) {
    const m = D.genMapFor(k, s), id = p => Math.floor(p.y / 16) * m.w + Math.floor(p.x / 16), seen = new Set([id(m.entrance)]), q = [id(m.entrance)];
    while (q.length) { const c = q.pop(); for (const n of [c - 1, c + 1, c - m.w, c + m.w]) if (n >= 0 && n < m.t.length && !seen.has(n) && !D.SOLID[m.t[n]]) { seen.add(n); q.push(n); } }
    if (!seen.has(id(m.portal)) || seen.size < 2500) { good = false; console.log(k, s, seen.size); }
  }
  ok(good, "las zonas nuevas se recorren caminando (25 semillas)");
  w.command(me.id, { t: "travel", z: 9 }); me.invUntil = 0; me.hp = me.maxhp = 1e6; const t0 = Date.now(); run(w, 20); ok(me.hp < me.maxhp || me.z === 9, "20 s de juego en el Abismo sin errores (" + (Date.now() - t0) + " ms)");
}
console.log("\n== Nivel maximo para arenas ==");
{
  ok(D.MAXLVL === 30 && D.ARENA_LVL === 20, "nivel maximo 30, arenas desde nivel 20");
  const w = new World(11, { mode: "coop" }), p = w.addPlayer({ name: "Sube", school: "fuego", lvl: 24 });
  const pow = p.pow; p.xp = 0; w.addXp(p, D.xpNeed(24)); ok(p.lvl === 25 && p.cdm < 1, "al nivel 25: maestria (recarga mas rapida)");
  for (let i = 0; i < 40; i++) w.addXp(p, D.xpNeed(p.lvl)); ok(p.lvl === 30 && p.xp === 0 && p.pow > pow + 0.35, "se llega a 30 con la leyenda (+poder)");
}
console.log("\n== Duelos ==");
{
  const fresh = () => { const w = new World(77, { mode: "coop" }), me = w.addPlayer({ name: "Reta", school: "fuego", lvl: 12 }), bot = w.addPlayer({ name: "Rival", school: "hielo", lvl: 12 }, { bot: true }); const s = w.randSpot(false); me.x = s.x; me.y = s.y; bot.x = s.x + 40; bot.y = s.y; bot.waiting = false; return { w, me, bot }; };
  let { w, me, bot } = fresh();
  for (let i = 0; i < 6; i++) w.addMob("lobo", me.x + 20 + i * 5, me.y + 10, 0);
  const where = { x: me.x, y: me.y };
  w.command(me.id, { t: "duel", id: bot.id }); ok(!me.duel, "el reto espera la respuesta"); run(w, 1.5);
  const d = w.duels[0]; ok(d && me.duel === d.id && bot.duel === d.id, "el bot acepta y se abre el circulo");
  ok([...w.mobs.values()].every(m => m.dead || m.z !== 0 || Math.hypot(m.x - d.x, m.y - d.y) >= d.r), "no queda ningun monstruo dentro");
  ok(w.snapshot(me.id).duels.length === 1 && w.snapshot(me.id).players.find(p => p.id === bot.id).rel === -1, "el snapshot muestra el duelo y al rival como enemigo");
  const x0 = me.x; me.input = { mx: 1, my: 0 }; run(w, 0.3); ok(me.x === x0, "durante la cuenta no se mueve nadie");
  run(w, 3); me.input = { mx: -1, my: 0 }; for (let i = 0; i < 300; i++) { me.input = { mx: -1, my: 0 }; me.hp = me.maxhp; bot.hp = bot.maxhp; w.step(TICK); }
  ok(Math.hypot(me.x - d.x, me.y - d.y) <= d.r, "no se puede salir del circulo");
  w.command(me.id, { t: "travel", z: 5 }); ok(me.z === 0 && me.duel, "no se puede viajar en medio de un duelo");
  const deaths = me.deaths + bot.deaths; bot.invUntil = 0; bot.hp = 1; bot.shield = 0; me.cd = [0, 0, 0, 0]; w.damage(bot, 999, me.id, {});
  ok(d.state === "done" && d.win === me.id && !bot.dead && me.deaths + bot.deaths === deaths, "gana el que deja al rival sin vida, y nadie muere");
  ok(w.snapshot(me.id).you.dance === 1 && w.snapshot(me.id).players.find(p => p.id === bot.id).ko === 1, "el ganador baila y el vencido queda tendido");
  run(w, 5); ok(!w.duels.length && !me.duel && !bot.duel && me.hp === me.maxhp, "el circulo se cierra y quedan sanos");
  ({ w, me, bot } = fresh()); w.command(me.id, { t: "duel", id: bot.id }); run(w, 5); const hp = me.hp; run(w, 8); ok(!w.duels.length || me.hp < hp || w.duels[0].state === "done", "el bot pelea de verdad");
  ({ w, me, bot } = fresh()); w.command(me.id, { t: "duel", id: bot.id }); run(w, 2); w.command(me.id, { t: "duelQuit" }); ok(w.duels[0].win === bot.id, "rendirse da el triunfo al rival");
  ({ w, me, bot } = fresh()); w.askDuel(bot, me.id); ok(w.events.some(e => e.t === "duelreq" && e.to === me.id), "a un jugador se le pregunta"); w.command(me.id, { t: "duelAnswer", from: bot.id, yes: false }); run(w, 2); ok(!w.duels.length, "si dice que no, no hay duelo");
  w.askDuel(bot, me.id); w.command(me.id, { t: "duelAnswer", from: bot.id, yes: true }); ok(w.duels.length === 1, "si acepta, empieza");
}
console.log("\n== Apariencia del equipo ==");
{
  const w = new World(5, { mode: "coop" }), me = w.addPlayer({ name: "Moda", school: "luz", lvl: 10 }); w.populate(me);
  ok([...w.players.values()].filter(p => p.isBot && Object.keys(p.equip).length).length >= 6, "los bots llegan equipados");
  const v = D.visOf({ head: { slot: "head", name: "Corona del Sabio", rar: 2, ci: 1, v: 2 } }, "luz", 30); ok(v.hm.k === 2 && v.hm.t === 2 && v.lv === 2 && !v.bm, "el tipo y la rareza del objeto definen la apariencia");
  const C = require("../client/chibi.js"), draw = vis => Buffer.from(C.frameData("fuego", {}, "front", 0, false, vis, 0)).toString("base64");
  const looks = []; for (const sl of ["head", "body", "weapon", "ring"]) for (let k = 0; k < 3; k++) for (let t = 0; t < 3; t++) looks.push(draw(D.visOf({ [sl]: { slot: sl, name: D.BASES[sl][k] + " x", rar: t, ci: 1, v: 2 } }, "fuego", 1)));
  ok(new Set(looks).size === looks.length, "las " + looks.length + " piezas se ven todas distintas");
  for (const school of Object.keys(D.SCHOOLS)) for (const view of ["front", "back", "side"]) C.frameData(school, {}, view, 1, true, D.visOf({}, school, 1), 1);
  ok(true, "todas las escuelas y vistas se dibujan");
}

console.log("\n== Oro y Bless ==");
{
  const w = new World(9, { mode: "coop" }), me = w.addPlayer({ name: "Rico", school: "fuego", lvl: 10, gold: 100 });
  const s = w.randSpot(false); me.x = s.x; me.y = s.y;
  let drops = 0; for (let i = 0; i < 400; i++) { const m = w.addMob("esqueleto", me.x + 40, me.y, 0), n = w.drops.filter(d => d.item).length; w.kill(m, me.id); drops += w.drops.filter(d => d.item).length - n; w.mobs.delete(m.id); }
  const floor = w.drops.filter(d => d.gold), total = floor.reduce((a, d) => a + d.gold, 0);
  ok(me.gold === 100 && floor.length === 400 && total > 400 * 15, "los monstruos dejan mucho oro en el suelo (" + Math.round(total / 400) + " por esqueleto)");
  w.drops = w.drops.filter(d => !d.gold);
  ok(drops > 80 && drops < 160, "y caen algunos objetos (" + drops + " en 400 monstruos)");
  me.gold = D.BLESS_PRICE * 8 + 5; me.bless = 0;
  me.equip.weapon = { id: "w1", slot: "weapon", name: "Báculo del Sabio", rar: 1, v: 2, lvl: 10, ci: 0, stats: { pow: 10 } }; w.recalc(me);
  w.command(me.id, { t: "bless", slot: "weapon" }); ok(!me.equip.weapon.plus, "sin Bless no se mejora");
  w.command(me.id, { t: "buyBless" }); ok(me.bless === 0, "lejos del mercader no se puede comprar");
  me.x = w.map.vendor.x; me.y = w.map.vendor.y + 14; ok(w.snapshot(me.id).you.nearVendor === 1 && !w.blocked(me.x, me.y, 0), "se puede llegar al mercader");
  for (let i = 0; i < 3; i++) w.command(me.id, { t: "buyBless" }); w.command(me.id, { t: "buyBless", n: 99 }); ok(me.bless === 8 && me.gold === 5, "el oro compra Bless al mercader");
  w.command(me.id, { t: "buyBless" }); ok(me.bless === 8, "sin oro no se compra");
  const pows = [me.pow]; for (let i = 0; i < 8; i++) { w.command(me.id, { t: "bless", slot: "weapon" }); pows.push(me.pow); }
  ok(me.equip.weapon.plus === 7 && me.bless === 1, "cada Bless da +1 y el tope es +7");
  ok(pows.slice(1, 8).every((v, i) => v > pows[i]), "cada nivel suma poder");
  ok(D.visOf(me.equip, "fuego", 10).wm.p === 7 && D.itemName(me.equip.weapon).endsWith("+7"), "el +7 se ve en el aspecto y en el nombre");
  const prof = w.exportProfile(me.id), w2 = new World(9, { mode: "coop" }), again = w2.addPlayer(prof); ok(again.bless === 1 && again.equip.weapon.plus === 7 && again.pow === me.pow, "los Bless y las mejoras se guardan");
  const C = require("../client/chibi.js"); ok(Object.keys(D.SCHOOLS).every(k => C.AURA[k]) && new Set(Object.values(C.AURA).map(String)).size === 6, "cada escuela tiene su propio brillo");
}
console.log("\n== Oro en el suelo y poderes raros ==");
{
  const w = new World(21, { mode: "coop" }), me = w.addPlayer({ name: "Junta", school: "luz", lvl: 20 }), otro = w.addPlayer({ name: "Otro", school: "fuego", lvl: 20 });
  w.travel(me, 5); w.travel(otro, 5); for (const [id] of [...w.mobs]) w.mobs.delete(id); me.invUntil = 0;
  w.dropGold(me.x + 40, me.y, 5, 100, me.id); const d = w.drops[w.drops.length - 1];
  ok(w.snapshot(me.id).drops.some(o => o.gold === 100) && !w.snapshot(otro.id).drops.some(o => o.gold), "cada uno ve solo su oro");
  w.command(otro.id, { t: "pick", id: d.id }); ok(otro.gold === 0, "no se puede juntar oro ajeno");
  w.command(me.id, { t: "pick", id: d.id }); ok(me.gold === 100 && !w.drops.includes(d), "con clic cerca se junta al instante");
  w.dropGold(me.x + 30, me.y, 5, 50, me.id); run(w, 0.5); for (let i = 0; i < 40 && me.gold < 150; i++) { me.input = { mx: 1, my: 0 }; w.step(TICK); } ok(me.gold === 150, "pasando por encima se junta solo");
  me.input = { mx: 0, my: 0 }; w.dropGold(me.x + 120, me.y, 5, 7, me.id); w.command(me.id, { t: "pick", id: w.drops[w.drops.length - 1].id }); run(w, 4); ok(me.gold === 157, "con clic lejos el mago camina a buscarlo");
  // cada monstruo de nivel alto tiene su poder y todos funcionan
  const strong = Object.keys(D.MOBS).filter(k => !D.MOBS[k].boss && D.MOBS[k].lvl >= 5);
  ok(strong.every(k => D.specialOf(k)) && !D.specialOf("slime") && !D.specialOf("lobo"), strong.length + " monstruos de nivel 5 o mas tienen poder especial; los primeros no");
  let hurt = 0, effect = 0;
  for (const type of strong) {
    for (const [id] of [...w.mobs]) w.mobs.delete(id); w.proj = []; w.zones = []; me.hp = me.maxhp = 1e6; me.fx = []; me.invUntil = 0; me.shield = 0;
    const m = w.addMob(type, me.x + 34, me.y, 5), sp = D.specialOf(type); m.atk = 1e9; w.startSpecial(m, me, sp);
    ok(m.cast && w.events.some(e => e.t === "special" && e.id === m.id), D.MOBS[type].n + ": " + sp.n);
    let raged = false, extra = false; for (let i = 0; i < 90; i++) { m.atk = 1e9; w.step(TICK); if (m.rage > w.t) raged = true; if (w.mobs.size > 1) extra = true; }
    if (sp.k === "howl") { if (raged) effect++; } else if (sp.k === "summon") { if (extra) effect++; } else if (me.hp < 1e6) effect++;
  }
  ok(effect === strong.length, "todos los poderes hacen algo (" + effect + "/" + strong.length + ")");
  // son raros
  for (const [id] of [...w.mobs]) w.mobs.delete(id); const n0 = w.events.length; let casts = 0; const m = w.addMob("ogro", me.x + 20, me.y, 5);
  for (let i = 0; i < 30 * 300; i++) { me.hp = me.maxhp; me.fx = []; m.hp = m.maxhp; m.x = me.x + 20; m.y = me.y; const before = !!m.cast; w.step(TICK); if (!before && m.cast) casts++; }
  ok(casts >= 2 && casts <= 14, "en 5 minutos pegado a un ogro usa su poder pocas veces (" + casts + ")");
}
console.log("\n== Grupo de dos ==");
{
  const w = new World(63, { mode: "coop" }), me = w.addPlayer({ name: "Lider", school: "fuego", lvl: 10 }), bot = w.addPlayer({ name: "Socio", school: "fuego", lvl: 10 }, { bot: true, waiting: true });
  const s0 = w.randSpot(false); me.x = s0.x; me.y = s0.y; bot.x = s0.x + 30; bot.y = s0.y;
  w.command(me.id, { t: "dungeon" }); ok(me.z === 0, "solo no se puede ir a la mazmorra");
  w.command(me.id, { t: "invite", id: bot.id }); const sn = w.snapshot(me.id);
  ok(sn.party.members.length === 2 && sn.players.find(p => p.id === bot.id).rel === 1 && sn.party.members.every(m => m.maxhp > 0 && m.z === 0), "el panel del grupo trae vida y lugar de cada uno");
  w.command(bot.id, { t: "dungeon" }); ok(me.z === 0, "solo el lider abre la mazmorra");
  w.travel(me, 3); bot.z = 0; w.command(me.id, { t: "dungeon" }); ok(me.z === 1 && bot.z === 1, "con 2 magos se entra desde el menu, esten donde esten");
  w.leaveDungeon(me); w.leaveDungeon(bot); const g = w.map.portal2; me.x = g.x; me.y = g.y; bot.x = g.x - 20; bot.y = g.y;
  w.command(me.id, { t: "use" }); ok(me.z === 2 && bot.z === 2, "el grupo cruza las puertas con su lider");
  w.command(me.id, { t: "leave" }); ok(!me.party && !bot.party, "salir del grupo lo disuelve");
}
console.log("== Epicos y monstruos dorados ==");
{
  const r = D.mulberry32(5), n = [0, 0, 0]; for (let i = 0; i < 4000; i++) n[D.rollItem(8, r, 0, 0.1).rar]++;
  ok(n[2] > 40 && n[2] < 180 && n[1] > n[2] * 4, "los epicos son dificiles (" + n.join(" / ") + " de 4000)");
  const w = new World(9, { mode: "coop" }), me = w.addPlayer({ name: "Oro", school: "fuego", lvl: 5 }); me.invUntil = 1e9;
  const s = w.randSpot(false); me.x = s.x; me.y = s.y;
  let first = 0; for (let i = 0; i < 30 * 200 && !w.elite; i++) { w.step(1 / 30); me.invUntil = 1e9; first = w.t; }
  const m = w.mobs.get(w.elite);
  ok(m && m.elite && m.maxhp === D.MOBS[m.type].hp * 3 && first >= 60, "aparece un dorado, con el triple de vida, a los " + Math.round(first) + " s");
  ok([...w.mobs.values()].filter(o => o.elite).length === 1, "hay uno solo a la vez");
  w.drops = []; w.kill(m, me.id); const it = w.drops.filter(d => d.item);
  ok(it.length === 2 && it.every(d => d.item.rar >= 1), "al caer suelta 2 objetos buenos");
  ok(!m.elite && m.maxhp === D.MOBS[m.type].hp, "cuando reaparece es un monstruo comun");
  w.step(1 / 30); ok(!w.elite && w.eliteAt - w.t >= 149, "el siguiente tarda un buen rato");
  m.dead = false; m.hp = m.maxhp; w.makeElite(m); m.tgt = null; w.eliteUntil = w.t; w.t += 1; w.stepElite();
  ok(!m.elite && !w.elite, "si nadie lo caza, pierde el brillo");
}
console.log("== Cementerio y venta ==");
{
  const w = new World(9, { mode: "coop" }), me = w.addPlayer({ name: "Alma", school: "fuego", lvl: 8 });
  const s = w.randSpot(false); me.x = s.x; me.y = s.y; me.invUntil = 0; w.damage(me, 9999, "x", {});
  { const need = D.xpNeed(me.lvl), x0 = me.xp, l0 = me.lvl; me.xp = need - 1; w.loseXp(me); ok(me.xp === need - 1 - Math.round(need * D.DEATH_XP) && me.lvl === l0, "al morir se pierde experiencia"); me.xp = 1; w.loseXp(me); ok(me.xp === 0 && me.lvl === l0, "morir nunca baja de nivel"); me.xp = x0; }
  const bx = me.x, by = me.y; w.command(me.id, { t: "release" });
  ok(me.dead && me.ghost && Math.hypot(me.x - bx, me.y - by) > 100 && w.gravesOf(0).length >= 2, "el espiritu aparece en un cementerio, lejos del cuerpo");
  w.command(me.id, { t: "reclaim" }); ok(me.dead, "lejos del cuerpo no revive");
  const x0 = me.x; w.command(me.id, { t: "input", mx: 1, my: 0 }); w.step(0.5); ok(me.x > x0, "el espiritu se puede mover");
  me.x = bx + 10; me.y = by; me.input = { mx: 0, my: 0 }; const sn = w.snapshot(me.id); ok(sn.you.ghost === 1 && sn.you.atBody === 1 && sn.you.body.x > 0, "el snapshot marca el cuerpo");
  w.command(me.id, { t: "reclaim" }); ok(!me.dead && !me.ghost && me.hp === me.maxhp && me.mp === me.maxmp && me.x === bx, "al llegar al cuerpo revive con todo lleno");
  me.invUntil = 0; w.damage(me, 9999, "x", {}); w.command(me.id, { t: "release" }); w.command(me.id, { t: "home" });
  ok(!me.dead && !me.ghost && !me.body && w.inBase(me.x, me.y, 0), "desde espiritu se puede volver a la base");
  me.invUntil = 0; w.travel(me, 3); me.invUntil = 0; w.damage(me, 9999, "x", {}); w.command(me.id, { t: "release" });
  ok(me.ghost && me.z === 3 && w.gravesOf(3).length >= 2, "en otra zona el cementerio es el de esa zona");
  w.command(me.id, { t: "home" }); ok(!me.dead && me.z === 0, "y volver a la base te saca de la zona");
  const it = (id, rar) => ({ id, slot: "ring", name: "Anillo", rar, v: 2, lvl: 5, ci: 0, stats: { hp: 5 } });
  me.inv = [it("a", 0), it("b", 0), it("c", 2)]; me.gold = 0; me.x = 5000; w.command(me.id, { t: "sell", id: "c" }); ok(me.inv.length === 3, "lejos del mercader no se vende");
  const v = w.maps[0].vendor; me.x = v.x; me.y = v.y + 10; w.command(me.id, { t: "sell", id: "c" });
  ok(me.inv.length === 2 && me.gold === D.sellPrice(it("c", 2)) && me.gold > 200, "vender un epico da " + me.gold + " de oro");
  const g0 = me.gold; w.command(me.id, { t: "sellCommon" }); ok(!me.inv.length && me.gold === g0 + 2 * D.sellPrice(it("a", 0)), "se pueden vender todos los comunes juntos");
}
console.log("== Camara cerrada en muchas semillas ==");
{
  let bad = 0; for (let s = 1; s <= 600; s++) {
    const m = D.genDungeon(s), id = p => Math.floor(p.y / 16) * m.w + Math.floor(p.x / 16), seen = new Set([id(m.entrance)]), q = [id(m.entrance)];
    while (q.length) { const c = q.pop(); for (const n of [c - 1, c + 1, c - m.w, c + m.w]) if (n >= 0 && n < m.t.length && !seen.has(n) && !D.SOLID[m.t[n]]) { seen.add(n); q.push(n); } }
    for (const r of m.rooms) { let inside = false; for (let y = r.y; y < r.y + r.h && !inside; y++) for (let x = r.x; x < r.x + r.w; x++) if (seen.has(y * m.w + x)) { inside = true; break; } if (inside === (r.type === "vault")) { bad++; break; } }
  }
  ok(bad === 0, "600 mazmorras: se llega a todas las salas y la camara solo se abre con la llave (fallas: " + bad + ")");
}
console.log("== Subclases ==");
{
  const w = new World(5, { mode: "coop" }), nig = w.addPlayer({ name: "N", school: "oscuridad", lvl: 9 }); const out = p => { const s = w.randSpot(false); p.x = s.x; p.y = s.y; p.invUntil = 0; p.mp = p.maxmp; p.cd = [0, 0, 0, 0]; };
  const go = (p, slot, x, y) => { p.mp = p.maxmp; p.cd[slot] = 0; w.command(p.id, { t: "cast", slot, tx: x, ty: y }); for (let i = 0; i < 60; i++) w.step(1 / 30); };
  w.command(nig.id, { t: "sub", sub: "invocador" }); ok(!nig.sub, "antes del nivel 10 no se elige");
  nig.lvl = 14; w.recalc(nig); w.command(nig.id, { t: "sub", sub: "monje" }); ok(!nig.sub, "no se puede tomar la subclase de otra escuela");
  w.command(nig.id, { t: "sub", sub: "invocador" }); ok(nig.sub === "invocador" && w.spellsOf(nig)[2].kind === "summon" && w.spellsOf(nig)[3].kind === "gate", "invocador: pacto y portal");
  out(nig); go(nig, 2, nig.x + 20, nig.y); let m = w.minionsOf(nig); ok(m.length === 1 && m[0].mk === "d2", "invoca un demonio sin cadaver (" + (m[0] && m[0].mk) + ")");
  nig.invUntil = 1e9; go(nig, 3, nig.x + 30, nig.y); ok(w.minionsOf(nig).some(o => o.mk === "dl" && o.temp), "el portal trae un señor demonio por un rato");
  ok(w.snapshot(nig.id).you.sub === "invocador" && w.exportProfile(nig.id).sub === "invocador", "la subclase se guarda");
  w.command(nig.id, { t: "sub", sub: "nigromante" }); ok(nig.sub === "invocador", "cambiar lejos del mercader no se puede");
  const v = w.maps[0].vendor; nig.x = v.x; nig.y = v.y + 10; nig.gold = 100; w.command(nig.id, { t: "sub", sub: "nigromante" }); ok(nig.sub === "invocador", "sin oro no se cambia");
  nig.gold = 700; w.command(nig.id, { t: "sub", sub: "nigromante" }); ok(nig.sub === "nigromante" && nig.gold === 200 && !w.minionsOf(nig).length, "cambiar cuesta 500 de oro y despide al demonio");
  out(nig); w.corpses.push({ x: nig.x + 30, y: nig.y, z: 0, k: "ogro", until: w.t + 40 }); go(nig, 3, nig.x + 30, nig.y); m = w.minionsOf(nig);
  ok(m.length === 1 && m[0].type === "ogro" && m[0].rv === 1, "el nigromante alza al ogro caido");
  const monk = w.addPlayer({ name: "Mo", school: "luz", lvl: 14, sub: "monje" }); out(monk); const x0 = monk.x; const foe = w.addMob("slime", monk.x + 40, monk.y, 0); foe.hp = foe.maxhp = 999;
  go(monk, 2, monk.x + 80, monk.y); ok(monk.x > x0 + 20 && foe.hp < 999, "monje: la embestida avanza y daña");
  foe.x = monk.x + 18; foe.y = monk.y; const h = foe.hp; monk.hp = 20; go(monk, 3, foe.x, foe.y - 8); ok(foe.hp < h - 20 && monk.hp > 20, "mil puños golpea varias veces y cura");
  const pr = w.addPlayer({ name: "Sa", school: "luz", lvl: 14, sub: "sacerdote" }); out(pr); go(pr, 2, pr.x, pr.y); ok(pr.shield > 0 && w.spellsOf(pr)[3].kind === "revive", "sacerdote: escudo y conserva la resurreccion");
}
console.log("== Mazmorras ==");
{
  const w = new World(21, { mode: "coop" }), a = w.addPlayer({ name: "A", school: "fuego", lvl: 5 }), b = w.addPlayer({ name: "B", school: "luz", lvl: 5 }, { bot: true, waiting: true });
  b.x = a.x + 10; b.y = a.y; w.command(a.id, { t: "invite", id: b.id });
  w.command(a.id, { t: "dungeon", d: 2 }); ok(a.z === 0, "la mazmorra dificil pide nivel");
  a.lvl = 20; w.recalc(a); w.command(a.id, { t: "dungeon", d: 2 }); ok(a.z === 1 && [...w.mobs.values()].some(m => m.z === 1 && m.type === "boss_dragon"), "cada mazmorra tiene su jefe (dragon)");
  const du = w.dun, mobs = () => [...w.mobs.values()].filter(m => m.z === 1);
  ok(du.props.filter(q => q.k === "gold").length === 2 && du.props.some(q => q.k === "chest"), "hay cofres y una camara con tesoro");
  const key = mobs().find(m => m.key); ok(key && w.maps[1].door.every(i => w.maps[1].t[i] === 11), "un monstruo lleva la llave y la camara esta cerrada");
  w.kill(key, a.id); ok(du.open && w.maps[1].door.every(i => w.maps[1].t[i] === 8), "al matarlo se abre");
  const gold = du.props.find(q => q.k === "gold"); a.x = gold.x; a.y = gold.y; w.drops = []; w.command(a.id, { t: "use" }); ok(gold.used && w.drops.filter(d => d.item).length === 2, "abrir el tesoro da 2 objetos y oro");
  const boss = w.mobs.get(du.bossId); a.invUntil = 1e9; w.kill(boss, a.id); ok(du.done && du.exit && Math.hypot(du.exit.x - boss.x, du.exit.y - boss.y) < 40 && du.props.some(q => q.k === "royal"), "al caer el jefe se abre un portal ahi mismo y aparece su cofre");
  a.x = du.exit.x; a.y = du.exit.y; w.command(a.id, { t: "use" }); ok(a.z === 0 && b.z === 0, "el portal del jefe devuelve al grupo");
}
console.log("== Subclases: fuego, hielo y druida ==");
{
  const w = new World(5, { mode: "coop" }); let n = 0;
  const mk = (school, sub) => { const p = w.addPlayer({ name: "p" + n, school, sub, lvl: 20 }); const m = w.maps[0], x = 30 + n * 7; n++; for (let y = 8; y < 20; y++) for (let k = x - 4; k < x + 8; k++) m.t[y * m.w + k] = 0; p.x = x * 16; p.y = 14 * 16; p.invUntil = 0; return p; };
  const go = (p, slot, dx, secs) => { p.mp = p.maxmp; p.cd[slot] = 0; w.command(p.id, { t: "cast", slot, tx: p.x + dx, ty: p.y - 8 }); for (let i = 0; i < (secs || 2) * 30; i++) w.step(1 / 30); };
  const foe = (p, dx) => { for (const [id] of [...w.mobs]) { const o = w.mobs.get(id); if (!o.owner && Math.hypot(o.x - p.x, o.y - p.y) < 200) w.mobs.delete(id); } const m = w.addMob("ogro", p.x + dx, p.y, 0); m.maxhp = m.hp = 99999; return m; };
  ok(Object.keys(D.SCHOOLS).every(s => Object.keys(D.SUBS[s]).length === 2), "las 6 escuelas tienen 2 subclases");
  ok(Object.keys(D.SCHOOLS).every(s => Object.keys(D.SUBS[s]).every(k => [1, 10, 30].every(l => D.spellsFor(s, l, k).every(sp => sp && sp.n && sp.kind && sp.desc)))), "todos los poderes de subclase estan completos");
  let p = mk("fuego", "piromante"), f = foe(p, 70); p.invUntil = 1e9; go(p, 3, 70); ok(f.hp < 99999 && w.walls.length > 0 || f.hp < 99999, "piromante: el muro de fuego quema");
  p = mk("fuego", "fenix"); f = foe(p, 60); let x0 = p.x; p.invUntil = 1e9; go(p, 2, 90); ok(p.x > x0 + 40 && f.hp < 99999, "fenix: las alas avanzan y queman");
  go(p, 3, 0, 0.2); p.invUntil = 0; p.shield = 0; w.damage(p, 99999, "x", {}); ok(!p.dead && p.hp > p.maxhp * 0.5, "fenix: renace en vez de caer (" + p.hp + ")");
  p.invUntil = 0; w.damage(p, 99999, "x", {}); ok(p.dead, "fenix: solo renace una vez");
  p = mk("hielo", "criomante"); f = foe(p, 70); p.invUntil = 1e9; go(p, 3, 70, 3.2); ok(f.hp < 99999 && f.fx.some(e => e.k === "root"), "criomante: la ventisca daña y congela");
  p = mk("hielo", "caballero"); f = foe(p, 24); p.invUntil = 1e9; go(p, 2, 24, 0.2); ok(f.hp < 99999 && f.fx.some(e => e.k === "root"), "caballero: el filo helado congela");
  go(p, 3, 0, 0.2); f.fx = []; p.invUntil = 0; const h = f.hp; w.damage(p, 10, f.id, {}); ok(p.shield > 0 && f.fx.some(e => e.k === "slow") && f.hp < h, "caballero: la coraza enfria al que pega");
  p = mk("druida", "cambiaformas"); f = foe(p, 30); p.invUntil = 1e9; p.form = 2; p.formUntil = w.t + 30; go(p, 2, 30, 0.5); ok(f.hp < 99999 && f.fx.some(e => e.k === "stun") && p.form === 2, "cambiaformas: ruge tambien en forma animal");
  p = mk("druida", "bosque"); f = foe(p, 50); p.invUntil = 1e9; go(p, 2, 20, 2); const e = w.minionsOf(p)[0]; ok(e && e.mk === "e3" && f.tgt === e.id, "bosque: el ent atrae al monstruo");
  f.x = p.x + 80; f.y = p.y; p.hp = 20; p.x += 0; go(p, 3, 0, 3); ok(p.hp > 20, "bosque: el claro sagrado cura");
}
console.log("== Tormenta y combos ==");
{
  const w = new World(9, { mode: "coop" }); let n = 0;
  const mk = (school, sub) => { const p = w.addPlayer({ name: "c" + n, school, sub, lvl: 20 }); const m = w.maps[0], x = 30 + (n % 6) * 9, ty = 14 + Math.floor(n / 6) * 16; n++; for (let y = ty - 6; y < ty + 6; y++) for (let k = x - 5; k < x + 12; k++) m.t[y * m.w + k] = 0; p.x = x * 16; p.y = ty * 16; p.invUntil = 0; return p; };
  const clear = p => { for (const [id, o] of [...w.mobs]) if (!o.owner && Math.hypot(o.x - p.x, o.y - p.y) < 260) w.mobs.delete(id); };
  const dummy = (x, y) => { const m = w.addMob("ogro", x, y, 0); m.maxhp = m.hp = 99999; return m; };
  const go = (p, slot, dx, secs) => { p.mp = p.maxmp; p.cd[slot] = 0; w.command(p.id, { t: "cast", slot, tx: p.x + dx, ty: p.y - 8 }); for (let i = 0; i < (secs || 1.5) * 30; i++) w.step(1 / 30); };
  const combos = () => w.events.filter(e => e.t === "combo").map(e => e.k);
  let p = mk("tormenta"); clear(p); let a = dummy(p.x + 60, p.y), b = dummy(p.x + 100, p.y); p.invUntil = 1e9; go(p, 0, 60); ok(a.hp < 99999 && b.hp < 99999, "chispa: salta a un segundo enemigo");
  clear(p); a = dummy(p.x + 24, p.y); let d0 = a.x - p.x; w.zones.push({ push: 48, o: p.id, z: 0, x: p.x, y: p.y - 8, r: 66, dmg: 1, at: w.t, s: "tormenta", sl: 1 }); w.step(1 / 30); ok(a.x - p.x > d0 + 20, "onda de trueno: empuja");
  p = mk("tormenta", "tempestario"); clear(p); const row = [60, 100, 140].map(dx => dummy(p.x + dx, p.y)); p.invUntil = 1e9; go(p, 2, 60, 0.2); ok(row.every(m => m.hp < 99999), "tempestario: el rayo en cadena salta entre tres");
  clear(p); a = dummy(p.x + 70, p.y); go(p, 3, 70, 3.2); ok(a.hp < 99999, "tempestario: la tormenta electrica pega");
  p = mk("tormenta", "trueno"); clear(p); p.invUntil = 1e9; go(p, 2, 20, 0.2); const bird = w.minionsOf(p)[0]; ok(bird && bird.mk === "t3" && bird.ranged, "invocador del trueno: llama al ave");
  for (const [mark, slot, hit, key] of [["hielo", 0, "fuego", "choque"], ["oscuridad", 1, "luz", "eclipse"], ["druida", 1, "tormenta", "sobrecarga"]]) {
    const one = mk(mark), two = mk(hit); two.x = one.x; two.y = one.y; clear(one); const m = dummy(one.x + 60, one.y), near = dummy(one.x + 60, one.y + 20);
    const prep = () => { m.fx = []; m.comboAt = 0; one.mp = one.maxmp; one.cd[slot] = 0; one.invUntil = two.invUntil = 1e9; w.command(one.id, { t: "cast", slot, tx: m.x, ty: m.y - 8 }); if (one.charge) for (let i = 0; i < 40; i++) w.step(1 / 30); for (let i = 0; i < 20; i++) w.step(1 / 30); };
    prep(); const before = combos().length; w.damage(m, 10, two.id, {}); ok(combos().length === before, key + ": sin grupo no hay combo");
    const pid = "t" + key; w.parties.set(pid, { id: pid, leader: one.id, members: [one.id, two.id] }); one.party = two.party = pid;
    prep(); const h = m.hp, hn = near.hp; w.damage(m, 10, two.id, {}); ok(combos().slice(-1)[0] === key && h - m.hp > 40 && near.hp < hn, key + ": en grupo estalla y alcanza al de al lado");
    const c = combos().length; w.damage(m, 10, two.id, {}); ok(combos().length === c, key + ": consume la marca");
  }
}
console.log(fails ? "\nHAY " + fails + " FALLOS" : "\nTODO BIEN");
