// Cliente: controles, dibujo y menus. NO decide nada del juego: manda ordenes y dibuja lo que le llega.
(function () {
  "use strict";
  const D = ArcData, TS = D.TS, VW = 240, VH = 160, KEY = "arcanos_perfil_v1", RAR = D.RARITY;
  const $ = id => document.getElementById(id);
  const cvs = $("game"), g = cvs.getContext("2d"); g.imageSmoothingEnabled = false;
  const T = ArcRender.build();
  let net = null, S = null, map = null, mini = null, myId = null, parts = [], keys = {}, mouse = { x: VW / 2, y: VH / 2 }, cam = { x: 0, y: 0 }, lastIn = "", invJson = "", hudAt = 0, chosen = null, delArmed = false;
  const disp = new Map(), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), now = () => performance.now();
  const loadProf = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } };
  const saveProf = () => { if (net) try { localStorage.setItem(KEY, JSON.stringify(net.exportProfile())); } catch (e) {} };

  // ---------- menu: crear o continuar ----------
  function showMenu() {
    const p = loadProf(), box = $("menuBody"); $("menu").hidden = false; $("ui").hidden = true;
    if (p && D.SCHOOLS[p.school]) {
      const s = D.SCHOOLS[p.school];
      box.innerHTML = `<h2>Bienvenido de nuevo</h2><div class="card big" style="border-color:${s.color}"><canvas id="prev" width="64" height="96"></canvas><div><b id="pname"></b><br>${s.title} · Nivel ${p.lvl}<br><span class="dim">${p.kills || 0} derrotas · ${p.gold || 0} de oro</span></div></div>
        <button id="cont" class="go">Continuar</button><button id="newc" class="ghost">${delArmed ? "¿Seguro? Se borra tu mago para siempre" : "Crear otro personaje (borra el actual)"}</button>`;
      $("pname").textContent = p.name; preview($("prev"), p.school);
      $("cont").onclick = () => start(p);
      $("newc").onclick = () => { if (!delArmed) { delArmed = true; showMenu(); } else { try { localStorage.removeItem(KEY); } catch (e) {} delArmed = false; chosen = null; showMenu(); } };
    } else {
      box.innerHTML = `<h2>Crea tu mago</h2><p class="dim">Tu escuela de magia es para siempre: elegila con cuidado.</p><input id="nm" maxlength="14" placeholder="Nombre de tu mago" autocomplete="off">
        <div id="schools">${Object.keys(D.SCHOOLS).map(k => `<div class="card sc" data-s="${k}" style="--c:${D.SCHOOLS[k].color}"><canvas width="64" height="96"></canvas><b>${D.SCHOOLS[k].name}</b><span class="dim">${D.SCHOOLS[k].desc}</span><span class="sp">${D.SPELLS[k].map(x => x.n).join(" · ")}</span></div>`).join("")}</div>
        <button id="enter" class="go" disabled>Entrar al mundo</button>`;
      box.querySelectorAll(".sc").forEach(c => { preview(c.querySelector("canvas"), c.dataset.s); c.onclick = () => { chosen = c.dataset.s; box.querySelectorAll(".sc").forEach(x => x.classList.toggle("sel", x === c)); upd(); }; });
      const upd = () => { $("enter").disabled = !(chosen && $("nm").value.trim().length >= 2); };
      $("nm").oninput = upd; $("nm").onkeydown = e => { if (e.key === "Enter" && !$("enter").disabled) $("enter").click(); };
      $("enter").onclick = () => start({ name: $("nm").value.trim(), school: chosen, lvl: 1 });
    }
  }
  function preview(c, school) { const x = c.getContext("2d"); x.imageSmoothingEnabled = false; x.clearRect(0, 0, 64, 96); x.drawImage(ArcRender.wizard(school, {}, "down", 0), 0, 0, 64, 96); }

  // ---------- partida ----------
  function start(profile) {
    if (net) net.stop();
    net = ArcNet.local(profile, { bots: 7 }); myId = net.id; S = null; map = null; parts = []; disp.clear(); invJson = "";
    net.onSnapshot(s => { if (!map) { map = D.genMap(s.seed); buildMini(); } S = s; onEvents(s.ev); });
    $("menu").hidden = true; $("ui").hidden = false; $("deadBox").hidden = true; $("feed").innerHTML = "";
    const sp = D.SPELLS[profile.school], sc = D.SCHOOLS[profile.school];
    $("hotbar").innerHTML = sp.map((s, i) => `<div class="slot" data-i="${i}" style="--c:${sc.color}"><span class="k">${i + 1}</span><b>${s.n}</b><small>${s.mana} maná</small><div class="cd"></div></div>`).join("");
    $("hotbar").querySelectorAll(".slot").forEach(el => el.onclick = () => cast(+el.dataset.i));
    say("Bienvenido, " + profile.name + ". Salí de la base y cazá monstruos. ¡Cuidado con los otros magos!", "#ffe27a");
    saveProf(); resize();
  }
  function cast(slot) { if (net && S && !S.you.dead) net.send({ t: "cast", slot, tx: cam.x + mouse.x, ty: cam.y + mouse.y }); }
  function say(text, color) {
    const d = document.createElement("div"); d.textContent = text; d.style.color = color || "#d8d0b0"; const f = $("feed"); f.appendChild(d);
    while (f.children.length > 9) f.removeChild(f.firstChild); setTimeout(() => d.classList.add("old"), 9000);
  }

  // ---------- entrada ----------
  const typing = () => document.activeElement === $("chatIn");
  window.addEventListener("keydown", e => {
    if (typing()) { if (e.key === "Enter") { const v = $("chatIn").value; if (v.trim() && net) net.send({ t: "chat", text: v }); $("chatIn").value = ""; $("chatIn").blur(); e.preventDefault(); } else if (e.key === "Escape") $("chatIn").blur(); return; }
    if (!net || $("menu").hidden === false) return;
    const k = e.key.toLowerCase();
    if (k >= "1" && k <= "4") { cast(+k - 1); e.preventDefault(); return; }
    if (k === "i" || k === "e") { $("inv").hidden = !$("inv").hidden; invJson = ""; return; }
    if (k === "enter") { $("chatIn").focus(); e.preventDefault(); return; }
    if (k === "escape") { $("inv").hidden = true; return; }
    if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) { keys[k] = true; e.preventDefault(); }
  });
  window.addEventListener("keyup", e => { keys[e.key.toLowerCase()] = false; });
  window.addEventListener("blur", () => { keys = {}; });
  cvs.addEventListener("mousemove", e => { const r = cvs.getBoundingClientRect(); mouse.x = (e.clientX - r.left) * VW / r.width; mouse.y = (e.clientY - r.top) * VH / r.height; });
  cvs.addEventListener("mousedown", e => { if (e.button === 0) cast(0); else if (e.button === 2) cast(1); });
  cvs.addEventListener("contextmenu", e => e.preventDefault());
  function sendInput() {
    if (!net) return;
    const mx = ((keys.d || keys.arrowright) ? 1 : 0) - ((keys.a || keys.arrowleft) ? 1 : 0), my = ((keys.s || keys.arrowdown) ? 1 : 0) - ((keys.w || keys.arrowup) ? 1 : 0), s = mx + "," + my;
    if (s !== lastIn) { lastIn = s; net.send({ t: "input", mx, my }); }
  }
  window.addEventListener("resize", resize);
  function resize() { sc = Math.max(2, Math.floor(Math.min(innerWidth / VW, (innerHeight - 8) / VH))); $("stage").style.width = VW * sc + "px"; $("stage").style.height = VH * sc + "px"; lbl.width = VW * sc; lbl.height = VH * sc; }

  // ---------- efectos ----------
  const P = (o) => parts.push(Object.assign({ t0: now(), life: 500, vx: 0, vy: 0 }, o));
  const burst = (x, y, c, n, sp) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = (0.4 + Math.random()) * sp; P({ k: "dot", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c, life: 350 + Math.random() * 250 }); } };
  const ring = (x, y, r, c) => P({ k: "ring", x, y, r, c, life: 420 });
  const num = (x, y, text, c) => P({ k: "num", x: x + (Math.random() - 0.5) * 6, y, text, c, vy: -22, life: 900 });
  function onEvents(evs) {
    for (const e of evs || []) {
      const sc = e.s ? D.SCHOOLS[e.s] : null;
      switch (e.t) {
        case "cast": burst(e.x, e.y, sc.glow, 4, 24); break;
        case "hit": num(e.x, e.y, e.a === 0 ? "bloq" : "-" + e.a, e.id === myId ? "#ff6a5a" : e.dot ? "#ffa44a" : "#ffffff"); break;
        case "heal": num(e.x, e.y, "+" + e.a, "#7aff8a"); break;
        case "zone": ring(e.x, e.y, e.r, sc.color); burst(e.x, e.y, sc.glow, 12, 45); break;
        case "imp": burst(e.x, e.y, sc.color, e.h ? 7 : 4, 30); break;
        case "die": burst(e.x, e.y - 6, e.m ? "#cfcfcf" : "#ff9a8a", 12, 40); break;
        case "lvl": if (e.id === myId) { num(e.x, e.y - 8, "¡NIVEL " + e.l + "!", "#ffe27a"); say("Subiste al nivel " + e.l + ". ¡Más vida y poder!", "#ffe27a"); } else say(e.n + " subió al nivel " + e.l, "#b8a878"); break;
        case "msg": say(e.text, e.k ? "#ff9a8a" : "#d8d0b0"); break;
        case "loot": say(e.text, e.rar >= 1 ? RAR[e.rar].c : "#9ae89a"); break;
        case "sys": say(e.text, "#ffcc66"); break;
        case "chat": say(e.n + ": " + e.text, "#ffffff"); break;
        case "shield": ring(e.x, e.y, 14, sc.glow); break;
        case "resp": burst(e.x, e.y, "#ffffff", 10, 30); break;
      }
    }
  }

  // ---------- dibujo ----------
  function smooth(id, x, y, dt) {
    let d = disp.get(id); if (!d) { d = { x, y }; disp.set(id, d); }
    const k = Math.min(1, dt * 16); d.x += (x - d.x) * k; d.y += (y - d.y) * k; if (Math.abs(x - d.x) > 40) { d.x = x; d.y = y; } return d;
  }
  let L = [], sc = 4; const lbl = $("lbl"), lc = lbl.getContext("2d");
  function label(text, x, y, c) { L.push({ t: text, x: x * sc, y: y * sc, c, s: 12, a: 1 }); }
  function bar(x, y, w, v, c) { g.fillStyle = "#000"; g.fillRect(x - 1, y - 1, w + 2, 4); g.fillStyle = "#3a0e0e"; g.fillRect(x, y, w, 2); g.fillStyle = c; g.fillRect(x, y, Math.max(0, Math.min(1, v)) * w, 2); }
  const FXC = { burn: "#ff8a2a", poison: "#74d44e", slow: "#7fd8ff", root: "#8a6a3a", stun: "#ffe27a", curse: "#b36bff", haste: "#ffffff", hot: "#7aff8a" };
  function fxIcons(list, x, y) { list.forEach((k, i) => { g.fillStyle = "#000"; g.fillRect(x - list.length * 2 + i * 4 - 0.5, y - 0.5, 4, 4); g.fillStyle = FXC[k] || "#fff"; g.fillRect(x - list.length * 2 + i * 4, y, 3, 3); }); }
  function draw(t, dt) {
    g.fillStyle = "#101810"; g.fillRect(0, 0, VW, VH); L = [];
    if (!S || !map) { lc.clearRect(0, 0, lbl.width, lbl.height); return; }
    const y = S.you, me = smooth("me", y.x, y.y, dt);
    cam.x = Math.round(clamp(me.x - VW / 2, 0, map.w * TS - VW)); cam.y = Math.round(clamp(me.y - VH / 2, 0, map.h * TS - VH));
    const x0 = Math.floor(cam.x / TS), x1 = Math.ceil((cam.x + VW) / TS), y0 = Math.floor(cam.y / TS), y1 = Math.ceil((cam.y + VH) / TS), wf = Math.floor(t / 500) % 2;
    for (let ty = y0; ty < y1; ty++) for (let tx = x0; tx < x1; tx++) {
      if (tx < 0 || ty < 0 || tx >= map.w || ty >= map.h) continue;
      const v = map.t[ty * map.w + tx], px = tx * TS - cam.x, py = ty * TS - cam.y;
      let im; if (v === 0) im = T.grass[Math.floor(D.hash2(tx, ty, 3) * 3)]; else if (v === 1) im = T.tree; else if (v === 2) im = T.water[wf]; else if (v === 3) im = T.path; else if (v === 4) im = T.floor; else if (v === 5) im = T.fence; else if (v === 6) im = T.flower[(tx + ty) & 1]; else im = T.statue;
      g.drawImage(im, px, py);
    }
    for (const z of S.zones) { const c = D.SCHOOLS[z.s].color, k = 1 - z.left / Math.max(0.1, z.total); g.save(); g.globalAlpha = 0.12 + 0.25 * k; g.fillStyle = c; g.beginPath(); g.arc(z.x - cam.x, z.y - cam.y, z.r, 0, 7); g.fill(); g.globalAlpha = 0.8; g.strokeStyle = c; g.setLineDash([3, 3]); g.stroke(); g.restore(); }
    for (const d of S.drops) { const bob = Math.sin(t / 250 + d.x) * 1.5, c = RAR[d.rar].c, px = d.x - cam.x, py = d.y - cam.y - 4 + bob; g.fillStyle = "rgba(0,0,0,.3)"; g.fillRect(px - 3, d.y - cam.y, 6, 2); g.fillStyle = c; g.fillRect(px - 4, py - 4, 8, 8); g.fillStyle = d.color; g.fillRect(px - 3, py - 3, 6, 6); g.fillStyle = "rgba(255,255,255,.6)"; g.fillRect(px - 3, py - 3, 2, 2); if (d.rar >= 2) { g.fillStyle = c; g.fillRect(px + Math.sin(t / 150) * 6, py - 7 + Math.cos(t / 190) * 2, 1, 1); } }
    const ents = [];
    for (const m of S.mobs) ents.push({ k: "mob", e: m, y: m.y });
    for (const p of S.players) if (!p.dead) ents.push({ k: "pl", e: p, y: p.y });
    if (!y.dead) ents.push({ k: "me", e: y, y: me.y });
    ents.sort((a, b) => a.y - b.y);
    for (const o of ents) {
      const e = o.e, id = o.k === "me" ? "me" : e.id, d = o.k === "me" ? me : smooth(id, e.x, e.y, dt), px = Math.round(d.x - cam.x), py = Math.round(d.y - cam.y), fr = e.moving && Math.floor(t / 150) % 2 ? 1 : 0;
      g.fillStyle = "rgba(0,0,0,.3)"; g.beginPath(); g.ellipse(px, py, 6, 2.5, 0, 0, 7); g.fill();
      if (o.k === "mob") {
        const im = ArcRender.mob(e.type, fr); g.save(); if (e.dir === "left") { g.translate(px, 0); g.scale(-1, 1); g.drawImage(im, -10, py - 21); } else g.drawImage(im, px - 10, py - 21); g.restore();
        bar(px - 8, py - 27, 16, e.hp / e.maxhp, "#d04040"); label(D.MOBS[e.type].n, px, py - 30, "#e8c0a0"); fxIcons(e.fx, px, py - 36);
      } else {
        const sc = D.SCHOOLS[e.school], dim = e.inv || (o.k === "me" && y.invl > 0);
        g.save(); if (dim) g.globalAlpha = 0.55 + 0.25 * Math.sin(t / 80);
        g.drawImage(ArcRender.wizard(e.school, e.vis, e.dir, fr), px - 8, py - 22 - (fr ? 0 : 0)); g.restore();
        if (e.sh) { g.save(); g.strokeStyle = sc.glow; g.globalAlpha = 0.6 + 0.2 * Math.sin(t / 120); g.beginPath(); g.ellipse(px, py - 10, 9, 12, 0, 0, 7); g.stroke(); g.restore(); }
        const hp = o.k === "me" ? y.hp / y.maxhp : e.hp / e.maxhp;
        bar(px - 8, py - 30, 16, hp, o.k === "me" ? "#5ad05a" : "#d04040"); label((o.k === "me" ? "" : "Nv" + e.lvl + " ") + e.name, px, py - 33, o.k === "me" ? "#ffe27a" : e.bot ? "#e8e8ff" : "#ffd0d0"); fxIcons(e.fx, px, py - 39);
      }
    }
    for (const q of S.proj) { const c = D.SCHOOLS[q.s], px = q.x - cam.x, py = q.y - cam.y; g.save(); g.globalAlpha = 0.35; g.fillStyle = c.color; g.beginPath(); g.arc(px, py, q.r * 2, 0, 7); g.fill(); g.globalAlpha = 1; g.fillStyle = c.color; g.beginPath(); g.arc(px, py, q.r, 0, 7); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(px, py, q.r * 0.45, 0, 7); g.fill(); g.restore(); }
    const tn = now();
    parts = parts.filter(p => tn - p.t0 < p.life);
    for (const p of parts) {
      const k = (tn - p.t0) / p.life, px = p.x + p.vx * (tn - p.t0) / 1000 - cam.x, py = p.y + p.vy * (tn - p.t0) / 1000 - cam.y;
      g.save(); g.globalAlpha = 1 - k;
      if (p.k === "dot") { g.fillStyle = p.c; g.fillRect(px, py, 2, 2); }
      else if (p.k === "ring") { g.strokeStyle = p.c; g.lineWidth = 2 * (1 - k) + 0.5; g.beginPath(); g.arc(px, py, p.r * (0.3 + 0.7 * k), 0, 7); g.stroke(); }
      else L.push({ t: p.text, x: px * sc, y: py * sc, c: p.c, s: p.text.length > 5 ? 16 : 14, a: 1 - k });
      g.restore();
    }
    if (y.inBase) { g.fillStyle = "rgba(255,255,255,.0)"; }
    const vg = g.createRadialGradient(VW / 2, VH / 2, 60, VW / 2, VH / 2, 150); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,20,.35)"); g.fillStyle = vg; g.fillRect(0, 0, VW, VH);
    lc.clearRect(0, 0, lbl.width, lbl.height); lc.textAlign = "center"; lc.lineJoin = "round";
    for (const l of L) { lc.globalAlpha = l.a; lc.font = "bold " + l.s + "px Georgia"; lc.lineWidth = 3; lc.strokeStyle = "rgba(0,0,0,.9)"; lc.strokeText(l.t, l.x, l.y); lc.fillStyle = l.c; lc.fillText(l.t, l.x, l.y); }
    lc.globalAlpha = 1;
  }
  function buildMini() { mini = document.createElement("canvas"); mini.width = map.w; mini.height = map.h; const m = mini.getContext("2d"), col = ["#5a9a40", "#2f6a30", "#3a70c0", "#b89a5a", "#c8c0b0", "#7a5a3a", "#5a9a40", "#8a8478"]; for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) { m.fillStyle = col[map.t[y * map.w + x]]; m.fillRect(x, y, 1, 1); } }

  // ---------- interfaz (HTML) ----------
  const tip = it => it.name + "\n" + RAR[it.rar].n + " · nivel " + it.lvl + "\n" + Object.keys(it.stats).map(k => "+" + it.stats[k] + D.STAT_U[k] + " " + D.STAT_N[k]).join("\n");
  const itemHtml = (it, extra) => `<div class="it" ${extra || ""} title="${tip(it)}"><i style="background:${it.color};border-color:${RAR[it.rar].c}"></i><b style="color:${RAR[it.rar].c}">${it.name}</b><small>${Object.keys(it.stats).map(k => "+" + it.stats[k] + D.STAT_U[k] + " " + D.STAT_N[k]).join(" · ")}</small></div>`;
  function hud(t) {
    if (!S || t < hudAt) return; hudAt = t + 90; const y = S.you, sc = D.SCHOOLS[y.school];
    $("hName").textContent = y.name; $("hInfo").textContent = sc.title + " · Nivel " + y.lvl; $("hInfo").style.color = sc.color;
    $("hpF").style.width = 100 * y.hp / y.maxhp + "%"; $("mpF").style.width = 100 * y.mp / y.maxmp + "%"; $("xpF").style.width = (y.lvl >= D.MAXLVL ? 100 : 100 * y.xp / y.need) + "%";
    $("hpT").textContent = y.hp + "/" + y.maxhp; $("mpT").textContent = y.mp + "/" + y.maxmp;
    $("hGold").textContent = "Oro " + y.gold + " · Derrotas " + y.kills; $("safe").hidden = !y.inBase;
    $("hotbar").querySelectorAll(".slot").forEach((el, i) => { const sp = D.SPELLS[y.school][i]; el.querySelector(".cd").style.height = (y.cd[i] > 0 ? 100 * y.cd[i] / sp.cd : 0) + "%"; el.classList.toggle("nomana", y.mp < sp.mana); });
    $("deadBox").hidden = !y.dead; if (y.dead) $("deadT").textContent = Math.ceil(y.respIn) + " s";
    const j = JSON.stringify([y.inv, y.equip, y.gear, y.pow, y.def, y.maxhp, y.maxmp]);
    if (!$("inv").hidden && j !== invJson) { invJson = j; renderInv(); }
    const mc = $("mini").getContext("2d"); mc.drawImage(mini, 0, 0); mc.fillStyle = "#c0392b"; for (const m of S.mobs) mc.fillRect(m.x / TS, m.y / TS, 1, 1);
    mc.fillStyle = "#ff9a3a"; for (const p of S.players) mc.fillRect(p.x / TS - 1, p.y / TS - 1, 2, 2); mc.fillStyle = "#fff"; mc.fillRect(y.x / TS - 1, y.y / TS - 1, 3, 3);
    mc.strokeStyle = "rgba(255,255,255,.5)"; mc.strokeRect(cam.x / TS, cam.y / TS, VW / TS, VH / TS);
  }
  function renderInv() {
    const y = S.you;
    $("eq").innerHTML = D.SLOTS.map(sl => { const it = y.equip[sl]; return `<div class="eslot"><span>${D.SLOT_N[sl]}</span>${it ? itemHtml(it, `data-un="${sl}"`) : '<div class="empty">—</div>'}</div>`; }).join("");
    $("bag").innerHTML = y.inv.length ? y.inv.map(it => itemHtml(it, `data-eq="${it.id}"`).replace("</div>", `<u data-del="${it.id}" title="Tirar">×</u></div>`)).join("") : '<div class="empty">Tu mochila está vacía. Los monstruos dejan objetos.</div>';
    $("stats").textContent = `Poder +${Math.round((y.pow - 1) * 100)}%  ·  Defensa ${Math.round(y.def * 100)}%  ·  Vida ${y.maxhp}  ·  Maná ${y.maxmp}`;
  }
  $("inv").addEventListener("click", e => {
    const del = e.target.closest("[data-del]"), eq = e.target.closest("[data-eq]"), un = e.target.closest("[data-un]"); if (!net) return;
    if (del) net.send({ t: "discard", id: del.dataset.del }); else if (eq) net.send({ t: "equip", id: eq.dataset.eq }); else if (un) net.send({ t: "unequip", slot: un.dataset.un });
    invJson = "";
  });
  $("invBtn").onclick = () => { $("inv").hidden = !$("inv").hidden; invJson = ""; };

  let last = now();
  function frame() {
    const t = now(), dt = Math.min(0.1, (t - last) / 1000); last = t;
    sendInput(); draw(t, dt); hud(t); requestAnimationFrame(frame);
  }
  setInterval(saveProf, 5000); window.addEventListener("beforeunload", saveProf);
  window.ARC = { get net() { return net; }, get S() { return S; }, cast, start, showMenu };
  resize(); showMenu(); requestAnimationFrame(frame);
})();
