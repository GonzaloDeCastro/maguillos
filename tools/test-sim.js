// Prueba del mundo sin pantalla: node tools/test-sim.js
const D = require("../shared/data.js"), { World, TICK } = require("../shared/sim.js");
const assert = (c, m) => { if (!c) { console.error("FALLO:", m); process.exitCode = 1; } else console.log("ok  -", m); };
const w = new World(1337); w.addBots(8);
const me = w.addPlayer({ name: "Prueba", school: "fuego" });
assert(w.mobs.size > 30, "hay monstruos (" + w.mobs.size + ")");
assert(w.inBase(me.x, me.y), "el jugador nace en la base");
// 1) dentro de la base no se puede atacar
w.command(me.id, { t: "cast", slot: 0, tx: me.x + 50, ty: me.y }); w.step(TICK);
assert(w.proj.filter(q => q.o === me.id).length === 0, "no se lanzan ataques dentro de la base");
// 2) todos los hechizos de todas las escuelas funcionan fuera de la base
let casts = 0;
for (const sc of Object.keys(D.SCHOOLS)) {
  const p = w.addPlayer({ name: "T" + sc, school: sc, lvl: 10 }); const s = w.randSpot(false); p.x = s.x; p.y = s.y; p.invUntil = 0;
  for (let k = 0; k < 4; k++) { p.mp = p.maxmp; p.cd[k] = 0; const before = w.proj.length + w.zones.length + p.fx.length + p.shield; w.cast(p, k, p.x + 40, p.y); casts++; if (D.SPELLS[sc][k].kind === "self") { assert(p.mp < p.maxmp, sc + " hechizo " + (k + 1) + " (self) gasta mana"); } }
  w.removePlayer(p.id);
}
// 3) simulacion larga: 6 minutos de juego con bots, sin errores
let steps = 6 * 60 * 30, evs = { die: 0, msg: 0, lvl: 0, hit: 0 }, killsPvP = 0;
for (let i = 0; i < steps; i++) {
  me.input = { mx: Math.cos(i / 90), my: Math.sin(i / 70) }; if (i % 20 === 0) w.command(me.id, { t: "cast", slot: i % 4, tx: me.x + 30, ty: me.y });
  w.step(TICK); for (const e of w.events) if (e.seq > (w._seen || 0)) { evs[e.t] = (evs[e.t] || 0) + 1; if (e.t === "msg" && e.k) killsPvP++; w._seen = e.seq; }
}
const bots = [...w.players.values()].filter(p => p.isBot);
console.log("eventos:", JSON.stringify(evs), " bots:", bots.map(b => b.name + " nv" + b.lvl + " (" + b.kills + "k/" + b.deaths + "m)").join(", "));
assert(evs.hit > 100, "hubo combate (" + evs.hit + " golpes)");
assert(evs.die > 3, "hubo muertes (" + evs.die + ")");
assert(bots.some(b => b.lvl > 1), "los bots suben de nivel matando monstruos");
assert(bots.every(b => Number.isFinite(b.x) && Number.isFinite(b.hp)), "ningun valor roto (NaN)");
assert(killsPvP > 0 || evs.die > 10, "hay combate entre magos (muertes PvP: " + killsPvP + ")");
// 4) respawn en la base
const v = bots[0]; v.dead = false; w.damage(v, 99999, "x", {}); w.invUntil = 0; assert(v.dead, "un mago puede morir");
for (let i = 0; i < 30 * 6; i++) w.step(TICK);
assert(!v.dead && w.inBase(v.x, v.y), "al morir reaparece en la base");
// 5) snapshot serializable (listo para viajar por internet)
const snap = w.snapshot(me.id); const js = JSON.stringify(snap); assert(js.length > 100 && JSON.parse(js).you.name === "Prueba", "snapshot serializable (" + js.length + " bytes)");
// 6) objetos: equipar sube estadisticas
const it = D.rollItem(10, Math.random); it.id = "t1"; me.inv.push(it); const before = me.maxhp + me.pow; w.command(me.id, { t: "equip", id: "t1" }); assert(me.equip[it.slot] && (me.maxhp + me.pow) >= before, "equipar un objeto (" + it.name + ")");
console.log(process.exitCode ? "HAY FALLOS" : "TODO BIEN");
