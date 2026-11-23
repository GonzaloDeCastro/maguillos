// Cliente: controles, dibujo y menus. NO decide nada del juego: manda ordenes y dibuja lo que le llega.
(function () {
  "use strict";
  const D = ArcData, TS = D.TS, VW = 384, VH = 240, KEY = "arcanos_perfil_v1", RAR = D.RARITY;
  const $ = id => document.getElementById(id);
  const cvs = $("game"), g = cvs.getContext("2d"), RES = 2; cvs.width = 384 * RES; cvs.height = 240 * RES; g.imageSmoothingEnabled = false;
  const T = ArcRender.build(), esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const CLAN = [{ n: "Clan Fénix", c: "#ff7a6a" }, { n: "Clan Cuervo", c: "#6ab4ff" }];
  let net = null, S = null, map = null, mapKey = "", mini = null, myId = null, mode = "coop", curProf = null, curTeam = 0, parts = [], keys = {}, mouse = { x: VW / 2, y: VH / 2 }, cam = { x: 0, y: 0 }, lastIn = "", invJson = "", partyJson = "", hudAt = 0, chosen = null, delArmed = null, endShown = false, hotJson = "", deadKey = "", L = [], sc = 4;
  const disp = new Map(), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), now = () => performance.now();
  const KEY2 = "arcanos_personajes_v2", MAXCHARS = 6, uid = () => "c" + Math.random().toString(36).slice(2, 9);
  const loadOld = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } };
  function loadAll() {
    try { const d = JSON.parse(localStorage.getItem(KEY2)); if (d && Array.isArray(d.list)) return d; } catch (e) {}
    const d = { list: [] }, old = loadOld(); if (old && D.SCHOOLS[old.school]) { old.id = uid(); d.list.push(old); } return d;     // pasa tu mago anterior a la nueva lista
  }
  const writeAll = d => { try { localStorage.setItem(KEY2, JSON.stringify(d)); } catch (e) {} };
  const saveProf = () => { if (net && mode === "coop" && curProf) { const p = net.exportProfile(); if (p) { const d = loadAll(), i = d.list.findIndex(x => x.id === curProf.id); if (i >= 0) { Object.assign(d.list[i], p); Object.assign(curProf, p); writeAll(d); } } } };

  // ---------- menu: tus magos, crear uno nuevo, y elegir modo ----------
  const styleBtn = () => { const b = $("aStyle"); if (b) b.textContent = ArcPixel.enabled ? "✦ Estilo: nuevo" : "✦ Estilo: clásico"; };
  $("aStyle").onclick = () => { ArcPixel.setEnabled(!ArcPixel.enabled); styleBtn(); if (!$("pvLook") && $("menu").hidden === false) showMenu(); };
  styleBtn();
  document.addEventListener("click", e => { if (e.target.closest("button, .card")) ArcAudio.sfx("click"); });
  function showMenu(creating) {
    ArcAudio.music("world");
    const d = loadAll(), box = $("menuBody"); $("menu").hidden = false; $("ui").hidden = true; if (net) { net.stop(); net = null; S = null; }
    if (d.list.length && !creating) {
      box.innerHTML = `<h2>Tus magos</h2><p class="dim">Elegí con cuál jugar. Cada uno tiene su escuela, su nivel y su equipo.</p><div class="chars">${d.list.map(p => { const s = D.SCHOOLS[p.school]; return `<div class="card big" data-id="${p.id}" style="--c:${s.color};border-color:${s.color}"><canvas width="64" height="96"></canvas><div><b class="pn" style="color:#fff"></b><br>${s.title} · Nivel ${p.lvl}${p.lvl >= D.MAXLVL ? " ★" : ""}<br><span class="dim">${p.kills || 0} derrotas · ${p.gold || 0} de oro</span></div><button class="ghost del" data-del="${p.id}">${delArmed === p.id ? "¿Seguro? Se borra" : "Borrar"}</button></div>`; }).join("")}</div>
        ${d.list.length < MAXCHARS ? `<button id="newc" class="go">Crear otro mago</button>` : `<p class="dim">Llegaste al máximo de ${MAXCHARS} magos. Borrá uno para crear otro.</p>`}`;
      box.querySelectorAll(".chars .card").forEach((c, i) => { c.querySelector(".pn").textContent = d.list[i].name; preview(c.querySelector("canvas"), d.list[i].school, d.list[i].look); });
      box.querySelectorAll(".chars .card").forEach(c => c.onclick = e => {
        const del = e.target.closest("[data-del]"); if (del) { e.stopPropagation(); if (delArmed !== del.dataset.del) { delArmed = del.dataset.del; showMenu(); } else { d.list = d.list.filter(x => x.id !== delArmed); writeAll(d); delArmed = null; showMenu(); } return; }
        delArmed = null; showModes(d.list.find(x => x.id === c.dataset.id));
      });
      if ($("newc")) $("newc").onclick = () => { delArmed = null; showMenu(true); };
    } else {
      const O = ArcPixel.OPT, opt = (label, key, items, sw) => `<div class="opt"><span>${label}</span><div class="chips" data-k="${key}">${items.map((it, i) => sw ? `<i class="sw" data-i="${i}" style="background:${it}"></i>` : `<b class="chip" data-i="${i}">${it}</b>`).join("")}</div></div>`;
      curLook = Object.assign({}, ArcPixel.DEF); pvDir = "down";
      box.innerHTML = `<h2>Crea tu mago</h2><div id="cwrap"><div id="cleft"><canvas id="pvLook" width="240" height="300"></canvas><span class="dim" style="font-size:11px">Clic en el mago para girarlo</span><button id="rndLook" class="ghost">Aspecto aleatorio</button></div><div id="cright"><input id="nm" maxlength="14" placeholder="Nombre de tu mago" autocomplete="off"><h3>Escuela <span class="dim" style="font-weight:normal">(es para siempre)</span></h3>
        <div id="schools">${Object.keys(D.SCHOOLS).map(k => `<div class="card sc" data-s="${k}" style="--c:${D.SCHOOLS[k].color}"><canvas width="64" height="96"></canvas><b>${D.SCHOOLS[k].name}</b><span class="dim">${D.SCHOOLS[k].desc}</span><span class="sp">${D.SPELLS[k].map(x => x.n).join(" · ")}</span></div>`).join("")}</div>
        <h3>Aspecto</h3>${opt("Género", "g", O.gender)}${opt("Piel", "s", O.skin, 1)}${opt("Ojos", "e", O.eyes, 1)}${opt("Peinado", "hs", O.hairS)}${opt("Color de pelo", "hc", O.hairC, 1)}${opt("Adorno", "x", O.extra)}</div></div>
        <button id="enter" class="go" disabled>Crear mago</button>${d.list.length ? `<button id="cancel" class="ghost">Volver a mis magos</button>` : ""}`;
      chosen = null;
      const syncOpts = () => box.querySelectorAll(".chips").forEach(ch => ch.querySelectorAll("[data-i]").forEach(el => el.classList.toggle("sel", +el.dataset.i === curLook[ch.dataset.k])));
      box.querySelectorAll(".chips").forEach(ch => ch.onclick = e => { const el = e.target.closest("[data-i]"); if (el) { curLook[ch.dataset.k] = +el.dataset.i; syncOpts(); } });
      $("rndLook").onclick = () => { curLook = ArcPixel.random(Math.random); syncOpts(); };
      $("pvLook").onclick = () => { pvDir = { down: "right", right: "up", up: "left", left: "down" }[pvDir]; };
      syncOpts(); startPreview($("pvLook"));
      box.querySelectorAll(".sc").forEach(c => { preview(c.querySelector("canvas"), c.dataset.s, null); c.onclick = () => { chosen = c.dataset.s; box.querySelectorAll(".sc").forEach(x => x.classList.toggle("sel", x === c)); upd(); }; });
      const upd = () => { $("enter").disabled = !(chosen && $("nm").value.trim().length >= 2); };
      $("nm").oninput = upd; $("nm").onkeydown = e => { if (e.key === "Enter" && !$("enter").disabled) $("enter").click(); };
      $("enter").onclick = () => { const p2 = { id: uid(), name: $("nm").value.trim(), school: chosen, lvl: 1, look: Object.assign({}, curLook) }; d.list.push(p2); writeAll(d); showModes(p2); };
      if ($("cancel")) $("cancel").onclick = () => showMenu();
    }
  }
  function preview(c, school, look) {
    if (ArcPixel.has(school)) { const x = c.getContext("2d"); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); ArcPixel.draw(x, school, look, {}, { x: c.width / 2, y: c.height - 4, dir: "down", t: 0, scale: c.height / 60 }); return; }
    const x = c.getContext("2d"); x.imageSmoothingEnabled = false; x.clearRect(0, 0, 64, 96); const im = ArcRender.wizard(school, {}, "down", 0, 0), k = Math.min(64 / (im.gw || im.width), 96 / (im.gh || im.height)), w = (im.gw || im.width) * k, h = (im.gh || im.height) * k; x.imageSmoothingEnabled = !!im.gw; x.drawImage(im, (64 - w) / 2, 96 - h, w, h); }
  let curLook = null, pvDir = "down", pvRaf = 0;
  function startPreview(cv) {                               // vista previa animada del aspecto
    cancelAnimationFrame(pvRaf); const x = cv.getContext("2d");
    const loop = () => {
      if (!cv.isConnected) return; const t = performance.now(), school = chosen || "fuego";
      x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height);
      if (ArcPixel.has(school)) ArcPixel.draw(x, school, curLook, {}, { x: cv.width / 2, y: cv.height - 22, dir: pvDir, t, moving: Math.floor(t / 4000) % 2 === 1, cast: false, scale: 4.6 });
      else { const im = ArcRender.wizard(school, {}, pvDir, 0, 0), k = 5.4, iw = im.gw || im.width, ih = im.gh || im.height; x.imageSmoothingEnabled = false; x.drawImage(im, cv.width / 2 - iw * k / 2, cv.height - 26 - ih * k, iw * k, ih * k); }
      pvRaf = requestAnimationFrame(loop);
    }; loop();
  }
  function showModes(profile) {
    const box = $("menuBody"), s = D.SCHOOLS[profile.school], maxed = profile.lvl >= D.MAXLVL; $("menu").hidden = false; $("ui").hidden = true;
    const lock = `<span class="need">Requiere nivel máximo (${D.MAXLVL}). Tu nivel: ${profile.lvl}. Subí de nivel en la campaña.</span>`;
    box.innerHTML = `<h2>Elegí cómo jugar</h2><p class="dim">${esc(profile.name)} · ${s.title} · Nivel ${profile.lvl}</p>
      <div id="modes">
        <div class="card mode" data-m="coop"><b>Campaña cooperativa</b><span class="dim">El mundo común. Subí de nivel tranquilo, cazá monstruos, juntá objetos y mejorá tu mago. Formá un grupo de <b>3 escuelas distintas</b> para entrar a la mazmorra y vencer al jefe.</span><span class="sp">Tu progreso se guarda · sin combate entre magos</span></div>
        <div class="card mode ${maxed ? "" : "locked"}" data-m="dm"><b>Todos contra todos</b><span class="dim">Arena de combate. Cada mago pelea por su cuenta. Gana quien llegue primero a 15 derrotas o tenga más a los 5 minutos.</span>${maxed ? `<span class="sp">Con todos tus poderes · reaparecés al instante</span>` : lock}</div>
        <div class="card mode ${maxed ? "" : "locked"}" data-m="team"><b>Clan contra clan</b><span class="dim">4 contra 4. Jugás solo con magos de tu clan contra el otro. Gana el clan con más derrotas.</span>${maxed ? `<span class="sp">Elegí tu clan:</span>
          <div class="clans"><button data-t="0" style="border-color:${CLAN[0].c};color:${CLAN[0].c}">${CLAN[0].n}</button><button data-t="1" style="border-color:${CLAN[1].c};color:${CLAN[1].c}">${CLAN[1].n}</button></div>` : lock}</div>
      </div><button id="back" class="ghost">Volver a mis magos</button>`;
    box.querySelectorAll(".mode").forEach(c => c.onclick = e => { const m = c.dataset.m; if (c.classList.contains("locked")) return; if (m === "team") { const tb = e.target.closest("button[data-t]"); if (tb) start(profile, "team", +tb.dataset.t); } else start(profile, m, null); });
    $("back").onclick = () => showMenu();
  }

  // ---------- partida ----------
  function start(profile, md, team) {
    if (md !== "coop" && profile.lvl < D.MAXLVL) { showModes(profile); return; }
    if (net) net.stop(); $("pauseBox").hidden = true;
    mode = md; curProf = profile; curTeam = team || 0; endShown = false; partyJson = "";
    net = ArcNet.local(profile, { mode: md, team: curTeam, seed: md === "coop" ? 1337 : 100 + Math.floor(Math.random() * 9000) }); myId = net.id; S = null; map = null; mapKey = ""; parts = []; disp.clear(); invJson = "";
    net.onSnapshot(s => { const k = s.mapk.k + s.mapk.s; if (!map || k !== mapKey) { mapKey = k; map = D.genMapFor(s.mapk.k, s.mapk.s); buildMini(); disp.clear(); } S = s; ArcAudio.music(s.z === 1 ? "dungeon" : mode === "coop" ? "world" : "arena"); onEvents(s.ev); });
    $("menu").hidden = true; $("ui").hidden = false; $("deadBox").hidden = true; $("endBox").hidden = true; $("feed").innerHTML = ""; $("inv").hidden = true; $("party").hidden = true;
    const sch = D.SCHOOLS[profile.school]; $("lvlB").hidden = true; $("lvlB").classList.remove("on"); hotJson = ""; $("deadBox").className = ""; deadKey = "";
    $("hotbar").innerHTML = [0, 1, 2, 3].map(i => `<div class="slot" data-i="${i}" style="--c:${sch.color}"><span class="k">${i + 1}</span><b></b><small></small><em></em><div class="cd"></div></div>`).join("");
    $("hotbar").querySelectorAll(".slot").forEach(el => el.onclick = () => cast(+el.dataset.i));
    $("invBtn").hidden = md !== "coop"; $("partyBtn").hidden = md !== "coop";
    $("help").textContent = md === "coop" ? "WASD: moverse · Clic: hechizo 1 · Clic der.: hechizo 2 · 1-4: hechizos · E: portal · G: grupo · I: mochila · Enter: chat" : "WASD: moverse · Clic: hechizo 1 · Clic der.: hechizo 2 · 1-4: hechizos hacia el mouse · Enter: chat";
    cvs.style.cursor = "url(" + ArcRender.cursorUrl(profile.school) + ") 16 16, crosshair";
    say(md === "coop" ? "Mundo cooperativo: invitá magos con la tecla G y usá el portal (E) con un grupo de 3 escuelas distintas." : md === "dm" ? "¡Todos contra todos! Gana quien llegue a 15 derrotas." : "¡Clan contra clan! Tu clan: " + CLAN[curTeam].n + ".", "#ffe27a");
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
    const k = e.key.toLowerCase(); if (k === "m") { ArcAudio.setMusic(); return; } if (k === "n") { ArcAudio.setSfx(); return; } if (!$("pauseBox").hidden) { if (k === "escape") togglePause(false); return; }
    if (k >= "1" && k <= "4") { cast(+k - 1); e.preventDefault(); return; }
    if (k === "e") { net.send({ t: "use" }); return; }
    if (k === "i" && mode === "coop") { $("inv").hidden = !$("inv").hidden; invJson = ""; return; }
    if (k === "g" && mode === "coop") { $("party").hidden = !$("party").hidden; partyJson = ""; return; }
    if (k === "enter") { $("chatIn").focus(); e.preventDefault(); return; }
    if (k === "escape") { if (!$("inv").hidden || !$("party").hidden) { $("inv").hidden = true; $("party").hidden = true; } else togglePause(); return; }
    if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) { keys[k] = true; e.preventDefault(); }
  });
  window.addEventListener("keyup", e => { keys[e.key.toLowerCase()] = false; });
  window.addEventListener("blur", () => { keys = {}; });
  cvs.addEventListener("mousemove", e => { const r = cvs.getBoundingClientRect(); mouse.x = (e.clientX - r.left) * VW / r.width; mouse.y = (e.clientY - r.top) * VH / r.height; });
  cvs.addEventListener("mousedown", e => { if (e.button === 0) cast(0); else if (e.button === 2) cast(1); });
  cvs.addEventListener("contextmenu", e => e.preventDefault());
  function togglePause(force) {
    const on = force === undefined ? $("pauseBox").hidden : force; $("pauseBox").hidden = !on; if (net) net.pause(on); if (on) { keys = {}; lastIn = ""; net && net.send({ t: "input", mx: 0, my: 0 }); }
  }
  $("pResume").onclick = () => togglePause(false);
  $("pSwitch").onclick = () => { saveProf(); togglePause(false); $("endBox").hidden = true; showMenu(); };
  $("pQuit").onclick = () => {
    saveProf(); togglePause(false); const nm = curProf ? curProf.name : "mago"; if (net) { net.stop(); net = null; S = null; } $("ui").hidden = true; $("menu").hidden = false;
    $("menuBody").innerHTML = `<h2>¡Hasta pronto, ${esc(nm)}!</h2><p class="dim">Tu progreso quedó guardado. Ya podés cerrar esta pestaña.</p><button id="again2" class="go">Volver a entrar</button>`; $("again2").onclick = () => showMenu(); try { window.close(); } catch (e) {}
  };
  function sendInput() {
    if (!net) return;
    const mx = ((keys.d || keys.arrowright) ? 1 : 0) - ((keys.a || keys.arrowleft) ? 1 : 0), my = ((keys.s || keys.arrowdown) ? 1 : 0) - ((keys.w || keys.arrowup) ? 1 : 0), s = mx + "," + my;
    if (s !== lastIn) { lastIn = s; net.send({ t: "input", mx, my }); }
  }
  const lbl = $("lbl"), lc = lbl.getContext("2d");
  window.addEventListener("resize", resize);
  function resize() { sc = Math.max(2, Math.floor(Math.min(innerWidth / VW, (innerHeight - 8) / VH) * 4) / 4); $("stage").style.width = Math.round(VW * sc) + "px"; $("stage").style.height = Math.round(VH * sc) + "px"; lbl.width = Math.round(VW * sc); lbl.height = Math.round(VH * sc); }

  // ---------- efectos ----------
  const P = o => parts.push(Object.assign({ t0: now(), life: 500, vx: 0, vy: 0 }, o));
  const burst = (x, y, c, n, sp) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = (0.4 + Math.random()) * sp; P({ k: "dot", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c, life: 350 + Math.random() * 250 }); } };
  const ring = (x, y, r, c) => P({ k: "ring", x, y, r, c, life: 420 });
  const num = (x, y, text, c) => P({ k: "num", x: x + (Math.random() - 0.5) * 6, y, text, c, vy: -22, life: 900 });
  function sound(e) {
    const A = ArcAudio;
    switch (e.t) {
      case "cast": A.sfx("cast_" + e.s); break; case "hit": A.sfx(e.id === myId ? "hurt" : "hit"); break; case "heal": A.sfx("heal"); break;
      case "zone": A.sfx("zone"); break; case "imp": A.sfx("imp"); break; case "shield": A.sfx("shield"); break; case "claw": A.sfx("claw"); break;
      case "shape": A.sfx("shape"); break; case "raise": A.sfx("raise"); break; case "revive": A.sfx("revive"); break; case "loot": A.sfx("loot"); break;
      case "die": A.sfx(e.ks ? "die_" + e.ks : "die_default"); break; case "lvl": if (e.id === myId) A.sfx("levelup"); break; case "resp": if (e.id === myId && e.z !== undefined && S && mode === "coop") A.sfx("portal"); break;
    }
  }
  function onEvents(evs) {
    for (const e of evs || []) {
      sound(e);
      const s = e.s ? D.SCHOOLS[e.s] : null;
      switch (e.t) {
        case "cast": burst(e.x, e.y, s.glow, 4, 24); break;
        case "hit": num(e.x, e.y, e.a === 0 ? "bloq" : "-" + e.a, e.id === myId ? "#ff6a5a" : e.dot ? "#ffa44a" : "#ffffff"); break;
        case "heal": num(e.x, e.y, "+" + e.a, "#7aff8a"); break;
        case "zone": ring(e.x, e.y, e.r, s.color); burst(e.x, e.y, s.glow, 12, 45); break;
        case "imp": burst(e.x, e.y, s.color, e.h ? 7 : 4, 30); break;
        case "die": deathFx(e); break;
        case "lvl": levelUp(e); break;
        case "claw": { const a = Math.atan2(e.dy, e.dx); for (let i = 0; i < 3; i++) { const o = (i - 1) * 4; P({ k: "slash", x: e.x - e.dy * o, y: e.y + e.dx * o, a, life: 260 }); } burst(e.x, e.y, "#ffffff", 5, 30); break; }
        case "shape": burst(e.x, e.y, "#7aff8a", 14, 40); ring(e.x, e.y, 14, "#7aff8a"); break;
        case "glow": burst(e.x, e.y - 6, "#ffffff", 8, 24); ring(e.x, e.y, 10, "#fff6a0"); break;
        case "revive": for (let i = 0; i < 18; i++) P({ k: "dot", x: e.x + (Math.random() - 0.5) * 14, y: e.y + 8, vx: 0, vy: -30 - Math.random() * 40, c: i % 2 ? "#fff6a0" : "#ffffff", life: 700 + Math.random() * 300 }); ring(e.x, e.y + 6, 16, "#fff6a0"); ring(e.x, e.y + 6, 26, "#ffe27a"); break;
        case "raise": for (let i = 0; i < 12; i++) P({ k: "dot", x: e.x + (Math.random() - 0.5) * 10, y: e.y, vx: 0, vy: -20 - Math.random() * 25, c: i % 2 ? "#b36bff" : "#6aff8a", life: 700 }); ring(e.x, e.y, 12, "#b36bff"); break;
        case "aura": ring(e.x, e.y + 8, e.r, "#ff8a2a"); break;
        case "msg": say(e.text, e.k ? "#ff9a8a" : "#d8d0b0"); break;
        case "loot": say(e.text, e.rar >= 1 ? RAR[e.rar].c : "#9ae89a"); break;
        case "sys": say(e.text, "#ffcc66"); break;
        case "chat": say(e.n + ": " + e.text, "#ffffff"); break;
        case "shield": ring(e.x, e.y, 14, s.glow); break;
        case "resp": burst(e.x, e.y, "#ffffff", 10, 30); break;
      }
    }
  }

  // cada escuela deja una muerte distinta: fuego reduce a cenizas, hielo congela y estalla, oscuridad absorbe el alma, luz se disuelve en luz, druida florece
  const rnd = Math.random;
  function deathFx(e) {
    const x = e.x, y = e.y - 6, T = now();
    if (e.m && e.k) P({ k: "ghost", type: e.k, dir: e.d, sch: e.ks, x: e.x, y: e.y, life: 950 });
    switch (e.ks) {
      case "fuego":
        for (let i = 0; i < 22; i++) P({ k: "dot", x: x + (rnd() - 0.5) * 12, y: y + rnd() * 8, vx: (rnd() - 0.5) * 22, vy: -28 - rnd() * 50, c: ["#ff7a2a", "#ffd24a", "#ff3a1a"][i % 3], life: 700 + rnd() * 700 });
        for (let i = 0; i < 8; i++) P({ k: "dot", x: x + (rnd() - 0.5) * 12, y: y + 4, vx: (rnd() - 0.5) * 14, vy: -10 - rnd() * 18, c: "#6a6460", life: 1100 + rnd() * 600 });
        ring(x, y + 6, 16, "#ff7a2a"); break;
      case "hielo":
        for (let i = 0; i < 16; i++) P({ k: "shard", x: x + (rnd() - 0.5) * 8, y: y + rnd() * 6, vx: (rnd() - 0.5) * 80, vy: -25 - rnd() * 45, gy: 160, c: ["#dff8ff", "#7fd8ff", "#ffffff"][i % 3], life: 800, t0: T + 380 });
        P({ k: "ring", x, y: y + 4, r: 18, c: "#bff0ff", life: 500, t0: T + 380 }); break;
      case "oscuridad":
        for (let i = 0; i < 10; i++) { const a = rnd() * 6.28; P({ k: "dot", x: x + Math.cos(a) * 16, y: y + 6 + Math.sin(a) * 12, vx: -Math.cos(a) * 28, vy: -Math.sin(a) * 20 - 8, c: i % 2 ? "#b36bff" : "#6aff8a", life: 600 }); }
        for (let i = 0; i < 6; i++) P({ k: "dot", x: x + (rnd() - 0.5) * 6, y, vx: (rnd() - 0.5) * 8, vy: -22 - rnd() * 24, c: "#e0b0ff", life: 1200, t0: T + 500 });
        ring(x, y + 6, 14, "#b36bff"); break;
      case "luz":
        for (let i = 0; i < 20; i++) P({ k: "dot", x: x + (rnd() - 0.5) * 12, y: y + 10 - rnd() * 16, vx: (rnd() - 0.5) * 8, vy: -22 - rnd() * 40, c: i % 2 ? "#fff6a0" : "#ffffff", life: 900 + rnd() * 700 });
        P({ k: "beam", x, y: y + 8, life: 700 }); ring(x, y + 6, 14, "#fff6a0"); break;
      case "druida":
        for (let i = 0; i < 12; i++) P({ k: "leaf", x: x + (rnd() - 0.5) * 12, y: y - rnd() * 8, vx: (rnd() - 0.5) * 20, vy: -14 - rnd() * 12, gy: 38, ph: rnd() * 6, c: ["#4aa040", "#74d44e", "#8a6a3a"][i % 3], life: 1100 + rnd() * 500 });
        P({ k: "flower", x: x - 4, y: e.y + 4, c: "#ffd84a", life: 3200, t0: T + 450 }); P({ k: "flower", x: x + 4, y: e.y + 5, c: "#f2a3b8", life: 3200, t0: T + 600 }); break;
      default: burst(x, y, e.m ? "#cfcfcf" : "#ff9a8a", 12, 40);
    }
  }
  // cada monstruo deja su propio cadaver
  function drawCorpse(c, px0, py0, t) {
    g.save(); g.translate(Math.round(px0), Math.round(py0)); g.scale(1.4, 1.4); const px = 0, py = 0;
    const F = (col, x, y, w, h) => { g.fillStyle = col; g.fillRect(Math.round(px + x), Math.round(py + y), w, h); }, E = (col, x, y, rx, ry) => { g.fillStyle = col; g.beginPath(); g.ellipse(px + x, py + y, rx, ry, 0, 0, 7); g.fill(); };
    switch (c.k) {
      case "slime": E("#2c6a3a", 0, 0, 8, 3); E("#58b86a", 0, -0.5, 7, 2.4); E("#8ae09a", -2, -1.2, 2.4, 0.9); F("#1a3a22", -3, -1, 1, 1); F("#1a3a22", 2, -1, 1, 1); F("#b8f0c0", 4, -2 - Math.round(Math.abs(Math.sin(t / 700))), 1, 1); break;
      case "lobo": E("rgba(0,0,0,.25)", 0, 1, 9, 2); E("#6a6a72", 0, -2, 7, 3); E("#8a8a92", -1, -3, 5, 1.6); E("#6a6a72", 7, -2, 3, 2.4); F("#2a2a2a", 8, -3, 1, 1); F("#e07a8a", 9, -1, 2, 1); F("#4a4a52", -6, -4, 1, 3); F("#4a4a52", -3, -5, 1, 3); F("#4a4a52", 2, 0, 3, 1); F("#4a4a52", -5, 0, 3, 1); F("#6a6a72", -9, -3, 3, 1); break;
      case "fuegoel": E("#1a0c08", 0, 0, 7, 2.6); E("#3a1a10", 0, -0.6, 5.5, 2); for (const [x, y] of [[-3, -1], [1, 0], [3, -1], [-1, 1]]) F(Math.floor(t / 250 + x) % 2 ? "#ff7a2a" : "#ffb030", x, y, 2, 1); F("#ff5a1a", -1, -4 - Math.round(Math.abs(Math.sin(t / 200)) * 2), 2, 3); F("#ffd24a", 0, -3 - Math.round(Math.abs(Math.sin(t / 200)) * 2), 1, 2); break;
      case "hieloel": E("rgba(120,200,255,.35)", 0, 1, 8, 2.4); for (const [x, y, w, h, col] of [[-5, -4, 3, 6, "#7fd8ff"], [-1, -7, 3, 9, "#bff0ff"], [3, -5, 3, 7, "#7fd8ff"], [6, -2, 2, 4, "#dff8ff"], [-7, -1, 2, 3, "#bff0ff"]]) { F(col, x, y, w, h); F("#fff", x, y, 1, Math.min(h, 3)); } F("#2a6ac8", -5, 1, 14, 1); break;
      case "sombra": E("rgba(30,10,60,.55)", 0, 0, 9, 3.2); E("rgba(80,30,140,.6)", 0, -0.5, 6, 2.2); for (let i = 0; i < 3; i++) F("rgba(200,150,255,.8)", -4 + i * 4, -3 - ((t / 300 + i * 2) % 5), 1, 2); F("#e0b0ff", -2, -1, 1, 1); F("#e0b0ff", 2, -1, 1, 1); break;
      case "raiz": E("rgba(0,0,0,.25)", 0, 1, 8, 2); F("#4a3418", -6, -4, 12, 5); F("#6a4a22", -6, -4, 12, 1); F("#2a1a08", -6, -1, 2, 2); F("#2a1a08", 4, -3, 2, 2); F("#5a3e1c", -8, 0, 4, 1); F("#5a3e1c", 5, 0, 4, 1); F("#3a8a30", -1, -8, 1, 4); E("#74d44e", -2, -8, 2, 1.2); E("#4aa040", 1, -7, 2, 1.2); break;
      default: E("rgba(0,0,0,.25)", 0, 1, 6, 2); F("#d8d4c0", -4, -2, 3, 2); F("#d8d4c0", 1, -3, 3, 2); F("#d8d4c0", -1, -1, 4, 1); F("#f0ecd8", -4, -3, 2, 1); F("#1a1a1a", -3, -2, 1, 1); F("#b8b4a0", 4, -1, 3, 1);
    }
    g.restore();
  }
  const scratch = document.createElement("canvas");
  function tinted(im, color, a) { scratch.width = im.width; scratch.height = im.height; const c = scratch.getContext("2d"); c.clearRect(0, 0, im.width, im.height); c.drawImage(im, 0, 0); c.globalCompositeOperation = "source-atop"; c.globalAlpha = a; c.fillStyle = color; c.fillRect(0, 0, im.width, im.height); return scratch; }
  function drawGhost(p, k, px, py) {
    const im = ArcRender.mob(p.type, 0), w = im.width, h = im.height; let src = im, sy = 1, sx = 1, al = 1, cut = 0, jit = 0;
    if (p.sch === "fuego") { src = tinted(im, "#140800", 0.15 + 0.75 * k); sy = 1 - 0.55 * k; al = 1 - k * k; if (Math.floor(k * 14) % 2) src = tinted(im, "#ff7a2a", 0.55); }
    else if (p.sch === "hielo") { if (k > 0.4) return; src = tinted(im, "#bff0ff", 0.8); jit = (rnd() - 0.5) * 1.2; }
    else if (p.sch === "oscuridad") { src = tinted(im, "#5a1a98", Math.min(1, k * 1.6)); sx = sy = Math.max(0.05, 1 - k); al = 1 - k * 0.4; }
    else if (p.sch === "luz") { src = tinted(im, "#ffffff", Math.min(1, k * 3)); cut = k; al = 1 - k * 0.3; }
    else if (p.sch === "druida") { src = tinted(im, "#3a8a30", Math.min(0.85, k * 1.4)); sy = 1 - k * 0.45; al = 1 - Math.max(0, k - 0.5) * 2; }
    else { al = 1 - k; }
    g.save(); g.globalAlpha = Math.max(0, al); if (p.dir === "left") { g.translate(px, 0); g.scale(-1, 1); px = 0; }
    g.drawImage(src, 0, h * cut, w, h * (1 - cut), px - w * sx / 2 + jit, py - h * sy + 1 + h * cut * sy, w * sx, h * (1 - cut) * sy); g.restore();
  }
  // brillos que salen del arma de cada escuela
  function ambient(e, px, py, dt) {
    if (e.form || rnd() > dt * 4) return;
    const sx = e.dir === "left" ? -7 : e.dir === "up" ? -8 : 7, wx = cam.x + px + sx, wy = cam.y + py - 36;
    switch (e.school) {
      case "fuego": P({ k: "dot", x: wx, y: wy, vx: (rnd() - 0.5) * 8, vy: -16 - rnd() * 14, c: rnd() < 0.5 ? "#ff7a2a" : "#ffd24a", life: 600 }); break;
      case "hielo": P({ k: "dot", x: wx + (rnd() - 0.5) * 6, y: wy - 4, vx: (rnd() - 0.5) * 6, vy: 10 + rnd() * 8, c: "#e8faff", life: 800 }); break;
      case "oscuridad": P({ k: "dot", x: wx + (rnd() - 0.5) * 6, y: wy + 2, vx: (rnd() - 0.5) * 6, vy: -10 - rnd() * 12, c: rnd() < 0.5 ? "#b36bff" : "#6aff8a", life: 900 }); break;
      case "luz": P({ k: "dot", x: wx + (rnd() - 0.5) * 8, y: wy - rnd() * 6, vx: 0, vy: -6 - rnd() * 8, c: "#fff6a0", life: 700 }); break;
      case "druida": P({ k: "leaf", x: wx, y: wy, vx: (rnd() - 0.5) * 8, vy: -4, gy: 18, ph: rnd() * 6, c: rnd() < 0.5 ? "#74d44e" : "#4aa040", life: 1100 }); break;
    }
  }

  function levelUp(e) {
    if (e.z !== undefined && S && e.z !== S.z && e.id !== myId) { say(e.n + " subió al nivel " + e.l, "#b8a878"); return; }
    const gold = ["#ffe27a", "#ffd02a", "#fff6c0", "#ffb800"];
    P({ k: "beam", x: e.x, y: e.y + 8, life: 1500 });
    for (let i = 0; i < 3; i++) P({ k: "ring", x: e.x, y: e.y + 8, r: 16 + i * 14, c: gold[i], life: 700 + i * 250 });
    for (let i = 0; i < 38; i++) P({ k: "dot", x: e.x + (Math.random() - 0.5) * 16, y: e.y + 8 - Math.random() * 6, vx: (Math.random() - 0.5) * 18, vy: -25 - Math.random() * 60, c: gold[i & 3], life: 900 + Math.random() * 900 });
    if (e.id !== myId) { say(e.n + " subió al nivel " + e.l, "#b8a878"); return; }
    num(e.x, e.y - 8, "¡NIVEL " + e.l + "!", "#ffe27a");
    $("flash").classList.remove("on"); void $("flash").offsetWidth; $("flash").classList.add("on");
    const b = $("lvlB"); b.innerHTML = `<h2>¡NIVEL ${e.l}!</h2>` + (e.ups || []).map(u => `<div>✦ <b>${esc(u.n)}</b> mejoró: ${esc(u.d)}</div>`).join(""); b.hidden = false; b.classList.remove("on"); void b.offsetWidth; b.classList.add("on");
    say("¡Subiste al nivel " + e.l + "! Más vida y maná.", "#ffe27a"); for (const u of e.ups || []) say("✦ " + u.n + " mejoró: " + u.d, "#fff0a0");
  }

  // ---------- dibujo ----------
  function smooth(id, x, y, dt) {
    let d = disp.get(id); if (!d) { d = { x, y }; disp.set(id, d); }
    const k = Math.min(1, dt * 16); d.x += (x - d.x) * k; d.y += (y - d.y) * k; if (Math.abs(x - d.x) > 40 || Math.abs(y - d.y) > 40) { d.x = x; d.y = y; } return d;
  }
  const label = (text, x, y, c, s) => L.push({ t: text, x: x * sc, y: y * sc, c, s: s || 12, a: 1 });
  function bar(x, y, w, v, c) { g.fillStyle = "#000"; g.fillRect(x - 1, y - 1, w + 2, 4); g.fillStyle = "#3a0e0e"; g.fillRect(x, y, w, 2); g.fillStyle = c; g.fillRect(x, y, Math.max(0, Math.min(1, v)) * w, 2); }
  const FXC = { aura: "#ff8a2a", burn: "#ff8a2a", poison: "#74d44e", slow: "#7fd8ff", root: "#8a6a3a", stun: "#ffe27a", curse: "#b36bff", haste: "#ffffff", hot: "#7aff8a" };
  function fxIcons(list, x, y) { list.forEach((k, i) => { g.fillStyle = "#000"; g.fillRect(x - list.length * 2 + i * 4 - 0.5, y - 0.5, 4, 4); g.fillStyle = FXC[k] || "#fff"; g.fillRect(x - list.length * 2 + i * 4, y, 3, 3); }); }
  function nameColor(e, me) { if (me) return "#ffe27a"; if (mode === "team") return CLAN[e.team].c; if (mode === "dm") return "#ffd0d0"; return e.rel === 1 ? "#9affb0" : e.wait ? "#cfe8ff" : "#e8e8ff"; }
  function draw(t, dt) {
    g.setTransform(RES, 0, 0, RES, 0, 0); g.imageSmoothingEnabled = false; g.fillStyle = "#101810"; g.fillRect(0, 0, VW, VH); L = [];
    if (!S || !map) { lc.clearRect(0, 0, lbl.width, lbl.height); return; }
    const y = S.you, me = smooth("me", y.x, y.y, dt), dun = map.kind === "dun";
    cam.x = Math.round(clamp(me.x - VW / 2, 0, map.w * TS - VW)); cam.y = Math.round(clamp(me.y - VH / 2, 0, map.h * TS - VH));
    const x0 = Math.floor(cam.x / TS), x1 = Math.ceil((cam.x + VW) / TS), y0 = Math.floor(cam.y / TS), y1 = Math.ceil((cam.y + VH) / TS), wf = Math.floor(t / 500) % 2;
    for (let ty = y0; ty < y1; ty++) for (let tx = x0; tx < x1; tx++) {
      if (tx < 0 || ty < 0 || tx >= map.w || ty >= map.h) continue;
      const v = map.t[ty * map.w + tx], px = tx * TS - cam.x, py = ty * TS - cam.y;
      let im; if (v === 0) im = T.grass[Math.floor(D.hash2(tx, ty, 3) * 3)]; else if (v === 1) im = T.tree; else if (v === 2) im = T.water[wf]; else if (v === 3) im = T.path; else if (v === 4) im = T.floor; else if (v === 5) im = T.fence; else if (v === 6) im = T.flower[(tx + ty) & 1]; else if (v === 7) im = T.statue;
      else if (v === 8) im = T.dfloor[(tx * 7 + ty * 3) & 1]; else if (v === 9) im = T.dwall; else if (v === 10) im = T.portal[Math.floor(t / 180) % 3]; else im = T.crystal;
      g.drawImage(im, px, py);
    }
    for (const z of S.zones) { const c = D.SCHOOLS[z.s].color, k = 1 - z.left / Math.max(0.1, z.total); g.save(); g.globalAlpha = 0.12 + 0.25 * k; g.fillStyle = c; g.beginPath(); g.arc(z.x - cam.x, z.y - cam.y, z.r, 0, 7); g.fill(); g.globalAlpha = 0.8; g.strokeStyle = c; g.setLineDash([3, 3]); g.stroke(); g.restore(); }
    for (const r of S.rains || []) { g.save(); g.globalAlpha = 0.16; g.fillStyle = "#fff6a0"; g.beginPath(); g.arc(r.x - cam.x, r.y - cam.y, r.r, 0, 7); g.fill(); g.globalAlpha = 0.7; g.strokeStyle = "#fff6a0"; g.setLineDash([2, 3]); g.stroke(); g.setLineDash([]); g.fillStyle = "#fffbd0"; for (let i = 0; i < 14; i++) { const a = i * 2.4, rr = Math.sqrt((i + 1) / 14) * r.r * 0.9, dy = (t / 7 + i * 29) % 26; g.fillRect(r.x - cam.x + Math.cos(a) * rr, r.y - cam.y + Math.sin(a) * rr * 0.8 - 14 + dy, 1, 3); } g.restore(); }
    for (const c of S.corpses || []) drawCorpse(c, c.x - cam.x, c.y - cam.y, t);
    for (const d of S.drops) { const bob = Math.sin(t / 250 + d.x) * 1.5, c = RAR[d.rar].c, px = Math.round(d.x - cam.x), py = d.y - cam.y - 4 + bob; if (d.rar >= 1) { g.save(); g.globalAlpha = 0.18 + 0.1 * Math.sin(t / 200 + d.x); g.fillStyle = c; g.beginPath(); g.ellipse(px, d.y - cam.y, 9, 4, 0, 0, 7); g.fill(); g.restore(); } g.fillStyle = "rgba(0,0,0,.3)"; g.fillRect(px - 3, d.y - cam.y, 6, 2); const ic = ArcRender.itemIcon(d.slot, d.color, c); g.drawImage(ic, px - ic.width / 2, Math.round(py - ic.height + 4)); if (d.rar >= 2) { g.fillStyle = c; g.fillRect(px + Math.sin(t / 150) * 6, py - 7 + Math.cos(t / 190) * 2, 1, 1); } }
    const ents = [];
    for (const m of S.mobs) ents.push({ k: "mob", e: m, y: m.y });
    for (const p of S.players) ents.push({ k: "pl", e: p, y: p.dead ? p.y - 100 : p.y });
    ents.push({ k: "me", e: y, y: y.dead ? me.y - 100 : me.y });
    ents.sort((a, b) => a.y - b.y);
    for (const o of ents) {
      const e = o.e, id = o.k === "me" ? "me" : e.id, d = o.k === "me" ? me : smooth(id, e.x, e.y, dt), px = Math.round(d.x - cam.x), py = Math.round(d.y - cam.y), fr = e.moving && Math.floor(t / 150) % 2 ? 1 : 0;
      if (o.k !== "mob" && mode === "team") { g.save(); g.strokeStyle = CLAN[e.team].c; g.globalAlpha = 0.9; g.lineWidth = 1.2; g.beginPath(); g.ellipse(px, py, 8, 3.4, 0, 0, 7); g.stroke(); g.restore(); }
      g.fillStyle = "rgba(0,0,0,.3)"; g.beginPath(); g.ellipse(px, py, o.k === "mob" && e.type === "boss" ? 16 : 9, 3.2, 0, 0, 7); g.fill();
      if (o.k === "mob") {
        const im = ArcRender.mob(e.type, fr), W2 = im.width, H2 = im.height, boss = e.type === "boss", mineM = e.own === myId, minion = !!e.own; g.save(); if (e.dir === "left") { g.translate(px, 0); g.scale(-1, 1); g.drawImage(im, -W2 / 2, py - H2 + 1); } else g.drawImage(im, px - W2 / 2, py - H2 + 1); g.restore();
        bar(px - (boss ? 14 : 8), py - H2 - 4, boss ? 28 : 16, e.hp / e.maxhp, boss ? "#c040ff" : minion ? "#5ad05a" : "#d04040"); label(minion ? (mineM ? "Tu esbirro" : "Esbirro") : D.MOBS[e.type].n, px, py - H2 - 8, boss ? "#f0c0ff" : minion ? "#b8f0b8" : "#e8c0a0"); fxIcons(e.fx, px, py - H2 - 14);
      } else {
        const s = D.SCHOOLS[e.school], dim = o.k === "me" ? y.invl > 0 : !!e.inv;
        const pup = ArcPixel.has(e.school) && !e.form;
        if (e.dead && pup) { ArcPixel.draw(g, e.school, e.look, e.vis, { x: px, y: py - 2, dir: e.dir, t, dead: true, }); g.fillStyle = "#fff6a0"; g.fillRect(px - 1, py - 18 + Math.round(Math.sin(t / 300) * 2), 2, 2); label(e.name + " (caído)", px, py - 20, "#d8b0ff"); continue; }
        if (e.dead) {                                                           // el mago caido queda tendido en el suelo
          g.save(); g.translate(px, py - 3); g.rotate(Math.PI / 2); g.globalAlpha = 0.85; { const im = ArcRender.wizard(e.school, e.vis, "down", 0, 0), iw = im.gw || im.width, ih = im.gh || im.height; g.drawImage(im, -iw / 2, -ih / 2, iw, ih); } g.restore();
          g.fillStyle = "#fff6a0"; g.fillRect(px - 1, py - 14 + Math.round(Math.sin(t / 300) * 2), 2, 2);
          label(e.name + " (caído)", px, py - 14, "#d8b0ff"); continue;
        }
        g.save(); if (dim) g.globalAlpha = 0.55 + 0.25 * Math.sin(t / 80);
        if (e.form) { const im = ArcRender.beast(e.form, fr); if (e.dir === "left") { g.translate(px, 0); g.scale(-1, 1); g.drawImage(im, -im.width / 2, py - im.height + 1); } else g.drawImage(im, px - im.width / 2, py - im.height + 1); }
        else if (pup) { ArcPixel.draw(g, e.school, e.look, e.vis, { x: px, y: py, dir: e.dir, t, moving: e.moving, cast: e.cast }); if (e.cast && (o.k === "me")) { /* brillo de lanzamiento lo da el baston */ } }
        else { const bobY = e.moving || e.cast ? 0 : (Math.floor(t / 520 + (id.length + id.charCodeAt(id.length - 1))) % 2 ? 0 : -1); { const im = ArcRender.wizard(e.school, e.vis, e.dir, fr, e.cast, e.moving); g.drawImage(im, px - (im.ax || 13), py - (im.ay || 41) + (im.ax ? 0 : bobY), im.gw || im.width, im.gh || im.height); } ambient(e, px, py, dt); } g.restore();
        if (e.sh) { g.save(); g.strokeStyle = s.glow; g.globalAlpha = 0.6 + 0.2 * Math.sin(t / 120); g.beginPath(); g.ellipse(px, py - 10, 9, 12, 0, 0, 7); g.stroke(); g.restore(); }
        const hp = o.k === "me" ? y.hp / y.maxhp : e.hp / e.maxhp, ally = o.k === "me" || mode === "coop" || (mode === "team" && e.team === y.team);
        const wimg = e.form || pup ? null : ArcRender.wizard(e.school, e.vis, e.dir, fr, e.cast, e.moving), top = e.form ? 24 + e.form * 3 : pup ? ArcPixel.TOP : (wimg.gh ? wimg.gh - 3 : 46); bar(px - 8, py - top, 16, hp, ally ? "#5ad05a" : "#d04040"); label((o.k === "me" || mode !== "coop" ? "" : "Nv" + e.lvl + " ") + e.name + (e.wait ? " (libre)" : ""), px, py - top - 3, nameColor(e, o.k === "me")); fxIcons(e.fx, px, py - top - 9);
      }
    }
    for (const q of S.proj) { const c = D.SCHOOLS[q.s], px = q.x - cam.x, py = q.y - cam.y; g.save(); g.globalAlpha = 0.35; g.fillStyle = c.color; g.beginPath(); g.arc(px, py, q.r * 2, 0, 7); g.fill(); g.globalAlpha = 1; g.fillStyle = c.color; g.beginPath(); g.arc(px, py, q.r, 0, 7); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(px, py, q.r * 0.45, 0, 7); g.fill(); g.restore(); }
    const tn = now();
    parts = parts.filter(p => tn - p.t0 < p.life);
    for (const p of parts) {
      const k = (tn - p.t0) / p.life; if (k < 0) continue; const dts = (tn - p.t0) / 1000, px = p.x + p.vx * dts - cam.x, py = p.y + p.vy * dts + (p.gy ? 0.5 * p.gy * dts * dts : 0) - cam.y;
      g.save(); g.globalAlpha = 1 - k;
      if (p.k === "dot") { g.fillStyle = p.c; g.fillRect(px, py, 2, 2); }
      else if (p.k === "ghost") drawGhost(p, k, px, py);
      else if (p.k === "shard") { g.fillStyle = p.c; g.fillRect(px, py, 3, 2); g.fillRect(px + 1, py + 2, 1, 2); }
      else if (p.k === "leaf") { g.fillStyle = p.c; g.fillRect(px + Math.sin(dts * 6 + p.ph) * 2.5, py, 2, 1); g.fillRect(px + Math.sin(dts * 6 + p.ph) * 2.5 + 1, py + 1, 1, 1); }
      else if (p.k === "flower") { g.globalAlpha = k < 0.75 ? 1 : (1 - k) / 0.25; g.fillStyle = "#3a8a30"; g.fillRect(px, py - 3, 1, 3); g.fillStyle = p.c; g.fillRect(px - 1, py - 5, 3, 1); g.fillRect(px, py - 6, 1, 3); g.fillStyle = "#fff"; g.fillRect(px, py - 5, 1, 1); }
      else if (p.k === "slash") { g.strokeStyle = "#fff"; g.lineWidth = 1.6; g.beginPath(); g.arc(px, py, 9, p.a - 0.9 + k * 0.6, p.a + 0.5 + k * 0.6); g.stroke(); }
      else if (p.k === "beam") { const w = 12 * (1 - k * 0.6), gr = g.createLinearGradient(0, py - 110, 0, py); gr.addColorStop(0, "rgba(255,226,122,0)"); gr.addColorStop(1, "rgba(255,226,122,.85)"); g.fillStyle = gr; g.fillRect(px - w / 2, py - 110, w, 110); g.fillStyle = "rgba(255,250,200,.9)"; g.fillRect(px - w / 6, py - 110, w / 3, 110); }
      else if (p.k === "ring") { g.strokeStyle = p.c; g.lineWidth = 2 * (1 - k) + 0.5; g.beginPath(); g.arc(px, py, p.r * (0.3 + 0.7 * k), 0, 7); g.stroke(); }
      else L.push({ t: p.text, x: px * sc, y: py * sc, c: p.c, s: p.text.length > 5 ? 16 : 14, a: 1 - k });
      g.restore();
    }
    const vg = g.createRadialGradient(VW / 2, VH / 2, dun ? 70 : 110, VW / 2, VH / 2, 250); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, dun ? "rgba(10,0,24,.6)" : "rgba(0,0,20,.35)"); g.fillStyle = vg; g.fillRect(0, 0, VW, VH);
    lc.clearRect(0, 0, lbl.width, lbl.height); lc.textAlign = "center"; lc.lineJoin = "round";
    for (const l of L) { lc.globalAlpha = l.a; lc.font = "bold " + l.s + "px Georgia"; lc.lineWidth = 3; lc.strokeStyle = "rgba(0,0,0,.9)"; lc.strokeText(l.t, l.x, l.y); lc.fillStyle = l.c; lc.fillText(l.t, l.x, l.y); }
    lc.globalAlpha = 1;
  }
  function buildMini() {
    mini = document.createElement("canvas"); mini.width = map.w; mini.height = map.h; const m = mini.getContext("2d"), col = ["#5a9a40", "#2f6a30", "#3a70c0", "#b89a5a", "#c8c0b0", "#7a5a3a", "#5a9a40", "#8a8478", "#4a4458", "#1a1424", "#b36bff", "#6a3aa8"];
    for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) { m.fillStyle = col[map.t[y * map.w + x]]; m.fillRect(x, y, 1, 1); }
    const mc = $("mini"); mc.width = map.w; mc.height = map.h; mc.style.height = Math.round(192 * map.h / map.w) + "px";
  }

  // ---------- interfaz (HTML) ----------
  const tip = it => it.name + "\n" + RAR[it.rar].n + " · nivel " + it.lvl + "\n" + Object.keys(it.stats).map(k => "+" + it.stats[k] + D.STAT_U[k] + " " + D.STAT_N[k]).join("\n");
  const icons = new Map(), iconUrl = it => { const k = it.slot + it.color + it.rar; if (!icons.has(k)) icons.set(k, ArcRender.itemIcon(it.slot, it.color, RAR[it.rar].c).toDataURL()); return icons.get(k); };
  const itemHtml = (it, extra) => `<div class="it" ${extra || ""} title="${tip(it)}"><img src="${iconUrl(it)}" alt=""><b style="color:${RAR[it.rar].c}">${it.name}</b><small>${Object.keys(it.stats).map(k => "+" + it.stats[k] + D.STAT_U[k] + " " + D.STAT_N[k]).join(" · ")}</small></div>`;
  const fmt = s => Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  function hud(t) {
    if (!S || t < hudAt) return; hudAt = t + 90; const y = S.you, sch = D.SCHOOLS[y.school];
    $("hName").textContent = y.name; $("hInfo").textContent = sch.title + " · Nivel " + y.lvl; $("hInfo").style.color = sch.color;
    $("hpF").style.width = 100 * y.hp / y.maxhp + "%"; $("mpF").style.width = 100 * y.mp / y.maxmp + "%"; $("xpF").style.width = (y.lvl >= D.MAXLVL || mode !== "coop" ? 100 : 100 * y.xp / y.need) + "%";
    $("hpT").textContent = y.hp + "/" + y.maxhp; $("mpT").textContent = y.mp + "/" + y.maxmp;
    $("hGold").textContent = mode === "coop" ? "Oro " + y.gold + " · Derrotas " + y.kills + (y.school === "oscuridad" ? " · Esbirros " + y.minions : "") + (y.form ? " · Forma " + y.formLeft + " s" : "") : "Derrotas " + (S.match.rows.find(r => r.you) || { k: 0 }).k;
    $("safe").hidden = !(y.inBase && mode === "coop");
    const hint = $("hint"); if (y.nearPortal && !y.dead) { hint.hidden = false; hint.textContent = S.z === 1 ? "E: salir de la mazmorra" : "E: entrar a la mazmorra (grupo de 3 escuelas distintas)"; } else hint.hidden = true;
    const hj = JSON.stringify([y.sp, !!y.form]); if (hj !== hotJson) { hotJson = hj; renderHot(); }
    $("hotbar").querySelectorAll(".slot").forEach((el, i) => { const sp = y.sp[i]; el.querySelector(".cd").style.height = (y.cd[i] > 0 ? 100 * y.cd[i] / Math.max(0.3, i === 0 && y.form ? 0.5 : sp.cd) : 0) + "%"; el.classList.toggle("nomana", y.mp < sp.mana && !(i === 0 && y.form)); });
    const dk = y.dead ? (!y.choose ? "a" : y.stay ? "s" : "c") : ""; $("deadBox").hidden = !y.dead || !!(S.match && S.match.over);
    if (dk !== deadKey) {
      deadKey = dk; const db = $("deadBox"); db.className = dk === "s" ? "stay" : "";
      if (dk === "c") db.innerHTML = `<h2>Has caído</h2><div class="dsub">Tu cuerpo queda en el suelo. ¿Qué querés hacer?</div><div class="dchoice"><button class="go" data-dead="home">Revivir en casa</button><button class="ghost" data-dead="stay">Dejar aquí (esperar a un mago de luz)</button></div>`;
      else if (dk === "s") db.innerHTML = `<div class="dsub">Esperás tendido en el suelo a que un <b>mago de luz</b> te reviva…</div><div class="dchoice"><button class="go" data-dead="home">Mejor revivir en casa</button></div>`;
      else if (dk === "a") db.innerHTML = `<h2>Has caído</h2><div>Reaparecés en <b id="deadT"></b></div>`;
    }
    if (dk === "a" && $("deadT")) $("deadT").textContent = Math.ceil(y.respIn) + " s";
    const sb = $("score");
    if (S.match) {
      const m = S.match; sb.hidden = false;
      sb.innerHTML = mode === "team" ? `<b style="color:${CLAN[0].c}">${esc(m.clans[0])} ${m.scores[0]}</b> <span class="dim">·</span> <b style="color:${CLAN[1].c}">${m.scores[1]} ${esc(m.clans[1])}</b><br><small>${fmt(m.left)} · meta ${m.limit}</small>` : `<b>Todos contra todos</b> · ${fmt(m.left)} · meta ${m.limit}<br><small>${m.rows.slice(0, 3).map((r, i) => (i + 1) + ". " + esc(r.n) + " " + r.k).join("  ·  ")}</small>`;
      if (m.over && !endShown) { endShown = true; showEnd(m); }
    } else if (S.dun) {
      sb.hidden = false; const d = S.dun;
      sb.innerHTML = d.done ? "<b>¡Mazmorra completada!</b><br><small>Recogé el botín y volvé por el portal de salida</small>" : `<b>Mazmorra</b> · Enemigos: ${d.alive}` + (d.boss ? `<br><small>Archimago corrupto ${d.boss.hp}/${d.boss.max}</small><div class="bar boss"><i style="width:${100 * d.boss.hp / d.boss.max}%"></i></div>` : "");
    } else sb.hidden = true;
    if (mode === "coop") { renderParty(); const j = JSON.stringify([y.inv, y.equip, y.gear, y.pow, y.def, y.maxhp, y.maxmp]); if (!$("inv").hidden && j !== invJson) { invJson = j; renderInv(); } }
    const mc = $("mini").getContext("2d"); mc.drawImage(mini, 0, 0); mc.fillStyle = "#c0392b"; for (const m of S.mobs) mc.fillRect(m.x / TS, m.y / TS, 1, 1);
    for (const p of S.players) { mc.fillStyle = mode === "team" ? CLAN[p.team].c : mode === "coop" ? (p.rel === 1 ? "#9affb0" : "#ff9a3a") : "#ff9a3a"; mc.fillRect(p.x / TS - 1, p.y / TS - 1, 2, 2); }
    mc.fillStyle = "#fff"; mc.fillRect(y.x / TS - 1, y.y / TS - 1, 3, 3); mc.strokeStyle = "rgba(255,255,255,.5)"; mc.strokeRect(cam.x / TS, cam.y / TS, VW / TS, VH / TS);
  }
  function renderHot() {
    const y = S.you, st = n => "★".repeat(n) + "☆".repeat(4 - n);
    $("hotbar").querySelectorAll(".slot").forEach((el, i) => {
      const sp = y.sp[i], claw = y.form && i === 0, lock = y.form && (i === 1 || i === 2), back = y.form && i === 3;
      el.querySelector("b").textContent = claw ? "Zarpazo" : back ? "Volver a mago" : sp.n; el.querySelector("small").textContent = claw || back ? "sin maná" : sp.mana + " maná"; el.querySelector("em").textContent = st(sp.rank);
      el.classList.toggle("locked", !!lock); el.title = (claw ? "Ataque cuerpo a cuerpo de tu forma animal" : sp.desc) + (sp.nl ? "\nPróxima mejora: nivel " + sp.nl : "\n(Mejora máxima)");
    });
  }
  $("deadBox").addEventListener("click", e => { const b = e.target.closest("[data-dead]"); if (b && net) net.send({ t: b.dataset.dead }); });
  function showEnd(m) {
    const ranks = m.rows, win = mode === "team" ? m.winner === S.you.team : m.winner === myId;
    const title = mode === "team" ? (m.winner === -1 ? "¡Empate!" : (win ? "¡Tu clan ganó!" : "Ganó el " + CLAN[m.winner].n)) : (win ? "¡Ganaste la partida!" : "Fin de la partida");
    $("endBox").innerHTML = `<div class="endin"><h2>${esc(title)}</h2>${mode === "team" ? `<p><b style="color:${CLAN[0].c}">${esc(m.clans[0])} ${m.scores[0]}</b> — <b style="color:${CLAN[1].c}">${m.scores[1]} ${esc(m.clans[1])}</b></p>` : ""}
      <table>${ranks.map((r, i) => `<tr class="${r.you ? "me" : ""}"><td>${i + 1}</td><td style="color:${mode === "team" ? CLAN[r.team].c : D.SCHOOLS[r.s].color}">${esc(r.n)}</td><td>${r.k} derrotas</td><td>${r.d} caídas</td></tr>`).join("")}</table>
      <button id="again" class="go">Jugar otra vez</button><button id="chg" class="ghost">Cambiar de modo</button></div>`;
    if (win) ArcAudio.sfx("win"); $("endBox").hidden = false; $("again").onclick = () => start(curProf, mode, mode === "team" ? curTeam : null); $("chg").onclick = () => { $("endBox").hidden = true; if (net) { net.stop(); net = null; } showModes(curProf); };
  }
  function renderParty() {
    const y = S.you, pt = S.party, nb = S.nearby || [], j = JSON.stringify([pt, nb, y.id]); if ($("party").hidden || j === partyJson) return; partyJson = j;
    const sch = new Set((pt ? pt.members : []).map(m => m.school)), lead = !pt || pt.leader === y.id;
    $("partyBody").innerHTML = (pt ? `<div class="pcount ${sch.size >= 3 && pt.members.length >= 3 ? "okp" : ""}">Escuelas distintas: <b>${sch.size}/3</b> · Magos: <b>${pt.members.length}/4</b></div>` + pt.members.map(m => `<div class="pm"><i style="background:${D.SCHOOLS[m.school].color}"></i><b>${esc(m.name)}${m.id === pt.leader ? " ★" : ""}</b><small>${D.SCHOOLS[m.school].name} · ${m.hp}/${m.maxhp}</small></div>`).join("") + `<button data-leave="1" class="ghost">Salir del grupo</button>` : `<div class="dim">Todavía no tenés grupo. Acercate a otros magos e invitalos.</div>`)
      + `<h3>Magos cercanos</h3>` + (nb.length ? nb.map(m => `<div class="pm"><i style="background:${D.SCHOOLS[m.school].color}"></i><b>${esc(m.name)}</b><small>${D.SCHOOLS[m.school].name}</small>${m.party ? "<small>ya tiene grupo</small>" : lead ? `<button data-inv="${m.id}">Invitar</button>` : ""}</div>`).join("") : `<div class="dim">No hay magos cerca.</div>`)
      + `<p class="dim" style="margin-top:8px">La mazmorra necesita un grupo de al menos 3 magos de <b>escuelas distintas</b>. El líder abre el portal con E.</p>`;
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
  $("party").addEventListener("click", e => { const iv = e.target.closest("[data-inv]"), lv = e.target.closest("[data-leave]"); if (!net) return; if (iv) net.send({ t: "invite", id: iv.dataset.inv }); else if (lv) net.send({ t: "leave" }); partyJson = ""; });
  $("invBtn").onclick = () => { $("inv").hidden = !$("inv").hidden; invJson = ""; };
  $("partyBtn").onclick = () => { $("party").hidden = !$("party").hidden; partyJson = ""; };

  let last = now();
  function frame() { const t = now(), dt = Math.min(0.1, (t - last) / 1000); last = t; sendInput(); draw(t, dt); hud(t); requestAnimationFrame(frame); }
  setInterval(saveProf, 5000); window.addEventListener("beforeunload", saveProf);
  window.ARC = { get net() { return net; }, get S() { return S; }, get mode() { return mode; }, cast, start, showMenu, showModes };
  resize(); requestAnimationFrame(frame);
  Promise.race([ArcRender.loadSheets(), new Promise(r => setTimeout(r, 2500))]).then(() => showMenu());
})();
