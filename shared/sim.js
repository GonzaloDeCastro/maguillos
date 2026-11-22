// Simulacion del mundo: NO dibuja nada ni toca el navegador. Recibe ordenes (command) y avanza el tiempo (step).
// Hoy corre dentro de la pagina; manana correra igual en un servidor Node y los clientes recibiran snapshots.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./data.js")); else root.ArcSim = factory(root.ArcData);
})(typeof self !== "undefined" ? self : this, function (D) {
  "use strict";
  const { TS, MW, MH } = D, TICK = 1 / 30, MAXINV = 16;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const facing = (dx, dy) => Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? "left" : "right") : (dy < 0 ? "up" : "down");
  const BOT_NAMES = ["Aldric", "Morgana", "Thalion", "Ysolde", "Kaelen", "Nimue", "Orwen", "Vexa", "Lyra", "Brom", "Sorcha", "Ewan"];
  const SCHOOL_KEYS = Object.keys(D.SCHOOLS);

  class World {
    constructor(seed) {
      this.seed = seed | 0; this.map = D.genMap(this.seed); this.t = 0; this.idc = 1; this.evSeq = 0;
      this.players = new Map(); this.mobs = new Map(); this.proj = []; this.zones = []; this.drops = []; this.events = [];
      this.rnd = D.mulberry32(this.seed ^ 0x9e3779b9);
      for (const s of D.mobSpawns(this.map, this.rnd, 44)) this.addMob(s.type, s.x, s.y);
    }
    ev(e) { e.seq = ++this.evSeq; this.events.push(e); }
    inBase(x, y) { return D.inBaseTile(this.map, Math.floor(x / TS), Math.floor(y / TS)); }
    solidPx(x, y) { const tx = Math.floor(x / TS), ty = Math.floor(y / TS); if (tx < 0 || ty < 0 || tx >= MW || ty >= MH) return true; return D.SOLID[this.map.t[ty * MW + tx]]; }
    blocked(x, y) { return this.solidPx(x - 5, y - 4) || this.solidPx(x + 5, y - 4) || this.solidPx(x - 5, y + 2) || this.solidPx(x + 5, y + 2); }
    move(e, dx, dy, mob) {
      if (dx && !this.blocked(e.x + dx, e.y) && !(mob && this.inBase(e.x + dx, e.y))) e.x += dx;
      if (dy && !this.blocked(e.x, e.y + dy) && !(mob && this.inBase(e.x, e.y + dy))) e.y += dy;
    }
    randSpot(inside) {
      for (let i = 0; i < 300; i++) {
        const b = this.map.base, x = inside ? (b.x + 2 + this.rnd() * (b.w - 4)) * TS : (3 + this.rnd() * (MW - 6)) * TS, y = inside ? (b.y + 2 + this.rnd() * (b.h - 4)) * TS : (3 + this.rnd() * (MH - 6)) * TS;
        if (!this.blocked(x, y) && this.inBase(x, y) === !!inside) return { x, y };
      }
      return { x: this.map.base.x * TS + 40, y: this.map.base.y * TS + 40 };
    }

    // ---------- altas ----------
    addMob(type, x, y) {
      const d = D.MOBS[type], m = { id: "m" + this.idc++, type, x, y, sx: x, sy: y, hp: d.hp, maxhp: d.hp, dir: "down", dead: false, respawnAt: 0, atk: 0, tgt: null, wt: 0, wx: x, wy: y, fx: [], moving: false };
      this.mobs.set(m.id, m); return m;
    }
    addPlayer(profile, opts) {
      opts = opts || {}; profile = profile || {};
      const p = { id: "p" + this.idc++, name: String(profile.name || "Mago").slice(0, 14), school: SCHOOL_KEYS.includes(profile.school) ? profile.school : "fuego",
        lvl: clamp(profile.lvl | 0 || 1, 1, D.MAXLVL), xp: profile.xp | 0, gold: profile.gold | 0, kills: profile.kills | 0, deaths: profile.deaths | 0,
        inv: (profile.inv || []).slice(0, MAXINV), equip: Object.assign({}, profile.equip || {}), isBot: !!opts.bot,
        x: 0, y: 0, dir: "down", cd: [0, 0, 0, 0], fx: [], shield: 0, shieldUntil: 0, dead: false, respawnAt: 0, invUntil: this.t + 3, input: { mx: 0, my: 0 }, lastHurt: -99, castT: -9, moving: false, evCur: this.evSeq, msgT: -9 };
      this.recalc(p); p.hp = p.maxhp; p.mp = p.maxmp;
      const s = this.randSpot(true); p.x = s.x; p.y = s.y;
      this.players.set(p.id, p); return p;
    }
    removePlayer(id) { this.players.delete(id); }
    addBots(n) { for (let i = 0; i < n; i++) { const sc = SCHOOL_KEYS[i % SCHOOL_KEYS.length], b = this.addPlayer({ name: BOT_NAMES[i % BOT_NAMES.length], school: sc, lvl: 1 }, { bot: true }); b.ai = null; } }
    recalc(p) {
      const g = { pow: 0, hp: 0, mp: 0, def: 0, spd: 0 };
      for (const k of D.SLOTS) { const it = p.equip[k]; if (it) for (const s in it.stats) g[s] += it.stats[s]; }
      p.gear = g; p.maxhp = 80 + (p.lvl - 1) * 12 + g.hp; p.maxmp = 50 + (p.lvl - 1) * 6 + g.mp;
      p.pow = 1 + (p.lvl - 1) * 0.03 + g.pow / 100; p.def = Math.min(0.6, g.def / 100); p.spdm = 1 + g.spd / 100;
      p.hp = Math.min(p.hp === undefined ? p.maxhp : p.hp, p.maxhp); p.mp = Math.min(p.mp === undefined ? p.maxmp : p.mp, p.maxmp);
    }
    respawn(p) { const s = this.randSpot(true); p.x = s.x; p.y = s.y; p.dead = false; p.hp = p.maxhp; p.mp = p.maxmp; p.invUntil = this.t + 3; p.fx = []; p.shield = 0; this.ev({ t: "resp", id: p.id, x: p.x, y: p.y }); }

    // ---------- ordenes de los jugadores ----------
    command(id, c) {
      const p = this.players.get(id); if (!p || !c) return;
      if (c.t === "input") { p.input = { mx: clamp(+c.mx || 0, -1, 1), my: clamp(+c.my || 0, -1, 1) }; }
      else if (c.t === "cast") this.cast(p, c.slot | 0, +c.tx || p.x, +c.ty || p.y);
      else if (c.t === "equip") this.equipItem(p, c.id);
      else if (c.t === "unequip") this.unequip(p, c.slot);
      else if (c.t === "discard") { p.inv = p.inv.filter(i => i.id !== c.id); }
      else if (c.t === "chat" && typeof c.text === "string" && c.text.trim()) this.ev({ t: "chat", n: p.name, text: c.text.trim().slice(0, 120), x: p.x, y: p.y });
    }
    equipItem(p, itemId) {
      const i = p.inv.findIndex(x => x.id === itemId); if (i < 0) return;
      const it = p.inv[i], old = p.equip[it.slot]; p.inv.splice(i, 1); if (old) p.inv.push(old); p.equip[it.slot] = it; this.recalc(p);
    }
    unequip(p, slot) { const it = p.equip[slot]; if (!it || p.inv.length >= MAXINV) return; delete p.equip[slot]; p.inv.push(it); this.recalc(p); }
    sys(p, text) { if (p.isBot || this.t - p.msgT < 1) return; p.msgT = this.t; this.ev({ t: "sys", to: p.id, text }); }

    // ---------- hechizos ----------
    cast(p, slot, tx, ty) {
      const sp = (D.SPELLS[p.school] || [])[slot]; if (!sp || p.dead || this.fxv(p, "stun")) return;
      if (p.cd[slot] > this.t) return;
      if (p.mp < sp.mana) { this.sys(p, "No tenés maná suficiente"); return; }
      if (sp.kind !== "self" && this.inBase(p.x, p.y)) { this.sys(p, "No se puede atacar dentro de la base"); return; }
      let dx = tx - p.x, dy = ty - (p.y - 8), d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
      p.mp -= sp.mana; p.cd[slot] = this.t + sp.cd; p.dir = facing(dx, dy); p.castT = this.t; p.invUntil = Math.min(p.invUntil, this.t);
      this.ev({ t: "cast", id: p.id, s: p.school, sl: slot, x: p.x, y: p.y - 8, tx, ty });
      if (sp.kind === "proj") this.proj.push({ id: this.idc++, o: p.id, x: p.x, y: p.y - 8, vx: dx * sp.speed, vy: dy * sp.speed, r: sp.r, dmg: sp.dmg, fx: sp.fx, steal: sp.steal, s: p.school, sl: slot, life: sp.range / sp.speed });
      else if (sp.kind === "aoe_t") { const dist = Math.min(d, sp.range); this.zones.push({ o: p.id, x: p.x + dx * dist, y: p.y - 8 + dy * dist, r: sp.r, dmg: sp.dmg, fx: sp.fx, at: this.t + sp.delay, t0: this.t, s: p.school, sl: slot }); }
      else if (sp.kind === "aoe_s") this.zones.push({ o: p.id, x: p.x, y: p.y - 8, r: sp.r, dmg: sp.dmg, fx: sp.fx, heal: sp.heal, at: this.t + (sp.delay || 0.1), t0: this.t, s: p.school, sl: slot });
      else if (sp.kind === "self") {
        if (sp.heal) this.heal(p, sp.heal * p.pow);
        if (sp.shield) { p.shield = sp.shield.amt * p.pow; p.shieldUntil = this.t + sp.shield.dur; this.ev({ t: "shield", id: p.id, x: p.x, y: p.y - 8, s: p.school }); }
        if (sp.hot) this.addFx(p, { hot: { hps: sp.hot.hps, dur: sp.hot.dur } }, p.id);
        if (sp.haste) this.addFx(p, { haste: { m: sp.haste.m, dur: sp.haste.dur } }, p.id);
      }
    }

    // ---------- efectos, dano y muertes ----------
    addFx(e, fx, src) {
      for (const k in fx) {
        const v = fx[k], cur = e.fx.find(f => f.k === k), nf = { k, until: this.t + v.dur, src, nt: this.t + 1 };
        if (v.dps) nf.dps = v.dps; if (v.m) nf.m = v.m; if (v.amp) nf.amp = v.amp; if (v.hps) nf.hps = v.hps;
        if (cur) Object.assign(cur, nf, { nt: cur.nt }); else e.fx.push(nf);
      }
    }
    fxv(e, k, prop, def) { const f = e.fx.find(x => x.k === k && x.until > this.t); return f ? (prop ? f[prop] : true) : def; }
    speedOf(e, base) {
      if (this.fxv(e, "stun") || this.fxv(e, "root")) return 0;
      return base * (e.spdm || 1) * this.fxv(e, "slow", "m", 1) * this.fxv(e, "haste", "m", 1);
    }
    tickFx(e) {
      const t = this.t; e.fx = e.fx.filter(f => f.until > t);
      for (const f of e.fx) {
        if (f.dps && t >= f.nt) { f.nt += 1; this.damage(e, f.dps, f.src, { dot: true }); }
        if (f.hps && t >= f.nt) { f.nt += 1; this.heal(e, f.hps); }
        if (e.dead) return;
      }
      if (e.shield > 0 && t > e.shieldUntil) e.shield = 0;
    }
    canHit(e) { return !e.dead && this.t >= (e.invUntil || 0) && !(e.school && this.inBase(e.x, e.y)); }
    heal(e, a) { if (e.dead) return; const before = e.hp; e.hp = Math.min(e.maxhp, e.hp + a); const got = Math.round(e.hp - before); if (got > 0) this.ev({ t: "heal", x: e.x, y: e.y - 10, a: got, id: e.id }); }
    damage(tg, raw, srcId, opt) {
      opt = opt || {}; if (tg.dead || this.t < (tg.invUntil || 0)) return 0;
      const src = this.players.get(srcId);
      let a = raw * (src ? src.pow : 1); if (tg.def) a *= 1 - tg.def; a *= 1 + this.fxv(tg, "curse", "amp", 0); a = Math.max(1, a);
      if (tg.shield > 0) { const ab = Math.min(tg.shield, a); tg.shield -= ab; a -= ab; if (tg.shield <= 0.01) tg.shield = 0; }
      a = Math.round(a); tg.hp -= a; tg.lastHurt = this.t;
      this.ev({ t: "hit", x: tg.x, y: tg.y - 10, a, id: tg.id, dot: opt.dot ? 1 : 0 });
      if (src && opt.steal && a > 0) this.heal(src, a * opt.steal);
      if (tg.hp <= 0) this.kill(tg, srcId);
      return a;
    }
    addXp(p, amt) {
      p.xp += amt;
      while (p.lvl < D.MAXLVL && p.xp >= D.xpNeed(p.lvl)) { p.xp -= D.xpNeed(p.lvl); p.lvl++; this.recalc(p); p.hp = p.maxhp; p.mp = p.maxmp; this.ev({ t: "lvl", id: p.id, x: p.x, y: p.y - 10, l: p.lvl, n: p.name }); }
      if (p.lvl >= D.MAXLVL) p.xp = 0;
    }
    dropItem(x, y, item) { item.id = "i" + this.idc++; this.drops.push({ id: item.id, x, y, item, until: this.t + 90 }); }
    kill(tg, srcId) {
      tg.dead = true; tg.hp = 0; tg.fx = []; tg.shield = 0;
      const killer = this.players.get(srcId);
      if (tg.type) {
        const d = D.MOBS[tg.type]; tg.respawnAt = this.t + 18 + this.rnd() * 8; this.ev({ t: "die", x: tg.x, y: tg.y, m: 1 });
        if (killer) {
          const g = d.gold[0] + Math.floor(this.rnd() * (d.gold[1] - d.gold[0] + 1)); killer.gold += g; this.addXp(killer, d.xp);
          this.ev({ t: "loot", to: killer.id, text: "+" + d.xp + " XP, +" + g + " de oro" });
          if (this.rnd() < d.drop) this.dropItem(tg.x, tg.y, D.rollItem(d.lvl, this.rnd));
        }
      } else {
        tg.deaths++; tg.respawnAt = this.t + 5; const loss = Math.floor(tg.gold * 0.1); tg.gold -= loss; tg.input = { mx: 0, my: 0 };
        this.ev({ t: "die", x: tg.x, y: tg.y, id: tg.id });
        if (killer && killer !== tg) { killer.kills++; killer.gold += loss; this.addXp(killer, 15 + tg.lvl * 10); this.ev({ t: "msg", text: killer.name + " derrotó a " + tg.name, k: 1 }); }
        else { const m = this.mobs.get(srcId); this.ev({ t: "msg", text: tg.name + " cayó ante " + (m ? D.MOBS[m.type].n : "las sombras") }); }
      }
    }

    // ---------- avance del tiempo ----------
    step(dt) {
      this.t += dt; const t = this.t;
      for (const p of this.players.values()) {
        if (p.isBot) this.thinkBot(p);
        if (p.dead) { if (t >= p.respawnAt) this.respawn(p); continue; }
        this.tickFx(p); if (p.dead) continue;
        const spd = this.speedOf(p, 62), len = Math.hypot(p.input.mx, p.input.my);
        p.moving = false;
        if (len > 0 && spd > 0) { const mx = p.input.mx / len, my = p.input.my / len; this.move(p, mx * spd * dt, my * spd * dt, false); p.dir = facing(mx, my); p.moving = true; }
        p.mp = Math.min(p.maxmp, p.mp + (2.5 + p.lvl * 0.25) * dt);
        if (t - p.lastHurt > 4 && p.hp < p.maxhp) p.hp = Math.min(p.maxhp, p.hp + p.maxhp * 0.012 * dt);
        if (!p.isBot && p.inv.length < MAXINV) for (let i = this.drops.length - 1; i >= 0; i--) { const dr = this.drops[i]; if (Math.abs(dr.x - p.x) < 10 && Math.abs(dr.y - p.y) < 10) { this.drops.splice(i, 1); p.inv.push(dr.item); this.ev({ t: "loot", to: p.id, text: "Recogiste: " + dr.item.name, rar: dr.item.rar }); if (p.inv.length >= MAXINV) break; } }
      }
      for (const m of this.mobs.values()) this.stepMob(m, dt);
      for (let i = this.proj.length - 1; i >= 0; i--) {
        const q = this.proj[i]; q.x += q.vx * dt; q.y += q.vy * dt; q.life -= dt;
        let end = q.life <= 0 || this.solidPx(q.x, q.y), hit = null;
        if (!end) {
          for (const p of this.players.values()) if (p.id !== q.o && this.canHit(p) && Math.hypot(p.x - q.x, p.y - 8 - q.y) < q.r + 6) { hit = p; break; }
          if (!hit) for (const m of this.mobs.values()) if (this.canHit(m) && Math.hypot(m.x - q.x, m.y - 8 - q.y) < q.r + 6) { hit = m; break; }
        }
        if (hit) { this.damage(hit, q.dmg, q.o, { steal: q.steal }); if (q.fx && !hit.dead) this.addFx(hit, q.fx, q.o); end = true; }
        if (end) { this.proj.splice(i, 1); this.ev({ t: "imp", x: q.x, y: q.y, s: q.s, h: hit ? 1 : 0 }); }
      }
      for (let i = this.zones.length - 1; i >= 0; i--) {
        const z = this.zones[i]; if (t < z.at) continue; this.zones.splice(i, 1);
        this.ev({ t: "zone", x: z.x, y: z.y, r: z.r, s: z.s, sl: z.sl });
        let total = 0; const owner = this.players.get(z.o);
        for (const p of this.players.values()) if (p.id !== z.o && this.canHit(p) && Math.hypot(p.x - z.x, p.y - 8 - z.y) <= z.r + 4) { total += this.damage(p, z.dmg, z.o); if (z.fx && !p.dead) this.addFx(p, z.fx, z.o); }
        for (const m of this.mobs.values()) if (this.canHit(m) && Math.hypot(m.x - z.x, m.y - 8 - z.y) <= z.r + 4) { total += this.damage(m, z.dmg, z.o); if (z.fx && !m.dead) this.addFx(m, z.fx, z.o); }
        if (z.heal && owner && !owner.dead) this.heal(owner, total * z.heal);
      }
      for (let i = this.drops.length - 1; i >= 0; i--) if (t > this.drops[i].until) this.drops.splice(i, 1);
      if (this.events.length > 400) this.events.splice(0, this.events.length - 300);
    }
    stepMob(m, dt) {
      const d = D.MOBS[m.type], t = this.t; m.moving = false;
      if (m.dead) { if (t >= m.respawnAt) { m.dead = false; m.hp = m.maxhp; m.x = m.sx; m.y = m.sy; m.tgt = null; m.fx = []; } return; }
      this.tickFx(m); if (m.dead) return;
      const spd = this.speedOf(m, d.spd); if (spd <= 0) return;
      let tg = m.tgt ? this.players.get(m.tgt) : null;
      if (tg && (!this.canHit(tg) || Math.hypot(tg.x - m.sx, tg.y - m.sy) > 190)) tg = null;
      if (!tg) { let bd = d.aggro; for (const p of this.players.values()) if (this.canHit(p)) { const dd = Math.hypot(p.x - m.x, p.y - m.y); if (dd < bd) { bd = dd; tg = p; } } }
      m.tgt = tg ? tg.id : null;
      let gx = null, gy = null, sp = spd;
      if (tg) {
        const dx = tg.x - m.x, dy = tg.y - m.y, dist = Math.hypot(dx, dy);
        if (dist > d.reach) { gx = tg.x; gy = tg.y; } else if (t >= m.atk) { m.atk = t + d.atkcd; this.damage(tg, d.dmg, m.id, {}); m.dir = facing(dx, dy); }
      } else if (Math.hypot(m.x - m.sx, m.y - m.sy) > 40) { gx = m.sx; gy = m.sy; }
      else { if (t > m.wt) { m.wt = t + 2 + this.rnd() * 4; m.wx = m.sx + (this.rnd() - 0.5) * 50; m.wy = m.sy + (this.rnd() - 0.5) * 50; } if (Math.hypot(m.wx - m.x, m.wy - m.y) > 3) { gx = m.wx; gy = m.wy; sp = spd * 0.5; } }
      if (gx !== null) { const dx = gx - m.x, dy = gy - m.y, dist = Math.hypot(dx, dy) || 1; this.move(m, dx / dist * sp * dt, dy / dist * sp * dt, true); m.dir = facing(dx, dy); m.moving = true; }
    }

    // ---------- bots (otros magos para probar el combate entre jugadores) ----------
    thinkBot(b) {
      const ai = b.ai || (b.ai = { wx: b.x, wy: b.y, wt: 0, strafe: 1, st: 0, lx: b.x, ly: b.y, lt: 0 });
      b.input = { mx: 0, my: 0 }; if (b.dead) return;
      const sp = D.SPELLS[b.school], t = this.t, inBase = this.inBase(b.x, b.y);
      let tgt = null, bd = 150;
      for (const p of this.players.values()) if (p !== b && this.canHit(p)) { const d = Math.hypot(p.x - b.x, p.y - b.y); if (d < bd) { bd = d; tgt = p; } }
      for (const m of this.mobs.values()) if (this.canHit(m)) { const d = Math.hypot(m.x - b.x, m.y - b.y); if (d < bd) { bd = d; tgt = m; } }
      if (b.hp < b.maxhp * 0.45) { const h = sp.findIndex(s => s.kind === "self" && (s.heal || s.hot || s.shield)); if (h >= 0 && t >= b.cd[h]) this.cast(b, h, b.x, b.y); }
      if (tgt && !inBase) {
        const dx = tgt.x - b.x, dy = tgt.y - b.y, d = bd || 1;
        if (t > ai.st) { ai.strafe = this.rnd() < 0.5 ? -1 : 1; ai.st = t + 1 + this.rnd() * 2; }
        b.input = d > 90 ? { mx: dx / d, my: dy / d } : d < 45 ? { mx: -dx / d, my: -dy / d } : { mx: -dy / d * ai.strafe, my: dx / d * ai.strafe };
        if (t >= b.cd[0]) this.cast(b, 0, tgt.x, tgt.y - 8);
        else if (this.rnd() < 0.05) { const k = 1 + Math.floor(this.rnd() * 3); if (sp[k].kind !== "self") this.cast(b, k, tgt.x, tgt.y - 8); }
      } else {
        if (t > ai.wt || Math.hypot(ai.wx - b.x, ai.wy - b.y) < 6 || (t - ai.lt > 1 && Math.hypot(b.x - ai.lx, b.y - ai.ly) < 2)) {
          const s = this.randSpot(false); ai.wx = s.x; ai.wy = s.y; ai.wt = t + 5 + this.rnd() * 6;
        }
        if (t - ai.lt > 1) { ai.lx = b.x; ai.ly = b.y; ai.lt = t; }
        const dx = ai.wx - b.x, dy = ai.wy - b.y, d = Math.hypot(dx, dy) || 1; b.input = { mx: dx / d, my: dy / d };
      }
    }

    // ---------- lo que ve cada jugador ----------
    exportProfile(id) {
      const p = this.players.get(id); if (!p) return null;
      return { name: p.name, school: p.school, lvl: p.lvl, xp: p.xp, gold: p.gold, kills: p.kills, deaths: p.deaths, inv: p.inv, equip: p.equip };
    }
    snapshot(id) {
      const me = this.players.get(id); if (!me) return null;
      const R = 280, near = e => Math.abs(e.x - me.x) < R && Math.abs(e.y - me.y) < R, t = this.t, r1 = v => Math.round(v * 10) / 10;
      const vis = p => ({ h: p.equip.head ? p.equip.head.color : null, b: p.equip.body ? p.equip.body.color : null, w: p.equip.weapon ? p.equip.weapon.color : null });
      const fxs = e => e.fx.filter(f => f.until > t).map(f => f.k);
      const ev = this.events.filter(e => e.seq > me.evCur && (e.to ? e.to === id : (e.t === "msg" || e.t === "lvl" || e.t === "chat" ? true : near(e)))); me.evCur = this.evSeq;
      return {
        t: r1(t), seed: this.seed,
        you: { id: me.id, name: me.name, school: me.school, x: r1(me.x), y: r1(me.y), dir: me.dir, hp: Math.round(me.hp), maxhp: me.maxhp, mp: Math.round(me.mp), maxmp: me.maxmp, lvl: me.lvl, xp: me.xp, need: D.xpNeed(me.lvl), gold: me.gold, kills: me.kills, deaths: me.deaths,
          inv: me.inv, equip: me.equip, gear: me.gear, cd: me.cd.map(c => Math.max(0, r1(c - t))), dead: me.dead, respIn: me.dead ? Math.max(0, r1(me.respawnAt - t)) : 0, invl: Math.max(0, r1(me.invUntil - t)), pow: r1(me.pow), def: r1(me.def), fx: fxs(me), sh: Math.round(me.shield), moving: me.moving, vis: vis(me), inBase: this.inBase(me.x, me.y) },
        players: [...this.players.values()].filter(p => p !== me && near(p)).map(p => ({ id: p.id, name: p.name, school: p.school, x: r1(p.x), y: r1(p.y), dir: p.dir, hp: Math.round(p.hp), maxhp: p.maxhp, lvl: p.lvl, dead: p.dead, moving: p.moving, fx: fxs(p), sh: p.shield > 0 ? 1 : 0, vis: vis(p), bot: p.isBot ? 1 : 0, cast: t - p.castT < 0.3 ? 1 : 0, inv: p.invUntil > t ? 1 : 0 })),
        mobs: [...this.mobs.values()].filter(m => !m.dead && near(m)).map(m => ({ id: m.id, type: m.type, x: r1(m.x), y: r1(m.y), dir: m.dir, hp: Math.round(m.hp), maxhp: m.maxhp, moving: m.moving, fx: fxs(m) })),
        proj: this.proj.filter(near).map(q => ({ id: q.id, x: r1(q.x), y: r1(q.y), r: q.r, s: q.s, sl: q.sl })),
        zones: this.zones.filter(near).map(z => ({ x: r1(z.x), y: r1(z.y), r: z.r, s: z.s, left: r1(z.at - t), total: r1(z.at - z.t0) })),
        drops: this.drops.filter(near).map(d => ({ id: d.id, x: r1(d.x), y: r1(d.y), rar: d.item.rar, color: d.item.color, slot: d.item.slot })),
        ev
      };
    }
  }
  return { World, TICK };
});
