// Cliente: controles, dibujo y menus. NO decide nada del juego: manda ordenes y dibuja lo que le llega.
(function () {
  "use strict";
  const D = ArcData, TS = D.TS, VH = 240; let VW = 384; const KEY = "arcanos_perfil_v1", RAR = D.RARITY;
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

  // ---------- que se ve en pantalla: vida, mapa y mensajes (se guarda) ----------
  const VKEY = "arcanos_vista"; let view = { hud: 1, map: 1, feed: 1, talk: document.documentElement.classList.contains("touch") ? 0 : 1 };   // en el celular el mago no habla en pantalla, salvo que lo actives
  try { Object.assign(view, JSON.parse(localStorage.getItem(VKEY)) || {}); } catch (e) {}
  function applyView() {
    const h = document.documentElement; h.classList.toggle("mini-hud", !view.hud); h.classList.toggle("hide-map", !view.map); h.classList.toggle("hide-feed", !view.feed);
    document.querySelectorAll("#viewOpts [data-v]").forEach(b => { const on = !!view[b.dataset.v]; b.classList.toggle("sel", on); b.querySelector("i").textContent = on ? "✓" : "✕"; });
  }
  function setView(k, v) { view[k] = v === undefined ? (view[k] ? 0 : 1) : v; try { localStorage.setItem(VKEY, JSON.stringify(view)); } catch (e) {} applyView(); }
  document.getElementById("viewOpts").addEventListener("click", e => { const b = e.target.closest("[data-v]"); if (b) setView(b.dataset.v); });
  applyView();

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
        <h3>Aspecto</h3>${opt("Piel", "s", O.skin, 1)}${opt("Barba", "b", O.beard)}${opt("Pelo", "hs", O.hairS)}${opt("Color de pelo", "hc", O.hairC, 1)}${opt("Ojos", "es", O.eyeS)}${opt("Color de ojos", "e", O.eyeC, 1)}${opt("Cara de Oscuridad", "sk", O.skull)}</div></div>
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
    net.onSnapshot(s => { const k = s.mapk.k + s.mapk.s; if (!map || k !== mapKey) { mapKey = k; map = D.genMapFor(s.mapk.k, s.mapk.s); buildMini(); disp.clear(); } S = s; ArcAudio.music(s.z === 1 ? "dungeon" : s.z === 2 ? "arena" : mode === "coop" ? "world" : "arena"); onEvents(s.ev); });
    $("menu").hidden = true; $("ui").hidden = false; $("deadBox").hidden = true; $("endBox").hidden = true; $("feed").innerHTML = ""; $("inv").hidden = true; $("party").hidden = true; $("pow").hidden = true;
    const sch = D.SCHOOLS[profile.school]; $("lvlB").hidden = true; $("lvlB").classList.remove("on"); hotJson = ""; $("deadBox").className = ""; deadKey = "";
    $("hotbar").innerHTML = [0, 1, 2, 3].map(i => `<div class="slot" data-i="${i}" style="--c:${sch.color}"><img class="ic" alt=""><span class="k">${i + 1}</span><div class="tx"><b></b><small></small><em></em></div><div class="cd"></div></div>`).join("");
    $("hotbar").querySelectorAll(".slot").forEach(el => { if (TOUCH) { aimSlot(el, +el.dataset.i); el.onclick = null; } else el.onclick = () => cast(+el.dataset.i); if (!TOUCH) { el.onmouseenter = () => showSpellTip(+el.dataset.i, el); el.onmouseleave = () => { $("stip").hidden = true; }; } });
    castAt.clear(); chg.clear(); shakeUntil = 0; talk = null; nextTalk = now() + 14000; talkLog.length = 0; $("talkBox").hidden = true; setTimeout(() => { if (S && net) mageSay(ArcMind.intro(mindCtx())); }, 2500); ctxAt = {}; tipSeen = []; tgtId = null; $("tgt").hidden = true; $("stip").hidden = true;
    $("invBtn").hidden = md !== "coop"; $("partyBtn").hidden = md !== "coop";
    $("help").textContent = md === "coop" ? "WASD: moverse · Clic: hechizo 1 · Clic der.: hechizo 2 · 1-4: hechizos · E: portal · G: grupo · I: mochila · T: hablar con tu mago · Enter: chat" : "WASD: moverse · Clic: hechizo 1 · Clic der.: hechizo 2 · 1-4: hechizos hacia el mouse · Enter: chat";
    cvs.style.cursor = "url(" + ArcRender.cursorUrl(profile.school) + ") 16 16, crosshair";
    say(md === "coop" ? (TOUCH ? "Mundo cooperativo: invitá magos con el botón Grupo y entrá al portal con 3 escuelas distintas." : "Mundo cooperativo: invitá magos con la tecla G y usá el portal (E) con un grupo de 3 escuelas distintas.") : md === "dm" ? "¡Todos contra todos! Gana quien llegue a 15 derrotas." : "¡Clan contra clan! Tu clan: " + CLAN[curTeam].n + ".", "#ffe27a");
    saveProf(); resize();
  }
  function cast(slot) { if (net && S && !S.you.dead) net.send({ t: "cast", slot, tx: cam.x + mouse.x, ty: cam.y + mouse.y }); }
  function say(text, color) {
    const d = document.createElement("div"); d.textContent = text; d.style.color = color || "#d8d0b0"; const f = $("feed"); f.appendChild(d);
    while (f.children.length > 9) f.removeChild(f.firstChild); setTimeout(() => d.classList.add("old"), 9000);
  }

  // ---------- entrada ----------
  const typing = () => document.activeElement === $("chatIn") || document.activeElement === $("talkIn");
  window.addEventListener("keydown", e => {
    if (typing()) { if (document.activeElement === $("talkIn")) { if (e.key === "Enter") { const v = $("talkIn").value.trim(); $("talkIn").value = ""; if (v) askMage(v); } else if (e.key === "Escape") openTalk(false); return; } if (e.key === "Enter") { const v = $("chatIn").value; if (v.trim() && net) net.send({ t: "chat", text: v }); $("chatIn").value = ""; $("chatIn").blur(); e.preventDefault(); } else if (e.key === "Escape") $("chatIn").blur(); return; }
    if (!net || $("menu").hidden === false) return;
    const k = e.key.toLowerCase(); if (k === "m") { ArcAudio.setMusic(); return; } if (k === "n") { ArcAudio.setSfx(); return; } if (!$("pauseBox").hidden) { if (k === "escape") togglePause(false); return; }
    if (k >= "1" && k <= "4") { cast(+k - 1); e.preventDefault(); return; }
    if (k === "e") { net.send({ t: "use" }); return; }
    if (k === "t") { openTalk(); e.preventDefault(); return; }
    if (k === "i" && mode === "coop") { panel("inv"); return; }
    if (k === "g" && mode === "coop") { panel("party"); return; }
    if (k === "enter") { $("chatIn").focus(); e.preventDefault(); return; }
    if (k === "escape") { if (!$("inv").hidden || !$("party").hidden || !$("pow").hidden || !$("talkBox").hidden) { $("inv").hidden = true; $("party").hidden = true; $("pow").hidden = true; openTalk(false); } else togglePause(); return; }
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
  const joyV = { mx: 0, my: 0 };
  function sendInput() {
    if (!net) return;
    let mx = ((keys.d || keys.arrowright) ? 1 : 0) - ((keys.a || keys.arrowleft) ? 1 : 0), my = ((keys.s || keys.arrowdown) ? 1 : 0) - ((keys.w || keys.arrowup) ? 1 : 0);
    if (joyV.mx || joyV.my) { mx = joyV.mx; my = joyV.my; }
    const s = mx + "," + my;
    if (s !== lastIn) { lastIn = s; net.send({ t: "input", mx, my }); }
  }
  const lbl = $("lbl"), lc = lbl.getContext("2d");
  window.addEventListener("resize", resize); if (window.visualViewport) visualViewport.addEventListener("resize", resize); window.addEventListener("orientationchange", () => setTimeout(resize, 250));
  const TOUCH = document.documentElement.classList.contains("touch");
  function resize() {
    if (TOUCH) {                                                   // celular: el mundo se ve mas ancho para llenar la pantalla (sin barras negras)
      const vv = window.visualViewport, W = vv ? vv.width : innerWidth, H = vv ? vv.height : innerHeight;
      VW = Math.max(384, Math.min(528, Math.round(VH * W / Math.max(1, H) / 2) * 2));
      if (cvs.width !== VW * RES) cvs.width = VW * RES;
      sc = Math.max(0.5, Math.min(W / VW, H / VH));
      $("stage").style.width = Math.round(VW * sc) + "px"; $("stage").style.height = Math.round(VH * sc) + "px"; lbl.width = Math.round(VW * sc); lbl.height = Math.round(VH * sc); return;
    }
    sc = TOUCH ? Math.max(0.5, Math.floor(Math.min(innerWidth / VW, innerHeight / VH) * 20) / 20) : Math.max(2, Math.floor(Math.min(innerWidth / VW, (innerHeight - 8) / VH) * 4) / 4); $("stage").style.width = Math.round(VW * sc) + "px"; $("stage").style.height = Math.round(VH * sc) + "px"; lbl.width = Math.round(VW * sc); lbl.height = Math.round(VH * sc); }

  // ---------- efectos ----------
  const P = o => parts.push(Object.assign({ t0: now(), life: 500, vx: 0, vy: 0 }, o));
  const burst = (x, y, c, n, sp) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = (0.4 + Math.random()) * sp; P({ k: "dot", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c, life: 350 + Math.random() * 250 }); } };
  const ring = (x, y, r, c) => P({ k: "ring", x, y, r, c, life: 420 });
  const num = (x, y, text, c) => P({ k: "num", x: x + (Math.random() - 0.5) * 6, y, text, c, vy: -22, life: 900 });
  function sound(e) {
    const A = ArcAudio;
    switch (e.t) {
      case "cast": A.sfx("cast_" + e.s); if (e.fin) A.sfx("release"); break; case "charge": A.sfx("charge"); break; case "hit": A.sfx(e.id === myId ? "hurt" : "hit"); break; case "heal": A.sfx("heal"); break;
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
        case "cast": burst(e.x, e.y, s.glow, 4, 24); castAt.set(e.id, now()); if (e.fin) finale(e); break;
        case "charge": chg.set(e.id, { t0: now(), dur: e.dur, s: e.s, sl: e.sl, tx: e.tx, ty: e.ty, r: e.r, aim: e.aim }); burst(e.x, e.y, s.glow, 6, 20); break;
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
      case "slime": E("#b0486a", 0, 0, 8, 3); E("#ff9ec0", 0, -0.5, 7, 2.4); E("#ffd0e0", -2, -1.2, 2.4, 0.9); F("#2a1018", -3, -1, 1, 1); F("#2a1018", 2, -1, 1, 1); F("#ffffff", 4, -2 - Math.round(Math.abs(Math.sin(t / 700))), 1, 1); break;
      case "zombi": E("rgba(0,0,0,.25)", 0, 1, 9, 2); F("#6a5a40", -6, -4, 11, 4); F("#8aa870", 5, -4, 4, 3); F("#8aa870", -9, -3, 3, 2); F("#3a4a30", 6, -5, 2, 1); F("#a04040", -2, -3, 2, 2); break;
      case "arana": E("rgba(0,0,0,.25)", 0, 1, 9, 2); E("#33233f", -1, -3, 6, 3); F("#c02a3a", -2, -4, 2, 2); for (const [x, y] of [[-8, -3], [-6, -6], [5, -6], [8, -3], [-8, 0], [8, 0]]) F("#2a1c34", x, y, 3, 1); break;
      case "gargola": E("rgba(0,0,0,.25)", 0, 1, 10, 2); F("#8a8a9a", -7, -4, 6, 4); F("#6a6a78", -1, -5, 5, 5); F("#a0a0b0", 4, -3, 4, 3); F("#2a2a34", -5, -7, 1, 3); F("#2a2a34", 1, -8, 1, 3); F("#ffa020", 2, -3, 1, 1); break;
      case "ogro": E("rgba(0,0,0,.28)", 0, 1, 12, 2.4); E("#7a9a50", -1, -3, 10, 4); E("#9ab870", -3, -4.4, 5, 1.6); F("#6a4a2a", 5, -3, 6, 3); F("#d8d4c0", 10, -5, 1, 2); F("#d8d4c0", 8, -6, 1, 2); break;
      case "caballero": E("rgba(0,0,0,.28)", 0, 1, 10, 2); F("#4a4a58", -7, -4, 12, 4); F("#7a7a8c", -4, -5, 5, 2); F("#2e2e3a", 4, -3, 5, 3); F("#5a1a2a", -9, -2, 5, 2); F("#14141c", 6, -7, 1, 6); F("#ff6a3a", 6, -7, 1, 1); break;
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
  function bar(x, y, w, v, c) { g.fillStyle = "#000"; g.fillRect(x - 1, y - 1, w + 2, 5); g.fillStyle = "#3a0e0e"; g.fillRect(x, y, w, 3); g.fillStyle = c; g.fillRect(x, y, Math.max(0, Math.min(1, v)) * w, 3); g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(x, y, Math.max(0, Math.min(1, v)) * w, 1); }
  const diffColor = d => d <= -5 ? "#a0a8a8" : d <= -2 ? "#7aff8a" : d <= 1 ? "#ffe27a" : d <= 3 ? "#ffa040" : "#ff5a4a";
  const diffWord = d => d <= -5 ? "trivial" : d <= -2 ? "fácil" : d <= 1 ? "parejo" : d <= 3 ? "difícil" : "muy peligroso";
  function hpNum(hp, max, x, y2) { L.push({ t: hp + "/" + max, x: x * sc, y: y2 * sc, c: "#fff", s: 10, a: 1, al: "left" }); }
  const FXC = { aura: "#ff8a2a", burn: "#ff8a2a", poison: "#74d44e", slow: "#7fd8ff", root: "#8a6a3a", stun: "#ffe27a", curse: "#b36bff", haste: "#ffffff", hot: "#7aff8a" };
  function fxIcons(list, x, y) { list.forEach((k, i) => { g.fillStyle = "#000"; g.fillRect(x - list.length * 2 + i * 4 - 0.5, y - 0.5, 4, 4); g.fillStyle = FXC[k] || "#fff"; g.fillRect(x - list.length * 2 + i * 4, y, 3, 3); }); }
  function nameColor(e, me) { if (me) return "#ffe27a"; if (mode === "team") return CLAN[e.team].c; if (mode === "dm") return "#ffd0d0"; return e.rel === 1 ? "#9affb0" : e.wait ? "#cfe8ff" : "#e8e8ff"; }
  // ---------- movimiento elastico: respirar, rebotar al caminar, estirarse al lanzar, flotar al cargar un poder ----------
  const castAt = new Map(), chg = new Map(), stepAt = new Map(); let shakeUntil = 0, shakeAmp = 0;
  const STY = {                                             // cada escuela se mueve con su propio estilo
    fuego: { hop: 2.6, spd: 100, sway: 0.0, breath: 0.018, lean: 0.11, float: 0 },
    hielo: { hop: 0.8, spd: 150, sway: 0.7, breath: 0.012, lean: 0.05, float: 1.6 },
    oscuridad: { hop: 0.6, spd: 175, sway: 1.1, breath: 0.010, lean: 0.08, float: 0.8 },
    luz: { hop: 1.1, spd: 140, sway: 0.4, breath: 0.014, lean: 0.04, float: 2.4 },
    druida: { hop: 3.0, spd: 95, sway: 0.2, breath: 0.022, lean: 0.12, float: 0 }
  };
  const hid = id => { let h = 0; for (let i = 0; i < String(id).length; i++) h = (h * 31 + String(id).charCodeAt(i)) % 997; return h; };
  function dustStep(id, e, px, py, t) {                    // nubecita en cada pisada (un paso cada 260 ms)
    const si = Math.floor(t / 260); if (stepAt.get(id) === si) return; stepAt.set(id, si);
    const dx = e.dir === "left" ? 1 : e.dir === "right" ? -1 : 0, dy = e.dir === "up" ? 1 : e.dir === "down" ? -1 : 0;
    for (let i = 0; i < 3; i++) P({ k: "dust", x: px + cam.x + (Math.random() - 0.5) * 6 + dx * 5, y: py + cam.y - 1 + dy * 2, vx: dx * (5 + Math.random() * 6) + (Math.random() - 0.5) * 7, vy: -3 - Math.random() * 6, c: i % 2 ? "#e0d6b0" : "#bdb48c", life: 360 + Math.random() * 220 });
  }
  function elastic(e, id, t, cs) {
    const S0 = STY[e.school] || STY.fuego, off = hid(id), dirx = e.dir === "left" ? -1 : e.dir === "right" ? 1 : 0; let ox = 0, oy = 0, sx = 1, sy = 1, lean = 0;
    const b = Math.sin(t / 380 + off); sy += b * S0.breath; sx -= b * S0.breath * 0.6;
    if (S0.float && !e.moving) oy -= (Math.sin(t / 520 + off) + 1) * 0.5 * S0.float;
    if (e.moving) {                                         // todo sincronizado con el ciclo de 4 cuadros de pixelmago.js (260 ms por paso)
      const q = (t % 260) / 260, bob = 0.5 - 0.5 * Math.cos(2 * Math.PI * (q - 0.25)), land = 1 - bob, k = Math.min(1, S0.hop / 2);
      oy -= Math.round(bob * S0.hop * 0.5) + (S0.float ? S0.float * 0.5 : 0); sy *= 1 - 0.03 * land * k; sx *= 1 + 0.025 * land * k;
      lean += dirx * S0.lean * 0.4 + (e.dir === "down" ? 0.01 : 0); ox += Math.sin(t / 260 * Math.PI) * S0.sway * 0.5;
    }
    const ca = castAt.get(e.id || id);
    if (ca !== undefined) {
      const k = (t - ca) / 1000;
      if (k < 0.8) { const amp = Math.exp(-k * 5.5), s = Math.cos(k * 26) * amp; sy *= 1 + 0.2 * s; sx *= 1 - 0.14 * s; lean += dirx * 0.1 * amp; oy -= 2.2 * amp * Math.abs(Math.sin(k * 13)); }
    }
    if (cs) {
      const k = Math.max(0, Math.min(1, (t - cs.t0) / (cs.dur * 1000))), tr = Math.sin(t / 38);
      oy -= 3.5 * k + (S0.float ? 1 : 0); sy *= 1 + 0.06 * k + 0.025 * k * tr; sx *= 1 - 0.04 * k; ox += tr * 0.9 * k * k;
    }
    return { ox, oy, sx, sy, lean };
  }
  function mobElastic(m, id, t) {
    const off = hid(id); let ox = 0, oy = 0, sx = 1, sy = 1; const b = Math.sin(t / 420 + off);
    sy += b * 0.018; sx -= b * 0.012;
    if (m.moving) { const w = Math.abs(Math.sin(t / (m.type === "slime" ? 120 : 160) + off)), land = 1 - w; if (m.type === "slime") { oy -= w * 3.4; sy *= 1 + (w - 0.5) * 0.12; sx *= 1 - (w - 0.5) * 0.1; } else { oy -= w * (m.type === "arana" || m.type === "gargola" ? 0.6 : 1.1); sy *= 1 - land * 0.025; } }
    if (m.type === "gargola") oy -= 3 + Math.sin(t / 260 + off) * 1.6;
    return { ox, oy, sx, sy };
  }
  const chargeOf = (id, t, flag) => { const c = chg.get(id); if (!c) return null; if ((!flag && t - c.t0 > 400) || t - c.t0 > c.dur * 1000 + 800) { chg.delete(id); return null; } return c; };
  const hsh = (i, s) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
  function drawCharge(c, px, py, t, front) {                // animacion de "super": cada escuela concentra su poder a su manera
    const k = Math.max(0, Math.min(1, (t - c.t0) / (c.dur * 1000))), s = D.SCHOOLS[c.s], tt = t / 1000;
    g.save();
    if (!front) {
      const R0 = 10 + 22 * k, gr = g.createRadialGradient(px, py - 12, 2, px, py - 12, 18 + 20 * k); gr.addColorStop(0, s.glow); gr.addColorStop(1, "rgba(0,0,0,0)");
      g.globalAlpha = 0.12 + 0.3 * k; g.fillStyle = gr; g.beginPath(); g.ellipse(px, py - 12, 20 + 20 * k, 24 + 14 * k, 0, 0, 7); g.fill();
      g.globalAlpha = 0.35 + 0.5 * k; g.strokeStyle = s.color; g.lineWidth = 1.2; for (const m of [1, 0.62]) { g.beginPath(); g.ellipse(px, py, R0 * m, R0 * m * 0.42, 0, 0, 7); g.stroke(); }
      g.fillStyle = s.glow; for (let i = 0; i < 10; i++) { const a = tt * (i % 2 ? -1.4 : 1.4) * 0.8 + i * 0.628, r = R0 * (i % 2 ? 0.62 : 1); g.fillRect(px + Math.cos(a) * r - 1, py + Math.sin(a) * r * 0.42 - 1, 2, 2); }
      if (c.aim) { const ax = c.tx - cam.x, ay = c.ty - cam.y, pr = c.r * (0.7 + 0.3 * Math.sin(t / 110)); g.globalAlpha = 0.25 + 0.4 * k; g.strokeStyle = s.color; g.setLineDash([3, 3]); g.beginPath(); g.arc(ax, ay, pr, 0, 7); g.stroke(); g.setLineDash([]); g.globalAlpha = 0.08 + 0.18 * k; g.fillStyle = s.color; g.beginPath(); g.arc(ax, ay, pr, 0, 7); g.fill(); g.globalAlpha = 0.5; g.fillStyle = s.glow; g.fillRect(ax - 1, ay - 1, 2, 2); }
      if (c.s === "luz") { g.globalAlpha = 0.18 + 0.4 * k; const w = 6 + 16 * k, gl = g.createLinearGradient(0, py - 140, 0, py); gl.addColorStop(0, "rgba(255,246,170,0)"); gl.addColorStop(0.7, "rgba(255,246,170,.8)"); gl.addColorStop(1, "rgba(255,255,255,.95)"); g.fillStyle = gl; g.fillRect(px - w / 2, py - 140, w, 140); g.globalAlpha = 0.5 + 0.4 * k; g.fillRect(px - w / 6, py - 140, w / 3, 140); }
    } else {
      switch (c.s) {
        case "fuego": for (let i = 0; i < 16; i++) { const h = hsh(i, 1), life = 26 + 26 * k, y2 = ((tt * 52 * (0.7 + h) + i * 13) % life), x2 = px + (h - 0.5) * (24 - 8 * k) + Math.sin(tt * 6 + i) * 2; g.globalAlpha = 1 - y2 / life; g.fillStyle = ["#ff3a1a", "#ff7a2a", "#ffd24a", "#fff3a0"][i % 4]; g.fillRect(x2, py - 4 - y2, 2 + (i % 3 === 0), 2 + (i % 2)); } break;
        case "hielo": for (let i = 0; i < 12; i++) { const a = tt * 2.6 + i * 0.52, r = 12 + 7 * Math.sin(i * 1.7) + 8 * k; g.globalAlpha = 0.9; g.fillStyle = i % 3 ? "#dff8ff" : "#7fd8ff"; g.fillRect(px + Math.cos(a) * r, py - 16 + Math.sin(a) * r * 0.45 - i, 3, 2); g.fillRect(px + Math.cos(a) * r + 1, py - 14 + Math.sin(a) * r * 0.45 - i, 1, 3); } g.fillStyle = "#fff"; for (let i = 0; i < 10; i++) { const h = hsh(i, 2), y2 = (tt * 24 + h * 60) % 56; g.globalAlpha = 0.8; g.fillRect(px + (h - 0.5) * 40, py - 56 + y2, 1, 1); } break;
        case "oscuridad": for (let i = 0; i < 20; i++) { const ph = (tt * 1.1 + i / 20) % 1, a = tt * 5 + i * 0.7, r = (1 - ph) * 30, y2 = py - 12 - ph * 4; g.globalAlpha = 0.35 + 0.65 * ph; g.fillStyle = i % 3 ? "#b36bff" : "#6aff8a"; g.fillRect(px + Math.cos(a) * r, y2 + Math.sin(a) * r * 0.55, 2 + (ph > 0.7), 2); } g.globalAlpha = 0.25 + 0.4 * k; g.fillStyle = "#12041e"; g.beginPath(); g.ellipse(px, py - 12, 8 + 6 * k, 10 + 8 * k, 0, 0, 7); g.fill(); break;
        case "luz": for (let i = 0; i < 16; i++) { const h = hsh(i, 3), y2 = (tt * 30 * (0.6 + h) + i * 9) % 70; g.globalAlpha = 1 - y2 / 70; g.fillStyle = i % 2 ? "#fff6a0" : "#ffffff"; g.fillRect(px + (h - 0.5) * 30, py - 2 - y2, 2, 2); } g.globalAlpha = 0.5 + 0.5 * k; g.strokeStyle = "#ffe27a"; g.lineWidth = 1.4; g.beginPath(); g.ellipse(px, py - 46 - 6 * k, 7 + 6 * k, 2.6 + 1.6 * k, 0, 0, 7); g.stroke(); for (let i = 0; i < 6; i++) { const a = tt * 3 + i * 1.047; g.fillStyle = "#fff"; g.fillRect(px + Math.cos(a) * (9 + 6 * k) - 1, py - 46 - 6 * k + Math.sin(a) * 3, 2, 2); } break;
        case "druida": for (let i = 0; i < 14; i++) { const h = hsh(i, 4), a = tt * 3.6 + i * 0.9, r = 8 + (i % 4) * 3, y2 = (tt * 22 * (0.6 + h) + i * 11) % 50; g.globalAlpha = 1 - y2 / 60; g.fillStyle = i % 3 ? "#74d44e" : "#4aa040"; g.fillRect(px + Math.cos(a) * r, py - 2 - y2, 3, 1.6); g.fillRect(px + Math.cos(a) * r + 1, py - 1 - y2, 1, 2); } g.globalAlpha = 0.6; g.strokeStyle = "#4aa040"; g.lineWidth = 1.4; for (let i = 0; i < 5; i++) { const a = i * 1.257 + tt * 0.5, r = 14 + 6 * k; g.beginPath(); g.moveTo(px + Math.cos(a) * r, py + Math.sin(a) * r * 0.42); g.quadraticCurveTo(px + Math.cos(a) * r * 1.1, py - 8 * k, px + Math.cos(a + 0.4) * r * 0.9, py - 14 * k); g.stroke(); } break;
      }
      g.globalAlpha = 1; g.fillStyle = "#000"; g.fillRect(px - 13, py + 5, 26, 4); g.fillStyle = "#2a2234"; g.fillRect(px - 12, py + 6, 24, 2); g.fillStyle = s.glow; g.fillRect(px - 12, py + 6, 24 * k, 2);
    }
    g.restore();
  }
  function finale(e) {                                      // se libera el poder cargado: estallido, temblor de pantalla y destello
    const s = D.SCHOOLS[e.s]; chg.delete(e.id);
    ring(e.x, e.y + 8, 24, s.glow); ring(e.x, e.y + 8, 44, s.color); ring(e.x, e.y + 8, 70, s.glow);
    for (let i = 0; i < 36; i++) { const a = rnd() * 6.28, v = 40 + rnd() * 90; P({ k: "dot", x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7 - 20, c: i % 3 ? s.glow : s.color, life: 500 + rnd() * 500 }); }
    shakeUntil = now() + 450; shakeAmp = e.id === myId ? 3.2 : 1.6;
    if (e.s === "luz" && e.id === myId) { $("flash").classList.remove("on"); void $("flash").offsetWidth; $("flash").classList.add("on"); }
  }
  const SIDES = [["up", 0, -1], ["down", 0, 1], ["left", -1, 0], ["right", 1, 0]];
  const tAt = (tx, ty) => (tx < 0 || ty < 0 || tx >= map.w || ty >= map.h) ? 1 : map.t[ty * map.w + tx];
  function terrainExtras(v, tx, ty, px, py, t) {             // espuma en la orilla, pasto sobre el camino, adornos, antorchas
    const E2 = T.edge;
    if (v === 2) { for (const [n, dx, dy] of SIDES) { const o = tAt(tx + dx, ty + dy); if (o !== 2 && o !== 1) g.drawImage(E2.foam[n], px, py); } }
    else if (v === 0 || v === 6) {
      for (const [n, dx, dy] of SIDES) if (tAt(tx + dx, ty + dy) === 2) g.drawImage(E2.shore[n], px, py);
      if (v === 0 && map.kind === "over") { const h = D.hash2(tx, ty, 17); if (h < 0.03) g.drawImage(T.deco.rock, px, py); else if (h < 0.055) g.drawImage(T.deco.mush, px, py); else if (h < 0.13) g.drawImage(T.deco.tuft[h < 0.09 ? 0 : 1], px, py); else if (h < 0.15) g.drawImage(T.deco.bloom, px, py); }
    }
    else if (v === 3) { for (const [n, dx, dy] of SIDES) { const o = tAt(tx + dx, ty + dy); if (o === 0 || o === 6) g.drawImage(E2.grass[n], px, py); } }
    else if (v === 8) { if (tAt(tx, ty - 1) === 9) g.drawImage(E2.wall, px, py); }
    else if (v === 12) { const h = D.hash2(tx, ty, 19); if (h < 0.022) g.drawImage(T.ashDeco[0], px, py); else if (h < 0.036) g.drawImage(T.ashDeco[1], px, py); else if (h < 0.07) g.drawImage(T.ashDeco[2], px, py); }
    else if (v === 9) { if (tAt(tx, ty + 1) === 8 && D.hash2(tx, ty, 41) > 0.8) g.drawImage(T.torch[Math.floor(t / 130) % 3], px, py); }
  }
  function draw(t, dt) {
    g.setTransform(RES, 0, 0, RES, 0, 0); g.imageSmoothingEnabled = false; g.fillStyle = "#101810"; g.fillRect(0, 0, VW, VH); L = [];
    if (!S || !map) { lc.clearRect(0, 0, lbl.width, lbl.height); return; }
    const y = S.you, me = smooth("me", y.x, y.y, dt), dun = map.kind === "dun" || map.kind === "wild";
    cam.x = Math.round(clamp(me.x - VW / 2, 0, map.w * TS - VW)); cam.y = Math.round(clamp(me.y - VH / 2, 0, map.h * TS - VH));
    if (shakeUntil > t) { const a = shakeAmp * (shakeUntil - t) / 450; cam.x += Math.round((rnd() - 0.5) * 2 * a); cam.y += Math.round((rnd() - 0.5) * 2 * a); }
    const x0 = Math.floor(cam.x / TS), x1 = Math.ceil((cam.x + VW) / TS), y0 = Math.floor(cam.y / TS), y1 = Math.ceil((cam.y + VH) / TS), wf = Math.floor(t / 500) % 2;
    for (let ty = y0; ty < y1; ty++) for (let tx = x0; tx < x1; tx++) {
      if (tx < 0 || ty < 0 || tx >= map.w || ty >= map.h) continue;
      const v = map.t[ty * map.w + tx], px = tx * TS - cam.x, py = ty * TS - cam.y;
      let im; if (v === 0) im = T.grass[Math.floor(D.hash2(tx, ty, 3) * 3)]; else if (v === 1) im = T.tree[Math.floor(D.hash2(tx, ty, 9) * 3)]; else if (v === 2) im = T.water[wf]; else if (v === 3) im = T.path; else if (v === 4) im = T.floor[Math.floor(D.hash2(tx, ty, 2) * 3)]; else if (v === 5) im = T.fence; else if (v === 6) im = T.flower[(tx + ty) & 1]; else if (v === 7) im = T.statue;
      else if (v === 8) im = T.dfloor[(tx * 7 + ty * 3) & 1]; else if (v === 9) im = T.dwall; else if (v === 10) im = T.portal[Math.floor(t / 180) % 3]; else if (v === 12) im = T.ash[Math.floor(D.hash2(tx, ty, 6) * 3)]; else if (v === 13) im = T.deadtree; else if (v === 14) im = T.lava[wf]; else if (v === 15) im = T.boulder; else im = T.crystal;
      g.drawImage(im, px, py);
      terrainExtras(v, tx, ty, px, py, t);
    }
    for (const [pt, txt, col] of [[map.portal, map.kind === "over" ? "Mazmorra" : "Volver", "#cfa8ff"], [map.portal2, "Tierras Malditas (Nv 8-15)", "#ff9a6a"]]) if (pt && pt.x > cam.x - 40 && pt.x < cam.x + VW + 40 && pt.y > cam.y - 20 && pt.y < cam.y + VH + 20) label(txt, pt.x - cam.x, pt.y - cam.y - 14, col, 11);
    for (const z of S.zones) { const c = D.SCHOOLS[z.s].color, k = 1 - z.left / Math.max(0.1, z.total); g.save(); g.globalAlpha = 0.12 + 0.25 * k; g.fillStyle = c; g.beginPath(); g.arc(z.x - cam.x, z.y - cam.y, z.r, 0, 7); g.fill(); g.globalAlpha = 0.8; g.strokeStyle = c; g.setLineDash([3, 3]); g.stroke(); g.restore(); }
    for (const r of S.rains || []) { g.save(); g.globalAlpha = 0.16; g.fillStyle = "#fff6a0"; g.beginPath(); g.arc(r.x - cam.x, r.y - cam.y, r.r, 0, 7); g.fill(); g.globalAlpha = 0.7; g.strokeStyle = "#fff6a0"; g.setLineDash([2, 3]); g.stroke(); g.setLineDash([]); g.fillStyle = "#fffbd0"; for (let i = 0; i < 14; i++) { const a = i * 2.4, rr = Math.sqrt((i + 1) / 14) * r.r * 0.9, dy = (t / 7 + i * 29) % 26; g.fillRect(r.x - cam.x + Math.cos(a) * rr, r.y - cam.y + Math.sin(a) * rr * 0.8 - 14 + dy, 1, 3); } g.restore(); }
    for (const c of S.corpses || []) drawCorpse(c, c.x - cam.x, c.y - cam.y, t);
    for (const d of S.drops) {                                  // objetos en el suelo: brillo segun rareza, sombra, destellos y nombre al acercarte
      const rc = RAR[d.rar].c, bob = Math.sin(t / 250 + d.x) * 1.5, px = Math.round(d.x - cam.x), gy = Math.round(d.y - cam.y), pulse = 0.5 + 0.5 * Math.sin(t / 220 + d.x);
      const ic = ArcRender.itemIcon(d.slot, D.itemColor(d, y.school), rc, y.school, d.ci), iw = 30, ih = 30, top = gy + 3 + bob - ih;
      g.save();
      g.globalAlpha = 0.16 + d.rar * 0.09 + 0.1 * pulse * (d.rar + 1) / 3; g.fillStyle = rc; g.beginPath(); g.ellipse(px, gy, 9 + d.rar * 2, 4 + d.rar, 0, 0, 7); g.fill();
      g.globalAlpha = 1; g.fillStyle = "rgba(0,0,0,.38)"; g.beginPath(); g.ellipse(px, gy + 1, 5 - bob * 0.5, 1.8, 0, 0, 7); g.fill();
      if (d.rar >= 2) { const gr = g.createLinearGradient(0, gy - 36, 0, gy); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(1, rc); g.globalAlpha = 0.26 + 0.12 * pulse; g.fillStyle = gr; g.fillRect(px - 3, gy - 36, 6, 36); g.globalAlpha = 1; }
      g.imageSmoothingEnabled = true; g.drawImage(ic, Math.round(px - iw / 2), Math.round(top), Math.round(iw), Math.round(ih));
      for (let i = 0, n = d.rar > 0 ? d.rar + 2 : 0; i < n; i++) { const a = t / 420 + i * 6.283 / n, sx = Math.round(px + Math.cos(a) * 10), sy = Math.round(gy - ih / 2 - 1 + Math.sin(a) * 5); if (Math.sin(t / 130 + i * 2) > -0.2) { g.fillStyle = "#fff"; g.fillRect(sx, sy, 1, 1); g.fillStyle = rc; g.fillRect(sx - 1, sy, 1, 1); g.fillRect(sx + 1, sy, 1, 1); g.fillRect(sx, sy - 1, 1, 1); g.fillRect(sx, sy + 1, 1, 1); } }
      g.restore();
      if (d.name && (d.rar >= 2 || Math.hypot(d.x - y.x, d.y - y.y) < 36)) label(d.name, px, top - 4, rc, 10);
    }
    const ents = [];
    for (const m of S.mobs) ents.push({ k: "mob", e: m, y: m.y });
    for (const p of S.players) ents.push({ k: "pl", e: p, y: p.dead ? p.y - 100 : p.y });
    ents.push({ k: "me", e: y, y: y.dead ? me.y - 100 : me.y });
    ents.sort((a, b) => a.y - b.y);
    for (const o of ents) {
      const e = o.e, id = o.k === "me" ? "me" : e.id, d = o.k === "me" ? me : smooth(id, e.x, e.y, dt), px = Math.round(d.x - cam.x), py = Math.round(d.y - cam.y), fr = e.moving && Math.floor(t / 150) % 2 ? 1 : 0;
      if (o.k !== "mob" && mode === "team") { g.save(); g.strokeStyle = CLAN[e.team].c; g.globalAlpha = 0.9; g.lineWidth = 1.2; g.beginPath(); g.ellipse(px, py, 8, 3.4, 0, 0, 7); g.stroke(); g.restore(); }
      g.fillStyle = "rgba(0,0,0,.3)"; g.beginPath(); g.ellipse(px, py, o.k === "mob" ? (e.type === "boss" ? 16 : Math.max(8, ArcRender.mob(e.type, 0).width / 3)) : 9, 3.2, 0, 0, 7); g.fill();
      if (o.k === "mob") {
        const im = ArcRender.mob(e.type, fr, e.ak), W2 = im.width, H2 = im.height, boss = e.type === "boss", mineM = e.own === myId, minion = !!e.own; const me2 = mobElastic(e, id, t); g.save(); g.translate(px + me2.ox, py + me2.oy); g.scale(me2.sx, me2.sy); g.translate(-px, -py); if (e.dir === "left") { g.translate(px, 0); g.scale(-1, 1); g.drawImage(im, -W2 / 2, py - H2 + 1); } else g.drawImage(im, px - W2 / 2, py - H2 + 1); g.restore();
        const bw = boss ? 30 : 20, md = D.MOBS[e.type], dl = md.lvl - y.lvl; bar(px - bw / 2, py - H2 - 4, bw, e.hp / e.maxhp, boss ? "#c040ff" : minion ? "#5ad05a" : "#d04040"); hpNum(e.hp, e.maxhp, px + bw / 2 + 3, py - H2 - 1);
        label(minion ? (mineM ? "Tu esbirro" : "Esbirro") : "Nv " + md.lvl + " " + md.n + (dl >= 4 ? " ☠" : ""), px, py - H2 - 8, boss ? "#f0c0ff" : minion ? "#b8f0b8" : diffColor(dl)); fxIcons(e.fx, px, py - H2 - 15);
      } else {
        const s = D.SCHOOLS[e.school], dim = o.k === "me" ? y.invl > 0 : !!e.inv;
        const pup = ArcPixel.has(e.school) && !e.form;
        if (e.dead && pup) { ArcPixel.draw(g, e.school, e.look, e.vis, { x: px, y: py - 2, dir: e.dir, t, dead: true, }); g.fillStyle = "#fff6a0"; g.fillRect(px - 1, py - 18 + Math.round(Math.sin(t / 300) * 2), 2, 2); label(e.name + " (caído)", px, py - 20, "#d8b0ff"); continue; }
        if (e.dead) {                                                           // el mago caido queda tendido en el suelo
          g.save(); g.translate(px, py - 3); g.rotate(Math.PI / 2); g.globalAlpha = 0.85; { const im = ArcRender.wizard(e.school, e.vis, "down", 0, 0), iw = im.gw || im.width, ih = im.gh || im.height; g.drawImage(im, -iw / 2, -ih / 2, iw, ih); } g.restore();
          g.fillStyle = "#fff6a0"; g.fillRect(px - 1, py - 14 + Math.round(Math.sin(t / 300) * 2), 2, 2);
          label(e.name + " (caído)", px, py - 14, "#d8b0ff"); continue;
        }
        const cid = o.k === "me" ? y.id : e.id, cs = chargeOf(cid, t, o.k === "me" ? !!y.chg : !!e.ch); if (cs) drawCharge(cs, px, py, t, false);
        const el = elastic(e, cid, t, cs); g.save(); g.translate(px + el.ox, py + el.oy); g.transform(1, 0, -el.lean, 1, 0, 0); g.scale(el.sx, el.sy); g.translate(-px, -py);
        if (dim) g.globalAlpha = 0.55 + 0.25 * Math.sin(t / 80);
        if (e.form) { const im = ArcRender.beast(e.form, fr); if (e.dir === "left") { g.translate(px, 0); g.scale(-1, 1); g.drawImage(im, -im.width / 2, py - im.height + 1); } else g.drawImage(im, px - im.width / 2, py - im.height + 1); }
        else if (pup) { if (e.moving && !cs) dustStep(cid, e, px, py, t); ArcPixel.draw(g, e.school, e.look, e.vis, { x: px, y: py, dir: e.dir, t, moving: e.moving && !cs, cast: e.cast || !!cs }); if (e.cast && (o.k === "me")) { /* brillo de lanzamiento lo da el baston */ } }
        else { const bobY = e.moving || e.cast ? 0 : (Math.floor(t / 520 + (id.length + id.charCodeAt(id.length - 1))) % 2 ? 0 : -1); { const im = ArcRender.wizard(e.school, e.vis, e.dir, fr, e.cast || !!cs, e.moving && !cs); g.drawImage(im, px - (im.ax || 13), py - (im.ay || 41) + (im.ax ? 0 : bobY), im.gw || im.width, im.gh || im.height); } ambient(e, px, py, dt); } g.restore(); if (cs) drawCharge(cs, px, py, t, true);
        if (e.sh) { g.save(); g.strokeStyle = s.glow; g.globalAlpha = 0.6 + 0.2 * Math.sin(t / 120); g.beginPath(); g.ellipse(px, py - 10, 9, 12, 0, 0, 7); g.stroke(); g.restore(); }
        const hp = o.k === "me" ? y.hp / y.maxhp : e.hp / e.maxhp, ally = o.k === "me" || mode === "coop" || (mode === "team" && e.team === y.team);
        const wimg = e.form || pup ? null : ArcRender.wizard(e.school, e.vis, e.dir, fr, e.cast, e.moving), top = e.form ? ArcRender.beast(e.form, 0).height + 4 : pup ? ArcPixel.TOP : (wimg.gh ? wimg.gh - 3 : 46); bar(px - 10, py - top, 20, hp, ally ? "#5ad05a" : "#d04040"); hpNum(o.k === "me" ? y.hp : e.hp, o.k === "me" ? y.maxhp : e.maxhp, px + 13, py - top + 3); label((o.k === "me" || mode !== "coop" ? "" : "Nv " + e.lvl + " ") + e.name + (e.wait ? " (libre)" : ""), px, py - top - 3, nameColor(e, o.k === "me")); fxIcons(e.fx, px, py - top - 9);
      }
    }
    for (const q of S.proj) { const c = D.SCHOOLS[q.s], px = q.x - cam.x, py = q.y - cam.y; g.save(); g.globalAlpha = 0.35; g.fillStyle = c.color; g.beginPath(); g.arc(px, py, q.r * 2, 0, 7); g.fill(); g.globalAlpha = 1; g.fillStyle = c.color; g.beginPath(); g.arc(px, py, q.r, 0, 7); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(px, py, q.r * 0.45, 0, 7); g.fill(); g.restore(); }
    const tn = now();
    parts = parts.filter(p => tn - p.t0 < p.life);
    for (const p of parts) {
      const k = (tn - p.t0) / p.life; if (k < 0) continue; const dts = (tn - p.t0) / 1000, px = p.x + p.vx * dts - cam.x, py = p.y + p.vy * dts + (p.gy ? 0.5 * p.gy * dts * dts : 0) - cam.y;
      g.save(); g.globalAlpha = 1 - k;
      if (p.k === "dot") { g.fillStyle = p.c; g.fillRect(px, py, 2, 2); }
      else if (p.k === "dust") { const z = 2 + Math.floor(k * 3); g.globalAlpha = 0.6 * (1 - k); g.fillStyle = p.c; g.fillRect(Math.round(px - z / 2), Math.round(py - z / 2), z, z); }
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
    if (TOUCH && S && !S.you.dead) drawAim(t);
    const vg = g.createRadialGradient(VW / 2, VH / 2, dun ? 70 : 110, VW / 2, VH / 2, 250); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, dun ? "rgba(10,0,24,.6)" : "rgba(0,0,20,.35)"); g.fillStyle = vg; g.fillRect(0, 0, VW, VH);
    lc.clearRect(0, 0, lbl.width, lbl.height); lc.textAlign = "center"; lc.lineJoin = "round";
    for (const l of L) { lc.textAlign = l.al || "center"; lc.globalAlpha = l.a; lc.font = "bold " + l.s + "px Georgia"; lc.lineWidth = 3; lc.strokeStyle = "rgba(0,0,0,.9)"; lc.strokeText(l.t, l.x, l.y); lc.fillStyle = l.c; lc.fillText(l.t, l.x, l.y); }
    lc.globalAlpha = 1; lc.textAlign = "center"; drawTalk(me, cam);
  }
  function buildMini() {
    mini = document.createElement("canvas"); mini.width = map.w; mini.height = map.h; const m = mini.getContext("2d"), col = ["#5a9a40", "#2f6a30", "#3a70c0", "#b89a5a", "#c8c0b0", "#7a5a3a", "#5a9a40", "#8a8478", "#4a4458", "#1a1424", "#b36bff", "#6a3aa8", "#5c525a", "#3a3036", "#d84a10", "#6a6470"];
    for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) { m.fillStyle = col[map.t[y * map.w + x]]; m.fillRect(x, y, 1, 1); }
    const mc = $("mini"); mc.width = map.w; mc.height = map.h; mc.style.height = Math.round(192 * map.h / map.w) + "px";
  }

  // ---------- interfaz (HTML) ----------
  const tip = it => it.name + "\n" + RAR[it.rar].n + " · nivel " + it.lvl + "\n" + Object.keys(it.stats).map(k => "+" + it.stats[k] + D.STAT_U[k] + " " + D.STAT_N[k]).join("\n");
  const mySch = () => S ? S.you.school : (curProf ? curProf.school : "fuego");
  const icons = new Map(), iconUrl = it => { const col = D.itemColor(it, mySch()), k = it.slot + col + it.rar + mySch() + (it.ci | 0); if (!icons.has(k)) icons.set(k, ArcRender.itemIcon(it.slot, col, RAR[it.rar].c, mySch(), it.ci).toDataURL()); return icons.get(k); };
  const itemHtml = (it, extra) => `<div class="it" ${extra || ""} title="${tip(it)}"><img src="${iconUrl(it)}" alt=""><b style="color:${RAR[it.rar].c}">${it.name}</b><small><span style="color:${RAR[it.rar].c}">${RAR[it.rar].n}</span> · ${Object.keys(it.stats).map(k => "+" + it.stats[k] + D.STAT_U[k] + " " + D.STAT_N[k]).join(" · ")}</small></div>`;
  const fmt = s => Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  function hud(t) {
    if (!S || t < hudAt) return; hudAt = t + 90; const y = S.you, sch = D.SCHOOLS[y.school];
    $("hName").textContent = y.name; $("hInfo").textContent = sch.title + " · Nivel " + y.lvl; $("hInfo").style.color = sch.color;
    $("hpF").style.width = 100 * y.hp / y.maxhp + "%"; $("mpF").style.width = 100 * y.mp / y.maxmp + "%"; $("xpF").style.width = (y.lvl >= D.MAXLVL || mode !== "coop" ? 100 : 100 * y.xp / y.need) + "%";
    $("hpT").textContent = y.hp + "/" + y.maxhp; $("mpT").textContent = y.mp + "/" + y.maxmp;
    $("hGold").textContent = mode === "coop" ? "Oro " + y.gold + " · Derrotas " + y.kills + (y.school === "oscuridad" ? " · Esbirros " + y.minions : "") + (y.form ? " · Forma " + y.formLeft + " s" : "") : "Derrotas " + (S.match.rows.find(r => r.you) || { k: 0 }).k;
    $("safe").hidden = !(y.inBase && mode === "coop"); renderTarget(y); talkTick(t, y);
    const hint = $("hint"); if (y.nearPortal && !y.dead) { hint.hidden = false; hint.textContent = S.z === 1 ? "E: salir de la mazmorra" : S.z === 2 ? "E: volver al mundo principal" : y.nearPortal === 2 ? "E: viajar a las Tierras Malditas (monstruos de nivel 8 a 15)" : "E: entrar a la mazmorra (grupo de 3 escuelas distintas)"; } else hint.hidden = true;
    const hj = JSON.stringify([y.sp, !!y.form, y.lvl]); if (hj !== hotJson) { hotJson = hj; renderHot(); renderPow(); }
    if (powTab === "mob" && !$("pow").hidden && t > powAt) { powAt = t + 400; renderPow(); }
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

  // ---------- panel del enemigo: nivel, vida y cuantos golpes faltan ----------
  let tgtId = null, tgtUntil = 0;
  function pickTarget(y) {
    const wx = cam.x + mouse.x, wy = cam.y + mouse.y; let best = null, bd = 1e9;
    for (const m of S.mobs) if (Math.abs(wx - m.x) < 13 && wy > m.y - 30 && wy < m.y + 5) { const d = Math.abs(wy - m.y); if (d < bd) { bd = d; best = m; } }
    if (best) return best;
    for (const m of S.mobs) { const d = Math.hypot(m.x - y.x, m.y - y.y); if (d < 70 && d < bd) { bd = d; best = m; } }
    return best;
  }
  const myPow = y => 1 + (y.lvl - 1) * 0.03 + ((y.gear && y.gear.pow) || 0) / 100, myDef = y => Math.min(0.6, ((y.gear && y.gear.def) || 0) / 100);
  function renderTarget(y) {
    const box = $("tgt"); let m = y.dead ? null : pickTarget(y);
    if (m) { tgtId = m.id; tgtUntil = now() + 2500; } else if (tgtId && now() < tgtUntil) m = S.mobs.find(x => x.id === tgtId) || null;
    if (!m || TOUCH) { box.hidden = true; return; }                 // en el celular la info va en la Guía, para no tapar el juego
    const h = mobHtml(m, y); if (box.dataset.h !== h) { box.dataset.h = h; box.innerHTML = h; } box.hidden = false;
  }
  function mobHtml(m, y) {
    const md = D.MOBS[m.type], minion = !!m.own, d = md.lvl - y.lvl, mult = (md.weak && md.weak[y.school]) || (md.resist && md.resist[y.school]) || 1;
    let h = minion ? `<b style="color:#b8f0b8">${m.own === myId ? "Tu esbirro" : "Esbirro"}</b>` : `<b style="color:${diffColor(d)}">Nv ${md.lvl} · ${md.n}</b> <small style="color:${diffColor(d)}">(${diffWord(d)})</small>`;
    h += `<div class="bar tb"><i style="width:${100 * m.hp / m.maxhp}%"></i><span>${m.hp} / ${m.maxhp}</span></div>`;
    if (!minion) {
      let per = 0, what = "";
      if (y.form) { per = D.FORMS[y.form].claw.dmg; what = "Zarpazo"; } else { const s0 = D.spellFor(y.school, 0, y.lvl); if (s0 && s0.dmg) { per = s0.dmg * (s0.shots || 1); what = s0.n; } }
      per = Math.round(per * myPow(y) * mult);
      if (per > 0) h += `<div>${what}: ~${per} → lo matás en <b>${Math.ceil(m.hp / per)}</b> golpe${Math.ceil(m.hp / per) === 1 ? "" : "s"}</div>`;
      if (md.dmg > 0) { const hit = Math.max(1, Math.round(md.dmg * (1 - myDef(y)) * (y.form ? 1 - D.FORMS[y.form].red : 1))), n = Math.ceil(y.hp / hit); h += `<div>Te pega ${hit} → te mata en <b style="color:${n <= 3 ? "#ff7a6a" : "#fff"}">${n}</b> golpe${n === 1 ? "" : "s"}</div>`; }
      if (mult > 1) h += `<div style="color:#7aff8a">¡Débil a tu escuela! daño ×${mult}</div>`; else if (mult < 1) h += `<div style="color:#ff9a8a">Resiste tu escuela: daño ×${mult}</div>`;
      if (md.weak) h += `<div class="dim">Débil a: ${Object.keys(md.weak).map(k => D.SCHOOLS[k].name).join(", ")}</div>`;
      if (md.resist) h += `<div class="dim">Resiste: ${Object.keys(md.resist).map(k => D.SCHOOLS[k].name).join(", ")}</div>`;
    }
    return h;
  }

  // ---------- explicacion de los poderes al pasar el mouse ----------
  const KINDN = { proj: "Proyectil: sale hacia donde apunta el mouse.", aoe_t: "Zona: cae en el punto que señalás con el mouse.", aoe_s: "Explosión alrededor tuyo.", self: "Se activa sobre vos (y aliados muy cercanos).", heal: "Cura a aliados cercanos (o a vos).", revive: "Revive a aliados caídos cercanos.", raise: "Levanta cadáveres cercanos como esbirros.", form: "Te transformás en un animal." };
  const FXT = { burn: f => `Quema ${f.dps} por segundo durante ${f.dur} s`, slow: f => `Reduce la velocidad al ${Math.round(f.m * 100)}% durante ${f.dur} s`, root: f => `Inmoviliza ${f.dur} s`, stun: f => `Aturde ${f.dur} s`, curse: f => `El enemigo recibe ${Math.round(f.amp * 100)}% más de daño durante ${f.dur} s`, poison: f => `Envenena: ${f.dps} por segundo durante ${f.dur} s` };
  const kindText = k => { const t = KINDN[k] || ""; return !TOUCH ? t : t.replace("sale hacia donde apunta el mouse", "sale hacia el enemigo marcado (o hacia donde arrastres)").replace("cae en el punto que señalás con el mouse", "cae sobre el enemigo marcado (o donde arrastres)").replace(/con el mouse/g, "arrastrando").replace(/el mouse/g, "el dedo"); };
  function spellLines(sp, y) {
    const o = [kindText(sp.kind)], pw = myPow(y);
    if (sp.dmg) o.push(`Daño: <b>${Math.round(sp.dmg * pw)}</b>` + (sp.shots > 1 ? ` por lanza (${sp.shots} lanzas)` : "") + (sp.meteors > 1 ? ` por meteoro (${sp.meteors} meteoros)` : "") + (sp.splash ? ` · también daña a los cercanos` : ""));
    if (sp.fx) for (const k in sp.fx) if (FXT[k]) o.push(FXT[k](sp.fx[k]));
    if (sp.steal) o.push(`Te devolvés el ${Math.round(sp.steal * 100)}% del daño como vida`);
    if (sp.heal) o.push(`Te curás el ${Math.round(sp.heal * 100)}% del daño causado`);
    if (sp.shield) o.push(`Escudo que absorbe <b>${sp.shield.amt}</b> de daño durante ${sp.shield.dur} s`);
    if (sp.aura) o.push(`Quema ${sp.aura.dps} por segundo a quien se acerque`);
    if (sp.hot) o.push(`Recuperás <b>${sp.hot.hps}</b> de vida por segundo durante ${sp.hot.dur} s`);
    if (sp.charge) o.push(`⏳ Tiempo de carga: <b>${sp.charge} s</b>: quedás quieto concentrándote (un aturdimiento la rompe) y al final se libera con un estallido.`);
    if (sp.amt) o.push(`Cura <b>${sp.amt}</b> de vida a ${sp.targets} aliado${sp.targets > 1 ? "s" : ""} (o a vos)`);
    if (sp.rain) o.push(`Lluvia de luz: ${sp.rain.hps} de vida por segundo durante ${sp.rain.dur} s`);
    if (sp.kind === "revive") o.push(`Revive hasta ${sp.count} aliado${sp.count > 1 ? "s" : ""} con ${Math.round(sp.hp * 100)}% de vida`);
    if (sp.kind === "raise") o.push(`Levanta ${sp.count} esbirro${sp.count > 1 ? "s" : ""} a la vez (máx. ${sp.cap}) · fuerza ${Math.round(sp.power * 100)}%`);
    if (sp.kind === "form") { const F = D.FORMS[sp.form]; o.push(`${F.n}: velocidad ×${F.spd}, recibís ${Math.round(F.red * 100)}% menos de daño, zarpazo de ${F.claw.dmg}`, `Mientras sos animal solo podés dar zarpazos (clic) o volver a mago (4)`); }
    return o;
  }
  function showSpellTip(i, el) {
    if (!S || TOUCH) return; const h = spellHtml(i), tp = $("stip"); if (!h) return;
    tp.innerHTML = h; tp.hidden = false;
    const r = el.getBoundingClientRect(), s = $("stage").getBoundingClientRect();
    tp.style.left = clamp(r.left - s.left + r.width / 2 - 135, 4, s.width - 278) + "px"; tp.style.bottom = (s.bottom - r.top + 8) + "px";
  }
  function spellHtml(i) {
    const y = S.you, st = n => "★".repeat(n) + "☆".repeat(4 - n); let h;
    if (y.form && i === 0) h = `<b>Zarpazo</b><div>Ataque cuerpo a cuerpo de tu forma animal. No gasta maná.</div><div>Daño: <b>${Math.round(D.FORMS[y.form].claw.dmg * myPow(y))}</b></div>`;
    else if (y.form && (i === 1 || i === 2)) h = `<b>No disponible</b><div>No podés lanzar hechizos siendo animal. Volvé a mago con el poder 4.</div>`;
    else if (y.form && i === 3) h = `<b>Volver a mago</b><div>Dejás la forma animal y recuperás tus hechizos.</div>`;
    else {
      const sp = D.spellFor(y.school, i, y.lvl); if (!sp) return; const nx = sp.nl ? D.spellFor(y.school, i, sp.nl) : null;
      h = `<img class="ic" src="${ArcIcons.url(y.school, i)}"><b>${sp.n}</b> <span class="stars">${st(sp.rank)}</span><div class="dim">${TOUCH ? (i === 0 ? "Poder principal (el botón grande)" : "Poder " + (i + 1)) : "Tecla " + (i + 1) + (i < 2 ? " · " + (i === 0 ? "clic izquierdo" : "clic derecho") : "")}</div>` + spellLines(sp, y).map(x => `<div>${x}</div>`).join("") + `<div class="foot">Maná ${sp.mana} · Recarga ${sp.cd} s</div>` + (nx ? `<div class="next">Nivel ${sp.nl}: ${nx.desc}</div>` : `<div class="next">Mejora máxima alcanzada</div>`);
    }
    return h;
  }
  // ---------- pantalla "Poderes": los 4 poderes explicados ----------
  let powTab = "sp", powHtml = "", powAt = 0;
  $("powTabs").addEventListener("click", e => { const b = e.target.closest("[data-tab]"); if (b) { powTab = b.dataset.tab; powHtml = ""; renderPow(); $("pow").scrollTop = 0; } });
  function renderMobs() {                                            // pestaña Monstruos: el que tenés marcado y los que hay cerca
    const y = S.you, tg = (TOUCH ? autoTarget() : null) || (tgtId ? S.mobs.find(x => x.id === tgtId) : null), cur = tg && S.mobs.includes(tg) && !tg.own ? tg : null;
    let h = `<div class="howto"><b>Monstruos</b><div>Acá ves la info de los monstruos sin que te tape el juego. El color del nombre dice qué tan difícil es para tu nivel.</div></div>`;
    if (cur) h += `<h3>🎯 Tu objetivo</h3><div class="mobc">${mobHtml(cur, y)}</div>`;
    const seen = new Set(), near = S.mobs.filter(m => !m.own && m !== cur).sort((a, b) => Math.hypot(a.x - y.x, a.y - y.y) - Math.hypot(b.x - y.x, b.y - y.y)).filter(m => !seen.has(m.type) && seen.add(m.type));
    h += `<h3>👀 Cerca tuyo</h3>` + (near.length ? near.map(m => `<div class="mobc">${mobHtml(m, y)}</div>`).join("") : `<div class="empty">No hay monstruos cerca. Salí de la zona segura para encontrarlos.</div>`);
    return h;
  }
  function renderPow() {
    if (!S || $("pow").hidden) return; const y = S.you, sch = D.SCHOOLS[y.school];
    document.querySelectorAll("#powTabs [data-tab]").forEach(b => b.classList.toggle("sel", b.dataset.tab === powTab));
    if (powTab === "mob") { const h = renderMobs(); if (h !== powHtml) { powHtml = h; $("powBody").innerHTML = h; } return; }
    const how = TOUCH ? `<div class="howto"><b>Cómo se usan</b><div>👆 <b>Tocá</b> un poder: sale solo hacia el enemigo marcado con el <b>círculo punteado</b>.</div><div>✋ <b>Mantené y arrastrá</b>: aparece una guía; al soltar, sale hacia ahí. Volvé al centro y soltá para cancelar.</div><div>⭐ Las estrellas muestran cuánto mejoró cada poder; suben con tu nivel.</div></div>`
      : `<div class="howto"><b>Cómo se usan</b><div>Clic izquierdo: poder 1 · clic derecho: poder 2 · teclas 1 a 4: los cuatro poderes, hacia el mouse.</div><div>⭐ Las estrellas muestran cuánto mejoró cada poder; suben con tu nivel.</div></div>`;
    powHtml = ""; $("powBody").innerHTML = `<div class="dim" style="margin-bottom:8px">${esc(sch.title)} · Nivel ${y.lvl}</div>` + how + [0, 1, 2, 3].map(i => `<div class="powc" style="--c:${sch.color}">${spellHtml(i) || ""}</div>`).join("");
  }

  // ---------- el mago te habla: consejos de estrategia ----------
  const TIPS = ArcMind.TIPS, TIPS_GEN = ArcMind.GEN, TIPS_ARENA = ArcMind.ARENA;
  let talk = null, nextTalk = 0, ctxAt = {}, tipSeen = [];
  function sayTip(text) { const y = S.you, s = D.SCHOOLS[y.school]; talk = { text, until: now() + 8500 }; say("💬 " + y.name + ": " + text, s.glow); logTalk("mage", text); }
  function pickTip(y) {
    const all = mode === "coop" ? TIPS[y.school].concat(TIPS_GEN) : TIPS[y.school].concat(TIPS_ARENA);
    let pool = all.filter(x => !tipSeen.includes(x)); if (!pool.length) { tipSeen = []; pool = all; }
    const tx = pool[Math.floor(Math.random() * pool.length)]; tipSeen.push(tx); return tx;
  }
  function ctxTip(k, text, gap) { const t = now(); if (talk && t < talk.until) return false; if (ctxAt[k] && t - ctxAt[k] < gap) return false; ctxAt[k] = t; sayTip(text); nextTalk = t + 30000 + Math.random() * 20000; return true; }
  function talkTick(t, y) {
    if (!net || y.dead || !$("pauseBox").hidden || !$("menu").hidden || (S.match && S.match.over)) return;
    if (y.hp < y.maxhp * 0.3 && !y.inBase && ctxTip("hp", mode === "coop" ? "¡Estoy muy herido! Alejémonos, usemos un escudo o volvamos a la base." : "¡Poca vida! Escondete detrás de algún obstáculo.", 40000)) return;
    if (y.mp < y.maxmp * 0.15 && ctxTip("mp", "Casi no me queda maná: dejemos de lanzar un momento, se recupera solo.", 45000)) return;
    const m = mode === "coop" ? S.mobs.find(q => !q.own && D.MOBS[q.type].lvl - y.lvl >= 4 && Math.hypot(q.x - y.x, q.y - y.y) < 120) : null;
    if (m && ctxTip("strong", "Ese " + D.MOBS[m.type].n + " es de mucho más nivel que yo… mejor no acercarse todavía.", 60000)) return;
    if (S.z === 1 && ctxTip("dun", "Cada elemental de la mazmorra tiene una debilidad: mirá el panel del enemigo y dejemos que lo ataque la escuela correcta.", 1e9)) return;
    if (t >= nextTalk) { sayTip(pickTip(y)); nextTalk = t + 38000 + Math.random() * 30000; }
  }
  function drawTalk(me, cam2) {
    if (!talk || now() > talk.until || !S || !view.talk) return;
    const fs = 13, maxW = 230; lc.save(); lc.font = "bold " + fs + "px Georgia"; lc.textAlign = "left";
    const words = talk.text.split(" "), lines = []; let cur = "";
    for (const w of words) { const test = cur ? cur + " " + w : w; if (lc.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; } else cur = test; } lines.push(cur);
    const w = Math.max(...lines.map(l => lc.measureText(l).width)) + 18, h = lines.length * (fs + 3) + 12, a = Math.min(1, (talk.until - now()) / 400);
    let x = (me.x - cam2.x) * sc - w / 2, yy = (me.y - cam2.y - (ArcPixel.TOP || 47) - 13) * sc - h - 9;     // justo sobre el nombre y la barra de vida x = clamp(x, 6, lbl.width - w - 6); yy = Math.max(6, yy);
    lc.globalAlpha = a; lc.fillStyle = "rgba(250,244,224,.96)"; lc.strokeStyle = "#3a2a5a"; lc.lineWidth = 2; lc.beginPath(); lc.roundRect(x, yy, w, h, 8); lc.fill(); lc.stroke();
    const tx = clamp((me.x - cam2.x) * sc, x + 12, x + w - 12); lc.beginPath(); lc.moveTo(tx - 6, yy + h); lc.lineTo(tx, yy + h + 9); lc.lineTo(tx + 6, yy + h); lc.fill();
    lc.fillStyle = "#2a1a3a"; lines.forEach((l, i) => lc.fillText(l, x + 9, yy + 6 + fs + i * (fs + 3) - 2)); lc.restore();
  }
  // ---------- dialogo con tu mago: es un personaje con voz propia; vos lo guias ----------
  const talkLog = [];
  function logTalk(w, text) { talkLog.push({ w, text }); if (talkLog.length > 40) talkLog.shift(); renderTalk(); }
  function renderTalk() {
    if ($("talkBox").hidden || !S) return; const nm = esc(S.you.name), box = $("talkLog");
    box.innerHTML = talkLog.slice(-9).map(m => `<div class="m ${m.w}"><b>${m.w === "me" ? "Vos" : nm}:</b> ${esc(m.text)}</div>`).join(""); box.scrollTop = box.scrollHeight;
  }
  function mageSay(text) { logTalk("mage", text); talk = { text, until: now() + 9500 }; }
  function targetInfo(y) {
    const m = pickTarget(y) || (tgtId ? S.mobs.find(x => x.id === tgtId) : null); if (!m || m.own) return null;
    const md = D.MOBS[m.type], mult = (md.weak && md.weak[y.school]) || (md.resist && md.resist[y.school]) || 1; let per = 0;
    if (y.form) per = D.FORMS[y.form].claw.dmg; else { const s0 = D.spellFor(y.school, 0, y.lvl); if (s0 && s0.dmg) per = s0.dmg * (s0.shots || 1); }
    per = Math.round(per * myPow(y) * mult); const hit = md.dmg > 0 ? Math.max(1, Math.round(md.dmg * (1 - myDef(y)) * (y.form ? 1 - D.FORMS[y.form].red : 1))) : 0;
    return { m, md, mult, per, hit, hitsKill: per > 0 ? Math.ceil(m.hp / per) : 0, hitsDie: hit ? Math.ceil(y.hp / hit) : 0 };
  }
  const mindCtx = () => ({ y: S.you, mode, z: S.z, D, nearby: S.nearby || [], tgt: targetInfo(S.you) });
  function askMage(text) {
    if (!S) return; logTalk("me", text);
    setTimeout(() => { if (S && net) mageSay(ArcMind.answer(text, mindCtx())); }, 350 + Math.random() * 400);
  }
  function openTalk(force) {
    if (!S) return; const b = $("talkBox"), on = force === undefined ? b.hidden : force; if (on) { $("inv").hidden = true; $("party").hidden = true; $("pow").hidden = true; } b.hidden = !on;
    if (on) { const y = S.you; preview($("talkFace"), y.school, y.look); $("talkName").textContent = y.name; $("talkSub").textContent = D.SCHOOLS[y.school].title + " · Nivel " + y.lvl; if (!talkLog.length) logTalk("mage", "Decime, guía. ¿Qué querés saber?"); renderTalk(); setTimeout(() => $("talkIn").focus(), 30); }
    else $("talkIn").blur();
  }
  const QUICK = ["¿Cómo estás?", "¿Qué me sugerís?", "¿Qué pensás de ese monstruo?", "¿Qué poderes uso?", "¿Dónde nos conviene ir?", "¿Cómo vamos de nivel?", "Contame de vos"];
  $("talkQ").innerHTML = QUICK.map(q => `<button data-q="${q}">${q}</button>`).join("");
  $("talkQ").addEventListener("click", e => { const b = e.target.closest("[data-q]"); if (b) askMage(b.dataset.q); });
  $("talkBtn").onclick = () => openTalk(); $("talkX").onclick = () => openTalk(false);
  function renderHot() {
    const y = S.you, st = n => "★".repeat(n) + "☆".repeat(4 - n);
    $("hotbar").querySelectorAll(".slot").forEach((el, i) => {
      const sp = y.sp[i], claw = y.form && i === 0, lock = y.form && (i === 1 || i === 2), back = y.form && i === 3;
      el.querySelector("b").textContent = claw ? "Zarpazo" : back ? "Volver a mago" : sp.n; el.querySelector("small").textContent = claw || back ? "sin maná" : sp.mana + " maná" + (sp.ch ? " · carga " + sp.ch + "s" : ""); el.querySelector("em").textContent = st(sp.rank);
      el.querySelector("img").src = ArcIcons.url(y.school, claw ? 4 : back ? 5 : i); el.classList.toggle("locked", !!lock); el.title = "";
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
  // ventanas: se abre una por vez; cada una tiene su boton de cerrar (✕)
  function panel(id, force) {
    const el = $(id), on = force === undefined ? el.hidden : force;
    if (on) { for (const o of ["inv", "party", "pow"]) if (o !== id) $(o).hidden = true; if (id !== "talkBox" && !$("talkBox").hidden) openTalk(false); }
    el.hidden = !on; invJson = ""; partyJson = ""; if (id === "pow" && on) renderPow();
  }
  $("invBtn").onclick = () => panel("inv"); $("partyBtn").onclick = () => panel("party");
  $("powBtn").onclick = () => panel("pow"); $("powX").onclick = () => panel("pow", false);
  $("invX").onclick = () => panel("inv", false); $("partyX").onclick = () => panel("party", false);

  let last = now();
  function frame() { const t = now(), dt = Math.min(0.1, (t - last) / 1000); last = t; sendInput(); draw(t, dt); hud(t); requestAnimationFrame(frame); }
  setInterval(saveProf, 5000); window.addEventListener("beforeunload", saveProf);
  window.ARC = { get net() { return net; }, get S() { return S; }, get mode() { return mode; }, cast, start, showMenu, showModes };
  resize(); requestAnimationFrame(frame);
  Promise.race([Promise.all([ArcRender.loadSheets(), ArcPixel.ready]), new Promise(r => setTimeout(r, 2500))]).then(() => showMenu());

  // ---------- controles tactiles (client/touch.js) ----------
  const DIRV = d => [/right/.test(d) ? 1 : /left/.test(d) ? -1 : 0, /up/.test(d) ? -1 : /down/.test(d) ? 1 : 0];
  function autoTarget() {                                           // el enemigo mas cercano (el que marca el circulo en pantalla)
    const y = S.you; let best = null, bd = 230;
    for (const m of S.mobs) { if (m.own) continue; const d = Math.hypot(m.x - y.x, m.y - y.y); if (d < bd) { bd = d; best = m; } }
    if (mode !== "coop") for (const p of S.players) { if (p.rel !== -1 || p.dead) continue; const d = Math.hypot(p.x - y.x, p.y - y.y); if (d < bd) { bd = d; best = p; } }
    return best;
  }
  function aimAuto() {                                              // apunta al enemigo mas cercano; si no hay, hacia donde mira el mago
    const y = S.you, best = autoTarget();
    let ax, ay; if (best) { ax = best.x; ay = best.y - 8; } else { let v = DIRV(y.dir || "down"); if (!v[0] && !v[1]) v = [0, 1]; const n = Math.hypot(v[0], v[1]); ax = y.x + v[0] / n * 100; ay = y.y + v[1] / n * 100; }
    mouse.x = ax - cam.x; mouse.y = ay - cam.y;
  }
  function castAuto(slot) { if (!net || !S || S.you.dead) return; aimAuto(); cast(slot); }

  // ---------- apuntar arrastrando (celular) ----------
  // Tocar un poder: sale solo hacia el enemigo marcado con el circulo.
  // Mantener y arrastrar: aparece una guia desde tu mago; al soltar sale hacia ahi. Volver al centro y soltar: cancela.
  const AIM_DEAD = 16, AIM_FULL = 70, NOAIM = { self: 1, aoe_s: 1, form: 1 };
  const aimDrag = { slot: -1, pid: null, sx: 0, sy: 0, dx: 0, dy: 0, on: false };
  const spOf = slot => S && S.you && S.you.sp ? S.you.sp[slot] : null;
  function aimSlot(el, slot) {
    el.onpointerdown = e => { e.preventDefault(); if (aimDrag.pid !== null) return; try { el.setPointerCapture(e.pointerId); } catch (er) {} Object.assign(aimDrag, { slot, pid: e.pointerId, sx: e.clientX, sy: e.clientY, dx: 0, dy: 0, on: false }); };
    el.onpointermove = e => { if (e.pointerId !== aimDrag.pid) return; aimDrag.dx = e.clientX - aimDrag.sx; aimDrag.dy = e.clientY - aimDrag.sy; const sp = spOf(slot); if (!aimDrag.on && Math.hypot(aimDrag.dx, aimDrag.dy) > AIM_DEAD && sp && !NOAIM[sp.k]) aimDrag.on = true; };
    el.onpointerup = e => { if (e.pointerId !== aimDrag.pid) return; const d = Math.hypot(aimDrag.dx, aimDrag.dy); if (!aimDrag.on) castAuto(slot); else if (d > AIM_DEAD) castAim(slot); aimEnd(); };
    el.onpointercancel = e => { if (e.pointerId === aimDrag.pid) aimEnd(); };
  }
  function aimEnd() { aimDrag.pid = null; aimDrag.on = false; aimDrag.slot = -1; }
  function aimPoint(slot) {                                         // punto del mundo al que apunta el arrastre
    const y = S.you, sp = spOf(slot) || {}, rg = sp.rg || 120, d = Math.hypot(aimDrag.dx, aimDrag.dy) || 1, ux = aimDrag.dx / d, uy = aimDrag.dy / d;
    const dist = sp.k === "proj" ? rg : rg * clamp(d / AIM_FULL, 0.15, 1);
    return { x: y.x + ux * dist, y: y.y - 8 + uy * dist, ux, uy, dist };
  }
  function castAim(slot) { if (!net || !S || S.you.dead) return; const p = aimPoint(slot); mouse.x = p.x - cam.x; mouse.y = p.y - cam.y; cast(slot); }
  function drawAim(t) {
    const y = S.you, col = D.SCHOOLS[y.school].color, ox = y.x - cam.x, oy = y.y - 8 - cam.y;
    g.save(); g.lineCap = "round";
    if (aimDrag.on && aimDrag.slot >= 0) {
      const sp = spOf(aimDrag.slot) || {}, p = aimPoint(aimDrag.slot), ex = p.x - cam.x, ey = p.y - cam.y, cancel = Math.hypot(aimDrag.dx, aimDrag.dy) <= AIM_DEAD;
      g.globalAlpha = 0.18; g.strokeStyle = col; g.lineWidth = 1; g.setLineDash([2, 3]); g.beginPath(); g.arc(ox, oy, sp.rg || 120, 0, 7); g.stroke();   // alcance
      g.setLineDash([]); g.globalAlpha = cancel ? 0.35 : 0.9; g.strokeStyle = "rgba(0,0,0,.6)"; g.lineWidth = 4; g.beginPath(); g.moveTo(ox, oy); g.lineTo(ex, ey); g.stroke();
      g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); g.moveTo(ox, oy); g.lineTo(ex, ey); g.stroke();
      if (sp.k === "proj") { const a = Math.atan2(p.uy, p.ux); g.fillStyle = col; g.beginPath(); g.moveTo(ex + Math.cos(a) * 6, ey + Math.sin(a) * 6); g.lineTo(ex + Math.cos(a + 2.4) * 6, ey + Math.sin(a + 2.4) * 6); g.lineTo(ex + Math.cos(a - 2.4) * 6, ey + Math.sin(a - 2.4) * 6); g.closePath(); g.fill(); }
      else { const r = Math.max(10, sp.ar || 22); g.globalAlpha = cancel ? 0.15 : 0.25; g.fillStyle = col; g.beginPath(); g.ellipse(ex, ey + 8, r, r * 0.75, 0, 0, 7); g.fill(); g.globalAlpha = cancel ? 0.4 : 0.95; g.strokeStyle = col; g.lineWidth = 1.5; g.stroke(); }
    } else {
      const m = autoTarget();                                       // circulo sobre el enemigo al que van los poderes al tocar
      if (m) {
        const px = m.x - cam.x, py = m.y - cam.y, k = 0.5 + 0.5 * Math.sin(t / 160), rx = 11 + k * 2, ry = rx * 0.45;
        g.globalAlpha = 0.9; g.strokeStyle = "rgba(0,0,0,.55)"; g.lineWidth = 3; g.beginPath(); g.ellipse(px, py, rx, ry, 0, 0, 7); g.stroke();
        g.strokeStyle = col; g.lineWidth = 1.5; g.setLineDash([4, 3]); g.lineDashOffset = -t / 60; g.beginPath(); g.ellipse(px, py, rx, ry, 0, 0, 7); g.stroke(); g.setLineDash([]);
        g.globalAlpha = 0.3; g.strokeStyle = col; g.lineWidth = 1; g.setLineDash([1, 4]); g.beginPath(); g.moveTo(ox, oy + 8); g.lineTo(px, py); g.stroke();
      }
    }
    g.restore();
  }
  window.ArcTouchApi = {
    joy(mx, my) { joyV.mx = mx; joyV.my = my; sendInput(); },
    tap(clientX, clientY) { if (!net || !S) return; const r = cvs.getBoundingClientRect(); mouse.x = (clientX - r.left) * VW / r.width; mouse.y = (clientY - r.top) * VH / r.height; cast(0); },
    use() { if (net) net.send({ t: "use" }); },
    pause() { if (net && $("menu").hidden) togglePause(); },
    chat() { const c = $("chatIn"); c.focus(); },
    say(text) { if (net && text.trim()) net.send({ t: "chat", text }); },
    closeAll() { $("inv").hidden = true; $("party").hidden = true; $("pow").hidden = true; openTalk(false); },
    toggleView(k) { setView(k); },
    panel(id) { if (mode !== "coop" && (id === "inv" || id === "party")) return; panel(id); },
    talk() { openTalk(); }
  };
})();
