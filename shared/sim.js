// Simulacion del mundo: NO dibuja nada ni toca el navegador. Recibe ordenes (command) y avanza el tiempo (step).
// Hoy corre dentro de la pagina; manana correra igual en un servidor Node y los clientes recibiran snapshots.
// Modos: "coop" (mundo comun cooperativo con mazmorras), "dm" (todos contra todos), "team" (clan contra clan).
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./data.js")); else root.ArcSim = factory(root.ArcData);
})(typeof self !== "undefined" ? self : this, function (D) {
  "use strict";
  const { TS } = D, TICK = 1 / 30, MAXINV = 16, MAXPARTY = 4;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const facing = (dx, dy) => Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? "left" : "right") : (dy < 0 ? "up" : "down");
  const BOT_NAMES = ["Aldric", "Morgana", "Thalion", "Ysolde", "Kaelen", "Nimue", "Orwen", "Vexa", "Lyra", "Brom", "Sorcha", "Ewan"];
  const SCHOOL_KEYS = Object.keys(D.SCHOOLS);
  const CLANS = ["Clan Fénix", "Clan Cuervo"];

  class World {
    constructor(seed, opts) {
      opts = opts || {}; this.mode = opts.mode || "coop"; this.seed = seed | 0; this.t = 0; this.idc = 1; this.evSeq = 0;
      this.players = new Map(); this.mobs = new Map(); this.proj = []; this.zones = []; this.drops = []; this.events = [];
      this.parties = new Map(); this.dun = null; this.dunN = 0; this.rains = []; this.corpses = [];
      this.rnd = D.mulberry32(this.seed ^ 0x9e3779b9);
      this.maps = [this.mode === "coop" ? D.genMap(this.seed) : D.genArena(this.seed, this.mode), null, this.mode === "coop" ? D.genWild(this.seed) : null]; this.map = this.maps[0];
      this.match = this.mode === "coop" ? null : { limit: this.mode === "dm" ? 15 : 20, dur: 300, over: false, winner: null, scores: [0, 0] };
      if (this.mode === "coop") { for (const s of D.mobSpawns(this.map, this.rnd, 44)) this.addMob(s.type, s.x, s.y, 0); for (const s of D.wildSpawns(this.maps[2], this.rnd, 70)) this.addMob(s.type, s.x, s.y, 2); }
    }
    ev(e) { e.seq = ++this.evSeq; this.events.push(e); }
    mapOf(z) { return this.maps[z || 0]; }
    inBase(x, y, z) { if (z) return false; const m = this.maps[0]; return m.base ? D.inBaseTile(m, Math.floor(x / TS), Math.floor(y / TS)) : false; }
    solidPx(x, y, z) { const m = this.mapOf(z), tx = Math.floor(x / TS), ty = Math.floor(y / TS); if (!m || tx < 0 || ty < 0 || tx >= m.w || ty >= m.h) return true; return D.SOLID[m.t[ty * m.w + tx]]; }
    blocked(x, y, z) { return this.solidPx(x - 5, y - 4, z) || this.solidPx(x + 5, y - 4, z) || this.solidPx(x - 5, y + 2, z) || this.solidPx(x + 5, y + 2, z); }
    move(e, dx, dy, mob) {
      const z = e.z || 0;
      if (dx && !this.blocked(e.x + dx, e.y, z) && !(mob && this.inBase(e.x + dx, e.y, z))) e.x += dx;
      if (dy && !this.blocked(e.x, e.y + dy, z) && !(mob && this.inBase(e.x, e.y + dy, z))) e.y += dy;
    }
    randSpot(inside) {
      for (let i = 0; i < 300; i++) {
        const b = this.map.base, x = inside ? (b.x + 2 + this.rnd() * (b.w - 4)) * TS : (3 + this.rnd() * (this.map.w - 6)) * TS, y = inside ? (b.y + 2 + this.rnd() * (b.h - 4)) * TS : (3 + this.rnd() * (this.map.h - 6)) * TS;
        if (!this.blocked(x, y, 0) && this.inBase(x, y, 0) === !!inside) return { x, y };
      }
      return { x: this.map.base.x * TS + 40, y: this.map.base.y * TS + 40 };
    }
    spawnSpot(p) {
      if (p.z === 2 && this.maps[2]) { const e = this.maps[2].entrance; return { x: e.x + (this.rnd() - 0.5) * 24, y: e.y + (this.rnd() - 0.5) * 24 }; }
      if (p.z === 1 && this.maps[1]) { const e = this.maps[1].entrance; return { x: e.x + (this.rnd() - 0.5) * 30, y: e.y + (this.rnd() - 0.5) * 30 }; }
      if (this.mode === "coop") return this.randSpot(true);
      const list = this.mode === "team" ? this.map.spawns[p.team || 0] : this.map.dmSpawns;
      for (let i = 0; i < 20; i++) { const s = list[Math.floor(this.rnd() * list.length)], x = s.x + (this.rnd() - 0.5) * 14, y = s.y + (this.rnd() - 0.5) * 14; if (!this.blocked(x, y, 0)) return { x, y }; }
      return { x: list[0].x, y: list[0].y };
    }

    // ---------- altas ----------
    addMob(type, x, y, z) {
      const d = D.MOBS[type], m = { id: "m" + this.idc++, type, z: z || 0, x, y, sx: x, sy: y, hp: d.hp, maxhp: d.hp, dir: "down", dead: false, respawnAt: 0, atk: 0, aoe: 0, tgt: null, wt: 0, wx: x, wy: y, fx: [], moving: false };
      this.mobs.set(m.id, m); return m;
    }
    addPlayer(profile, opts) {
      opts = opts || {}; profile = profile || {}; const arena = this.mode !== "coop";
      const p = { id: "p" + this.idc++, name: String(profile.name || "Mago").slice(0, 14), look: profile.look ? Object.assign({}, profile.look) : null, school: SCHOOL_KEYS.includes(profile.school) ? profile.school : "fuego",
        lvl: arena ? D.MAXLVL : clamp(profile.lvl | 0 || 1, 1, D.MAXLVL), xp: profile.xp | 0, gold: profile.gold | 0, kills: profile.kills | 0, deaths: profile.deaths | 0, mk: 0, md: 0,
        inv: (profile.inv || []).slice(0, MAXINV).map(D.migrateItem), equip: Object.assign({}, profile.equip || {}), isBot: !!opts.bot, team: opts.team === undefined ? null : opts.team, z: 0, party: null, waiting: !!opts.waiting,
        x: 0, y: 0, dir: "down", cd: [0, 0, 0, 0], fx: [], shield: 0, shieldUntil: 0, dead: false, respawnAt: 0, stay: false, form: 0, formUntil: 0, invUntil: this.t + 3, input: { mx: 0, my: 0 }, lastHurt: -99, castT: -9, moving: false, evCur: this.evSeq, msgT: -9 };
      for (const k in p.equip) D.migrateItem(p.equip[k]); this.recalc(p); p.hp = p.maxhp; p.mp = p.maxmp;
      const s = this.spawnSpot(p); p.x = s.x; p.y = s.y; this.players.set(p.id, p); return p;
    }
    removePlayer(id) { const p = this.players.get(id); if (p) this.leave(p); this.players.delete(id); }
    populate(me) {                                         // otros magos controlados por bots, segun el modo
      let n = 0; const rl = () => { const r = this.rnd; const o = { s: Math.floor(r() * 6), f: Math.floor(r() * 3), e: Math.floor(r() * 6), hs: Math.floor(r() * 6), hc: Math.floor(r() * 8), b: Math.floor(r() * 3), h: Math.floor(r() * 3), x: r() < 0.6 ? 0 : Math.floor(r() * 5) }; o.g = (o.s + o.hs + o.hc) % 2; return o; };
      const L0 = me ? me.lvl : 1, near = () => clamp(L0 + Math.floor(this.rnd() * 5) - 2, 1, D.MAXLVL);
      const add = (school, team, waiting, lvl) => this.addPlayer({ name: BOT_NAMES[n++ % BOT_NAMES.length], school, lvl: lvl || 1, look: rl() }, { bot: true, team, waiting });
      if (this.mode === "coop") { for (let i = 0; i < 5; i++) add(SCHOOL_KEYS[(i + 1) % 5], null, true, L0); for (let i = 0; i < 2; i++) add(SCHOOL_KEYS[(i * 2) % 5], null, false, near()); for (let i = 0; i < 4; i++) add(SCHOOL_KEYS[(i * 2 + 1) % 5], null, false, near()); }
      else if (this.mode === "dm") for (let i = 0; i < 7; i++) add(SCHOOL_KEYS[i % 5], null, false);
      else { const mine = me ? me.team : 0; for (let i = 0; i < 3; i++) add(SCHOOL_KEYS[(i + 1) % 5], mine, false); for (let i = 0; i < 4; i++) add(SCHOOL_KEYS[(i + 3) % 5], 1 - mine, false); }
    }
    recalc(p) {
      const arena = this.mode !== "coop", lvl = arena ? D.MAXLVL : p.lvl, g = { pow: 0, hp: 0, mp: 0, def: 0, spd: 0 };
      if (!arena) for (const k of D.SLOTS) { const it = p.equip[k]; if (it) for (const s in it.stats) g[s] += it.stats[s]; }
      p.gear = g; p.maxhp = 80 + (lvl - 1) * 12 + g.hp; p.maxmp = 50 + (lvl - 1) * 6 + g.mp;
      p.pow = 1 + (lvl - 1) * 0.03 + g.pow / 100; p.def = Math.min(0.6, g.def / 100); p.spdm = 1 + g.spd / 100;
      p.hp = Math.min(p.hp === undefined ? p.maxhp : p.hp, p.maxhp); p.mp = Math.min(p.mp === undefined ? p.maxmp : p.mp, p.maxmp);
    }
    respawn(p) {
      if (p.z === 2 || (p.z === 1 && !(this.dun && !this.dun.fail))) p.z = 0;
      const s = this.spawnSpot(p); p.x = s.x; p.y = s.y; p.dead = false; p.stay = false; p.form = 0; p.hp = p.maxhp; p.mp = p.maxmp; p.invUntil = this.t + 3; p.fx = []; p.shield = 0; this.ev({ t: "resp", id: p.id, x: p.x, y: p.y, z: p.z });
    }

    home(p) {                                              // "revivir en casa": vuelve a la zona segura
      if (!p.dead) return; if (p.z === 1) this.leaveDungeon(p); else this.respawn(p); p.stay = false; p.dead = false;
    }

    // ---------- relaciones ----------
    own(e) { return e.owner ? (this.players.get(e.owner) || e) : e; }
    hostile(a, b) {
      a = this.own(a); b = this.own(b);
      if (!a.school) return !!b.school; if (!b.school) return true; if (a === b) return false;
      if (this.mode === "dm") return true; if (this.mode === "team") return a.team !== b.team; return false;
    }
    friendly(a, b) { a = this.own(a); b = this.own(b); if (a === b) return true; if (!a.school || !b.school) return false; if (this.mode === "dm") return false; if (this.mode === "team") return a.team === b.team; return true; }
    canHit(e, src) {
      if (e.dead || this.t < (e.invUntil || 0)) return false; if ((e.school || e.owner) && this.inBase(e.x, e.y, e.z)) return false;
      if (src) { if ((src.z || 0) !== (e.z || 0)) return false; if (!this.hostile(src, e)) return false; }
      return true;
    }
    allies(p, r) { const out = []; for (const o of this.players.values()) if (o !== p && !o.dead && (o.z || 0) === (p.z || 0) && this.friendly(p, o) && Math.hypot(o.x - p.x, o.y - p.y) <= r) out.push(o); return out; }

    // ---------- ordenes de los jugadores ----------
    command(id, c) {
      const p = this.players.get(id); if (!p || !c) return;
      if (c.t === "input") p.input = { mx: clamp(+c.mx || 0, -1, 1), my: clamp(+c.my || 0, -1, 1) };
      else if (c.t === "cast") this.cast(p, c.slot | 0, +c.tx || p.x, +c.ty || p.y);
      else if (c.t === "equip") this.equipItem(p, c.id);
      else if (c.t === "unequip") this.unequip(p, c.slot);
      else if (c.t === "discard") p.inv = p.inv.filter(i => i.id !== c.id);
      else if (c.t === "use") this.use(p);
      else if (c.t === "home") this.home(p);
      else if (c.t === "stay") { if (p.dead) p.stay = true; }
      else if (c.t === "invite") this.invite(p, c.id);
      else if (c.t === "leave") this.leave(p);
      else if (c.t === "chat" && typeof c.text === "string" && c.text.trim()) this.ev({ t: "chat", n: p.name, text: c.text.trim().slice(0, 120), x: p.x, y: p.y, z: p.z });
    }
    equipItem(p, itemId) {
      if (this.mode !== "coop") return; const i = p.inv.findIndex(x => x.id === itemId); if (i < 0) return;
      const it = p.inv[i], old = p.equip[it.slot]; p.inv.splice(i, 1); if (old) p.inv.push(old); p.equip[it.slot] = it; this.recalc(p);
    }
    unequip(p, slot) { if (this.mode !== "coop") return; const it = p.equip[slot]; if (!it || p.inv.length >= MAXINV) return; delete p.equip[slot]; p.inv.push(it); this.recalc(p); }
    sys(p, text) { if (p.isBot || this.t - p.msgT < 1) return; p.msgT = this.t; this.ev({ t: "sys", to: p.id, text }); }

    // ---------- grupos y mazmorra ----------
    partyOf(p) { return p.party ? this.parties.get(p.party) : null; }
    invite(p, id) {
      if (this.mode !== "coop") return; const o = this.players.get(id);
      if (!o || o === p || o.dead || (o.z || 0) !== (p.z || 0) || Math.hypot(o.x - p.x, o.y - p.y) > 160) { this.sys(p, "Ese mago está muy lejos"); return; }
      if (o.party) { this.sys(p, o.name + " ya tiene grupo"); return; }
      let pt = this.partyOf(p);
      if (!pt) { pt = { id: "g" + this.idc++, leader: p.id, members: [p.id] }; this.parties.set(pt.id, pt); p.party = pt.id; }
      if (pt.leader !== p.id) { this.sys(p, "Solo el líder puede invitar"); return; }
      if (pt.members.length >= MAXPARTY) { this.sys(p, "El grupo está completo"); return; }
      pt.members.push(o.id); o.party = pt.id; o.waiting = false;      // los bots aceptan solos; con jugadores reales habra un aviso de invitacion
      this.ev({ t: "msg", text: o.name + " se unió al grupo de " + p.name });
    }
    leave(p) {
      const pt = this.partyOf(p); if (!pt) return;
      pt.members = pt.members.filter(i => i !== p.id); p.party = null; if (p.isBot) p.waiting = true;
      if (pt.leader === p.id && pt.members.length) pt.leader = pt.members[0];
      if (pt.members.length < 2) { for (const i of pt.members) { const o = this.players.get(i); if (o) { o.party = null; if (o.isBot) o.waiting = true; } } this.parties.delete(pt.id); }
      if ((p.z || 0) === 1) this.leaveDungeon(p);
    }
    portalKind(p) {                                          // 0 ninguno, 1 portal principal (mazmorra / volver), 2 puerta a las Tierras Malditas
      const m = this.mapOf(p.z); if (!m) return 0;
      if (m.portal && Math.hypot(p.x - m.portal.x, p.y - m.portal.y) < 26) return 1;
      if (m.portal2 && Math.hypot(p.x - m.portal2.x, p.y - m.portal2.y) < 26) return 2;
      return 0;
    }
    nearPortal(p) { return this.portalKind(p) > 0; }
    enterWild(p) { p.z = 2; const s = this.spawnSpot(p); p.x = s.x; p.y = s.y; p.invUntil = this.t + 2; p.input = { mx: 0, my: 0 }; p.charge = null; this.ev({ t: "resp", id: p.id, x: p.x, y: p.y, z: 2 }); this.sys(p, "Tierras Malditas: monstruos de nivel 8 a 15. ¡Cuidado!"); }
    leaveWild(p) { const g = this.maps[0].portal2; p.z = 0; p.x = g.x - 22; p.y = g.y; p.invUntil = this.t + 2; p.input = { mx: 0, my: 0 }; p.charge = null; this.ev({ t: "resp", id: p.id, x: p.x, y: p.y, z: 0 }); }
    use(p) {
      const kind = this.portalKind(p); if (p.dead || this.mode !== "coop" || !kind) return;
      if (p.z === 2) { this.leaveWild(p); return; }
      if (kind === 2) { this.enterWild(p); return; }
      if (p.z === 1) { this.leaveDungeon(p); return; }
      const pt = this.partyOf(p);
      if (!pt) { this.sys(p, "Necesitás un grupo de 3 magos de escuelas distintas (tecla G)"); return; }
      if (pt.leader !== p.id) { this.sys(p, "Solo el líder del grupo abre la mazmorra"); return; }
      const mem = pt.members.map(i => this.players.get(i)).filter(Boolean), schools = new Set(mem.map(m => m.school));
      if (mem.length < 3 || schools.size < 3) { this.sys(p, "Hacen falta 3 magos de escuelas distintas (tienen " + schools.size + ")"); return; }
      if (mem.some(m => m.dead || Math.hypot(m.x - p.x, m.y - p.y) > 130)) { this.sys(p, "Todo el grupo debe estar junto al portal"); return; }
      if (this.dun && !this.dun.fail && [...this.players.values()].some(o => o.z === 1)) { this.sys(p, "La mazmorra está ocupada"); return; }
      this.startDungeon(pt, mem);
    }
    startDungeon(pt, mem) {
      this.dunN++; this.maps[1] = D.genDungeon(this.seed + this.dunN * 7);
      for (const [id, m] of [...this.mobs]) if (m.z === 1) this.mobs.delete(id);
      this.drops = this.drops.filter(d => d.z !== 1); this.zones = this.zones.filter(z => z.z !== 1); this.proj = this.proj.filter(q => q.z !== 1);
      let boss = null; for (const s of D.dungeonSpawns(this.maps[1], this.rnd)) { const m = this.addMob(s.type, s.x, s.y, 1); if (s.type === "boss") boss = m; }
      this.dun = { party: pt.id, done: false, fail: 0, bossId: boss.id };
      for (const p of mem) { p.z = 1; const s = this.spawnSpot(p); p.x = s.x; p.y = s.y; p.invUntil = this.t + 2; p.fx = []; p.input = { mx: 0, my: 0 }; this.ev({ t: "resp", id: p.id, x: p.x, y: p.y, z: 1 }); }
      this.ev({ t: "msg", text: "¡El grupo de " + this.players.get(pt.leader).name + " entra a la mazmorra!" });
    }
    leaveDungeon(p) {
      p.z = 0; const s = this.spawnSpot(p); p.x = s.x; p.y = s.y; p.invUntil = this.t + 2; p.input = { mx: 0, my: 0 };
      if (p.dead) { p.dead = false; p.hp = p.maxhp; p.mp = p.maxmp; }
      this.ev({ t: "resp", id: p.id, x: p.x, y: p.y, z: 0 });
      if (![...this.players.values()].some(o => o.z === 1)) { for (const [id, m] of [...this.mobs]) if (m.z === 1) this.mobs.delete(id); this.dun = null; this.maps[1] = null; this.drops = this.drops.filter(d => d.z !== 1); }
    }

    // ---------- hechizos ----------
    spellsOf(p) { return D.spellsFor(p.school, p.lvl); }
    deadAllies(p, cx, cy, r, n) {
      const out = []; for (const o of this.players.values()) if (o !== p && o.dead && (o.z || 0) === (p.z || 0) && this.friendly(p, o) && Math.hypot(o.x - cx, o.y - cy) <= r) out.push(o);
      return out.sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy)).slice(0, n);
    }
    corpsesNear(p, cx, cy, r, n) {
      return this.corpses.filter(c => c.z === (p.z || 0) && this.t < c.until && Math.hypot(c.x - cx, c.y - cy) <= r).sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy)).slice(0, n);
    }
    minionsOf(p) { return [...this.mobs.values()].filter(m => m.owner === p.id); }
    cast(p, slot, tx, ty, fin) {                             // fin = true cuando termina la carga de un poder y se libera el efecto
      if (!p || p.dead || this.fxv(p, "stun") || (this.match && this.match.over)) return;
      const sp = D.spellFor(p.school, slot, p.lvl), t = this.t; if (!sp || (!fin && (p.cd[slot] > t || p.charge))) return;
      const inBase = this.inBase(p.x, p.y, p.z), pacific = sp.kind === "self" || sp.kind === "heal" || sp.kind === "revive" || sp.kind === "form";
      if (p.form && slot === 0) { this.claw(p, tx, ty); return; }
      if (p.form && !pacific) { this.sys(p, "No podés lanzar hechizos en forma animal (usá el zarpazo)"); return; }
      if (sp.kind === "form" && p.form && !fin) { p.form = 0; p.cd[slot] = t + 2; this.ev({ t: "shape", id: p.id, x: p.x, y: p.y - 8, z: p.z }); return; }
      if (!fin && p.mp < sp.mana) { this.sys(p, "No tenés maná suficiente"); return; }
      if (!pacific && inBase) { this.sys(p, "No se puede atacar dentro de la base"); return; }
      let dx = tx - p.x, dy = ty - (p.y - 8), d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
      const reach = Math.min(d, sp.range || 0), cx = p.x + dx * reach, cy = p.y + dy * reach;       // punto apuntado (limitado al alcance)
      let victims = null, bodies = null;
      if (sp.kind === "revive") { victims = this.deadAllies(p, cx, cy, sp.radius + 10, sp.count); if (!victims.length) { this.sys(p, "No hay aliados caídos cerca del punto"); return; } }
      if (sp.kind === "raise") { bodies = this.corpsesNear(p, cx, cy, 60, sp.count); if (!bodies.length) { this.sys(p, "No hay cadáveres cerca del punto"); return; } }
      if (sp.charge && !fin) {                                // poder con tiempo de carga: el mago queda quieto y concentrándose
        p.mp -= sp.mana; p.cd[slot] = t + sp.cd + sp.charge; p.dir = facing(dx, dy); p.invUntil = Math.min(p.invUntil, t);
        p.charge = { slot, tx, ty, until: t + sp.charge, dur: sp.charge }; p.input = { mx: 0, my: 0 };
        this.ev({ t: "charge", id: p.id, s: p.school, sl: slot, x: p.x, y: p.y - 8, tx: cx, ty: cy, dur: sp.charge, r: sp.r || sp.radius || 30, aim: sp.kind === "aoe_t" ? 1 : 0, z: p.z }); return;
      }
      if (!fin) { p.mp -= sp.mana; p.cd[slot] = t + sp.cd; } p.dir = facing(dx, dy); p.castT = t; p.invUntil = Math.min(p.invUntil, t);
      this.ev({ t: "cast", fin: fin ? 1 : 0, id: p.id, s: p.school, sl: slot, x: p.x, y: p.y - 8, tx, ty, z: p.z });
      const mkProj = (ang) => { const c = Math.cos(ang), s2 = Math.sin(ang); this.proj.push({ id: this.idc++, o: p.id, z: p.z, x: p.x, y: p.y - 8, vx: (dx * c - dy * s2) * sp.speed, vy: (dx * s2 + dy * c) * sp.speed, r: sp.r, dmg: sp.dmg, fx: sp.fx, steal: sp.steal, splash: sp.splash, s: p.school, sl: slot, life: sp.range / sp.speed }); };
      if (sp.kind === "proj") { const n = sp.shots || 1; for (let i = 0; i < n; i++) mkProj(n === 1 ? 0 : (i - (n - 1) / 2) * 0.2); }
      else if (sp.kind === "aoe_t") {
        const n = sp.meteors || 1;
        for (let i = 0; i < n; i++) { const a2 = this.rnd() * 6.283, rr = n > 1 ? (i === 0 ? 0 : (0.4 + this.rnd() * 0.6) * (sp.spread || 0)) : 0;
          this.zones.push({ o: p.id, z: p.z, x: cx + Math.cos(a2) * rr, y: cy - 8 + Math.sin(a2) * rr, r: sp.r, dmg: sp.dmg, fx: sp.fx, at: t + sp.delay + i * 0.22, t0: t, s: p.school, sl: slot }); }
      }
      else if (sp.kind === "aoe_s") this.zones.push({ o: p.id, z: p.z, x: p.x, y: p.y - 8, r: sp.r, dmg: sp.dmg, fx: sp.fx, heal: sp.heal, at: t + (sp.delay || 0.1), t0: t, s: p.school, sl: slot });
      else if (sp.kind === "self") {
        const targets = [p].concat(this.allies(p, 56));                         // escudos y curas sobre uno mismo tambien alcanzan a los aliados cercanos
        for (const o of targets) {
          const k = o === p ? 1 : 0.6;
          if (sp.shield) { o.shield = Math.max(o.shield, sp.shield.amt * p.pow * k); o.shieldUntil = t + sp.shield.dur; this.ev({ t: "shield", id: o.id, x: o.x, y: o.y - 8, s: p.school, z: o.z }); }
          if (sp.hot) this.addFx(o, { hot: { hps: sp.hot.hps * k, dur: sp.hot.dur } }, p.id);
        }
        if (sp.aura) this.addFx(p, { aura: { dps: sp.aura.dps, r: sp.aura.r, dur: sp.shield.dur } }, p.id);
      }
      else if (sp.kind === "heal") {
        if (sp.rain) this.rains.push({ o: p.id, z: p.z, x: cx, y: cy, r: sp.rain.r, until: t + sp.rain.dur, hps: sp.rain.hps, nt: t + 0.5, t0: t, s: p.school });
        else { const c = [p].concat(this.allies(p, sp.range)).sort((a, b) => a.hp / a.maxhp - b.hp / b.maxhp).slice(0, sp.targets); for (const o of c) { this.heal(o, sp.amt * p.pow); this.ev({ t: "glow", x: o.x, y: o.y - 8, s: p.school, z: o.z }); } }
      }
      else if (sp.kind === "revive") {
        for (const o of victims) { o.dead = false; o.stay = false; o.hp = Math.max(1, Math.round(o.maxhp * sp.hp)); o.mp = Math.round(o.maxmp * 0.5); o.invUntil = t + 2; o.fx = []; this.ev({ t: "revive", x: o.x, y: o.y - 8, id: o.id, z: o.z }); this.ev({ t: "msg", text: p.name + " revivió a " + o.name }); }
      }
      else if (sp.kind === "raise") {
        for (const c of bodies) { this.corpses.splice(this.corpses.indexOf(c), 1); this.addMinion(p, c, sp); }
        const mine = this.minionsOf(p).sort((a, b) => a.born - b.born); while (mine.length > sp.cap) { const o = mine.shift(); this.mobs.delete(o.id); this.ev({ t: "die", x: o.x, y: o.y, m: 1, z: o.z }); }
      }
      else if (sp.kind === "form") { p.form = sp.form; p.formUntil = t + 30; this.ev({ t: "shape", id: p.id, x: p.x, y: p.y - 8, z: p.z }); }
    }
    claw(p, tx, ty) {
      const t = this.t, f = D.FORMS[p.form]; if (p.cd[0] > t) return;
      if (this.inBase(p.x, p.y, p.z)) { this.sys(p, "No se puede atacar dentro de la base"); return; }
      let dx = tx - p.x, dy = ty - (p.y - 8), d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
      p.cd[0] = t + 0.5; p.dir = facing(dx, dy); p.castT = t; p.invUntil = Math.min(p.invUntil, t);
      const cx = p.x + dx * f.claw.r * 0.7, cy = p.y - 8 + dy * f.claw.r * 0.7;
      this.ev({ t: "claw", id: p.id, x: cx, y: cy, z: p.z, dx, dy, f: p.form });
      for (const o of [...this.players.values(), ...this.mobs.values()]) if (o !== p && this.canHit(o, p) && Math.hypot(o.x - cx, o.y - 8 - cy) <= f.claw.r + 6) this.damage(o, f.claw.dmg, p.id, {});
    }
    addMinion(owner, c, sp) {
      const m = this.addMob("esbirro", c.x, c.y, c.z); m.owner = owner.id; m.born = this.idc++;
      m.maxhp = m.hp = Math.round((40 + owner.lvl * 10) * sp.power); m.dmgv = Math.round((8 + owner.lvl * 1.2) * sp.power); m.sx = c.x; m.sy = c.y;
      this.ev({ t: "raise", x: c.x, y: c.y, z: c.z });
    }
    splash(src, x, y, r, dmg, fx, skip) {
      for (const o of [...this.players.values(), ...this.mobs.values()]) if (o !== skip && o !== src && this.canHit(o, src) && Math.hypot(o.x - x, o.y - 8 - y) <= r) { this.damage(o, dmg, src.id, {}); if (fx && !o.dead) this.addFx(o, fx, src.id); }
    }

    // ---------- efectos, dano y muertes ----------
    addFx(e, fx, src) {
      for (const k in fx) {
        const v = fx[k], cur = e.fx.find(f => f.k === k), nf = { k, until: this.t + v.dur, src, nt: this.t + 1 };
        if (k === "aura") { nf.adps = v.dps; nf.r = v.r; } else if (v.dps) nf.dps = v.dps; if (v.m) nf.m = v.m; if (v.amp) nf.amp = v.amp; if (v.hps) nf.hps = v.hps;
        if (cur) Object.assign(cur, nf, { nt: cur.nt }); else e.fx.push(nf);
      }
    }
    fxv(e, k, prop, def) { const f = e.fx.find(x => x.k === k && x.until > this.t); return f ? (prop ? f[prop] : true) : def; }
    speedOf(e, base) {
      if (this.fxv(e, "stun") || this.fxv(e, "root")) return 0;
      return base * (e.spdm || 1) * (e.form ? D.FORMS[e.form].spd : 1) * this.fxv(e, "slow", "m", 1) * this.fxv(e, "haste", "m", 1);
    }
    tickFx(e) {
      const t = this.t; e.fx = e.fx.filter(f => f.until > t);
      for (const f of e.fx) {
        if (f.dps && t >= f.nt) { f.nt += 1; this.damage(e, f.dps, f.src, { dot: true }); }
        if (f.hps && t >= f.nt) { f.nt += 1; this.heal(e, f.hps); }
        if (f.adps && t >= f.nt) { f.nt += 1; this.splash(e, e.x, e.y - 8, f.r, f.adps, null, null); this.ev({ t: "aura", x: e.x, y: e.y - 8, r: f.r, z: e.z }); }
        if (e.dead) return;
      }
      if (e.shield > 0 && t > e.shieldUntil) e.shield = 0;
    }
    heal(e, a) { if (e.dead) return; const before = e.hp; e.hp = Math.min(e.maxhp, e.hp + a); const got = Math.round(e.hp - before); if (got > 0) this.ev({ t: "heal", x: e.x, y: e.y - 10, a: got, id: e.id, z: e.z }); }
    damage(tg, raw, srcId, opt) {
      opt = opts0(opt); if (tg.dead || this.t < (tg.invUntil || 0)) return 0;
      const src = this.players.get(srcId) || this.mobs.get(srcId), isP = src && src.school;
      let a = raw * (isP ? src.pow : 1); if (tg.def) a *= 1 - tg.def; a *= 1 + this.fxv(tg, "curse", "amp", 0); if (tg.form) a *= 1 - D.FORMS[tg.form].red;
      if (isP && tg.type) { const md = D.MOBS[tg.type]; a *= (md.weak && md.weak[src.school]) || (md.resist && md.resist[src.school]) || 1; }
      a = Math.max(1, a);
      if (tg.shield > 0) { const ab = Math.min(tg.shield, a); tg.shield -= ab; a -= ab; if (tg.shield <= 0.01) tg.shield = 0; }
      a = Math.round(a); tg.hp -= a; tg.lastHurt = this.t;
      this.ev({ t: "hit", x: tg.x, y: tg.y - 10, a, id: tg.id, dot: opt.dot ? 1 : 0, z: tg.z });
      if (isP && opt.steal && a > 0) this.heal(src, a * opt.steal);
      if (tg.hp <= 0) this.kill(tg, srcId);
      return a;
    }
    addXp(p, amt) {
      if (this.mode !== "coop") return; p.xp += amt;
      while (p.lvl < D.MAXLVL && p.xp >= D.xpNeed(p.lvl)) {
        p.xp -= D.xpNeed(p.lvl); const old = p.lvl; p.lvl++; this.recalc(p); p.hp = p.maxhp; p.mp = p.maxmp; const ups = [];
        for (let i = 0; i < 4; i++) if (D.rankOf(p.lvl, i) > D.rankOf(old, i)) { const sp = D.spellFor(p.school, i, p.lvl); ups.push({ n: sp.n, r: sp.rank, d: sp.desc }); }
        this.ev({ t: "lvl", id: p.id, x: p.x, y: p.y - 10, l: p.lvl, n: p.name, z: p.z, ups });
      }
      if (p.lvl >= D.MAXLVL) p.xp = 0;
    }
    dropItem(x, y, z, item) { item.id = "i" + this.idc++; this.drops.push({ id: item.id, x, y, z, item, until: this.t + 90 }); }
    kill(tg, srcId) {
      tg.dead = true; tg.hp = 0; tg.fx = []; tg.shield = 0; tg.form = 0; tg.charge = null;
      if (tg.owner) { this.mobs.delete(tg.id); this.ev({ t: "die", x: tg.x, y: tg.y, m: 1, z: tg.z }); return; }
      const killer = this.players.get(srcId) || this.players.get((this.mobs.get(srcId) || {}).owner);
      if (tg.type) {
        const d = D.MOBS[tg.type]; tg.respawnAt = this.t + 18 + this.rnd() * 8; if (!d.boss) this.corpses.push({ x: tg.x, y: tg.y, z: tg.z, k: tg.type, until: this.t + 45 }); this.ev({ t: "die", x: tg.x, y: tg.y, m: 1, z: tg.z, k: tg.type, d: tg.dir, ks: killer ? killer.school : null });
        if (killer) {
          const pt = this.partyOf(killer), share = pt ? pt.members.map(i => this.players.get(i)).filter(o => o && o !== killer && !o.dead && o.z === killer.z && Math.hypot(o.x - killer.x, o.y - killer.y) < 160) : [];
          const g = d.gold[0] + Math.floor(this.rnd() * (d.gold[1] - d.gold[0] + 1)); killer.gold += g; this.addXp(killer, d.xp);
          this.ev({ t: "loot", to: killer.id, text: "+" + d.xp + " XP, +" + g + " de oro" });
          for (const o of share) { this.addXp(o, Math.round(d.xp * 0.6)); o.gold += Math.round(g * 0.6); this.ev({ t: "loot", to: o.id, text: "Grupo: +" + Math.round(d.xp * 0.6) + " XP" }); }
        }
        if (d.boss) {
          this.dun.done = true; this.ev({ t: "msg", text: "¡El Archimago corrupto cayó! La mazmorra fue completada.", k: 0 });
          for (let i = 0; i < 4; i++) this.dropItem(tg.x + (i - 1.5) * 12, tg.y + 8, 1, D.rollItem(12, this.rnd, i === 0 ? 2 : 1));
        } else if (this.rnd() < d.drop && this.mode === "coop") this.dropItem(tg.x, tg.y, tg.z, D.rollItem(d.lvl, this.rnd, 0, d.luck !== undefined ? d.luck : (d.weak ? 0.12 : 0)));
      } else {
        tg.deaths++; tg.md++; tg.input = { mx: 0, my: 0 }; tg.stay = false;
        if (this.mode !== "coop") { tg.respawnAt = this.t + 5; this.corpses.push({ x: tg.x, y: tg.y, z: tg.z, until: this.t + 30 }); }
        else if (tg.isBot) tg.respawnAt = this.t + ([...this.players.values()].some(o => o.school === "luz" && !o.dead && o !== tg && o.z === tg.z && this.friendly(tg, o)) ? 22 : 6);
        else tg.respawnAt = 1e9;                                           // el jugador elige: revivir en casa o esperar a un mago de luz this.ev({ t: "die", x: tg.x, y: tg.y, id: tg.id, z: tg.z, ks: killer ? killer.school : null });
        if (this.mode === "coop") { const loss = Math.floor(tg.gold * 0.1); tg.gold -= loss; if (killer && killer !== tg) killer.gold += loss; }
        if (killer && killer !== tg) {
          killer.kills++; killer.mk++; if (this.mode === "team" && this.match) this.match.scores[killer.team]++; this.addXp(killer, 15 + tg.lvl * 10);
          this.ev({ t: "msg", text: killer.name + " derrotó a " + tg.name, k: 1 });
        } else { const m = this.mobs.get(srcId); this.ev({ t: "msg", text: tg.name + " cayó ante " + (m ? D.MOBS[m.type].n : "las sombras") }); }
        if (tg.z === 1 && this.dun && !this.dun.done && ![...this.players.values()].some(o => o.z === 1 && !o.dead)) { this.dun.fail = this.t + 3; this.ev({ t: "msg", text: "El grupo cayó en la mazmorra…" }); }
      }
    }

    // ---------- avance del tiempo ----------
    step(dt) {
      this.t += dt; const t = this.t;
      if (this.match) { this.checkMatch(); if (this.match.over) { for (const p of this.players.values()) p.input = { mx: 0, my: 0 }; this.trimEvents(); return; } }
      if (this.dun && this.dun.fail && t >= this.dun.fail) { for (const p of [...this.players.values()]) if (p.z === 1) this.leaveDungeon(p); this.dun = null; this.maps[1] = null; }
      for (const p of this.players.values()) {
        if (p.isBot) this.thinkBot(p);
        if (p.dead) { if (t >= p.respawnAt) { if (this.mode === "coop") this.home(p); else this.respawn(p); } continue; }
        if (p.form && t > p.formUntil) { p.form = 0; this.ev({ t: "shape", id: p.id, x: p.x, y: p.y - 8, z: p.z }); }
        this.tickFx(p); if (p.dead) continue;
        if (p.charge) { if (this.fxv(p, "stun")) { p.charge = null; this.ev({ t: "sys", to: p.id, text: "¡Tu concentración se rompió!" }); } else if (t >= p.charge.until) { const c = p.charge; p.charge = null; this.cast(p, c.slot, c.tx, c.ty, true); } }
        const spd = p.charge ? 0 : this.speedOf(p, 62), len = Math.hypot(p.input.mx, p.input.my);
        p.moving = false;
        if (len > 0 && spd > 0) { const mx = p.input.mx / len, my = p.input.my / len; this.move(p, mx * spd * dt, my * spd * dt, false); p.dir = facing(mx, my); p.moving = true; }
        p.mp = Math.min(p.maxmp, p.mp + (2.5 + p.lvl * 0.25) * dt);
        if (t - p.lastHurt > 4 && p.hp < p.maxhp) p.hp = Math.min(p.maxhp, p.hp + p.maxhp * 0.012 * dt);
        if (!p.isBot && p.inv.length < MAXINV) for (let i = this.drops.length - 1; i >= 0; i--) { const dr = this.drops[i]; if (dr.z === p.z && Math.abs(dr.x - p.x) < 10 && Math.abs(dr.y - p.y) < 10) { this.drops.splice(i, 1); p.inv.push(dr.item); this.ev({ t: "loot", to: p.id, text: "Recogiste: " + dr.item.name, rar: dr.item.rar }); if (p.inv.length >= MAXINV) break; } }
      }
      for (const m of this.mobs.values()) this.stepMob(m, dt);
      for (let i = this.rains.length - 1; i >= 0; i--) {
        const r = this.rains[i]; if (t > r.until) { this.rains.splice(i, 1); continue; }
        if (t >= r.nt) { r.nt += 0.5; const src = this.players.get(r.o); if (!src) continue; for (const o of this.players.values()) if (!o.dead && (o.z || 0) === r.z && this.friendly(src, o) && Math.hypot(o.x - r.x, o.y - r.y) <= r.r) this.heal(o, r.hps * 0.5 * src.pow); }
      }
      if (this.corpses.length) this.corpses = this.corpses.filter(c => t < c.until);
      for (let i = this.proj.length - 1; i >= 0; i--) {
        const q = this.proj[i]; q.x += q.vx * dt; q.y += q.vy * dt; q.life -= dt;
        const src = this.players.get(q.o) || this.mobs.get(q.o); let end = q.life <= 0 || this.solidPx(q.x, q.y, q.z), hit = null;
        if (!end && src) {
          for (const p of this.players.values()) if (p.id !== q.o && this.canHit(p, src) && Math.hypot(p.x - q.x, p.y - 8 - q.y) < q.r + 6) { hit = p; break; }
          if (!hit && src.school) for (const m of this.mobs.values()) if (this.canHit(m, src) && Math.hypot(m.x - q.x, m.y - 8 - q.y) < q.r + 6) { hit = m; break; }
        }
        if (hit) { this.damage(hit, q.dmg, q.o, { steal: q.steal }); if (q.fx && !hit.dead) this.addFx(hit, q.fx, q.o); if (q.splash) this.splash(src, q.x, q.y, q.splash, q.dmg * 0.6, q.fx, hit); end = true; }
        if (end) { this.proj.splice(i, 1); this.ev({ t: "imp", x: q.x, y: q.y, s: q.s, h: hit ? 1 : 0, z: q.z }); }
      }
      for (let i = this.zones.length - 1; i >= 0; i--) {
        const z = this.zones[i]; if (t < z.at) continue; this.zones.splice(i, 1);
        this.ev({ t: "zone", x: z.x, y: z.y, r: z.r, s: z.s, sl: z.sl, z: z.z });
        let total = 0; const src = this.players.get(z.o) || this.mobs.get(z.o); if (!src) continue;
        for (const p of [...this.players.values()]) if (p.id !== z.o && this.canHit(p, src) && Math.hypot(p.x - z.x, p.y - 8 - z.y) <= z.r + 4) { total += this.damage(p, z.dmg, z.o); if (z.fx && !p.dead) this.addFx(p, z.fx, z.o); }
        if (src.school) for (const m of [...this.mobs.values()]) if (this.canHit(m, src) && Math.hypot(m.x - z.x, m.y - 8 - z.y) <= z.r + 4) { total += this.damage(m, z.dmg, z.o); if (z.fx && !m.dead) this.addFx(m, z.fx, z.o); }
        if (z.heal && src.school && !src.dead) this.heal(src, total * z.heal);
      }
      for (let i = this.drops.length - 1; i >= 0; i--) if (t > this.drops[i].until) this.drops.splice(i, 1);
      this.trimEvents();
    }
    trimEvents() { if (this.events.length > 500) this.events.splice(0, this.events.length - 350); }
    checkMatch() {
      const m = this.match; if (m.over) return; let over = this.t >= m.dur;
      if (this.mode === "dm") { for (const p of this.players.values()) if (p.mk >= m.limit) over = true; } else if (m.scores[0] >= m.limit || m.scores[1] >= m.limit) over = true;
      if (!over) return; m.over = true;
      if (this.mode === "dm") { const top = [...this.players.values()].sort((a, b) => b.mk - a.mk || a.md - b.md)[0]; m.winner = top ? top.id : null; }
      else m.winner = m.scores[0] === m.scores[1] ? -1 : (m.scores[0] > m.scores[1] ? 0 : 1);
      this.ev({ t: "msg", text: "¡La partida terminó!", k: 0 });
    }
    stepMob(m, dt) {
      const d = D.MOBS[m.type], t = this.t; m.moving = false;
      if (m.dead) { if (m.z !== 1 && t >= m.respawnAt) { m.dead = false; m.hp = m.maxhp; m.x = m.sx; m.y = m.sy; m.tgt = null; m.fx = []; } return; }
      this.tickFx(m); if (m.dead) return;
      if (m.owner) { this.stepMinion(m, dt); return; }
      if (d.boss) { this.bossAct(m, d, dt); return; }
      const spd = this.speedOf(m, d.spd); if (spd <= 0) return;
      let tg = m.tgt ? (this.players.get(m.tgt) || this.mobs.get(m.tgt)) : null;
      if (tg && (!this.canHit(tg, m) || Math.hypot(tg.x - m.sx, tg.y - m.sy) > 190)) tg = null;
      if (!tg) { let bd = d.aggro; for (const p of [...this.players.values(), ...this.mobs.values()]) if ((p.school || p.owner) && this.canHit(p, m)) { const dd = Math.hypot(p.x - m.x, p.y - m.y); if (dd < bd) { bd = dd; tg = p; } } }
      m.tgt = tg ? tg.id : null;
      let gx = null, gy = null, sp = spd;
      if (tg) {
        const dx = tg.x - m.x, dy = tg.y - m.y, dist = Math.hypot(dx, dy);
        if (dist > d.reach) { gx = tg.x; gy = tg.y; } else if (t >= m.atk) { m.atk = t + d.atkcd; this.damage(tg, d.dmg, m.id, {}); m.dir = facing(dx, dy); m.lastAtk = t; }
      } else if (Math.hypot(m.x - m.sx, m.y - m.sy) > 40) { gx = m.sx; gy = m.sy; }
      else { if (t > m.wt) { m.wt = t + 2 + this.rnd() * 4; m.wx = m.sx + (this.rnd() - 0.5) * 50; m.wy = m.sy + (this.rnd() - 0.5) * 50; } if (Math.hypot(m.wx - m.x, m.wy - m.y) > 3) { gx = m.wx; gy = m.wy; sp = spd * 0.5; } }
      if (gx !== null) { const dx = gx - m.x, dy = gy - m.y, dist = Math.hypot(dx, dy) || 1; this.move(m, dx / dist * sp * dt, dy / dist * sp * dt, true); m.dir = facing(dx, dy); m.moving = true; }
    }
    stepMinion(m, dt) {
      const o = this.players.get(m.owner), t = this.t; m.moving = false;
      if (!o || o.dead) { this.mobs.delete(m.id); this.ev({ t: "die", x: m.x, y: m.y, m: 1, z: m.z }); return; }
      this.tickFx(m); if (m.dead) return;
      if (m.z !== o.z || Math.hypot(o.x - m.x, o.y - m.y) > 320) { m.z = o.z; m.x = o.x + (this.rnd() - 0.5) * 24; m.y = o.y + (this.rnd() - 0.5) * 24; }
      const spd = this.speedOf(m, 58); if (spd <= 0) return;
      let tg = null, bd = 120;
      for (const e of [...this.players.values(), ...this.mobs.values()]) if (e !== m && (e.school || e.type !== "esbirro" || e.owner) && this.canHit(e, m)) { const dd = Math.hypot(e.x - m.x, e.y - m.y); if (dd < bd && Math.hypot(e.x - o.x, e.y - o.y) < 200) { bd = dd; tg = e; } }
      let gx = null, gy = null;
      if (tg) { const dx = tg.x - m.x, dy = tg.y - m.y, dist = Math.hypot(dx, dy); m.dir = facing(dx, dy); if (dist > 13) { gx = tg.x; gy = tg.y; } else if (t >= m.atk) { m.atk = t + 1; this.damage(tg, m.dmgv, o.id, {}); } }
      else if (Math.hypot(o.x - m.x, o.y - m.y) > 34) { gx = o.x + (m.born % 5 - 2) * 8; gy = o.y + 10; }
      if (gx !== null) { const dx = gx - m.x, dy = gy - m.y, dist = Math.hypot(dx, dy) || 1; this.move(m, dx / dist * spd * dt, dy / dist * spd * dt, false); m.dir = facing(dx, dy); m.moving = true; }
    }
    bossAct(m, d, dt) {
      const t = this.t; let tg = null, bd = d.aggro;
      for (const p of this.players.values()) if (this.canHit(p, m)) { const dd = Math.hypot(p.x - m.x, p.y - m.y); if (dd < bd) { bd = dd; tg = p; } }
      if (!tg) return;
      const dx = tg.x - m.x, dy = tg.y - m.y, dist = bd || 1, enraged = m.hp < m.maxhp * 0.5; m.dir = facing(dx, dy);
      if (dist > 120 || dist < 55) { const s = (dist > 120 ? 1 : -1) * d.spd * dt; this.move(m, dx / dist * s, dy / dist * s, true); m.moving = true; }
      if (t >= m.atk) {
        m.atk = t + (enraged ? 1.2 : 1.9);
        for (const a of [-0.28, 0, 0.28]) { const ang = Math.atan2(dy, dx) + a; this.proj.push({ id: this.idc++, o: m.id, z: m.z, x: m.x, y: m.y - 10, vx: Math.cos(ang) * 120, vy: Math.sin(ang) * 120, r: 4, dmg: enraged ? 16 : 12, s: "oscuridad", sl: 0, life: 2.4 }); }
      }
      if (t >= m.aoe) {
        m.aoe = t + (enraged ? 5 : 8);
        const targets = [...this.players.values()].filter(p => this.canHit(p, m) && Math.hypot(p.x - m.x, p.y - m.y) < d.aggro).slice(0, 3);
        for (const p of targets) this.zones.push({ o: m.id, z: m.z, x: p.x, y: p.y - 8, r: 32, dmg: 28, at: t + 1.2, t0: t, s: "oscuridad", sl: 2 });
      }
    }

    // ---------- bots (otros magos) ----------
    thinkBot(b) {
      const ai = b.ai || (b.ai = { wx: b.x, wy: b.y, wt: 0, strafe: 1, st: 0, lx: b.x, ly: b.y, lt: 0 });
      b.input = { mx: 0, my: 0 }; if (b.dead || (this.match && this.match.over)) return;
      const sp = this.spellsOf(b), t = this.t, inBase = this.inBase(b.x, b.y, b.z), pt = this.partyOf(b), arena = this.mode !== "coop";
      let tgt = null, bd = 150;
      for (const p of this.players.values()) if (p !== b && this.canHit(p, b)) { const d = Math.hypot(p.x - b.x, p.y - b.y); if (d < bd) { bd = d; tgt = p; } }
      if (!arena) for (const m of this.mobs.values()) if (m.z === b.z && !m.owner && this.canHit(m, b)) { const d = Math.hypot(m.x - b.x, m.y - b.y); if (d < bd) { bd = d; tgt = m; } }
      const hurtAlly = this.allies(b, 56).find(o => o.hp < o.maxhp * 0.5);
      if (b.hp < b.maxhp * 0.45 || hurtAlly) { const h = sp.findIndex(s => s.kind === "heal" || (s.kind === "self" && (s.hot || (s.shield && b.hp < b.maxhp * 0.45)))); if (h >= 0 && t >= b.cd[h]) this.cast(b, h, b.x, b.y); }
      if (!arena && (b.school === "luz" || b.school === "oscuridad")) {         // el sanador revive caidos y el nigromante levanta cadaveres
        const r = sp.findIndex(s => s.kind === (b.school === "luz" ? "revive" : "raise"));
        if (r >= 0 && t >= b.cd[r]) { const tgt2 = b.school === "luz" ? this.deadAllies(b, b.x, b.y, 90, 1)[0] : this.corpsesNear(b, b.x, b.y, 80, 1)[0]; if (tgt2) this.cast(b, r, tgt2.x, tgt2.y); }
      }
      if (b.waiting && !pt) {                                    // espera en la base a que lo inviten a un grupo
        if (t > ai.wt) { const s = this.randSpot(true); ai.wx = s.x; ai.wy = s.y; ai.wt = t + 4 + this.rnd() * 6; }
        const dx = ai.wx - b.x, dy = ai.wy - b.y, d = Math.hypot(dx, dy); if (d > 8) b.input = { mx: dx / d * 0.5, my: dy / d * 0.5 }; return;
      }
      if (tgt && !inBase) {
        const dx = tgt.x - b.x, dy = tgt.y - b.y, d = bd || 1;
        if (t > ai.st) { ai.strafe = this.rnd() < 0.5 ? -1 : 1; ai.st = t + 1 + this.rnd() * 2; }
        b.input = d > 90 ? { mx: dx / d, my: dy / d } : d < 45 ? { mx: -dx / d, my: -dy / d } : { mx: -dy / d * ai.strafe, my: dx / d * ai.strafe };
        if (t >= b.cd[0]) this.cast(b, 0, tgt.x, tgt.y - 8);
        else if (this.rnd() < 0.05) { const k = 1 + Math.floor(this.rnd() * 3); if (sp[k].kind === "proj" || sp[k].kind === "aoe_t" || sp[k].kind === "aoe_s") this.cast(b, k, tgt.x, tgt.y - 8); }
        return;
      }
      const leader = pt ? this.players.get(pt.leader) : null;
      if (leader && leader !== b && leader.z === b.z && !leader.dead) {   // sigue al lider del grupo
        const dx = leader.x - b.x, dy = leader.y - b.y, d = Math.hypot(dx, dy); if (d > 48) b.input = { mx: dx / d, my: dy / d }; return;
      }
      if (!arena && !b.waiting && !pt && b.z === 0 && b.lvl >= 8 && b.hp > b.maxhp * 0.6 && this.maps[0].portal2) {   // los cazadores fuertes viajan a las Tierras Malditas
        const gt = this.maps[0].portal2; ai.trav = ai.trav || t;
        if (Math.hypot(b.x - gt.x, b.y - gt.y) < 24 || t - ai.trav > 80) { this.enterWild(b); ai.trav = 0; return; }
        b.input = this.steer(b, gt.x, gt.y); return;
      }
      let goal = null;
      if (arena) {                                                        // en las arenas busca al enemigo mas cercano
        let nd = 1e9; for (const p of this.players.values()) if (p !== b && !p.dead && this.hostile(b, p)) { const d = Math.hypot(p.x - b.x, p.y - b.y); if (d < nd) { nd = d; goal = p; } }
      }
      if (goal) { const dx = goal.x - b.x, dy = goal.y - b.y, d = Math.hypot(dx, dy) || 1; b.input = { mx: dx / d, my: dy / d }; if (t - ai.lt > 1) { if (Math.hypot(b.x - ai.lx, b.y - ai.ly) < 2) { ai.wt = 0; const s = this.arenaWander(); b.input = { mx: s.x - b.x, my: s.y - b.y }; } ai.lx = b.x; ai.ly = b.y; ai.lt = t; } return; }
      if (t > ai.wt || Math.hypot(ai.wx - b.x, ai.wy - b.y) < 6 || (t - ai.lt > 1 && Math.hypot(b.x - ai.lx, b.y - ai.ly) < 2)) { const s = this.wanderSpot(b); ai.wx = s.x; ai.wy = s.y; ai.wt = t + 5 + this.rnd() * 6; }
      if (t - ai.lt > 1) { ai.lx = b.x; ai.ly = b.y; ai.lt = t; }
      b.input = this.steer(b, ai.wx, ai.wy);
    }
    steer(b, gx, gy) {                                       // camina hacia un punto esquivando arboles y paredes cercanas
      const dx = gx - b.x, dy = gy - b.y, d = Math.hypot(dx, dy) || 1, base = Math.atan2(dy, dx);
      for (const off of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.4, -2.4]) { const a = base + off, ux = Math.cos(a), uy = Math.sin(a); if (!this.blocked(b.x + ux * 12, b.y + uy * 12, b.z) && !this.blocked(b.x + ux * 6, b.y + uy * 6, b.z)) return { mx: ux, my: uy }; }
      return { mx: dx / d, my: dy / d };
    }
    wanderSpot(b) {
      if (b.z === 2 && this.maps[2]) { const m = this.maps[2]; for (let i = 0; i < 60; i++) { const tx = 6 + Math.floor(this.rnd() * (m.w - 10)), ty = 3 + Math.floor(this.rnd() * (m.h - 6)); if (!D.SOLID[m.t[ty * m.w + tx]]) return { x: (tx + 0.5) * TS, y: (ty + 0.5) * TS }; } return { x: m.entrance.x, y: m.entrance.y }; }
      return this.randSpot(false);
    }
    arenaWander() { return { x: (3 + this.rnd() * (this.map.w - 6)) * TS, y: (3 + this.rnd() * (this.map.h - 6)) * TS }; }

    // ---------- lo que ve cada jugador ----------
    exportProfile(id) {
      const p = this.players.get(id); if (!p) return null;
      return { name: p.name, school: p.school, look: p.look, lvl: p.lvl, xp: p.xp, gold: p.gold, kills: p.kills, deaths: p.deaths, inv: p.inv, equip: p.equip };
    }
    snapshot(id) {
      const me = this.players.get(id); if (!me) return null;
      const z = me.z || 0, R = 280, near = e => (e.z || 0) === z && Math.abs(e.x - me.x) < R && Math.abs(e.y - me.y) < R, t = this.t, r1 = v => Math.round(v * 10) / 10;
      const vis = p => ({ h: p.equip.head ? D.itemColor(p.equip.head, p.school) : null, b: p.equip.body ? D.itemColor(p.equip.body, p.school) : null, w: p.equip.weapon ? D.itemColor(p.equip.weapon, p.school) : null });
      const fxs = e => e.fx.filter(f => f.until > t).map(f => f.k);
      const ev = this.events.filter(e => e.seq > me.evCur && (e.to ? e.to === id : (e.t === "msg" || e.t === "lvl" || e.t === "chat" ? true : (e.z || 0) === z && near(e)))); me.evCur = this.evSeq;
      const pt = this.partyOf(me), map = this.mapOf(z);
      const rel = o => this.mode === "coop" ? (pt && pt.members.includes(o.id) ? 1 : 0) : (this.friendly(me, o) ? 1 : -1);
      const out = {
        t: r1(t), seed: this.seed, mode: this.mode, mapk: { k: z === 1 ? "dun" : z === 2 ? "wild" : (this.mode === "coop" ? "over" : this.mode), s: z === 1 ? map.seed : this.seed }, z,
        you: { id: me.id, name: me.name, look: me.look, school: me.school, team: me.team, x: r1(me.x), y: r1(me.y), dir: me.dir, hp: Math.round(me.hp), maxhp: me.maxhp, mp: Math.round(me.mp), maxmp: me.maxmp, lvl: me.lvl, xp: me.xp, need: D.xpNeed(me.lvl), gold: me.gold, kills: me.kills, deaths: me.deaths,
          inv: me.inv, equip: me.equip, gear: me.gear, cd: me.cd.map(c => Math.max(0, r1(c - t))), dead: me.dead, respIn: me.dead && me.respawnAt < 1e8 ? Math.max(0, r1(me.respawnAt - t)) : 0, invl: Math.max(0, r1(me.invUntil - t)), pow: r1(me.pow), def: r1(me.def), fx: fxs(me), sh: Math.round(me.shield), moving: me.moving, form: me.form, formLeft: me.form ? Math.max(0, r1(me.formUntil - t)) : 0, stay: me.stay, choose: me.dead && this.mode === "coop" && me.respawnAt > 1e8, minions: this.minionsOf(me).length,
          sp: this.spellsOf(me).map(x => ({ n: x.n, k: x.kind, rg: x.range || 0, ar: x.r || x.radius || 0, mana: x.mana, cd: x.cd, ch: x.charge || 0, rank: x.rank, desc: x.desc, nl: x.nl })), vis: vis(me), inBase: this.inBase(me.x, me.y, z), cast: t - me.castT < 0.3 ? 1 : 0, nearPortal: this.portalKind(me), chg: me.charge ? { l: Math.max(0, r1(me.charge.until - t)), d: me.charge.dur, sl: me.charge.slot } : null },
        players: [...this.players.values()].filter(p => p !== me && near(p)).map(p => ({ id: p.id, name: p.name, look: p.look, school: p.school, team: p.team, rel: rel(p), x: r1(p.x), y: r1(p.y), dir: p.dir, hp: Math.round(p.hp), maxhp: p.maxhp, lvl: p.lvl, dead: p.dead, moving: p.moving, fx: fxs(p), sh: p.shield > 0 ? 1 : 0, vis: vis(p), bot: p.isBot ? 1 : 0, form: p.form, cast: t - p.castT < 0.3 ? 1 : 0, ch: p.charge ? 1 : 0, inv: p.invUntil > t ? 1 : 0, wait: p.waiting && !p.party ? 1 : 0 })),
        mobs: [...this.mobs.values()].filter(m => !m.dead && near(m)).map(m => ({ id: m.id, type: m.type, x: r1(m.x), y: r1(m.y), dir: m.dir, hp: Math.round(m.hp), maxhp: m.maxhp, moving: m.moving, fx: fxs(m), own: m.owner || null, ak: m.lastAtk !== undefined && t - m.lastAtk < 0.4 ? 1 : 0 })),
        proj: this.proj.filter(near).map(q => ({ id: q.id, x: r1(q.x), y: r1(q.y), r: q.r, s: q.s, sl: q.sl })),
        zones: this.zones.filter(near).map(zz => ({ x: r1(zz.x), y: r1(zz.y), r: zz.r, s: zz.s, left: r1(zz.at - t), total: r1(zz.at - zz.t0) })),
        rains: this.rains.filter(near).map(r => ({ x: r.x, y: r.y, r: r.r, s: r.s })), corpses: this.corpses.filter(c => near(c) && t < c.until).map(c => ({ x: r1(c.x), y: r1(c.y), k: c.k || null })),
        drops: this.drops.filter(near).map(d => ({ id: d.id, x: r1(d.x), y: r1(d.y), rar: d.item.rar, color: d.item.color, ci: d.item.ci, slot: d.item.slot, name: d.item.name })),
        ev
      };
      if (this.mode === "coop") {
        out.party = pt ? { leader: pt.leader, members: pt.members.map(i => this.players.get(i)).filter(Boolean).map(o => ({ id: o.id, name: o.name, school: o.school, hp: Math.round(o.hp), maxhp: o.maxhp, dead: o.dead })) } : null;
        out.nearby = [...this.players.values()].filter(o => o !== me && !o.dead && (o.z || 0) === z && Math.hypot(o.x - me.x, o.y - me.y) < 160).map(o => ({ id: o.id, name: o.name, school: o.school, party: o.party ? 1 : 0 }));
        if (z === 1 && this.dun) { const boss = this.mobs.get(this.dun.bossId), alive = [...this.mobs.values()].filter(m => m.z === 1 && !m.dead && m.type !== "boss" && !m.owner).length; out.dun = { alive, done: this.dun.done, boss: boss && !boss.dead ? { hp: Math.round(boss.hp), max: boss.maxhp } : null }; }
      } else {
        const m = this.match; out.match = { over: m.over, left: Math.max(0, Math.round(m.dur - t)), limit: m.limit, scores: m.scores, winner: m.winner, clans: CLANS,
          rows: [...this.players.values()].sort((a, b) => b.mk - a.mk || a.md - b.md).slice(0, 10).map(p => ({ id: p.id, n: p.name, s: p.school, k: p.mk, d: p.md, team: p.team, you: p === me ? 1 : 0 })) };
      }
      return out;
    }
  }
  function opts0(o) { return o || {}; }
  return { World, TICK, CLANS };
});
