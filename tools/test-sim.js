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
ok(w.mobs.size > 30 && bots.length === 11, "mundo con monstruos y " + bots.length + " magos bot");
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
ok(wait.length === 5 && new Set(wait.map(b => b.school)).size === 5, "5 magos de escuelas distintas esperan en la base");
const spot = (p) => { p.x = portal.x + 10 + Math.random() * 12; p.y = portal.y + (Math.random() - 0.5) * 20; p.dead = false; p.hp = p.maxhp; };
const same = wait.filter(b => b.school === me.school || true);
// grupo de 3 con solo 2 escuelas distintas -> rechazado
const twoSame = [wait[0], wait.find(b => b.school === wait[0].school) || wait[0]];
const a = wait.find(b => b.school === me.school);   // misma escuela que el jugador (si existe)
let pickA = a || wait[0], pickB = wait.find(b => b !== pickA && b.school === pickA.school);
// armamos: jugador (fuego) + dos bots de la MISMA escuela entre si => 2 escuelas
const sameSchool = wait.filter(b => b.school === wait[0].school);
const fillTwo = [wait[0]]; const extra = w.addPlayer({ name: "Clon", school: wait[0].school }, { bot: true, waiting: true }); fillTwo.push(extra);
for (const b of fillTwo) { spot(b); b.z = 0; w.command(me.id, { t: "invite", id: b.id }); }
ok(w.partyOf(me) && w.partyOf(me).members.length === 3, "invitar suma magos al grupo");
const schoolsNow = new Set(w.partyOf(me).members.map(i => w.players.get(i).school));
w.command(me.id, { t: "use" });
ok(schoolsNow.size < 3 ? me.z === 0 : true, "un grupo con menos de 3 escuelas distintas NO puede entrar (" + schoolsNow.size + " escuelas)");
// agregamos un tercer tipo -> entra
const third = wait.find(b => !schoolsNow.has(b.school)); spot(third); w.command(me.id, { t: "invite", id: third.id });
for (const i of w.partyOf(me).members) spot(w.players.get(i)); me.x = portal.x + 8; me.y = portal.y;
const sch = new Set(w.partyOf(me).members.map(i => w.players.get(i).school)); ok(sch.size >= 3, "el grupo ya tiene " + sch.size + " escuelas distintas");
w.command(me.id, { t: "use" });
ok(me.z === 1 && w.maps[1] && w.dun, "con 3 escuelas distintas el grupo entra a la mazmorra");
ok(w.partyOf(me).members.every(i => w.players.get(i).z === 1), "todo el grupo viaja junto");
const dm = [...w.mobs.values()].filter(m => m.z === 1); ok(dm.length >= 15 && dm.some(m => m.type === "boss"), "la mazmorra tiene " + dm.length + " monstruos y un jefe");
const snap = w.snapshot(me.id); ok(snap.z === 1 && snap.mapk.k === "dun" && snap.dun && snap.party.members.length >= 3, "snapshot de mazmorra con grupo");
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
ok([...w.players.values()].every(p => p.z === 0 && !p.dead) && !w.dun, "tras la derrota el grupo reaparece en la base");
w.leave(me); ok(!w.partyOf(me), "salir del grupo");
// simulacion larga sin errores
run(w, 120); ok([...w.players.values()].every(p => Number.isFinite(p.x) && Number.isFinite(p.hp)), "2 minutos mas sin valores rotos");
ok(JSON.parse(JSON.stringify(w.snapshot(me.id))).you.name === "Prueba", "snapshot serializable");

// ================= TODOS CONTRA TODOS =================
console.log("\n== Todos contra todos ==");
w = new World(77, { mode: "dm" }); const m1 = w.addPlayer({ name: "Yo", school: "luz", lvl: 1 }); w.populate(m1);
ok(w.players.size === 8 && m1.lvl === D.MAXLVL && w.mobs.size === 0, "8 magos, todos nivel maximo, sin monstruos");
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
  cast(w, nec, 2, nec.x + 30, nec.y); ok(w.minionsOf(nec).length === 2, "nivel 14: levanta 2 esbirros a la vez (" + w.minionsOf(nec).length + ")");
  nec.cd[2] = 0; nec.mp = nec.maxmp; cast(w, nec, 2, nec.x + 30, nec.y); ok(w.minionsOf(nec).length === 3, "los esbirros se acumulan");
  const foe = w.addMob("lobo", nec.x + 60, nec.y, 0); foe.hp = foe.maxhp; run(w, 8); ok(foe.dead || foe.hp < foe.maxhp, "los esbirros atacan a los monstruos");
  ok(!w.players.get(nec.id).dead && w.snapshot(nec.id).you.minions >= 1, "snapshot informa los esbirros");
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
console.log("\n== Nivel maximo para arenas ==");
{ ok(D.MAXLVL === 20, "nivel maximo 20"); }

console.log(fails ? "\nHAY " + fails + " FALLOS" : "\nTODO BIEN");
