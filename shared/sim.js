// Simulacion del mundo: NO dibuja nada ni toca el navegador. Recibe ordenes (command) y avanza el tiempo (step).
// Hoy corre dentro de la pagina; manana correra igual en un servidor Node y los clientes recibiran snapshots.
// Modos: "coop" (mundo comun cooperativo con mazmorras), "dm" (todos contra todos), "team" (clan contra clan).
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./data.js")); else root.ArcSim = factory(root.ArcData);
})(typeof self !== "undefined" ? self : this, function (D) {
  "use strict";
  const { TS } = D, TICK = 1 / 30, MAXINV = D.MAXINV, MAXPARTY = 4;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const facing = (dx, dy) => Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? "left" : "right") : (dy < 0 ? "up" : "down");
  const BOT_NAMES = ["Aldric", "Morgana", "Thalion", "Ysolde", "Kaelen", "Nimue", "Orwen", "Vexa", "Lyra", "Brom", "Sorcha", "Ewan"];
  const SCHOOL_KEYS = Object.keys(D.SCHOOLS);
  const CLANS = ["Clan Fénix", "Clan Cuervo"];

  const DUEL_R = 150, DUEL_COUNT = 3, DUEL_TIME = 120, DUEL_DANCE = 4.5;
  const MAX_MELEE = 3;                                     // cuantos monstruos pueden atacar de cerca a un mismo mago

  class World {
    constructor(seed, opts) {
      opts = opts || {}; this.mode = opts.mode || "coop"; this.seed = seed | 0; this.t = 0; this.idc = 1; this.evSeq = 0;
      this.players = new Map(); this.mobs = new Map(); this.proj = []; this.zones = []; this.drops = []; this.events = [];
      this.duels = []; this.asks = []; this.parties = new Map(); this.dun = null; this.dunN = 0; this.walls = []; this.storms = []; this.rains = []; this.corpses = [];
      this.rnd = D.mulberry32(this.seed ^ 0x9e3779b9);
      this.maps = [this.mode === "coop" ? D.genMap(this.seed) : D.genArena(this.seed, this.mode), null, this.mode === "coop" ? D.genWild(this.seed) : null,
      ]; this.map = this.maps[0];
      const OPEN = Object.keys(D.ZONES).map(Number).filter(z => D.ZONES[z].tiles);
      if (this.mode === "coop") for (const z of OPEN) this.maps[z] = D.genZone(this.seed, D.ZONES[z].k);
      this.match = this.mode === "coop" ? null : { limit: this.mode === "dm" ? 15 : 20, dur: 300, over: false, winner: null, scores: [0, 0] };
      if (this.mode === "coop") { for (const s of D.mobSpawns(this.map, this.rnd, 64)) this.addMob(s.type, s.x, s.y, 0); for (const s of D.wildSpawns(this.maps[2], this.rnd, 90)) this.addMob(s.type, s.x, s.y, 2); for (const z of OPEN) for (const s of D.zoneSpawns(this.maps[z], this.rnd, 70)) this.addMob(s.type, s.x, s.y, z); }
    }
    ev(e) { e.seq = ++this.evSeq; this.events.push(e); }
    mapOf(z) { return this.maps[z || 0]; }
    inBase(x, y, z) { if (z) return false; const m = this.maps[0]; return m.base ? D.inBaseTile(m, Math.floor(x / TS), Math.floor(y / TS)) : false; }
    solidPx(x, y, z) { if (this.duels.length && this.ringAt(x, y, z)) return false; const m = this.mapOf(z), tx = Math.floor(x / TS), ty = Math.floor(y / TS); if (!m || tx < 0 || ty < 0 || tx >= m.w || ty >= m.h) return true; return D.SOLID[m.t[ty * m.w + tx]]; }
    blocked(x, y, z) { return this.solidPx(x - 5, y - 4, z) || this.solidPx(x + 5, y - 4, z) || this.solidPx(x - 5, y + 2, z) || this.solidPx(x + 5, y + 2, z); }
    move(e, dx, dy, mob) {
      const z = e.z || 0;
      if (dx && !this.blocked(e.x + dx, e.y, z) && !(mob && this.inBase(e.x + dx, e.y, z)) && !(this.duels.length && this.ringBlocks(e, e.x + dx, e.y))) e.x += dx;
      if (dy && !this.blocked(e.x, e.y + dy, z) && !(mob && this.inBase(e.x, e.y + dy, z)) && !(this.duels.length && this.ringBlocks(e, e.x, e.y + dy))) e.y += dy;
    }
    randSpot(inside) {
      for (let i = 0; i < 300; i++) {
        const b = this.map.base, x = inside ? (b.x + 2 + this.rnd() * (b.w - 4)) * TS : (3 + this.rnd() * (this.map.w - 6)) * TS, y = inside ? (b.y + 2 + this.rnd() * (b.h - 4)) * TS : (3 + this.rnd() * (this.map.h - 6)) * TS;
        const v = this.map.vendor; if (inside && v && Math.abs(x - v.x) < 52 && y > v.y - 48 && y < v.y + 40) continue;
        if (!this.blocked(x, y, 0) && this.inBase(x, y, 0) === !!inside) return { x, y };
      }
      return { x: this.map.base.x * TS + 40, y: this.map.base.y * TS + 40 };
    }
    spawnSpot(p) {
      if (p.z >= 2 && this.maps[p.z]) { const e = this.maps[p.z].entrance; return { x: e.x + (this.rnd() - 0.5) * 24, y: e.y + (this.rnd() - 0.5) * 24 }; }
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
      const p = { id: "p" + this.idc++, name: String(profile.name || "Mago").slice(0, 14), look: profile.look ? Object.assign({}, profile.look) : null, school: SCHOOL_KEYS.includes(profile.school) ? profile.school : "fuego", sub: D.subOf(profile.school, profile.sub),
        lvl: arena ? D.ARENA_LVL : clamp(profile.lvl | 0 || 1, 1, D.MAXLVL), xp: profile.xp | 0, gold: profile.gold | 0, bless: profile.bless | 0, kills: profile.kills | 0, deaths: profile.deaths | 0, mk: 0, md: 0,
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
      const N = SCHOOL_KEYS.length, sk = i => SCHOOL_KEYS[i % N];
      if (this.mode === "coop") { for (let i = 0; i < N; i++) add(sk(i + 1), null, true, L0); for (let i = 0; i < 2; i++) add(sk(i * 2), null, false, near()); for (let i = 0; i < 4; i++) add(sk(i * 2 + 1), null, false, near()); }
      else if (this.mode === "dm") for (let i = 0; i < 7; i++) add(sk(i), null, false);
      else { const mine = me ? me.team : 0; for (let i = 0; i < 3; i++) add(sk(i + 1), mine, false); for (let i = 0; i < 4; i++) add(sk(i + 3), 1 - mine, false); }
      if (this.mode === "coop") { const rnd = D.mulberry32(this.seed + 4041); for (const p of this.players.values()) if (p.isBot) this.outfit(p, rnd); }
      const rs = D.mulberry32(this.seed + 77); for (const p of this.players.values()) if (p.isBot && p.lvl >= D.SUB_LVL && D.SUBS[p.school]) { const k = Object.keys(D.SUBS[p.school]); p.sub = k[Math.floor(rs() * k.length)]; }
    }
    outfit(p, rnd) {                                          // equipo de un bot segun su nivel
      for (const slot of D.SLOTS) {
        if (rnd() > 0.2 + p.lvl * 0.04) continue;
        let it = null; for (let i = 0; i < 40 && (!it || it.slot !== slot); i++) it = D.rollItem(p.lvl, rnd, 0, p.lvl * 0.008);
        if (it.slot === slot) { it.id = "i" + this.idc++; if (p.lvl >= 6) it.plus = Math.min(D.MAX_PLUS, Math.floor(rnd() * rnd() * (p.lvl / 2.5 + 1))); p.equip[slot] = it; }
      }
      this.recalc(p); p.hp = p.maxhp; p.mp = p.maxmp;
    }
    recalc(p) {
      const arena = this.mode !== "coop", lvl = arena ? D.ARENA_LVL : p.lvl, g = { pow: 0, hp: 0, mp: 0, def: 0, spd: 0 };
      if (!arena) for (const k of D.SLOTS) { const it = p.equip[k]; if (it) { const st = D.itemStats(it); for (const s in st) g[s] += st[s]; } }
      p.gear = g; p.maxhp = 80 + (lvl - 1) * 12 + g.hp; p.maxmp = 50 + (lvl - 1) * 6 + g.mp;
      p.pow = 1 + (lvl - 1) * 0.03 + g.pow / 100; p.def = Math.min(0.6, g.def / 100); p.spdm = 1 + g.spd / 100;
      p.cdm = lvl >= 25 ? 0.85 : 1; if (lvl >= 30) p.pow += 0.2;             // maestrias del nivel 25 y 30
      p.hp = Math.min(p.hp === undefined ? p.maxhp : p.hp, p.maxhp); p.mp = Math.min(p.mp === undefined ? p.maxmp : p.mp, p.maxmp);
    }
    respawn(p) {
      if (p.z >= 2 || (p.z === 1 && !(this.dun && !this.dun.fail))) p.z = 0;
      const s = this.spawnSpot(p); p.x = s.x; p.y = s.y; p.dead = false; p.stay = false; p.ghost = false; p.body = null; p.form = 0; p.hp = p.maxhp; p.mp = p.maxmp; p.invUntil = this.t + 3; p.fx = []; p.shield = 0; this.ev({ t: "resp", id: p.id, x: p.x, y: p.y, z: p.z });
    }

    home(p) {                                              // "revivir en casa": vuelve a la zona segura
      if (!p.dead) return; if (p.z === 1) this.leaveDungeon(p); else this.respawn(p); p.stay = false; p.dead = false;
    }

    // ---------- muerte: el espiritu va al cementerio y puede volver a buscar su cuerpo ----------
    gravesOf(z) {                                           // cementerios de cada mapa (siempre en el mismo lugar)
      const m = this.mapOf(z); if (!m || this.mode !== "coop") return [];
      if (m.graves) return m.graves;
      if (z === 1) return (m.graves = [{ x: m.entrance.x, y: m.entrance.y }]);
      const spots = z ? [[0.14, 0.5], [0.46, 0.34], [0.78, 0.64]] : [[0.24, 0.36], [0.52, 0.64], [0.8, 0.38]];
      const free = (x, y) => { for (let dy = -2; dy <= 2; dy++) for (let dx = -3; dx <= 3; dx++) if (this.solidPx((x + dx + 0.5) * TS, (y + dy + 0.5) * TS, z)) return false; return !this.inBase((x + 0.5) * TS, (y + 0.5) * TS, z); };
      m.graves = [];
      for (const [fx, fy] of spots) {
        const cx = Math.floor(m.w * fx), cy = Math.floor(m.h * fy); let found = null;
        for (let r = 0; r < 34 && !found; r++) for (let dy = -r; dy <= r && !found; dy++) for (let dx = -r; dx <= r; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r && free(cx + dx, cy + dy)) { found = { x: (cx + dx + 0.5) * TS, y: (cy + dy + 0.5) * TS }; break; }
        if (found) m.graves.push(found);
      }
      return m.graves;
    }
    release(p) {                                            // liberar el espiritu: el cuerpo queda donde cayo
      if (this.mode !== "coop" || !p.dead || p.ghost || p.duel) return;
      const list = this.gravesOf(p.z || 0), dist = g => Math.hypot(g.x - p.x, g.y - p.y);
      const far = list.filter(g => dist(g) >= 140).sort((a, b) => dist(a) - dist(b)), g = far[0] || list.slice().sort((a, b) => dist(b) - dist(a))[0]; if (!g) return;
      p.body = { x: p.x, y: p.y, dir: p.dir, d8: p.d8 }; p.ghost = true; p.stay = false; p.input = { mx: 0, my: 0 }; p.x = g.x; p.y = g.y + 10;
      this.ev({ t: "ghost", id: p.id, x: p.x, y: p.y - 8, z: p.z });
    }
    nearBody(p) { return !!(p.ghost && p.body && Math.hypot(p.x - p.body.x, p.y - p.body.y) <= 34); }
    reclaim(p) {                                            // volver al cuerpo: se revive entero
      if (!p.dead || !this.nearBody(p)) { if (p.ghost) this.sys(p, "Acercate a tu cuerpo para revivir"); return; }
      this.unghost(p); p.dead = false; p.stay = false; p.hp = p.maxhp; p.mp = p.maxmp; p.fx = []; p.invUntil = this.t + 4;
      this.ev({ t: "revive", id: p.id, x: p.x, y: p.y - 8, z: p.z });
    }
    unghost(p) { if (p.body) { p.x = p.body.x; p.y = p.body.y; p.dir = p.body.dir; p.d8 = p.body.d8; } p.body = null; p.ghost = false; }
    moveGhost(p, dt) {                                      // el espiritu flota por encima de todo
      const m = this.mapOf(p.z), len = Math.hypot(p.input.mx, p.input.my); p.moving = len > 0; if (!len || !m) return;
      const mx = p.input.mx / len, my = p.input.my / len, v = 96 * dt;
      p.x = clamp(p.x + mx * v, 12, m.w * TS - 12); p.y = clamp(p.y + my * v, 16, m.h * TS - 8); p.dir = facing(mx, my); p.d8 = D.dir8(mx, my);
    }

    // ---------- vender ----------
    sell(p, ids) {                                          // al mercader de la base
      if (this.mode !== "coop" || p.dead || p.duel) return;
      if (!this.nearVendor(p)) { this.sys(p, "Los objetos se venden en el mercader de la base"); return; }
      const sold = p.inv.filter(i => ids.includes(i.id)); if (!sold.length) return;
      const gold = sold.reduce((a, i) => a + D.sellPrice(i), 0);
      p.inv = p.inv.filter(i => !sold.includes(i)); p.gold += gold;
      this.ev({ t: "coin", to: p.id, x: p.x, y: p.y - 8, a: gold, z: p.z });
      this.ev({ t: "loot", to: p.id, rar: 0, text: "Vendiste " + (sold.length === 1 ? D.itemName(sold[0]) : sold.length + " objetos") + " por " + gold + " de oro" });
    }

    // ---------- duelos ----------
    ringAt(x, y, z) { return this.duels.find(d => d.z === (z || 0) && Math.hypot(x - d.x, y - d.y) < d.r) || null; }
    ringBlocks(e, x, y) {                                    // los duelistas no salen del circulo y nadie mas entra
      const mine = this.own(e).duel;
      for (const d of this.duels) {
        if (d.z !== (e.z || 0)) continue; const n = Math.hypot(x - d.x, y - d.y), o = Math.hypot(e.x - d.x, e.y - d.y);
        if (mine === d.id) { if (n > d.r - 8 && n > o) return true; } else if (n < d.r + 6 && n < o) return true;
      }
      return false;
    }
    duelOf(p) { return p.duel ? this.duels.find(d => d.id === p.duel) : null; }
    duelFree(p) { return p && !p.dead && !p.duel && (p.z || 0) !== 1; }
    askDuel(a, id) {
      const b = this.players.get(id), t = this.t; if (this.mode !== "coop" || !b || b === a) return;
      if (!this.duelFree(a) || !this.duelFree(b)) { this.sys(a, "Ahora no se puede: alguno está ocupado, caído o en la mazmorra"); return; }
      if ((a.z || 0) !== (b.z || 0) || Math.hypot(a.x - b.x, a.y - b.y) > 200) { this.sys(a, "Acercate al mago para retarlo"); return; }
      if (this.asks.some(q => q.from === a.id || (q.from === b.id && q.to === a.id))) return;
      this.asks.push({ from: a.id, to: b.id, exp: t + 15, botAt: b.isBot ? t + 1.2 : 0 });
      this.sys(a, "Retaste a duelo a " + b.name + "…");
      if (!b.isBot) this.ev({ t: "duelreq", to: b.id, from: a.id, name: a.name, lvl: a.lvl, school: a.school });
    }
    answerDuel(p, fromId, yes) {
      const i = this.asks.findIndex(q => q.from === fromId && q.to === p.id); if (i < 0) return;
      this.asks.splice(i, 1); const a = this.players.get(fromId); if (!a) return;
      if (!yes) { this.sys(a, p.name + " no aceptó el duelo"); return; }
      if (!this.duelFree(a) || !this.duelFree(p) || (a.z || 0) !== (p.z || 0) || Math.hypot(a.x - p.x, a.y - p.y) > 320) { this.sys(p, "El duelo ya no se puede hacer"); this.sys(a, "El duelo ya no se puede hacer"); return; }
      this.startDuel(a, p);
    }
    startDuel(a, b) {
      const z = a.z || 0, m = this.mapOf(z), t = this.t, R = DUEL_R;
      const x = clamp((a.x + b.x) / 2, R + 20, m.w * TS - R - 20), y = clamp((a.y + b.y) / 2, R + 20, m.h * TS - R - 20);
      const d = { id: this.idc++, z, x, y, r: R, a: a.id, b: b.id, state: "count", until: t + DUEL_COUNT, win: null, back: {} };
      this.duels.push(d);
      [[a, -80, "right"], [b, 80, "left"]].forEach(([p, dx, dir]) => {
        d.back[p.id] = { x: p.x, y: p.y }; p.duel = d.id; p.x = x + dx; p.y = y; p.dir = dir; p.d8 = dir; p.input = { mx: 0, my: 0 }; this.duelReset(p);
        this.ev({ t: "resp", id: p.id, x: p.x, y: p.y, z });
      });
      this.asks = this.asks.filter(q => q.from !== a.id && q.from !== b.id && q.to !== a.id && q.to !== b.id);
      this.proj = this.proj.filter(q => q.z !== z || Math.hypot(q.x - x, q.y - y) > R); this.zones = this.zones.filter(q => q.z !== z || Math.hypot(q.x - x, q.y - y) > R);
      this.drops = this.drops.filter(q => q.gold || q.z !== z || Math.hypot(q.x - x, q.y - y) > R);
      this.clearRing(d);
      this.ev({ t: "msg", text: "⚔ ¡Duelo! " + a.name + " contra " + b.name, k: 1 });
    }
    duelReset(p) {                                           // se pelea entero: vida, mana y poderes listos
      p.hp = p.maxhp; p.mp = p.maxmp; p.cd = [0, 0, 0, 0]; p.fx = []; p.shield = 0; p.charge = null; p.form = 0; p.invUntil = 0;
      for (const m of this.minionsOf(p)) this.mobs.delete(m.id);
    }
    clearRing(d) {                                           // saca monstruos y curiosos del circulo
      const out = e => {
        if (e.dead || (e.z || 0) !== d.z || this.own(e).duel === d.id || Math.hypot(e.x - d.x, e.y - d.y) >= d.r + 6) return;
        const base = Math.atan2(e.y - d.y, e.x - d.x);
        for (let k = 0; k < 40; k++) {
          const a = base + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.3, rr = d.r + 18 + (k % 4) * 14, x = d.x + Math.cos(a) * rr, y = d.y + Math.sin(a) * rr;
          if (!this.blocked(x, y, d.z)) { e.x = x; e.y = y; e.tgt = null; return; }
        }
      };
      for (const m of this.mobs.values()) out(m);
      for (const p of this.players.values()) out(p);
    }
    stepDuels() {
      const t = this.t;
      this.asks = this.asks.filter(q => {
        if (q.botAt && t >= q.botAt) {
          const a = this.players.get(q.from), b = this.players.get(q.to);
          if (a && b) { if (Math.abs(a.lvl - b.lvl) > 8) this.sys(a, b.name + ": «Hay demasiada diferencia de nivel, paso.»"); else if (this.duelFree(a) && this.duelFree(b)) { this.asks = this.asks.filter(o => o !== q); this.startDuel(a, b); } }
          return false;
        }
        return t < q.exp;
      });
      for (const p of this.players.values()) {                // de vez en cuando un bot te reta
        if (p.isBot || this.mode !== "coop") continue;
        if (p.askAt === undefined) p.askAt = t + 70;
        if (t < p.askAt) continue; p.askAt = t + 8;
        if (!this.duelFree(p) || this.asks.some(q => q.from === p.id || q.to === p.id)) continue;
        const bot = [...this.players.values()].find(o => o.isBot && this.duelFree(o) && (o.z || 0) === (p.z || 0) && Math.abs(o.lvl - p.lvl) <= 3 && Math.hypot(o.x - p.x, o.y - p.y) < 110);
        if (bot) { this.asks.push({ from: bot.id, to: p.id, exp: t + 15, botAt: 0 }); this.ev({ t: "duelreq", to: p.id, from: bot.id, name: bot.name, lvl: bot.lvl, school: bot.school }); p.askAt = t + 150 + this.rnd() * 120; }
      }
      for (const d of [...this.duels]) {
        const a = this.players.get(d.a), b = this.players.get(d.b);
        if (!a || !b) { this.endDuel(d); continue; }
        this.clearRing(d);
        if (d.state === "count") { if (t >= d.until) { d.state = "fight"; d.until = t + DUEL_TIME; } }
        else if (d.state === "fight") { if (t >= d.until) { const ra = a.hp / a.maxhp, rb = b.hp / b.maxhp; this.finishDuel(d, Math.abs(ra - rb) < 0.01 ? null : ra > rb ? a.id : b.id); } }
        else {
        this.proj = this.proj.filter(q => q.o !== d.a && q.o !== d.b); this.zones = this.zones.filter(q => q.o !== d.a && q.o !== d.b); this.rains = this.rains.filter(q => q.o !== d.a && q.o !== d.b);
          if (t >= d.until) this.endDuel(d);
        }
      }
    }
    finishDuel(d, winId) {
      if (!d || d.state === "done") return;
      d.state = "done"; d.win = winId; d.until = this.t + (winId ? DUEL_DANCE : 2);
      for (const id of [d.a, d.b]) { const p = this.players.get(id); if (!p) continue; p.fx = []; p.charge = null; p.input = { mx: 0, my: 0 }; p.form = 0; p.shield = 0; for (const m of this.minionsOf(p)) this.mobs.delete(m.id); }
      const w = winId && this.players.get(winId), l = w && this.players.get(winId === d.a ? d.b : d.a);
      this.ev({ t: "msg", text: w ? "🏆 " + w.name + " ganó el duelo contra " + (l ? l.name : "su rival") : "El duelo terminó en empate", k: 1 });
    }
    endDuel(d) {                                              // se cierra el circulo y cada uno vuelve a donde estaba
      this.duels = this.duels.filter(o => o !== d);
      for (const id of [d.a, d.b]) {
        const p = this.players.get(id); if (!p || p.duel !== d.id) continue;
        p.duel = null; const s = d.back[id]; p.x = s.x; p.y = s.y; p.input = { mx: 0, my: 0 }; this.duelReset(p); p.invUntil = this.t + 3;
        this.ev({ t: "resp", id: p.id, x: p.x, y: p.y, z: p.z });
      }
    }
    quitDuel(p) { const d = this.duelOf(p); if (d && d.state !== "done") this.finishDuel(d, d.a === p.id ? d.b : d.a); }
    thinkDuel(b) {                                            // un bot peleando un duelo
      const d = this.duelOf(b), t = this.t; b.input = { mx: 0, my: 0 }; if (!d || d.state !== "fight") return;
      const o = this.players.get(d.a === b.id ? d.b : d.a); if (!o) return;
      const ai = b.dai || (b.dai = { st: 0, side: 1, next: 0 }), sp = this.spellsOf(b), dx = o.x - b.x, dy = o.y - b.y, dist = Math.hypot(dx, dy) || 1;
      if (t > ai.st) { ai.side = this.rnd() < 0.5 ? -1 : 1; ai.st = t + 0.8 + this.rnd() * 1.6; }
      b.input = dist > 100 ? { mx: dx / dist, my: dy / dist } : dist < 55 ? { mx: -dx / dist, my: -dy / dist } : { mx: -dy / dist * ai.side, my: dx / dist * ai.side };
      const cx = d.x - b.x, cy = d.y - b.y, cd = Math.hypot(cx, cy); if (cd > d.r - 30) b.input = { mx: cx / cd, my: cy / cd };
      if (t < ai.next) return;
      if (b.hp < b.maxhp * 0.5) { const h = sp.findIndex((s, i) => (s.kind === "heal" || (s.kind === "self" && (s.hot || s.shield))) && t >= b.cd[i] && b.mp >= s.mana); if (h >= 0) { this.cast(b, h, b.x, b.y); ai.next = t + 0.7; return; } }
      const opts = sp.map((s, i) => i).filter(i => ["proj", "aoe_t", "aoe_s"].includes(sp[i].kind) && t >= b.cd[i] && b.mp >= sp[i].mana && (sp[i].kind !== "aoe_s" || dist < (sp[i].r || 60)));
      if (opts.length) { this.cast(b, opts[Math.floor(this.rnd() * opts.length)], o.x + (this.rnd() - 0.5) * 18, o.y - 8 + (this.rnd() - 0.5) * 18); ai.next = t + 0.55 + this.rnd() * 0.5; }
    }

    // ---------- relaciones ----------
    own(e) { return e.owner ? (this.players.get(e.owner) || e) : e; }
    hostile(a, b) {
      a = this.own(a); b = this.own(b);
      if (a.duel || b.duel) return a !== b && a.duel === b.duel;
      if (!a.school) return !!b.school; if (!b.school) return true; if (a === b) return false;
      if (this.mode === "dm") return true; if (this.mode === "team") return a.team !== b.team; return false;
    }
    friendly(a, b) { a = this.own(a); b = this.own(b); if (a === b) return true; if (a.duel || b.duel) return false; if (!a.school || !b.school) return false; if (this.mode === "dm") return false; if (this.mode === "team") return a.team === b.team; return true; }
    canHit(e, src) {
      if (e.dead || this.t < (e.invUntil || 0)) return false;
      const A = this.own(e).duel, B = src ? this.own(src).duel : null;
      if (A || B) { if (!src || A !== B || this.own(src) === this.own(e)) return false; const d = this.duelOf(this.own(e)); return !!d && d.state === "fight"; }
      if ((e.school || e.owner) && this.inBase(e.x, e.y, e.z)) return false;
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
      else if (c.t === "buyBless") this.buyBless(p, c.n);
      else if (c.t === "pick") this.pick(p, c.id);
      else if (c.t === "goVendor") this.goVendor(p);
      else if (c.t === "bless") this.useBless(p, c.slot);
      else if (c.t === "discard") this.toss(p, c.id, c.slot);
      else if (c.t === "invMove") this.invMove(p, c.id, c.to | 0);
      else if (c.t === "use") this.use(p);
      else if (c.t === "dungeon") this.openDungeon(p, false, c.d | 0);
      else if (c.t === "travel") this.travel(p, c.z | 0);
      else if (c.t === "duel") this.askDuel(p, c.id);
      else if (c.t === "duelAnswer") this.answerDuel(p, c.from, !!c.yes);
      else if (c.t === "duelQuit") this.quitDuel(p);
      else if (c.t === "home") this.home(p);
      else if (c.t === "release") this.release(p);
      else if (c.t === "reclaim") this.reclaim(p);
      else if (c.t === "sub") this.chooseSub(p, c.sub);
      else if (c.t === "sell") this.sell(p, [c.id]);
      else if (c.t === "sellCommon") this.sell(p, p.inv.filter(i => i.rar === 0 && !i.plus).map(i => i.id));
      else if (c.t === "stay") { if (p.dead) p.stay = true; }
      else if (c.t === "invite") this.invite(p, c.id);
      else if (c.t === "leave") this.leave(p);
      else if (c.t === "chat" && typeof c.text === "string" && c.text.trim()) this.ev({ t: "chat", n: p.name, text: c.text.trim().slice(0, 120), x: p.x, y: p.y, z: p.z });
    }
    equipItem(p, itemId) {
      if (this.mode !== "coop") return; const i = p.inv.findIndex(x => x.id === itemId); if (i < 0) return;
      const it = p.inv[i], old = p.equip[it.slot]; p.inv.splice(i, 1); if (old) p.inv.push(old); p.equip[it.slot] = it; this.recalc(p);
    }
    nearVendor(p) { const v = this.maps[0] && this.maps[0].vendor; return this.mode === "coop" && !!v && !p.z && Math.hypot(p.x - v.x, p.y - v.y) < 46; }
    buyBless(p, n) {                                          // los Bless solo se compran al mercader de la base
      if (this.mode !== "coop" || p.dead || p.duel) return;
      if (!this.nearVendor(p)) { this.sys(p, "Los Bless se compran con el mercader de la base"); return; }
      n = clamp(n | 0 || 1, 1, 99);
      const can = Math.min(n, Math.floor(p.gold / D.BLESS_PRICE));
      if (!can) { this.sys(p, "Un Bless cuesta " + D.BLESS_PRICE + " de oro (tenés " + p.gold + ")"); return; }
      p.gold -= can * D.BLESS_PRICE; p.bless += can; this.ev({ t: "loot", to: p.id, rar: 1, text: "Compraste " + can + " Bless (tenés " + p.bless + ")" });
    }
    goVendor(p) { const v = this.maps[0].vendor; if (v && !p.z && !p.dead && !p.duel) p.goto = { at: { x: v.x, y: v.y + 14 }, until: this.t + 6 }; }
    useBless(p, slot) {                                       // +1 a una pieza puesta, hasta +7
      if (this.mode !== "coop" || p.dead || p.duel) return; const it = D.SLOTS.includes(slot) ? p.equip[slot] : null;
      if (!it) return;
      if ((it.plus | 0) >= D.MAX_PLUS) { this.sys(p, "Esa pieza ya está al máximo (+" + D.MAX_PLUS + ")"); return; }
      if (p.bless < 1) { this.sys(p, "No tenés Bless: comprá uno con oro en la mochila"); return; }
      p.bless--; it.plus = (it.plus | 0) + 1; this.recalc(p);
      this.ev({ t: "bless", id: p.id, x: p.x, y: p.y - 8, z: p.z, n: it.plus, s: p.school, name: D.itemName(it) });
    }
    toss(p, id, slot) {                                            // arrojar: el objeto cae al suelo delante tuyo (se puede volver a juntar)
      if (this.mode !== "coop" || p.dead) return; let it;
      if (slot && D.SLOTS.includes(slot) && p.equip[slot] && p.equip[slot].id === id) { it = p.equip[slot]; delete p.equip[slot]; this.recalc(p); }
      else { const i = p.inv.findIndex(x => x.id === id); if (i < 0) return; it = p.inv.splice(i, 1)[0]; }
      const v = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[p.dir] || [0, 1];
      let x = p.x + v[0] * 22, y = p.y + v[1] * 22; if (this.blocked(x, y, p.z)) { x = p.x; y = p.y + 4; }
      this.dropItem(x, y, p.z || 0, it); const d = this.drops[this.drops.length - 1]; d.by = p.id; d.born = this.t;
      this.ev({ t: "sys", to: p.id, text: "Arrojaste: " + D.itemName(it) });
    }
    invMove(p, id, to) {                                     // reordenar la mochila arrastrando
      const i = p.inv.findIndex(x => x.id === id); if (i < 0) return; const it = p.inv.splice(i, 1)[0];
      p.inv.splice(clamp(to, 0, p.inv.length), 0, it);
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
    portalKind(p) {                                          // 0 ninguno, 1 portal principal (mazmorra / volver), 2 o mas: puerta a esa zona
      const m = this.mapOf(p.z); if (!m) return 0;
      if (p.z === 1 && this.dun && this.dun.exit && Math.hypot(p.x - this.dun.exit.x, p.y - this.dun.exit.y) < 26) return 1;
      if (m.portal && Math.hypot(p.x - m.portal.x, p.y - m.portal.y) < 26) return 1;
      if (m.portal2 && Math.hypot(p.x - m.portal2.x, p.y - m.portal2.y) < 26) return 2;
      for (const g of m.gates || []) if (Math.hypot(p.x - g.x, p.y - g.y) < 26) return g.z;
      return 0;
    }
    nearPortal(p) { return this.portalKind(p) > 0; }
    enterZone(p, z) { p.z = z; const s = this.spawnSpot(p); p.x = s.x; p.y = s.y; p.invUntil = this.t + 2; p.input = { mx: 0, my: 0 }; p.charge = null; this.ev({ t: "resp", id: p.id, x: p.x, y: p.y, z }); this.sys(p, D.ZONES[z].name + ": monstruos de nivel " + D.ZONES[z].lv.replace("-", " a ") + ". ¡Cuidado!"); }
    leaveZone(p) {                                           // por la puerta por la que se entra; las zonas sin puerta vuelven a la base
      const m = this.maps[0], gate = (m.gates || []).find(q => q.z === p.z);
      const g = p.z === 2 ? { x: m.portal2.x - 22, y: m.portal2.y } : gate ? { x: gate.x, y: gate.y + (p.z === 3 ? 22 : -22) } : null;
      p.z = 0; const s = g || this.spawnSpot(p); p.x = s.x; p.y = s.y; p.invUntil = this.t + 2; p.input = { mx: 0, my: 0 }; p.charge = null; this.ev({ t: "resp", id: p.id, x: p.x, y: p.y, z: 0 }); }
    travel(p, z) {                                           // viaje directo desde el mapa del mundo (el lider lleva a sus bots)
      if (this.mode !== "coop" || p.dead || !(z === 0 || D.ZONES[z])) return;
      if (p.duel) { this.sys(p, "Primero terminá el duelo (o rendite)"); return; }
      const pt = this.partyOf(p), who = [p];
      if (pt && pt.leader === p.id) for (const id of pt.members) { const o = this.players.get(id); if (o && o !== p && o.isBot && !o.dead && !o.duel) who.push(o); }
      for (const o of who) {
        if (o.z === 1) this.leaveDungeon(o);
        o.charge = null; o.fx = [];
        if (z) this.enterZone(o, z);
        else { o.z = 0; const s = this.spawnSpot(o); o.x = s.x; o.y = s.y; o.invUntil = this.t + 2; o.input = { mx: 0, my: 0 }; this.ev({ t: "resp", id: o.id, x: o.x, y: o.y, z: 0 }); }
      }
    }
    use(p) {
      const prop = this.propNear(p); if (prop && !p.dead) { this.useProp(p, prop); return; }
      const kind = this.portalKind(p); if (p.dead || p.duel || this.mode !== "coop" || !kind) return;
      if (p.z >= 2) { const from = p.z; this.leaveZone(p); this.bringParty(p, from); return; }
      if (kind >= 2) { this.enterZone(p, kind); this.bringParty(p, 0); return; }
      if (p.z === 1) {
        const pt = this.partyOf(p); this.leaveDungeon(p);
        if (pt && pt.leader === p.id) for (const id of pt.members) { const o = this.players.get(id); if (o && o.isBot && o.z === 1) this.leaveDungeon(o); }
        return;
      }
      this.openDungeon(p, true, 0);
    }
    openDungeon(p, atPortal, d) {                               // desde el portal, o desde el menu (el grupo viaja de donde este)
      if (this.mode !== "coop" || p.dead || p.duel || p.z === 1) return;
      const def = D.DUNGEONS[d | 0]; if (!def) return;
      if (p.lvl < def.min) { this.sys(p, def.n + " pide nivel " + def.min); return; }
      const pt = this.partyOf(p);
      if (!pt) { this.sys(p, "Para la mazmorra necesitás un grupo de al menos 2 magos"); return; }
      if (pt.leader !== p.id) { this.sys(p, "Solo el líder del grupo abre la mazmorra"); return; }
      const mem = pt.members.map(i => this.players.get(i)).filter(Boolean);
      if (mem.length < 2) { this.sys(p, "Hacen falta al menos 2 magos"); return; }
      if (mem.some(m => m.dead || m.duel)) { this.sys(p, "Alguien del grupo está caído o en un duelo"); return; }
      if (atPortal && mem.some(m => m.z !== p.z || Math.hypot(m.x - p.x, m.y - p.y) > 130)) { this.sys(p, "Todo el grupo debe estar junto al portal"); return; }
      if (this.dun && !this.dun.fail && [...this.players.values()].some(o => o.z === 1)) { this.sys(p, "La mazmorra está ocupada"); return; }
      for (const m of mem) { m.charge = null; m.goto = null; }
      this.startDungeon(pt, mem, d | 0);
    }
    bringParty(p, from) {                                    // los bots del grupo cruzan la puerta con su lider
      const pt = this.partyOf(p); if (!pt || pt.leader !== p.id) return;
      for (const id of pt.members) {
        const o = this.players.get(id); if (!o || o === p || !o.isBot || o.dead || o.duel || (o.z || 0) !== from) continue;
        o.z = p.z; o.x = p.x + (this.rnd() - 0.5) * 24; o.y = p.y + (this.rnd() - 0.5) * 16; if (this.blocked(o.x, o.y, o.z)) { o.x = p.x; o.y = p.y; }
        o.charge = null; o.invUntil = this.t + 2; this.ev({ t: "resp", id: o.id, x: o.x, y: o.y, z: o.z });
      }
    }
    // ---------- muros de fuego, ventiscas y bosques ----------
    areaTargets(src, z) { return [...this.players.values(), ...this.mobs.values()].filter(o => (o.z || 0) === z && o.id !== src.id && this.canHit(o, src)); }
    stepAreas() {
      const t = this.t;
      for (let i = this.walls.length - 1; i >= 0; i--) {
        const w = this.walls[i], src = this.players.get(w.o); if (t > w.until || !src) { this.walls.splice(i, 1); continue; }
        if (t < w.nt) continue; w.nt += 0.5;
        const vx = w.x2 - w.x1, vy = w.y2 - w.y1, len2 = vx * vx + vy * vy || 1;
        for (const o of this.areaTargets(src, w.z)) {
          const u = clamp(((o.x - w.x1) * vx + (o.y - 8 - w.y1) * vy) / len2, 0, 1);
          if (Math.hypot(o.x - (w.x1 + vx * u), o.y - 8 - (w.y1 + vy * u)) < 14) { this.damage(o, w.dps * 0.5, w.o, { dot: true }); if (!o.dead) this.addFx(o, { burn: { dps: 3, dur: 1.5 } }, w.o); }
        }
      }
      for (let i = this.storms.length - 1; i >= 0; i--) {
        const s = this.storms[i], src = this.players.get(s.o); if (t > s.until || !src) { this.storms.splice(i, 1); continue; }
        if (t < s.nt) continue; s.nt += 0.5; s.n++;
        for (const o of this.areaTargets(src, s.z)) if (Math.hypot(o.x - s.x, o.y - 8 - s.y) <= s.r + 4) {
          this.damage(o, s.dmg, s.o, { dot: true }); if (o.dead) continue;
          if (s.fx) this.addFx(o, s.fx, s.o); if (s.n % 4 === 3) this.addFx(o, { root: { dur: s.freeze } }, s.o);          // cada tanto, atrapa
        }
      }
    }

    // ---------- cofres, altares, llave y emboscadas ----------
    propNear(p) { if (p.z !== 1 || !this.dun) return null; return this.dun.props.find(q => !q.used && Math.hypot(q.x - p.x, q.y - p.y) < 24) || null; }
    roomAt(x, y) { const m = this.maps[1], tx = x / TS, ty = y / TS; return m ? m.rooms.findIndex(r => tx >= r.x && tx < r.x + r.w && ty >= r.y && ty < r.y + r.h) : -1; }
    placeProp(rm, k, extra) {
      const m = this.maps[1];
      for (let i = 0; i < 200; i++) {
        const tx = rm.x + 2 + Math.floor(this.rnd() * (rm.w - 4)), ty = rm.y + 2 + Math.floor(this.rnd() * (rm.h - 4)), x = (tx + 0.5) * TS, y = (ty + 0.5) * TS;
        if (D.SOLID[m.t[ty * m.w + tx]] || this.dun.props.some(q => Math.hypot(q.x - x, q.y - y) < 40)) continue;
        this.dun.props.push(Object.assign({ id: "o" + this.idc++, k, x, y, used: false }, extra || {})); return;
      }
    }
    party1() { return [...this.players.values()].filter(o => o.z === 1); }
    useProp(p, q) {
      const du = this.dun, def = D.DUNGEONS[du.d], base = parseInt(def.lv, 10), mod = D.DUN_MODS[du.mod].k;
      q.used = true;
      if (q.k === "altar") {
        const all = this.party1().filter(o => !o.dead), kind = Math.floor(this.rnd() * 4);
        for (const o of all) {
          if (kind === 0) this.addFx(o, { might: { amp: 0.3, dur: 60 } }, o.id);
          else if (kind === 1) this.addFx(o, { haste: { m: 1.35, dur: 60 } }, o.id);
          else if (kind === 2) { o.hp = o.maxhp; o.mp = o.maxmp; }
          else { o.hp = Math.max(1, Math.round(o.hp * 0.7)); this.addFx(o, { might: { amp: 0.55, dur: 60 } }, o.id); }
          this.ev({ t: "glow", x: o.x, y: o.y - 8, s: "luz", z: 1 });
        }
        this.ev({ t: "msg", text: ["Altar del poder: +30% de poder por 1 minuto", "Altar del viento: corrés más rápido por 1 minuto", "Altar de la vida: vida y maná llenos", "Altar de sangre: perdés vida… pero +55% de poder"][kind] });
        this.ev({ t: "altar", x: q.x, y: q.y, z: 1, n: kind });
        return;
      }
      if (q.k === "chest" && this.rnd() < 0.18) {                               // era un mimico
        const m = this.addMob("mimico", q.x, q.y, 1), k = 1 + du.d * 2.2; m.maxhp = m.hp = Math.round(m.maxhp * k); m.dm = k; m.tgt = p.id;
        this.ev({ t: "msg", text: "¡Era un cofre mímico!", k: 1 }); return;
      }
      const rich = q.k !== "chest" || mod === "maldita", n = rich ? 2 : 1;
      let gold = Math.round((60 + base * 14 + this.rnd() * 60) * (rich ? 2 : 1) * (mod === "oro" ? 2 : 1));
      this.dropGold(q.x, q.y + 6, 1, gold, p.id);
      for (let i = 0; i < n; i++) this.dropItem(q.x + (i - (n - 1) / 2) * 16, q.y + 14, 1, D.rollItem(base + du.d * 2 + 2, this.rnd, q.k !== "chest" && i === 0 ? 1 : 0, 0.1 + du.d * 0.08));
      if (this.rnd() < (rich ? 0.5 : 0.12)) { p.bless++; this.ev({ t: "loot", to: p.id, rar: 2, text: "¡El cofre guardaba un Bless!" }); }
      this.ev({ t: "chest", x: q.x, y: q.y, z: 1 });
    }
    stepDungeon() {
      const du = this.dun; if (!du || du.done || du.fail) return;
      for (const p of this.party1()) {
        if (p.dead) continue; const i = this.roomAt(p.x, p.y); if (i < 0 || du.seen[i]) continue;
        du.seen[i] = 1; const rm = this.maps[1].rooms[i];
        if (rm.type === "boss") this.ev({ t: "msg", text: "☠ " + D.MOBS[D.DUNGEONS[du.d].boss].n + " te esperaba…", k: 1 });
        if (rm.type === "vault") this.ev({ t: "msg", text: "¡La cámara del tesoro!" });
        if (rm.type === "c" && i > 1 && this.rnd() < 0.3) {                      // emboscada
          const list = D.DUNGEONS[du.d].lists[Math.min(2, Math.floor((i - 1) / 2))];
          for (let k = 0; k < 3; k++) {
            const a = k * 2.1 + this.rnd(); let x = p.x + Math.cos(a) * 55, y = p.y + Math.sin(a) * 45; if (this.blocked(x, y, 1)) { x = p.x + Math.cos(a) * 20; y = p.y; }
            if (!this.blocked(x, y, 1)) { const m = this.addMob(list[k % list.length], x, y, 1); m.tgt = p.id; this.ev({ t: "raise", x, y, z: 1 }); }
          }
          this.ev({ t: "msg", text: "¡Emboscada!", k: 1 });
        }
      }
    }
    dungeonCleared(boss) {                                   // cayo el jefe: ahi mismo se abre el portal y aparece su cofre
      const du = this.dun; du.done = true;
      let x = boss.x, y = boss.y; if (this.blocked(x, y, 1)) { const r = this.maps[1].rooms.find(q => q.type === "boss"); x = (r.x + r.w / 2) * TS; y = (r.y + r.h / 2) * TS; }
      du.exit = { x, y };
      const spot = [[44, 0], [-44, 0], [0, 40], [0, -40]].map(([dx, dy]) => ({ x: x + dx, y: y + dy })).find(q => !this.blocked(q.x, q.y, 1)) || { x, y: y + 20 };
      du.props.push({ id: "o" + this.idc++, k: "royal", x: spot.x, y: spot.y, used: false });
      for (const m of [...this.mobs.values()]) if (m.z === 1 && !m.owner && m !== boss && Math.hypot(m.x - x, m.y - y) < 200) this.mobs.delete(m.id);
      this.ev({ t: "portal", x, y, z: 1 });
      this.ev({ t: "msg", text: "¡" + D.MOBS[boss.type].n + " cayó! Se abrió un portal de regreso.", k: 0 });
    }
    startDungeon(pt, mem, d) {
      this.dunN++; this.maps[1] = D.genDungeon((this.seed + this.dunN * 7) * 10 + d);
      for (const [id, m] of [...this.mobs]) if (m.z === 1) this.mobs.delete(id);
      this.drops = this.drops.filter(d => d.z !== 1); this.zones = this.zones.filter(z => z.z !== 1); this.proj = this.proj.filter(q => q.z !== 1);
      const mod = this.rnd() < 0.55 ? 1 + Math.floor(this.rnd() * (D.DUN_MODS.length - 1)) : 0, kind = D.DUN_MODS[mod].k;
      let boss = null; const normal = [];
      for (const s of D.dungeonSpawns(this.maps[1], this.rnd, kind === "enjambre" ? 1.7 : 1)) {
        const m = this.addMob(s.type, s.x, s.y, 1); if (D.MOBS[s.type].boss) { boss = m; continue; }
        if (kind === "maldita") m.maxhp = m.hp = Math.round(m.maxhp * 1.35);
        if (kind === "enjambre") m.maxhp = m.hp = Math.round(m.maxhp * 0.65);
        normal.push(m);
      }
      this.dun = { party: pt.id, d, mod, done: false, fail: 0, bossId: boss.id, props: [], seen: {}, open: false, exit: null };
      const rooms = this.maps[1].rooms, vaultI = rooms.findIndex(r => r.type === "vault");
      rooms.forEach(r => {
        if (r.type === "side") { this.placeProp(r, "chest"); if (this.rnd() < 0.6) this.placeProp(r, "altar"); }
        else if (r.type === "vault") { this.placeProp(r, "gold"); this.placeProp(r, "gold"); }
        else if (r.type === "c") { if (this.rnd() < 0.4) this.placeProp(r, "chest"); if (this.rnd() < 0.15) this.placeProp(r, "altar"); }
      });
      const carriers = normal.filter(m => { const i = this.roomAt(m.x, m.y); return i > 0 && i !== vaultI && rooms[i].type === "c"; });
      if (carriers.length) { const k = carriers[Math.floor(this.rnd() * carriers.length)]; k.key = true; k.maxhp = k.hp = Math.round(k.maxhp * 1.6); }
      for (const p of mem) { p.z = 1; const s = this.spawnSpot(p); p.x = s.x; p.y = s.y; p.invUntil = this.t + 2; p.fx = []; p.input = { mx: 0, my: 0 }; this.ev({ t: "resp", id: p.id, x: p.x, y: p.y, z: 1 }); }
      this.ev({ t: "msg", text: "¡El grupo de " + this.players.get(pt.leader).name + " entra a " + D.DUNGEONS[d].n + "!" });
      if (mod) this.ev({ t: "msg", text: "✦ " + D.DUN_MODS[mod].n + ": " + D.DUN_MODS[mod].desc, k: 1 });
    }
    leaveDungeon(p) {
      p.ghost = false; p.body = null;
      p.z = 0; const s = this.spawnSpot(p); p.x = s.x; p.y = s.y; p.invUntil = this.t + 2; p.input = { mx: 0, my: 0 };
      if (p.dead) { p.dead = false; p.hp = p.maxhp; p.mp = p.maxmp; }
      this.ev({ t: "resp", id: p.id, x: p.x, y: p.y, z: 0 });
      if (![...this.players.values()].some(o => o.z === 1)) { for (const [id, m] of [...this.mobs]) if (m.z === 1) this.mobs.delete(id); this.dun = null; this.maps[1] = null; this.drops = this.drops.filter(d => d.z !== 1); }
    }

    // ---------- hechizos ----------
    spellsOf(p) { return D.spellsFor(p.school, p.lvl, p.sub); }
    deadAllies(p, cx, cy, r, n) {
      const out = [], at = o => o.body || o; for (const o of this.players.values()) if (o !== p && o.dead && (o.z || 0) === (p.z || 0) && this.friendly(p, o) && Math.hypot(at(o).x - cx, at(o).y - cy) <= r) out.push(o);
      return out.sort((a, b) => Math.hypot(at(a).x - cx, at(a).y - cy) - Math.hypot(at(b).x - cx, at(b).y - cy)).slice(0, n);
    }
    corpsesNear(p, cx, cy, r, n) {
      return this.corpses.filter(c => c.z === (p.z || 0) && this.t < c.until && Math.hypot(c.x - cx, c.y - cy) <= r).sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy)).slice(0, n);
    }
    minionsOf(p) { return [...this.mobs.values()].filter(m => m.owner === p.id); }
    dismiss(p, temp) {                                       // saca los esbirros permanentes (o los temporales)
      for (const o of this.minionsOf(p)) if (!!o.temp === !!temp) { this.mobs.delete(o.id); this.ev({ t: "die", x: o.x, y: o.y, m: 1, z: o.z }); }
    }
    chooseSub(p, sub) {                                      // elegir subclase; cambiarla despues cuesta oro en el mercader
      if (this.mode !== "coop" || p.dead || p.duel || p.lvl < D.SUB_LVL || !D.subOf(p.school, sub) || p.sub === sub) return;
      if (p.sub) {
        if (!this.nearVendor(p)) { this.sys(p, "Para cambiar de subclase hablá con el mercader de la base"); return; }
        if (p.gold < D.RESPEC_PRICE) { this.sys(p, "Cambiar de subclase cuesta " + D.RESPEC_PRICE + " de oro"); return; }
        p.gold -= D.RESPEC_PRICE;
      }
      p.sub = sub; p.cd = [0, 0, 0, 0]; p.charge = null; p.flurry = null; p.form = 0; p.fx = p.fx.filter(f => f.k !== "phoenix" && f.k !== "frostarmor"); this.dismiss(p, false); this.dismiss(p, true);
      this.ev({ t: "subclass", id: p.id, x: p.x, y: p.y - 8, z: p.z, s: p.school });
      this.ev({ t: "msg", text: p.name + " ahora es " + D.SUBS[p.school][sub].n });
    }
    cast(p, slot, tx, ty, fin) {                             // fin = true cuando termina la carga de un poder y se libera el efecto
      if (!p || p.dead || this.fxv(p, "stun") || (this.match && this.match.over)) return;
      if (p.duel && this.duelOf(p).state !== "fight") return;
      const sp = D.spellFor(p.school, slot, p.lvl, p.sub), t = this.t; if (!sp || (!fin && (p.cd[slot] > t || p.charge))) return;
      const inBase = !p.duel && this.inBase(p.x, p.y, p.z), pacific = ["self", "heal", "revive", "form", "ward", "summon", "rebirth"].includes(sp.kind);
      if (p.form && slot === 0) { this.claw(p, tx, ty); return; }
      if (p.form && !pacific && !sp.inForm) { this.sys(p, "No podés lanzar hechizos en forma animal (usá el zarpazo)"); return; }
      if (sp.kind === "form" && p.form && !fin) { p.form = 0; p.cd[slot] = t + 2; this.ev({ t: "shape", id: p.id, x: p.x, y: p.y - 8, z: p.z }); return; }
      if (!fin && p.mp < sp.mana) { this.sys(p, "No tenés maná suficiente"); return; }
      if (!pacific && inBase) { this.sys(p, "No se puede atacar dentro de la base"); return; }
      let dx = tx - p.x, dy = ty - (p.y - 8), d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
      const reach = Math.min(d, sp.range || 0), cx = p.x + dx * reach, cy = p.y + dy * reach;       // punto apuntado (limitado al alcance)
      let victims = null, bodies = null;
      if (sp.kind === "revive") { victims = this.deadAllies(p, cx, cy, sp.radius + 10, sp.count); if (!victims.length) { this.sys(p, "No hay aliados caídos cerca del punto"); return; } }
      if (sp.kind === "revenant") { bodies = this.corpsesNear(p, cx, cy, 60, 9).filter(c => c.k && D.MOBS[c.k] && !D.MOBS[c.k].boss).slice(0, 1); if (!bodies.length) { this.sys(p, "No hay un monstruo caído cerca del punto"); return; } }
      let first = null; if (sp.kind === "chain") { first = this.nearestFoe(p, cx, cy, 60) || this.nearestFoe(p, p.x, p.y - 8, sp.range); if (!first) { this.sys(p, "No hay un enemigo al alcance"); return; } }
      if (sp.kind === "raise") { bodies = this.corpsesNear(p, cx, cy, 60, sp.count); if (!bodies.length) { this.sys(p, "No hay cadáveres cerca del punto"); return; } }
      if (sp.charge && !fin) {                                // poder con tiempo de carga: el mago queda quieto y concentrándose
        p.mp -= sp.mana; p.cd[slot] = t + sp.cd * p.cdm + sp.charge; p.dir = facing(dx, dy); p.d8 = D.dir8(dx, dy); p.invUntil = Math.min(p.invUntil, t);
        p.charge = { slot, tx, ty, until: t + sp.charge, dur: sp.charge }; p.input = { mx: 0, my: 0 };
        this.ev({ t: "charge", n: sp.n, id: p.id, s: p.school, sl: slot, x: p.x, y: p.y - 8, tx: cx, ty: cy, dur: sp.charge, r: sp.r || sp.radius || 30, aim: sp.kind === "aoe_t" ? 1 : 0, z: p.z }); return;
      }
      if (!fin) { p.mp -= sp.mana; p.cd[slot] = t + sp.cd * p.cdm; } p.dir = facing(dx, dy); p.d8 = D.dir8(dx, dy); p.castT = t; p.invUntil = Math.min(p.invUntil, t);
      this.ev({ t: "cast", n: sp.n, fin: fin ? 1 : 0, id: p.id, s: p.school, sl: slot, x: p.x, y: p.y - 8, tx, ty, z: p.z });
      const mkProj = (ang) => { const c = Math.cos(ang), s2 = Math.sin(ang); this.proj.push({ id: this.idc++, o: p.id, z: p.z, x: p.x, y: p.y - 8, vx: (dx * c - dy * s2) * sp.speed, vy: (dx * s2 + dy * c) * sp.speed, r: sp.r, dmg: sp.dmg, fx: sp.fx, steal: sp.steal, splash: sp.splash, s: p.school, sl: slot, life: sp.range / sp.speed, born: t, jump: sp.jump }); };
      if (sp.kind === "proj") { const n = sp.shots || 1; for (let i = 0; i < n; i++) mkProj(n === 1 ? 0 : (i - (n - 1) / 2) * 0.2); }
      else if (sp.kind === "aoe_t") {
        const n = sp.meteors || 1;
        for (let i = 0; i < n; i++) { const a2 = this.rnd() * 6.283, rr = n > 1 ? (i === 0 ? 0 : (0.4 + this.rnd() * 0.6) * (sp.spread || 0)) : 0;
          this.zones.push({ o: p.id, z: p.z, x: cx + Math.cos(a2) * rr, y: cy - 8 + Math.sin(a2) * rr, r: sp.r, dmg: sp.dmg, fx: sp.fx, at: t + sp.delay + i * 0.22, t0: t, s: p.school, sl: slot }); }
      }
      else if (sp.kind === "aoe_s") this.zones.push({ push: sp.push, o: p.id, z: p.z, x: p.x, y: p.y - 8, r: sp.r, dmg: sp.dmg, fx: sp.fx, heal: sp.heal, at: t + (sp.delay || 0.1), t0: t, s: p.school, sl: slot });
      else if (sp.kind === "self") {
        const targets = [p].concat(this.allies(p, 56));                         // escudos y curas sobre uno mismo tambien alcanzan a los aliados cercanos
        for (const o of targets) {
          const k = o === p ? 1 : 0.6;
          if (sp.shield) { o.shield = Math.max(o.shield, sp.shield.amt * p.pow * k); o.shieldUntil = t + sp.shield.dur; this.ev({ t: "shield", id: o.id, x: o.x, y: o.y - 8, s: p.school, z: o.z }); }
          if (sp.hot) this.addFx(o, { hot: { hps: sp.hot.hps * k, dur: sp.hot.dur } }, p.id);
        }
        if (sp.thorns) this.addFx(p, { frostarmor: { dur: sp.shield.dur, dmg: sp.thorns.dmg } }, p.id);
        if (sp.aura) this.addFx(p, { aura: { dps: sp.aura.dps, r: sp.aura.r, dur: sp.shield.dur } }, p.id);
      }
      else if (sp.kind === "heal") {
        if (sp.rain) this.rains.push({ o: p.id, z: p.z, x: cx, y: cy, r: sp.rain.r, until: t + sp.rain.dur, hps: sp.rain.hps, nt: t + 0.5, t0: t, s: p.school });
        else { const c = [p].concat(this.allies(p, sp.range)).sort((a, b) => a.hp / a.maxhp - b.hp / b.maxhp).slice(0, sp.targets); for (const o of c) { this.heal(o, sp.amt * p.pow); this.ev({ t: "glow", x: o.x, y: o.y - 8, s: p.school, z: o.z }); } }
      }
      else if (sp.kind === "revive") {
        for (const o of victims) { this.unghost(o); o.dead = false; o.stay = false; o.hp = Math.max(1, Math.round(o.maxhp * sp.hp)); o.mp = Math.round(o.maxmp * 0.5); o.invUntil = t + 2; o.fx = []; this.ev({ t: "revive", x: o.x, y: o.y - 8, id: o.id, z: o.z }); this.ev({ t: "msg", text: p.name + " revivió a " + o.name }); }
      }
      else if (sp.kind === "raise") {
        this.dismiss(p, false);                                                  // siempre uno solo
        const c = bodies[0]; this.corpses.splice(this.corpses.indexOf(c), 1); this.addMinion(p, c, sp, "s" + sp.tier);
      }
      else if (sp.kind === "revenant") { this.dismiss(p, true); const c = bodies[0]; this.corpses.splice(this.corpses.indexOf(c), 1); this.addRevenant(p, c, sp); }
      else if (sp.kind === "summon") { this.dismiss(p, false); let x = p.x + dx * 22, y = p.y + 6; if (this.blocked(x, y, p.z)) { x = p.x; y = p.y; } this.addMinion(p, { x, y, z: p.z }, sp, (sp.prefix || "d") + sp.tier); }
      else if (sp.kind === "gate") { let x = cx, y = cy; if (this.blocked(x, y, p.z)) { x = p.x; y = p.y; } const m = this.addMinion(p, { x, y, z: p.z }, sp, "dl"); m.temp = t + sp.dur; this.ev({ t: "gate", x, y, z: p.z }); }
      else if (sp.kind === "ward") {
        const c = [p].concat(this.allies(p, sp.range)).sort((a, b) => a.hp / a.maxhp - b.hp / b.maxhp).slice(0, sp.targets);
        for (const o of c) { o.shield = Math.max(o.shield, sp.amt * p.pow); o.shieldUntil = t + sp.dur; this.ev({ t: "shield", id: o.id, x: o.x, y: o.y - 8, s: p.school, z: o.z }); this.ev({ t: "glow", x: o.x, y: o.y - 8, s: p.school, z: o.z }); }
      }
      else if (sp.kind === "dash") {
        const x0 = p.x, y0 = p.y, n = Math.max(1, Math.round(Math.max(30, reach) / 6)), hit = new Set(), ux = dx, uy = dy;
        for (let i = 0; i < n; i++) {
          if (this.blocked(p.x + ux * 6, p.y + uy * 6, p.z) || (this.duels.length && this.ringBlocks(p, p.x + ux * 6, p.y + uy * 6))) break;
          p.x += ux * 6; p.y += uy * 6;
          for (const o of [...this.players.values(), ...this.mobs.values()]) if (o !== p && !hit.has(o) && this.canHit(o, p) && Math.hypot(o.x - p.x, o.y - p.y) < 20) { hit.add(o); this.damage(o, sp.dmg, p.id, {}); if (!o.dead) this.addFx(o, sp.fx, p.id); }
        }
        if (sp.trail) this.walls.push({ o: p.id, z: p.z, x1: x0, y1: y0 - 8, x2: p.x, y2: p.y - 8, until: t + sp.trail.dur, dps: sp.trail.dps, nt: t + 0.2 });
        this.ev({ t: "dash", id: p.id, x: p.x, y: p.y - 8, x0, y0: y0 - 8, z: p.z, s: p.school });
      }
      else if (sp.kind === "wall") { const h = sp.len / 2; this.walls.push({ o: p.id, z: p.z, x1: cx - dy * h, y1: cy - 8 + dx * h, x2: cx + dy * h, y2: cy - 8 - dx * h, until: t + sp.dur, dps: sp.dps, nt: t + 0.15 }); }
      else if (sp.kind === "chain") this.chain(p, first, p.x, p.y - 8, sp.dmg, sp.jumps, {});
      else if (sp.kind === "rebirth") { this.addFx(p, { phoenix: { dur: sp.dur, hp: sp.hp, dmg: sp.dmg } }, p.id); this.ev({ t: "glow", x: p.x, y: p.y - 8, s: p.school, z: p.z }); }
      else if (sp.kind === "storm") this.storms.push({ o: p.id, z: p.z, x: cx, y: cy - 8, r: sp.r, dmg: sp.dmg, fx: sp.fx, freeze: sp.freeze, until: t + sp.dur, nt: t + 0.2, n: 0, s: p.school });
      else if (sp.kind === "grove") {
        this.rains.push({ o: p.id, z: p.z, x: cx, y: cy, r: sp.r, until: t + sp.dur, hps: sp.hps, nt: t + 0.5, t0: t, s: p.school });
        this.storms.push({ o: p.id, z: p.z, x: cx, y: cy - 8, r: sp.r, dmg: sp.dmg, fx: null, freeze: sp.freeze, until: t + sp.dur, nt: t + 0.2, n: 0, s: p.school });
      }
      else if (sp.kind === "cleave") {
        for (const o of [...this.players.values(), ...this.mobs.values()]) {
          const ox = o.x - p.x, oy = o.y - p.y, dist = Math.hypot(ox, oy) || 1;
          if (o !== p && this.canHit(o, p) && dist <= sp.r + 6 && (ox * dx + oy * dy) / dist > 0.1) { this.damage(o, sp.dmg, p.id, {}); if (!o.dead) this.addFx(o, sp.fx, p.id); }
        }
        this.ev({ t: "cleave", id: p.id, x: p.x, y: p.y - 8, a: Math.atan2(dy, dx), r: sp.r, z: p.z });
      }
      else if (sp.kind === "flurry") p.flurry = { n: sp.hits, next: t, dx, dy, dmg: sp.dmg, r: sp.r, steal: sp.steal };
      else if (sp.kind === "form") { p.form = sp.form; p.formUntil = t + 30; this.ev({ t: "shape", id: p.id, x: p.x, y: p.y - 8, z: p.z }); }
    }
    claw(p, tx, ty) {
      const t = this.t, f = D.FORMS[p.form]; if (p.cd[0] > t) return;
      if (this.inBase(p.x, p.y, p.z)) { this.sys(p, "No se puede atacar dentro de la base"); return; }
      let dx = tx - p.x, dy = ty - (p.y - 8), d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
      p.cd[0] = t + 0.5; p.dir = facing(dx, dy); p.d8 = D.dir8(dx, dy); p.castT = t; p.invUntil = Math.min(p.invUntil, t);
      const cx = p.x + dx * f.claw.r * 0.7, cy = p.y - 8 + dy * f.claw.r * 0.7;
      this.ev({ t: "claw", id: p.id, x: cx, y: cy, z: p.z, dx, dy, f: p.form });
      for (const o of [...this.players.values(), ...this.mobs.values()]) if (o !== p && this.canHit(o, p) && Math.hypot(o.x - cx, o.y - 8 - cy) <= f.claw.r + 6) this.damage(o, f.claw.dmg, p.id, {});
    }
    punch(p) {                                              // un golpe de la rafaga del monje
      const f = p.flurry, cx = p.x + f.dx * f.r * 0.6, cy = p.y - 8 + f.dy * f.r * 0.6;
      let hurt = 0;
      for (const o of [...this.players.values(), ...this.mobs.values()]) if (o !== p && this.canHit(o, p) && Math.hypot(o.x - cx, o.y - 8 - cy) <= f.r * 0.75) hurt += this.damage(o, f.dmg, p.id, {});
      if (hurt > 0) this.heal(p, hurt * f.steal);
      this.ev({ t: "punch", id: p.id, x: cx + (this.rnd() - 0.5) * 16, y: cy + (this.rnd() - 0.5) * 14, z: p.z });
      p.castT = this.t; if (--f.n <= 0) p.flurry = null; else f.next += 0.11;
    }
    addRevenant(owner, c, sp) {                              // el monstruo caido vuelve, de tu lado
      const d = D.MOBS[c.k], m = this.addMob(c.k, c.x, c.y, c.z); m.owner = owner.id; m.born = this.idc++; m.rv = 1; m.temp = this.t + sp.dur;
      m.maxhp = m.hp = Math.round(d.hp * sp.hp); m.dmgv = Math.round((d.dmg || 10) * sp.power); m.spd = Math.max(52, d.spd); m.sx = c.x; m.sy = c.y;
      this.ev({ t: "raise", x: c.x, y: c.y, z: c.z }); return m;
    }
    addMinion(owner, c, sp, mk) {
      const m = this.addMob("esbirro", c.x, c.y, c.z); m.owner = owner.id; m.born = this.idc++; m.mk = mk; m.splash = sp.splash || 0; m.spd = sp.spd || 58;
      m.tier = sp.tier || 5; m.taunt = sp.taunt || 0; m.ranged = sp.ranged || 0; m.steal = sp.steal || 0; m.def = sp.def || 0; m.maxhp = m.hp = Math.round((40 + owner.lvl * 10) * sp.hp); m.dmgv = Math.round((8 + owner.lvl * 1.2) * sp.power); m.sx = c.x; m.sy = c.y;
      this.ev({ t: "raise", x: c.x, y: c.y, z: c.z }); return m;
    }
    splash(src, x, y, r, dmg, fx, skip) {
      for (const o of [...this.players.values(), ...this.mobs.values()]) if (o !== skip && o !== src && this.canHit(o, src) && Math.hypot(o.x - x, o.y - 8 - y) <= r) { this.damage(o, dmg, src.id, {}); if (fx && !o.dead) this.addFx(o, fx, src.id); }
    }

    // ---------- rayos que saltan, empujones y combos ----------
    nearestFoe(src, x, y, r, skip) {
      let best = null, bd = r;
      for (const o of [...this.players.values(), ...this.mobs.values()]) if (o !== src && !(skip && skip.has(o)) && this.canHit(o, src)) { const d = Math.hypot(o.x - x, o.y - 8 - y); if (d <= bd) { bd = d; best = o; } }
      return best;
    }
    chain(src, first, x0, y0, dmg, jumps, opt, seen) {      // golpea a "first" y salta al enemigo mas cercano, cada vez un poco mas debil
      const done = seen || new Set(), pts = [[x0, y0]], z = src.z; let o = first, a = dmg;
      for (let i = 0; o && i <= jumps; i++) {
        done.add(o); const x = o.x, y = o.y - 8; pts.push([x, y]); this.damage(o, a, src.id, Object.assign({}, opt)); a *= 0.82;
        o = this.nearestFoe(src, x, y, 75, done);
      }
      this.ev({ t: "chain", pts, x: x0, y: y0, z });
    }
    push(from, o, dist) {                                    // lo aleja de "from" sin atravesar paredes
      if (o.dead || (o.type && D.MOBS[o.type].boss)) return;
      const dx = o.x - from.x, dy = o.y - from.y, d = Math.hypot(dx, dy) || 1;
      for (let i = 0; i < 8; i++) this.move(o, dx / d * dist / 8, dy / d * dist / 8, !o.school);
    }
    comboMark(src, tg) {                                     // tiene tg una marca de un ALIADO que mi escuela pueda rematar?
      if (!src || !src.school || this.t < (tg.comboAt || 0)) return null;
      for (const k in D.COMBOS) {
        const c = D.COMBOS[k]; if (c.hit !== src.school) continue;
        for (const f of tg.fx) {
          if (f.until <= this.t || f.s !== c.mark) continue;
          if (!(k === "choque" ? f.k === "root" || f.k === "slow" : k === "eclipse" ? f.k === "curse" : f.k === "root")) continue;
          const helper = this.players.get(f.src);
          if (helper && helper !== src && this.friendly(src, helper) && (this.mode !== "coop" || (src.party && src.party === helper.party))) return { k, helper };
        }
      }
      return null;
    }
    combo(src, tg, m) {
      const c = D.COMBOS[m.k], x = tg.x, y = tg.y - 8, base = 18 + src.lvl * 2.5, opt = { combo: true };
      tg.comboAt = this.t + 5; tg.fx = tg.fx.filter(f => !(f.s === c.mark && (f.k === "root" || f.k === "slow" || f.k === "curse")));
      const r = m.k === "choque" ? 46 : m.k === "eclipse" ? 54 : 24;
      this.ev({ t: "combo", k: m.k, x, y, r, a: src.id, b: m.helper.id, z: tg.z });
      if (m.k === "sobrecarga") {
        const seen = new Set([tg]); if (!tg.dead) this.damage(tg, base, src.id, opt);
        const next = this.nearestFoe(src, x, y, 85, seen);
        if (next) { this.chain(src, next, x, y, base * 0.9, 2, opt, seen); for (const o of seen) if (o !== tg && !o.dead) this.addFx(o, { stun: { dur: 0.5 } }, src.id); }
        return;
      }
      for (const o of [...this.players.values(), ...this.mobs.values()]) if (o !== src && this.canHit(o, src) && Math.hypot(o.x - x, o.y - 8 - y) <= r) this.damage(o, base * (m.k === "choque" ? 1.3 : 1), src.id, opt);
      if (m.k === "eclipse") for (const o of [src].concat(this.allies(src, 150))) if (!o.dead) this.heal(o, 12 + src.lvl * 2);
    }

    // ---------- efectos, dano y muertes ----------
    addFx(e, fx, src) {
      const caster = this.players.get(src), mob = !caster && this.mobs.get(src), msp = mob && D.specialOf(mob.type), school = caster ? caster.school : msp ? msp.s : null;
      for (const k in fx) {
        const v = fx[k], cur = e.fx.find(f => f.k === k), nf = { k, until: this.t + v.dur, src, nt: this.t + 1, s: school };
        if (k === "aura") { nf.adps = v.dps; nf.r = v.r; } else if (v.dps) nf.dps = v.dps;
        if (k === "phoenix") { nf.rhp = v.hp; nf.rdmg = v.dmg; } if (k === "frostarmor") nf.adps = v.dmg; if (v.m) nf.m = v.m; if (v.amp) nf.amp = v.amp; if (v.hps) nf.hps = v.hps;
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
        if (f.adps && f.k === "aura" && t >= f.nt) { f.nt += 1; this.splash(e, e.x, e.y - 8, f.r, f.adps, null, null); this.ev({ t: "aura", x: e.x, y: e.y - 8, r: f.r, z: e.z }); }
        if (e.dead) return;
      }
      if (e.shield > 0 && t > e.shieldUntil) e.shield = 0;
    }
    heal(e, a) { if (e.dead) return; const before = e.hp; e.hp = Math.min(e.maxhp, e.hp + a); const got = Math.round(e.hp - before); if (got > 0) this.ev({ t: "heal", x: e.x, y: e.y - 10, a: got, id: e.id, z: e.z }); }
    damage(tg, raw, srcId, opt) {
      opt = opts0(opt); if (tg.dead || this.t < (tg.invUntil || 0)) return 0;
      const src = this.players.get(srcId) || this.mobs.get(srcId), isP = src && src.school;
      if (tg.duel) { const du = this.duelOf(tg); if (!du || du.state !== "fight" || !src || this.own(src).duel !== tg.duel) return 0; }
      let a = raw * (isP ? src.pow * (1 + this.fxv(src, "might", "amp", 0)) * (src.z === 1 && this.dun && D.DUN_MODS[this.dun.mod].k === "bendita" ? 1.2 : 1) : src && src.dm ? src.dm : 1); if (tg.def) a *= 1 - tg.def; a *= 1 + this.fxv(tg, "curse", "amp", 0); if (tg.form) a *= 1 - D.FORMS[tg.form].red;
      if (isP && tg.type) { const md = D.MOBS[tg.type]; a *= (md.weak && md.weak[src.school]) || (md.resist && md.resist[src.school]) || 1; }
      a = Math.max(1, a);
      if (tg.shield > 0) { const ab = Math.min(tg.shield, a); tg.shield -= ab; a -= ab; if (tg.shield <= 0.01) tg.shield = 0; }
      const mark = !opt.dot && !opt.combo ? this.comboMark(src, tg) : null;
      a = Math.round(a); tg.hp -= a; tg.lastHurt = this.t;
      this.ev({ t: "hit", x: tg.x, y: tg.y - 10, a, id: tg.id, dot: opt.dot ? 1 : 0, z: tg.z });
      if (isP && opt.steal && a > 0) this.heal(src, a * opt.steal);
      const guard = tg.school && !opt.dot && src && src !== tg && this.fxv(tg, "frostarmor", "adps", 0);                 // la coraza enfria al que pega de cerca
      if (guard && !src.dead && Math.hypot(src.x - tg.x, src.y - tg.y) < 36 && this.canHit(src, tg)) { this.addFx(src, { slow: { m: 0.5, dur: 2 }, root: { dur: 0.4 } }, tg.id); this.damage(src, guard, tg.id, { dot: true }); }
      const ph = tg.hp <= 0 && tg.school && tg.fx.find(f => f.k === "phoenix" && f.until > this.t);
      if (ph) {                                                               // el fenix no cae: renace
        tg.hp = Math.round(tg.maxhp * ph.rhp); tg.fx = []; tg.invUntil = this.t + 2; this.splash(tg, tg.x, tg.y - 8, 56, ph.rdmg, { burn: { dps: 5, dur: 2 } }, null);
        this.ev({ t: "rebirth", id: tg.id, x: tg.x, y: tg.y - 8, z: tg.z }); return a;
      }
      if (tg.hp <= 0) { if (tg.duel) { tg.hp = 1; this.finishDuel(this.duelOf(tg), this.own(src).id); } else this.kill(tg, srcId); }
      if (mark) this.combo(src, tg, mark);
      return a;
    }
    addXp(p, amt) {
      if (this.mode !== "coop") return; p.xp += amt;
      while (p.lvl < D.MAXLVL && p.xp >= D.xpNeed(p.lvl)) {
        p.xp -= D.xpNeed(p.lvl); const old = p.lvl; p.lvl++; this.recalc(p); p.hp = p.maxhp; p.mp = p.maxmp; const ups = [];
        if (p.lvl === 25) ups.push({ n: "Maestría", r: 4, d: "tus poderes se recargan 15% más rápido" });
        if (p.lvl === 30) ups.push({ n: "Leyenda", r: 4, d: "+20% de poder y un halo dorado" });
        for (let i = 0; i < 4; i++) { const sp = D.spellFor(p.school, i, p.lvl, p.sub); if (sp.rank > D.spellFor(p.school, i, old, p.sub).rank) ups.push({ n: sp.n, r: sp.rank, d: sp.desc }); }
        if (p.lvl === D.SUB_LVL && D.SUBS[p.school]) ups.push({ n: "Subclase", r: 1, d: "ya podés elegir tu camino" });
        this.ev({ t: "lvl", id: p.id, x: p.x, y: p.y - 10, l: p.lvl, n: p.name, z: p.z, ups });
      }
      if (p.lvl >= D.MAXLVL) p.xp = 0;
    }
    loseXp(p) {                                             // morir cuesta experiencia del nivel actual; nunca se baja de nivel
      if (p.lvl >= D.MAXLVL) return; const loss = Math.min(p.xp, Math.round(D.xpNeed(p.lvl) * D.DEATH_XP)); if (loss <= 0) return;
      p.xp -= loss; if (!p.isBot) this.ev({ t: "loot", to: p.id, text: "Caíste: -" + loss + " XP" });
    }
    dropGold(x, y, z, gold, owner) {                        // las monedas quedan en el suelo para quien mato al monstruo
      const a = this.rnd() * 6.283; let gx = x + Math.cos(a) * 7, gy = y + Math.sin(a) * 5; if (this.blocked(gx, gy, z)) { gx = x; gy = y; }
      this.drops.push({ id: "i" + this.idc++, x: gx, y: gy, z, gold, owner, until: this.t + 120, born: this.t });
    }
    takeDrop(p, d, asked) {
      const i = this.drops.indexOf(d); if (i < 0) return false;
      if (d.gold) { this.drops.splice(i, 1); p.gold += d.gold; this.ev({ t: "coin", to: p.id, x: d.x, y: d.y, a: d.gold, z: d.z }); return true; }
      if (p.inv.length >= MAXINV) { if (!p.isBot && (p.fullD !== d.id || this.t - (p.fullT || -99) > (asked ? 0.8 : 10))) { p.fullT = this.t; p.fullD = d.id; this.ev({ t: "full", to: p.id, x: d.x, y: d.y, z: d.z }); } return false; }
      this.drops.splice(i, 1); p.inv.push(d.item); this.ev({ t: "loot", to: p.id, text: "Recogiste: " + d.item.name, rar: d.item.rar }); return true;
    }
    pick(p, id) {                                            // clic sobre algo del suelo: lo junta si esta cerca, o camina hasta ahi
      const d = this.drops.find(o => o.id === id && o.z === (p.z || 0)); if (!d || p.dead || p.duel || (d.owner && d.owner !== p.id)) return;
      if (Math.hypot(d.x - p.x, d.y - p.y) < 90) this.takeDrop(p, d, true); else p.goto = { id, until: this.t + 6 };
    }
    walkTo(p) {                                              // paso automatico hacia lo clickeado; moverse a mano lo cancela
      if (!p.goto) return null;
      if (p.input.mx || p.input.my || this.t > p.goto.until) { p.goto = null; return null; }
      const d = this.drops.find(o => o.id === p.goto.id && o.z === (p.z || 0));
      const to = d || p.goto.at; if (!to) { p.goto = null; return null; }
      const dist = Math.hypot(to.x - p.x, to.y - p.y);
      if (dist < (d ? 12 : 30)) { if (d) this.takeDrop(p, d, true); p.goto = null; return null; }
      return this.steer(p, to.x, to.y);
    }
    dropItem(x, y, z, item) { item.id = "i" + this.idc++; this.drops.push({ id: item.id, x, y, z, item, until: this.t + 90 }); }
    kill(tg, srcId) {
      tg.dead = true; tg.hp = 0; tg.fx = []; tg.shield = 0; tg.form = 0; tg.charge = null;
      if (tg.owner) { this.mobs.delete(tg.id); this.ev({ t: "die", x: tg.x, y: tg.y, m: 1, z: tg.z }); return; }
      const killer = this.players.get(srcId) || this.players.get((this.mobs.get(srcId) || {}).owner);
      if (tg.type) {
        const gilded = !!tg.elite; if (gilded) { tg.elite = false; tg.maxhp = D.MOBS[tg.type].hp; }
        const d = D.MOBS[tg.type]; tg.respawnAt = this.t + 18 + this.rnd() * 8;
        if (tg.key && this.dun) { tg.key = false; this.dun.open = true; const m1 = this.maps[1]; for (const i of m1.door) m1.t[i] = 8; this.ev({ t: "msg", text: "🔑 ¡Cayó el portador de la llave! La cámara del tesoro se abrió." }); this.ev({ t: "key", x: tg.x, y: tg.y, z: 1 }); } if (!d.boss) this.corpses.push({ x: tg.x, y: tg.y, z: tg.z, k: tg.type, until: this.t + 45 }); this.ev({ t: "die", x: tg.x, y: tg.y, m: 1, z: tg.z, k: tg.type, d: tg.dir, ks: killer ? killer.school : null, el: gilded ? 1 : 0 });
        if (killer) {
          const pt = this.partyOf(killer), share = pt ? pt.members.map(i => this.players.get(i)).filter(o => o && o !== killer && !o.dead && o.z === killer.z && Math.hypot(o.x - killer.x, o.y - killer.y) < 160) : [];
          const g = tg.temp ? 0 : (d.gold[0] + Math.floor(this.rnd() * (d.gold[1] - d.gold[0] + 1))) * D.GOLD_MULT * (gilded ? 6 : 1) * (tg.z === 1 && this.dun && D.DUN_MODS[this.dun.mod].k === "oro" ? 2 : 1);
          if (g && this.mode === "coop" && !killer.isBot) this.dropGold(tg.x, tg.y, tg.z, g, killer.id); else killer.gold += g;
          const xp = d.xp * (gilded ? 3 : 1);
          this.addXp(killer, tg.temp ? 0 : xp);
          if (!tg.temp) this.ev({ t: "loot", to: killer.id, text: "+" + xp + " XP" });
          for (const o of share) { this.addXp(o, Math.round(d.xp * 0.6)); o.gold += Math.round(g * 0.6); this.ev({ t: "loot", to: o.id, text: "Grupo: +" + Math.round(d.xp * 0.6) + " XP" }); }
        }
        if (d.boss) {
          this.dungeonCleared(tg);
          for (let i = 0; i < 4; i++) this.dropItem(tg.x + (i - 1.5) * 12, tg.y + 18, 1, D.rollItem(d.lvl + 2, this.rnd, i === 0 ? 2 : 1));
        } else if (gilded) {                      // el dorado siempre suelta dos objetos buenos; el primero, muchas veces epico
          this.dropItem(tg.x - 9, tg.y + 4, tg.z, D.rollItem(d.lvl + 2, this.rnd, this.rnd() < 0.4 ? 2 : 1));
          this.dropItem(tg.x + 9, tg.y + 4, tg.z, D.rollItem(d.lvl + 2, this.rnd, 1));
        } else if (this.rnd() < d.drop * D.DROP_MULT && this.mode === "coop") this.dropItem(tg.x, tg.y, tg.z, D.rollItem(d.lvl, this.rnd, 0, d.luck !== undefined ? d.luck : (d.weak ? 0.12 : 0)));
      } else {
        tg.deaths++; tg.md++; tg.input = { mx: 0, my: 0 }; tg.stay = false; tg.ghost = false; tg.body = null;
        if (this.mode !== "coop") { tg.respawnAt = this.t + 5; this.corpses.push({ x: tg.x, y: tg.y, z: tg.z, until: this.t + 30 }); }
        else if (tg.isBot) tg.respawnAt = this.t + ([...this.players.values()].some(o => o.school === "luz" && !o.dead && o !== tg && o.z === tg.z && this.friendly(tg, o)) ? 22 : 6);
        else tg.respawnAt = 1e9;                                           // el jugador elige: revivir en casa o esperar a un mago de luz
        this.ev({ t: "die", x: tg.x, y: tg.y, id: tg.id, z: tg.z, ks: killer ? killer.school : null });
        if (this.mode === "coop") { this.loseXp(tg); const loss = Math.floor(tg.gold * 0.1); tg.gold -= loss; if (killer && killer !== tg) killer.gold += loss; }
        if (killer && killer !== tg) {
          killer.kills++; killer.mk++; if (this.mode === "team" && this.match) this.match.scores[killer.team]++; this.addXp(killer, 15 + tg.lvl * 10);
          this.ev({ t: "msg", text: killer.name + " derrotó a " + tg.name, k: 1 });
        } else { const m = this.mobs.get(srcId); this.ev({ t: "msg", text: tg.name + " cayó ante " + (m ? D.MOBS[m.type].n : "las sombras") }); }
        if (tg.z === 1 && this.dun && !this.dun.done && ![...this.players.values()].some(o => o.z === 1 && !o.dead)) { this.dun.fail = this.t + 3; this.ev({ t: "msg", text: "El grupo cayó en la mazmorra…" }); }
      }
    }

    // ---------- monstruos dorados: de a uno y cada tanto ----------
    nextElite(min, max) { this.elite = null; this.eliteAt = this.t + min + this.rnd() * (max - min); }
    makeElite(m) {
      const d = D.MOBS[m.type]; m.elite = true; m.maxhp = m.hp = d.hp * 3; this.elite = m.id; this.eliteUntil = this.t + 120;
      for (const p of this.players.values()) if (!p.isBot && (p.z || 0) === m.z) this.ev({ t: "elite", to: p.id, name: d.n });
    }
    unElite(m) { m.elite = false; m.maxhp = D.MOBS[m.type].hp; m.hp = Math.min(m.hp, m.maxhp); }
    stepElite() {
      if (this.mode !== "coop") return; const t = this.t, humans = [...this.players.values()].filter(p => !p.isBot);
      if (this.elite) {
        const m = this.mobs.get(this.elite);
        if (!m || m.dead || !m.elite) this.nextElite(150, 300);
        else if (t > this.eliteUntil && (!m.tgt || !humans.some(p => (p.z || 0) === m.z))) {     // nadie lo cazo: pierde el brillo
          this.unElite(m); for (const p of humans) if ((p.z || 0) === m.z) this.sys(p, "La criatura dorada perdió su brillo…");
          this.nextElite(150, 300);
        }
        return;
      }
      if (this.eliteAt === undefined) this.nextElite(60, 120);
      if (t < this.eliteAt) return;
      const hunters = humans.filter(p => !p.dead && p.z !== 1), p = hunters[Math.floor(this.rnd() * hunters.length)];
      const around = p ? [...this.mobs.values()].filter(m => { const d = Math.hypot(m.x - p.x, m.y - p.y); return m.z === (p.z || 0) && !m.dead && !m.owner && !m.temp && !m.tgt && !D.MOBS[m.type].boss && d > 130 && d < 700; }) : [];
      let pool = around.filter(m => Math.abs(D.MOBS[m.type].lvl - p.lvl) <= 3); if (!pool.length) pool = around.filter(m => D.MOBS[m.type].lvl <= p.lvl + 3);
      if (!pool.length) { this.eliteAt = t + 10; return; }
      this.makeElite(pool[Math.floor(this.rnd() * pool.length)]);
    }

    // ---------- avance del tiempo ----------
    step(dt) {
      this.t += dt; const t = this.t;
      if (this.match) { this.checkMatch(); if (this.match.over) { for (const p of this.players.values()) p.input = { mx: 0, my: 0 }; this.trimEvents(); return; } }
      if (this.dun && this.dun.fail && t >= this.dun.fail) { for (const p of [...this.players.values()]) if (p.z === 1) this.leaveDungeon(p); this.dun = null; this.maps[1] = null; }
      for (const p of this.players.values()) {
        if (p.isBot) this.thinkBot(p);
        if (p.dead) { if (p.ghost) this.moveGhost(p, dt); if (t >= p.respawnAt) { if (this.mode === "coop") this.home(p); else this.respawn(p); } continue; }
        if (p.form && t > p.formUntil) { p.form = 0; this.ev({ t: "shape", id: p.id, x: p.x, y: p.y - 8, z: p.z }); }
        this.tickFx(p); if (p.dead) continue;
        if (p.charge) { if (this.fxv(p, "stun")) { p.charge = null; this.ev({ t: "sys", to: p.id, text: "¡Tu concentración se rompió!" }); } else if (t >= p.charge.until) { const c = p.charge; p.charge = null; this.cast(p, c.slot, c.tx, c.ty, true); } }
        if (p.flurry) { if (this.fxv(p, "stun")) p.flurry = null; else if (t >= p.flurry.next) this.punch(p); }
        const spd = p.charge || (p.duel && this.duelOf(p).state !== "fight") ? 0 : this.speedOf(p, 62), auto = this.walkTo(p), go = auto || p.input, len = Math.hypot(go.mx, go.my);
        p.moving = false;
        if (len > 0 && spd > 0) { const mx = go.mx / len, my = go.my / len; this.move(p, mx * spd * dt, my * spd * dt, false); p.dir = facing(mx, my); p.d8 = D.dir8(mx, my); p.moving = true; }
        p.mp = Math.min(p.maxmp, p.mp + (2.5 + p.lvl * 0.25) * dt);
        if (t - p.lastHurt > 4 && p.hp < p.maxhp) p.hp = Math.min(p.maxhp, p.hp + p.maxhp * 0.012 * dt);
        if (!p.isBot) for (let i = this.drops.length - 1; i >= 0; i--) { const dr = this.drops[i]; if (dr.z === p.z && Math.abs(dr.x - p.x) < 11 && Math.abs(dr.y - p.y) < 11 && (!dr.owner || (dr.owner === p.id && this.t - dr.born > 0.35)) && !(dr.by === p.id && this.t - dr.born < 3)) this.takeDrop(p, dr); }
      }
      this.stepDuels();
      this.stepElite();
      this.stepDungeon();
      this.stepAreas();
      const busy = new Set(); for (const p of this.players.values()) busy.add(p.z || 0);
      for (const m of this.mobs.values()) if (busy.has(m.z) || m.owner || m.dead) this.stepMob(m, dt);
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
        if (hit && q.jump && src) { const seen = new Set([hit]), next = this.nearestFoe(src, q.x, q.y, 75, seen); if (next) this.chain(src, next, q.x, q.y, q.dmg * 0.5, q.jump - 1, {}, seen); }
        if (hit) { this.damage(hit, q.dmg, q.o, { steal: q.steal }); if (q.fx && !hit.dead) this.addFx(hit, q.fx, q.o); if (q.splash) this.splash(src, q.x, q.y, q.splash, q.dmg * 0.6, q.fx, hit); end = true; }
        if (end) { this.proj.splice(i, 1); this.ev({ t: "imp", x: q.x, y: q.y, s: q.s, h: hit ? 1 : 0, z: q.z, b: q.sl === 0 && this.players.has(q.o) ? 1 : 0, a: Math.atan2(q.vy, q.vx) }); }
      }
      for (let i = this.zones.length - 1; i >= 0; i--) {
        const z = this.zones[i]; if (t < z.at) continue; this.zones.splice(i, 1);
        this.ev({ t: "zone", x: z.x, y: z.y, r: z.r, s: z.s, sl: z.sl, z: z.z });
        let total = 0; const src = this.players.get(z.o) || this.mobs.get(z.o); if (!src) continue;
        for (const p of [...this.players.values()]) if (p.id !== z.o && this.canHit(p, src) && Math.hypot(p.x - z.x, p.y - 8 - z.y) <= z.r + 4) { total += this.damage(p, z.dmg, z.o); if (z.fx && !p.dead) this.addFx(p, z.fx, z.o); if (z.push) this.push(src, p, z.push); }
        if (src.school) for (const m of [...this.mobs.values()]) if (this.canHit(m, src) && Math.hypot(m.x - z.x, m.y - 8 - z.y) <= z.r + 4) { total += this.damage(m, z.dmg, z.o); if (z.fx && !m.dead) this.addFx(m, z.fx, z.o); if (z.push) this.push(src, m, z.push); }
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
      if (m.temp && (m.dead || t > m.temp)) { this.mobs.delete(m.id); if (!m.dead) this.ev({ t: "die", x: m.x, y: m.y, m: 1, z: m.z }); return; }
      if (m.dead) { m.cast = null; if (m.z !== 1 && t >= m.respawnAt) { m.dead = false; m.hp = m.maxhp; m.x = m.sx; m.y = m.sy; m.tgt = null; m.fx = []; m.spAt = 0; m.rage = 0; } return; }
      this.tickFx(m); if (m.dead) return;
      if (m.cast) { if (this.fxv(m, "stun")) m.cast = null; else if (t >= m.cast.at) { const c = m.cast; m.cast = null; this.unleash(m, d, c); } else return; }
      if (m.owner) { this.stepMinion(m, dt); return; }
      if (d.boss) { this.bossAct(m, d, dt); return; }
      const spd = this.speedOf(m, d.spd) * (m.rage > t ? 1.45 : 1); if (spd <= 0) return;
      let tg = m.tgt ? (this.players.get(m.tgt) || this.mobs.get(m.tgt)) : null;
      if (tg && (!this.canHit(tg, m) || Math.hypot(tg.x - m.sx, tg.y - m.sy) > 190)) tg = null;
      if (!tg) { let bd = d.aggro; for (const p of [...this.players.values(), ...this.mobs.values()]) if ((p.school || p.owner) && this.canHit(p, m)) { const dd = Math.hypot(p.x - m.x, p.y - m.y); if (dd < bd) { bd = dd; tg = p; } } }
      m.tgt = tg ? tg.id : null;
      if (tg && tg.school && this.trySpecial(m, d, tg)) return;
      let gx = null, gy = null, sp = spd;
      if (tg) {
        const dx = tg.x - m.x, dy = tg.y - m.y, dist = Math.hypot(dx, dy);
        if (tg.school && this.crowded(m, tg, dist)) {             // ya hay 3 encima: este espera a distancia y deja salida
          m.dir = facing(dx, dy);
          if (dist < 46) { gx = m.x - dx; gy = m.y - dy; sp = spd * 0.7; } else if (dist > 66) { gx = tg.x; gy = tg.y; }
        } else if (dist > d.reach) { gx = tg.x; gy = tg.y; } else if (t >= m.atk) { m.atk = t + d.atkcd; this.damage(tg, d.dmg * (m.rage > t ? 1.3 : 1) * (m.elite ? 1.3 : 1), m.id, {}); m.dir = facing(dx, dy); m.lastAtk = t; }
      } else if (Math.hypot(m.x - m.sx, m.y - m.sy) > 40) { gx = m.sx; gy = m.sy; }
      else { if (t > m.wt) { m.wt = t + 2 + this.rnd() * 4; m.wx = m.sx + (this.rnd() - 0.5) * 50; m.wy = m.sy + (this.rnd() - 0.5) * 50; } if (Math.hypot(m.wx - m.x, m.wy - m.y) > 3) { gx = m.wx; gy = m.wy; sp = spd * 0.5; } }
      if (gx !== null) { const dx = gx - m.x, dy = gy - m.y, dist = Math.hypot(dx, dy) || 1; this.move(m, dx / dist * sp * dt, dy / dist * sp * dt, true); m.dir = facing(dx, dy); m.moving = true; }
      if (tg) this.separate(m, dt);
    }
    trySpecial(m, d, tg) {                                   // cada tanto, y no siempre: por eso sorprende
      const t = this.t, sp = !m.temp && !m.owner && D.specialOf(m.type); if (!sp) return false;
      if (!m.spAt || t - (m.spSeen || 0) > 8) m.spAt = t + 3 + this.rnd() * 12;   // empieza a contar al entrar en combate
      m.spSeen = t; if (t < m.spAt) return false;
      m.spAt = t + 14 + this.rnd() * 18;
      if (this.rnd() > Math.min(0.55, 0.18 + d.lvl * 0.02)) return false;
      const dist = Math.hypot(tg.x - m.x, tg.y - m.y); if (dist > (sp.k === "nova" ? sp.r : 130)) return false;
      this.startSpecial(m, tg, sp); return true;
    }
    startSpecial(m, tg, sp) {                                // aviso corto antes de lanzarlo, para poder reaccionar
      const dur = sp.k === "howl" || sp.k === "summon" ? 0.9 : 0.75;
      m.cast = { sp, at: this.t + dur, x: tg.x, y: tg.y, tid: tg.id }; m.dir = facing(tg.x - m.x, tg.y - m.y); m.moving = false;
      this.ev({ t: "special", id: m.id, x: m.x, y: m.y, z: m.z, n: sp.n, s: sp.s, k: sp.k, r: sp.r || 0, dur });
    }
    unleash(m, d, c) {
      const sp = c.sp, t = this.t, dmg = (d.dmg || 10) * sp.mul * (m.elite ? 1.3 : 1), tg = this.players.get(c.tid);
      const zone = (x, y, r, delay, k) => this.zones.push({ o: m.id, z: m.z, x, y: y - 8, r, dmg: dmg * (k || 1), fx: sp.fx, at: t + delay, t0: t, s: sp.s, sl: 2 });
      if (sp.k === "blast") zone(c.x, c.y, sp.r, 0.35);
      else if (sp.k === "nova") zone(m.x, m.y, sp.r, 0.15);
      else if (sp.k === "rain") for (let i = 0; i < sp.count; i++) zone(c.x + (i ? (this.rnd() - 0.5) * 90 : 0), c.y + (i ? (this.rnd() - 0.5) * 70 : 0), sp.r, 0.4 + i * 0.18);
      else if (sp.k === "fan") {
        const base = Math.atan2(c.y - m.y, c.x - m.x), n = sp.shots, spread = sp.spread || 0.24, v = sp.speed || 140;
        for (let i = 0; i < n; i++) { const a = base + (i - (n - 1) / 2) * spread; this.proj.push({ id: this.idc++, o: m.id, z: m.z, x: m.x, y: m.y - 10, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: sp.big || 4, dmg, fx: sp.fx, s: sp.s, sl: 0, life: 1.4 }); }
      } else if (sp.k === "howl") {
        for (const o of this.mobs.values()) if (o.z === m.z && !o.dead && !o.owner && Math.hypot(o.x - m.x, o.y - m.y) < sp.r) o.rage = t + 6;
        this.ev({ t: "rage", x: m.x, y: m.y, z: m.z, r: sp.r });
      } else if (sp.k === "summon") {
        for (let i = 0; i < sp.count; i++) { let x = m.x + (i ? 20 : -20), y = m.y + 8; if (this.blocked(x, y, m.z)) { x = m.x; y = m.y; } const o = this.addMob(sp.unit, x, y, m.z); o.temp = t + 18; o.hp = o.maxhp = Math.round(o.maxhp * 0.6); this.ev({ t: "raise", x, y, z: m.z }); }
      } else if (sp.k === "blink" && tg && !tg.dead && tg.z === m.z) {
        const a = Math.atan2(tg.y - m.y, tg.x - m.x), x = tg.x + Math.cos(a) * 18, y = tg.y + Math.sin(a) * 18;
        this.ev({ t: "shape", id: m.id, x: m.x, y: m.y - 8, z: m.z });
        if (!this.blocked(x, y, m.z) && !this.inBase(x, y, m.z) && !(this.duels.length && this.ringAt(x, y, m.z))) { m.x = x; m.y = y; }
        zone(tg.x, tg.y, 20, 0.3);
      }
    }
    crowded(m, tg, dist) {                                   // hay ya MAX_MELEE monstruos mas cerca de ese mago?
      let n = 0;
      for (const o of this.mobs.values()) {
        if (o === m || o.dead || o.owner || o.tgt !== tg.id || o.z !== m.z) continue;
        const d2 = Math.hypot(tg.x - o.x, tg.y - o.y);
        if ((d2 < dist || (d2 === dist && o.id < m.id)) && ++n >= MAX_MELEE) return true;
      }
      return false;
    }
    separate(m, dt) {                                        // que no se amontonen unos sobre otros
      let px = 0, py = 0;
      for (const o of this.mobs.values()) {
        if (o === m || o.dead || o.z !== m.z) continue;
        const dx = m.x - o.x, dy = m.y - o.y, d = Math.hypot(dx, dy);
        if (d > 0.01 && d < 16) { px += dx / d * (16 - d); py += dy / d * (16 - d); }
      }
      if (px || py) this.move(m, px * 3 * dt, py * 3 * dt, true);
    }
    stepMinion(m, dt) {
      const o = this.players.get(m.owner), t = this.t; m.moving = false;
      if (!o || o.dead) { this.mobs.delete(m.id); this.ev({ t: "die", x: m.x, y: m.y, m: 1, z: m.z }); return; }
      this.tickFx(m); if (m.dead) return;
      if (m.taunt && t >= (m.tauntAt || 0)) { m.tauntAt = t + 1; for (const e of this.mobs.values()) if (!e.owner && !e.dead && e.z === m.z && !D.MOBS[e.type].boss && Math.hypot(e.x - m.x, e.y - m.y) < 70 && this.canHit(m, e)) e.tgt = m.id; }
      if (m.z !== o.z || Math.hypot(o.x - m.x, o.y - m.y) > 320) { m.z = o.z; m.x = o.x + (this.rnd() - 0.5) * 24; m.y = o.y + (this.rnd() - 0.5) * 24; }
      const spd = this.speedOf(m, m.spd || 58); if (spd <= 0) return;
      let tg = null, bd = 120;
      for (const e of [...this.players.values(), ...this.mobs.values()]) if (e !== m && (e.school || e.type !== "esbirro" || e.owner) && this.canHit(e, m)) { const dd = Math.hypot(e.x - m.x, e.y - m.y); if (dd < bd && Math.hypot(e.x - o.x, e.y - o.y) < 200) { bd = dd; tg = e; } }
      let gx = null, gy = null;
      if (tg) {
        const dx = tg.x - m.x, dy = tg.y - m.y, dist = Math.hypot(dx, dy) || 1; m.dir = facing(dx, dy);
        if (dist > (m.ranged ? 85 : m.tier === 4 ? 19 : 13)) { gx = tg.x; gy = tg.y; }
        else if (t >= m.atk) {
          m.atk = t + (m.ranged ? 1.2 : 1); m.lastAtk = t;
          if (m.ranged) this.proj.push({ id: this.idc++, o: o.id, z: m.z, x: m.x, y: m.y - 14, vx: dx / dist * 150, vy: (dy + 6) / dist * 150, r: 4, dmg: m.dmgv, s: o.school, sl: 9, skull: o.school === "oscuridad" ? 1 : 0, life: 0.9 });
          else { const hit = this.damage(tg, m.dmgv, o.id, {}); if (m.steal && hit > 0) this.heal(o, hit * m.steal); if (m.splash) { this.splash(o, tg.x, tg.y - 8, m.splash, m.dmgv * 0.6, null, tg); this.ev({ t: "aura", x: tg.x, y: tg.y - 8, r: m.splash, z: m.z }); } }
        }
      }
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
        for (const a of [-0.28, 0, 0.28]) { const ang = Math.atan2(dy, dx) + a; this.proj.push({ id: this.idc++, o: m.id, z: m.z, x: m.x, y: m.y - 10, vx: Math.cos(ang) * 120, vy: Math.sin(ang) * 120, r: d.scale ? 6 : 4, dmg: d.shot * (enraged ? 1.3 : 1), fx: d.fx, s: d.elem, sl: 0, life: 2.4 }); }
        if (d.scale) for (const a of [-0.6, 0.6]) { const ang = Math.atan2(dy, dx) + a; this.proj.push({ id: this.idc++, o: m.id, z: m.z, x: m.x, y: m.y - 10, vx: Math.cos(ang) * 105, vy: Math.sin(ang) * 105, r: 5, dmg: d.shot, fx: d.fx, s: d.elem, sl: 0, life: 2.4 }); }
      }
      if (t >= m.aoe) {
        m.aoe = t + (enraged ? 5 : 8);
        const targets = [...this.players.values()].filter(p => this.canHit(p, m) && Math.hypot(p.x - m.x, p.y - m.y) < d.aggro).slice(0, 3);
        for (const p of targets) this.zones.push({ o: m.id, z: m.z, x: p.x, y: p.y - 8, r: d.scale ? 42 : 32, dmg: d.zone, fx: d.fx, at: t + 1.2, t0: t, s: d.elem, sl: 2 });
      }
      const stage = m.hp < m.maxhp * 0.33 ? 2 : m.hp < m.maxhp * 0.66 ? 1 : 0;                  // a los 2/3 y 1/3 de vida llama refuerzos
      if (stage > (m.stage || 0)) {
        m.stage = stage;
        for (let i = 0; i < 2 + stage; i++) { const a = i * 2.1, x = m.x + Math.cos(a) * 40, y = m.y + Math.sin(a) * 30; if (!this.blocked(x, y, m.z)) { const o = this.addMob(d.adds, x, y, m.z); o.temp = t + 40; this.ev({ t: "raise", x, y, z: m.z }); } }
        this.ev({ t: "msg", text: d.n + " llama refuerzos", k: 1 });
      }
    }

    // ---------- bots (otros magos) ----------
    thinkBot(b) {
      const ai = b.ai || (b.ai = { wx: b.x, wy: b.y, wt: 0, strafe: 1, st: 0, lx: b.x, ly: b.y, lt: 0 });
      b.input = { mx: 0, my: 0 }; if (b.dead || (this.match && this.match.over)) return;
      if (b.duel) { this.thinkDuel(b); return; }
      const sp = this.spellsOf(b), t = this.t, inBase = this.inBase(b.x, b.y, b.z), pt = this.partyOf(b), arena = this.mode !== "coop";
      let tgt = null, bd = 150;
      for (const p of this.players.values()) if (p !== b && this.canHit(p, b)) { const d = Math.hypot(p.x - b.x, p.y - b.y); if (d < bd) { bd = d; tgt = p; } }
      if (!arena) for (const m of this.mobs.values()) if (m.z === b.z && !m.owner && !m.elite && this.canHit(m, b)) { const d = Math.hypot(m.x - b.x, m.y - b.y); if (d < bd) { bd = d; tgt = m; } }
      const hurtAlly = this.allies(b, 56).find(o => o.hp < o.maxhp * 0.5);
      if (b.hp < b.maxhp * 0.45 || hurtAlly) { const h = sp.findIndex(s => s.kind === "heal" || (s.kind === "self" && (s.hot || (s.shield && b.hp < b.maxhp * 0.45)))); if (h >= 0 && t >= b.cd[h]) this.cast(b, h, b.x, b.y); }
      if (!arena && (b.school === "luz" || b.school === "oscuridad")) {         // el sanador revive caidos y el nigromante levanta cadaveres
        const r = sp.findIndex(s => s.kind === (b.school === "luz" ? "revive" : "raise"));
        if (r >= 0 && t >= b.cd[r]) { const mine = b.school === "oscuridad" && this.minionsOf(b)[0]; const tgt2 = mine && mine.hp > mine.maxhp * 0.4 ? null : b.school === "luz" ? this.deadAllies(b, b.x, b.y, 90, 1)[0] : this.corpsesNear(b, b.x, b.y, 80, 1)[0]; if (tgt2) this.cast(b, r, tgt2.x, tgt2.y); }
      }
      if (b.sub && tgt && !inBase && t >= (ai.subAt || 0)) {
        ai.subAt = t + 1.5;
        for (const k of [2, 3]) { const s = sp[k]; if (t < b.cd[k] || b.mp < s.mana) continue;
          if ((s.kind === "summon" && !this.minionsOf(b).some(m => !m.temp)) || s.kind === "gate" || (s.kind === "chain" && bd < s.range) || (s.kind === "dash" && bd < 80) || (s.kind === "flurry" && bd < 40) || s.kind === "storm" || s.kind === "wall" || s.kind === "grove" || (s.kind === "cleave" && bd < 40) || (s.kind === "aoe_s" && bd < (s.r || 50)) || (s.thorns && bd < 40) || (s.kind === "rebirth" && b.hp < b.maxhp * 0.6) || (s.kind === "ward" && b.hp < b.maxhp * 0.6)) { this.cast(b, k, tgt.x, tgt.y - 8); break; } }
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
        if (Math.hypot(b.x - gt.x, b.y - gt.y) < 24 || t - ai.trav > 80) { this.enterZone(b, 2); ai.trav = 0; return; }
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
      if (b.z >= 2 && this.maps[b.z]) { const m = this.maps[b.z]; for (let i = 0; i < 60; i++) { const tx = 6 + Math.floor(this.rnd() * (m.w - 10)), ty = 3 + Math.floor(this.rnd() * (m.h - 6)); if (!D.SOLID[m.t[ty * m.w + tx]]) return { x: (tx + 0.5) * TS, y: (ty + 0.5) * TS }; } return { x: m.entrance.x, y: m.entrance.y }; }
      return this.randSpot(false);
    }
    arenaWander() { return { x: (3 + this.rnd() * (this.map.w - 6)) * TS, y: (3 + this.rnd() * (this.map.h - 6)) * TS }; }

    // ---------- lo que ve cada jugador ----------
    exportProfile(id) {
      const p = this.players.get(id); if (!p) return null;
      return { name: p.name, school: p.school, sub: p.sub, look: p.look, lvl: p.lvl, xp: p.xp, gold: p.gold, bless: p.bless, kills: p.kills, deaths: p.deaths, inv: p.inv, equip: p.equip };
    }
    snapshot(id) {
      const me = this.players.get(id); if (!me) return null;
      const z = me.z || 0, R = 380, near = e => (e.z || 0) === z && Math.abs(e.x - me.x) < R && Math.abs(e.y - me.y) < R, t = this.t, r1 = v => Math.round(v * 10) / 10;
      const vis = p => Object.assign(D.visOf(p.equip, p.school, p.lvl), { sub: p.sub });
      // para dibujar: el agarre de hielo es "frozen", el del druida "vines" y el frio que frena es "chill"
      const look = f => f.k === "root" ? (f.s === "hielo" ? "frozen" : f.s === "druida" ? "vines" : "root") : f.k === "slow" && f.s === "hielo" ? "chill" : f.k;
      const fxs = e => e.fx.filter(f => f.until > t).map(f => e.type === "boss" && f.k === "root" ? "chill" : look(f));
      const ev = this.events.filter(e => e.seq > me.evCur && (e.to ? e.to === id : (e.t === "msg" || e.t === "lvl" || e.t === "chat" ? true : (e.z || 0) === z && near(e)))); me.evCur = this.evSeq;
      const pt = this.partyOf(me), map = this.mapOf(z);
      const duelFlags = p => { const d = this.duelOf(p); return d ? { duel: d.id, dance: d.state === "done" && d.win === p.id ? 1 : 0, ko: d.state === "done" && d.win && d.win !== p.id ? 1 : 0 } : { duel: 0, dance: 0, ko: 0 }; };
      const rel = o => me.duel && o.duel === me.duel ? -1 : this.mode === "coop" ? (pt && pt.members.includes(o.id) ? 1 : 0) : (this.friendly(me, o) ? 1 : -1);
      const out = {
        t: r1(t), seed: this.seed, mode: this.mode, mapk: { k: z === 1 ? "dun" : z >= 2 ? D.ZONES[z].k : (this.mode === "coop" ? "over" : this.mode), s: z === 1 ? map.seed : this.seed }, z,
        duels: this.duels.filter(d => d.z === z).map(d => { const f = id => { const p = this.players.get(id); return p ? { id, name: p.name, school: p.school, lvl: p.lvl, hp: Math.max(0, Math.round(p.hp)), max: p.maxhp } : null; }; return { id: d.id, x: r1(d.x), y: r1(d.y), r: d.r, st: d.state, left: Math.max(0, r1(d.until - t)), a: f(d.a), b: f(d.b), win: d.win }; }),
        you: { ...duelFlags(me), id: me.id, name: me.name, look: me.look, school: me.school, sub: me.sub, team: me.team, x: r1(me.x), y: r1(me.y), dir: me.dir, d8: me.d8 || me.dir, hp: Math.round(me.hp), maxhp: me.maxhp, mp: Math.round(me.mp), maxmp: me.maxmp, lvl: me.lvl, xp: me.xp, need: D.xpNeed(me.lvl), gold: me.gold, bless: me.bless, nearVendor: this.nearVendor(me) ? 1 : 0, kills: me.kills, deaths: me.deaths,
          inv: me.inv, equip: me.equip, gear: me.gear, cd: me.cd.map(c => Math.max(0, r1(c - t))), dead: me.dead, respIn: me.dead && me.respawnAt < 1e8 ? Math.max(0, r1(me.respawnAt - t)) : 0, invl: Math.max(0, r1(me.invUntil - t)), pow: r1(me.pow), def: r1(me.def), fx: fxs(me), sh: Math.round(me.shield), moving: me.moving, form: me.form, formLeft: me.form ? Math.max(0, r1(me.formUntil - t)) : 0, stay: me.stay, choose: me.dead && this.mode === "coop" && me.respawnAt > 1e8, ghost: me.ghost ? 1 : 0, body: me.body ? { x: r1(me.body.x), y: r1(me.body.y) } : null, atBody: this.nearBody(me) ? 1 : 0, minions: this.minionsOf(me).length, minion: (this.minionsOf(me).find(m => !m.temp) || {}).mk || null,
          sp: this.spellsOf(me).map(x => ({ n: x.n, k: x.kind, rg: x.range || 0, ar: x.r || x.radius || 0, mana: x.mana, cd: x.cd, ch: x.charge || 0, rank: x.rank, desc: x.desc, nl: x.nl })), vis: vis(me), inBase: this.inBase(me.x, me.y, z), cast: t - me.castT < 0.3 ? 1 : 0, nearPortal: this.portalKind(me), chg: me.charge ? { l: Math.max(0, r1(me.charge.until - t)), d: me.charge.dur, sl: me.charge.slot } : null },
        players: [...this.players.values()].filter(p => p !== me && near(p.body ? { x: p.body.x, y: p.body.y, z: p.z } : p)).map(p => ({ party: p.party ? 1 : 0, ...duelFlags(p), id: p.id, name: p.name, look: p.look, school: p.school, team: p.team, rel: rel(p), x: r1((p.body || p).x), y: r1((p.body || p).y), sub: p.sub, dir: p.dir, d8: p.d8 || p.dir, hp: Math.round(p.hp), maxhp: p.maxhp, lvl: p.lvl, dead: p.dead, moving: p.moving, fx: fxs(p), sh: p.shield > 0 ? 1 : 0, vis: vis(p), bot: p.isBot ? 1 : 0, form: p.form, cast: t - p.castT < 0.3 ? 1 : 0, ch: p.charge ? 1 : 0, inv: p.invUntil > t ? 1 : 0, wait: p.waiting && !p.party ? 1 : 0 })),
        mobs: [...this.mobs.values()].filter(m => !m.dead && near(m)).map(m => ({ tier: m.tier || 0, mk: m.mk || null, rv: m.rv || 0, key: m.key ? 1 : 0, el: m.elite ? 1 : 0, casting: m.cast ? 1 : 0, rage: m.rage > t ? 1 : 0, id: m.id, type: m.type, x: r1(m.x), y: r1(m.y), dir: m.dir, hp: Math.round(m.hp), maxhp: m.maxhp, moving: m.moving, fx: fxs(m), own: m.owner || null, ak: m.lastAtk !== undefined && t - m.lastAtk < 0.4 ? 1 : 0 })),
        proj: this.proj.filter(near).map(q => { const b = q.sl === 0 && this.players.has(q.o); return { id: q.id, x: r1(q.x), y: r1(q.y), r: q.r, s: q.s, sl: q.sl, k: q.skull ? 1 : 0, b: b ? 1 : 0, a: b || q.skull ? Math.atan2(q.vy, q.vx) : 0, d: b ? r1((t - q.born) * Math.hypot(q.vx, q.vy)) : 0 }; }),
        zones: this.zones.filter(near).map(zz => ({ x: r1(zz.x), y: r1(zz.y), r: zz.r, s: zz.s, left: r1(zz.at - t), total: r1(zz.at - zz.t0) })),
        walls: this.walls.filter(w => w.z === z && near({ x: (w.x1 + w.x2) / 2, y: (w.y1 + w.y2) / 2, z })).map(w => ({ x1: r1(w.x1), y1: r1(w.y1), x2: r1(w.x2), y2: r1(w.y2), left: r1(w.until - t) })),
        storms: this.storms.filter(near).map(s => ({ x: r1(s.x), y: r1(s.y), r: s.r, s: s.s, left: r1(s.until - t) })),
        rains: this.rains.filter(near).map(r => ({ x: r.x, y: r.y, r: r.r, s: r.s })), corpses: this.corpses.filter(c => near(c) && t < c.until).map(c => ({ x: r1(c.x), y: r1(c.y), k: c.k || null })),
        drops: this.drops.filter(d => near(d) && (!d.owner || d.owner === me.id)).map(d => d.gold ? { id: d.id, x: r1(d.x), y: r1(d.y), gold: d.gold } : ({ id: d.id, x: r1(d.x), y: r1(d.y), rar: d.item.rar, color: d.item.color, ci: d.item.ci, slot: d.item.slot, name: d.item.name })),
        ev
      };
      const gm = this.elite && this.mobs.get(this.elite);
      out.elite = gm && !gm.dead && gm.z === z ? { x: r1(gm.x), y: r1(gm.y) } : null;
      if (this.mode === "coop") {
        out.graves = this.gravesOf(z);
        out.party = pt ? { leader: pt.leader, members: pt.members.map(i => this.players.get(i)).filter(Boolean).map(o => ({ id: o.id, name: o.name, school: o.school, hp: Math.round(o.hp), maxhp: o.maxhp, dead: o.dead, z: o.z || 0, lvl: o.lvl })) } : null;
        out.nearby = [...this.players.values()].filter(o => o !== me && !o.dead && (o.z || 0) === z && Math.hypot(o.x - me.x, o.y - me.y) < 160).map(o => ({ id: o.id, name: o.name, school: o.school, party: o.party ? 1 : 0 }));
        if (z === 1 && this.dun) { const du = this.dun, boss = this.mobs.get(du.bossId), alive = [...this.mobs.values()].filter(m => m.z === 1 && !m.dead && !D.MOBS[m.type].boss && !m.owner).length; out.dun = { alive, done: du.done, d: du.d, mod: du.mod, open: du.open ? 1 : 0, exit: du.exit, props: du.props.map(q => ({ id: q.id, k: q.k, x: q.x, y: q.y, used: q.used ? 1 : 0 })), near: this.propNear(me) ? this.propNear(me).k : null, boss: boss && !boss.dead && du.seen[this.maps[1].rooms.length >= 7 ? 6 : 0] ? { hp: Math.round(boss.hp), max: boss.maxhp, n: D.MOBS[boss.type].n } : null }; }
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
