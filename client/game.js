// Cliente: controles, dibujo y menus. NO decide nada del juego: manda ordenes y dibuja lo que le llega.
(function () {
  "use strict";
  const D = ArcData, TS = D.TS, VH = 300; let VW = 480; const KEY = "arcanos_perfil_v1", RAR = D.RARITY;
  const $ = id => document.getElementById(id);
  const cvs = $("game"), g = cvs.getContext("2d"), RES = 2; cvs.width = VW * RES; cvs.height = VH * RES; g.imageSmoothingEnabled = false;
  const T = ArcRender.build(), esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const CLAN = [{ n: "Clan Fénix", c: "#ff7a6a" }, { n: "Clan Cuervo", c: "#6ab4ff" }];
  let net = null, S = null, map = null, mapKey = "", mini = null, myId = null, mode = "coop", curProf = null, curTeam = 0, parts = [], keys = {}, mouse = { x: VW / 2, y: VH / 2 }, cam = { x: 0, y: 0 }, lastIn = "", invJson = "", partyJson = "", hudAt = 0, chosen = null, delArmed = null, endShown = false, hotJson = "", deadKey = "", L = [], sc = 4;
  const disp = new Map(), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), now = () => performance.now();
  // zoom de la camara: Z > 1 acerca, Z < 1 aleja. WVW x WVH = cuanto mundo entra en pantalla
  // continuo como en warcrito: Zt es a donde va el zoom y Z lo sigue suave cuadro a cuadro
  const ZMIN = 0.7, ZMAX = 2.2, ZKEY = "arcanos_zoom_v1"; let Z = 1, Zt = 1, WVW = 480, WVH = 300, zSaveAt = 0;
  try { const z = +localStorage.getItem(ZKEY); if (z >= ZMIN && z <= ZMAX) Z = Zt = z; } catch (e) {}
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
    ArcAudio.music("menu");
    const d = loadAll(), box = $("menuBody"); $("menu").hidden = false; $("ui").hidden = true; ArcVoice.stop(); if (net) { net.stop(); net = null; S = null; }
    box.classList.toggle("wide", !!d.list.length && !creating);
    if (d.list.length && !creating) {
      ArcRoster.show(box, d.list, {
        max: MAXCHARS, play: p => { box.classList.remove("wide"); showModes(p); }, create: () => showMenu(true),
        remove: id => { d.list = d.list.filter(x => x.id !== id); writeAll(d); showMenu(); }
      });
    } else {
      const O = ArcPixel.OPT, opt = (label, key, items, sw) => `<div class="opt"><span>${label}</span><div class="chips" data-k="${key}">${items.map((it, i) => sw ? `<i class="sw" data-i="${i}" style="background:${it}"></i>` : `<b class="chip" data-i="${i}">${it}</b>`).join("")}</div></div>`;
      curLook = Object.assign({}, ArcPixel.DEF); pvDir = "down";
      box.classList.add("wide");
      box.innerHTML = `<div id="creator">
        <div class="chead">Crea tu mago<small>Nombre, escuela y aspecto</small></div>
        <div class="ccol cprev"><canvas id="pvLook" width="240" height="260"></canvas><span class="dim">Tocá el mago para girarlo</span><button id="rndLook" class="ghost">🎲 Aspecto aleatorio</button></div>
        <div class="ccol cmid"><input id="nm" maxlength="14" placeholder="Nombre de tu mago" autocomplete="off"><h3>Escuela <small>(es para siempre)</small></h3>
          <div id="schools">${Object.keys(D.SCHOOLS).map(k => `<div class="card sc" data-s="${k}" style="--c:${D.SCHOOLS[k].color}"><canvas width="64" height="96"></canvas><b>${D.SCHOOLS[k].name}</b></div>`).join("")}</div>
          <div id="schoolInfo">Elegí una escuela para ver sus poderes.</div>
          <button id="enter" class="go" disabled>Crear mago</button>${d.list.length ? `<button id="cancel" class="ghost">Volver a mis magos</button>` : ""}</div>
        <div class="ccol clook"><h3>Aspecto</h3>${opt("Piel", "s", O.skin, 1)}${opt("Barba", "b", O.beard)}${opt("Pelo", "hs", O.hairS)}${opt("Color de pelo", "hc", O.hairC, 1)}${opt("Ojos", "es", O.eyeS)}${opt("Color de ojos", "e", O.eyeC, 1)}${opt("Cara de Oscuridad", "sk", O.skull)}</div>
      </div>`;
      chosen = null;
      const syncOpts = () => box.querySelectorAll(".chips").forEach(ch => ch.querySelectorAll("[data-i]").forEach(el => el.classList.toggle("sel", +el.dataset.i === curLook[ch.dataset.k])));
      box.querySelectorAll(".chips").forEach(ch => ch.onclick = e => { const el = e.target.closest("[data-i]"); if (el) { curLook[ch.dataset.k] = +el.dataset.i; syncOpts(); } });
      $("rndLook").onclick = () => { curLook = ArcPixel.random(Math.random); syncOpts(); };
      $("pvLook").onclick = () => { pvDir = { down: "downright", downright: "right", right: "upright", upright: "up", up: "upleft", upleft: "left", left: "downleft", downleft: "down" }[pvDir]; };
      syncOpts(); startPreview($("pvLook"));
      box.querySelectorAll(".sc").forEach(c => { preview(c.querySelector("canvas"), c.dataset.s, null); c.onclick = () => { chosen = c.dataset.s; box.querySelectorAll(".sc").forEach(x => x.classList.toggle("sel", x === c)); schoolInfo(); upd(); }; });
      const schoolInfo = () => { const k = D.SCHOOLS[chosen]; $("schoolInfo").style.setProperty("--c", k.color); $("schoolInfo").innerHTML = `<b>${k.title}</b> ${k.desc}<div class="pows">${D.SPELLS[chosen].map((sp, i) => `<span><img src="${ArcIcons.url(chosen, i)}" alt="">${sp.n}</span>`).join("")}</div>`; };
      const upd = () => { $("enter").disabled = !(chosen && $("nm").value.trim().length >= 2); };
      $("nm").oninput = upd; $("nm").onkeydown = e => { if (e.key === "Enter" && !$("enter").disabled) $("enter").click(); };
      $("enter").onclick = () => { const p2 = { id: uid(), name: $("nm").value.trim(), school: chosen, lvl: 1, look: Object.assign({}, curLook) }; d.list.push(p2); writeAll(d); showModes(p2); };
      if ($("cancel")) $("cancel").onclick = () => showMenu();
    }
  }
  function preview(c, school, look, vis) {
    if (ArcPixel.has(school)) { const x = c.getContext("2d"); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); ArcPixel.draw(x, school, look, vis || {}, { x: c.width / 2, y: c.height - 4, dir: "down", t: 0, scale: c.height / 48 }); return; }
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
    ArcRoster.select(profile.id); $("menuBody").classList.remove("wide");
    const box = $("menuBody"), s = D.SCHOOLS[profile.school], maxed = profile.lvl >= D.ARENA_LVL; $("menu").hidden = false; $("ui").hidden = true;
    const lock = `<span class="need">Requiere nivel ${D.ARENA_LVL}. Tu nivel: ${profile.lvl}. Subí de nivel en la campaña.</span>`;
    box.innerHTML = `<h2>Elegí cómo jugar</h2><p class="dim">${esc(profile.name)} · ${s.title} · Nivel ${profile.lvl}</p>
      ${inviteRoom ? `<div class="card invite"><b>🔗 Te invitaron a una partida</b><span class="dim">Sala <b>${esc(inviteRoom)}</b>. Entrás con ${esc(profile.name)} y tu progreso se guarda en este navegador.</span><button id="joinInv" class="go">Entrar a la sala</button></div>` : ""}
      <div id="modes">
        <div class="card mode" data-m="coop"><b>Campaña cooperativa</b><span class="dim">El mundo común. Subí de nivel tranquilo, cazá monstruos, juntá objetos y mejorá tu mago. Formá un grupo de <b>al menos 2 magos</b> para entrar a la mazmorra y vencer al jefe.</span><span class="sp">Tu progreso se guarda · sin combate entre magos</span><div class="sala"><button data-sala="host">👥 Crear sala con amigos</button><button data-sala="join">🔗 Unirme a una sala</button></div></div>
        <div class="card mode ${maxed ? "" : "locked"}" data-m="dm"><b>Todos contra todos</b><span class="dim">Arena de combate. Cada mago pelea por su cuenta. Gana quien llegue primero a 15 derrotas o tenga más a los 5 minutos.</span>${maxed ? `<span class="sp">Con todos tus poderes · reaparecés al instante</span>` : lock}</div>
        <div class="card mode ${maxed ? "" : "locked"}" data-m="team"><b>Clan contra clan</b><span class="dim">4 contra 4. Jugás solo con magos de tu clan contra el otro. Gana el clan con más derrotas.</span>${maxed ? `<span class="sp">Elegí tu clan:</span>
          <div class="clans"><button data-t="0" style="border-color:${CLAN[0].c};color:${CLAN[0].c}">${CLAN[0].n}</button><button data-t="1" style="border-color:${CLAN[1].c};color:${CLAN[1].c}">${CLAN[1].n}</button></div>` : lock}</div>
      </div><button id="back" class="ghost">Volver a mis magos</button>`;
    if ($("joinInv")) $("joinInv").onclick = () => startMulti(profile, "join", inviteRoom);
    box.querySelectorAll(".mode").forEach(c => c.onclick = e => { const m = c.dataset.m; const sb = e.target.closest("[data-sala]"); if (sb) { if (sb.dataset.sala === "host") startMulti(profile, "host"); else askRoom(profile); return; } if (c.classList.contains("locked")) return; if (m === "team") { const tb = e.target.closest("button[data-t]"); if (tb) start(profile, "team", +tb.dataset.t); } else start(profile, m, null); });
    $("back").onclick = () => showMenu();
  }

  // ---------- jugar con amigos: salas sin servidor (ver client/net.js) ----------
  let inviteRoom = ArcNet.roomFromUrl();                    // abriste un link de invitacion (?sala=...)
  function askRoom(profile) {
    const box = $("menuBody");
    box.innerHTML = `<h2>Unirme a una sala</h2><p class="dim">Pegá el link o el código que te pasó tu amigo.</p>
      <div id="joinForm"><input id="roomIn" placeholder="Link o código de la sala" autocomplete="off"><button id="roomGo" class="go">Entrar</button><button id="back" class="ghost">Volver</button></div>`;
    const go = () => { const c = ArcNet.cleanCode($("roomIn").value); if (c) startMulti(profile, "join", c); else $("roomIn").focus(); };
    $("roomGo").onclick = go; $("roomIn").onkeydown = e => { if (e.key === "Enter") go(); }; $("back").onclick = () => showModes(profile); $("roomIn").focus();
  }
  function startMulti(profile, kind, code) {
    const box = $("menuBody"); $("menu").hidden = false; $("ui").hidden = true; if (net) { net.stop(); net = null; S = null; }
    box.innerHTML = `<h2>${kind === "host" ? "Abriendo la sala…" : "Entrando a la sala…"}</h2><p class="dim">Conectando con ${kind === "host" ? "el servicio de salas" : "tu amigo"}. Puede tardar unos segundos.</p><button id="back" class="ghost">Cancelar</button>`;
    let cancel = false; $("back").onclick = () => { cancel = true; showModes(profile); };
    const pr = kind === "host" ? ArcNet.host(profile, { mode: "coop", seed: 1337 }) : ArcNet.join(code, profile);
    pr.then(api => {
      if (cancel) { api.stop(); return; }
      if (kind === "join") {
        inviteRoom = null; try { const u = new URL(location.href); u.searchParams.delete("sala"); history.replaceState(null, "", u); } catch (e) {}
        api.onEnd(why => roomEnded(why));
      }
      start(profile, "coop", null, api);
      say(kind === "host" ? "Sala abierta. Tocá «🔗 Sala» (arriba) para copiar el link y pasárselo a tus amigos." : "¡Entraste a la partida de tu amigo!", "#9affb0");
      if (kind === "host") showSala(true);
    }, err => {
      if (cancel) return;
      box.innerHTML = `<h2>${kind === "host" ? "No se pudo abrir la sala" : "No se pudo entrar a la sala"}</h2><p class="dim">${esc(err.message)}</p><button id="retry" class="go">Probar de nuevo</button><button id="back" class="ghost">Volver</button>`;
      $("retry").onclick = () => startMulti(profile, kind, code); $("back").onclick = () => showModes(profile);
    });
  }
  function roomEnded(why) {                                 // se cerro la sala del amigo: se guarda el progreso y se vuelve al menu
    saveProf(); const prof = curProf; if (net) { net.stop(); net = null; S = null; }
    $("pauseBox").hidden = true; $("salaBox").hidden = true; $("endBox").hidden = true; $("ui").hidden = true; $("menu").hidden = false; ArcVoice.stop();
    $("menuBody").innerHTML = `<h2>Terminó la partida en sala</h2><p class="dim">${esc(why)} Tu progreso quedó guardado.</p><button id="back" class="go">Volver</button>`;
    $("back").onclick = () => prof ? showModes(prof) : showMenu();
  }
  function salaUi(n) {                                       // boton "Sala" arriba: solo en partidas con amigos
    const on = !!(n && n.multi); $("salaBtn").hidden = !on; $("salaBox").hidden = true; $("pauseBox").querySelector("h2").textContent = on ? "Menú (la partida sigue)" : "Pausa";
    if (!on) return;
    const upd = () => {
      const st = n.stats ? n.stats() : null;
      $("salaBtn").textContent = n.multi === "host" ? "🔗 Sala · " + (n.players().length + 1) + " jugador" + (n.players().length ? "es" : "") : "🔗 Sala de tu amigo" + (st && st.ping ? " · " + st.ping + " ms" : "");
      $("salaBtn").classList.toggle("slow", !!(st && (st.ping > 180 || st.relay)));
      if (!$("salaBox").hidden) showSala(true);
    };
    if (n.onRoom) n.onRoom(upd); if (n.onStats) n.onStats(upd); upd();
  }
  function showSala(on) {
    if (!net || !net.multi || !on) { $("salaBox").hidden = true; return; }
    const host = net.multi === "host", file = location.protocol === "file:", who = host ? net.guestStats() : null;
    const conn = st => !st || !st.ups ? "midiendo…" : `${st.ping} ms · ${st.ups} fotos/s · ${st.relay === true ? "<span class='warn'>por servidor intermedio (más lento)</span>" : st.relay === false ? "directa" : "?"}`;
    $("salaBody").innerHTML = `${host ? `<p>Tu navegador corre el mundo para todos. Pasales este link a tus amigos (hasta 4) para que entren con su mago:</p>` : `<p>Estás en la partida de tu amigo. Podés pasar este link a otro amigo para que también entre:</p>`}
      <div class="lnk"><input id="salaLink" readonly value="${esc(net.link)}"><button id="salaCopy" class="go">Copiar</button></div>
      <div>Código de la sala: <span class="code">${esc(net.room)}</span></div>
      ${file ? `<p class="warn">Abriste el juego como archivo, así que este link solo sirve en tu computadora. Que tus amigos abran la página web del juego y pongan el código en «Unirme a una sala».</p>` : ""}
      ${host ? `<p><b>En la partida:</b></p><ul><li>${esc(curProf ? curProf.name : "Vos")} (vos, anfitrión)</li>${who.map(g => `<li>${esc(g.name)} <span class="dim">— ${conn(g)}</span></li>`).join("")}</ul><p class="dim">Si cerrás esta pestaña o salís, la partida termina para todos (cada uno conserva lo que ganó).</p>` : `<p><b>Tu conexión:</b> ${conn(net.stats())}</p>${net.stats().relay ? `<p class="warn">La conexión pasa por un servidor intermedio gratuito y por eso va con demora. Suele pasar con datos móviles o redes de trabajo/escuela: probá con los dos en wifi de casa.</p>` : ""}<p class="dim">Si tu amigo cierra su pestaña, la partida termina (tu progreso queda guardado).</p>`}
      <div class="acts">${navigator.share && !file ? `<button id="salaShare" class="ghost">Compartir…</button>` : ""}<button id="salaClose" class="ghost">Seguir jugando</button></div>`;
    $("salaBox").hidden = false; keys = {};
    $("salaCopy").onclick = () => {
      const inp = $("salaLink"), ok = () => { $("salaCopy").textContent = "¡Copiado!"; setTimeout(() => { if ($("salaCopy")) $("salaCopy").textContent = "Copiar"; }, 1500); };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(net.link).then(ok, () => { inp.select(); try { document.execCommand("copy"); ok(); } catch (e) {} });
      else { inp.select(); try { document.execCommand("copy"); ok(); } catch (e) {} }
    };
    if ($("salaShare")) $("salaShare").onclick = () => navigator.share({ title: "Maguitos", text: "¡Vení a jugar conmigo a Maguitos!", url: net.link }).catch(() => {});
    $("salaClose").onclick = () => showSala(false);
  }
  $("salaBtn").onclick = () => showSala($("salaBox").hidden);
  $("salaX").onclick = () => showSala(false);

  // ---------- partida ----------
  function start(profile, md, team, link) {
    if (md !== "coop" && profile.lvl < D.ARENA_LVL) { showModes(profile); return; }
    if (net) net.stop(); $("pauseBox").hidden = true;
    mode = md; curProf = profile; curTeam = team || 0; endShown = false; partyJson = "";
    net = link || ArcNet.local(profile, { mode: md, team: curTeam, seed: md === "coop" ? 1337 : 100 + Math.floor(Math.random() * 9000) }); myId = net.id; salaUi(net); S = null; map = null; mapKey = ""; parts = []; disp.clear(); invJson = "";
    net.onSnapshot(s => { const k = s.mapk.k + s.mapk.s; if (!map || k !== mapKey) { mapKey = k; map = D.genMapFor(s.mapk.k, s.mapk.s); buildMini(); disp.clear(); } S = s; syncDoor(); offerSub(); ArcAudio.music(mode === "coop" ? "z" + s.z : mode); onEvents(s.ev); });
    $("menu").hidden = true; $("ui").hidden = false; $("deadBox").hidden = true; $("endBox").hidden = true; $("feed").innerHTML = ""; $("inv").hidden = true; $("party").hidden = true; $("pow").hidden = true;
    const sch = D.SCHOOLS[profile.school]; $("lvlB").hidden = true; $("lvlB").classList.remove("on"); hotJson = ""; $("deadBox").className = ""; deadKey = "";
    $("hotbar").innerHTML = [0, 1, 2, 3].map(i => `<div class="slot" data-i="${i}" style="--c:${sch.color}"><img class="ic" alt=""><span class="k">${i + 1}</span><div class="tx"><b></b><small></small><em></em></div><div class="cd"></div></div>`).join("");
    $("hotbar").querySelectorAll(".slot").forEach(el => { if (TOUCH) { aimSlot(el, +el.dataset.i); el.onclick = null; } else el.onclick = () => cast(+el.dataset.i); if (!TOUCH) { el.onmouseenter = () => showSpellTip(+el.dataset.i, el); el.onmouseleave = () => { $("stip").hidden = true; }; } });
    ArcVoice.stop(); ArcPaneles.close(); subAsked = false; seenMap = null; cvs.style.filter = ""; $("ghostBox").hidden = true; $("ui").classList.remove("spirit"); castAt.clear(); demons.clear(); chg.clear(); lastForm.clear(); morph.clear(); status.clear(); shakeUntil = 0; talk = null; nextTalk = now() + 14000; talkLog.length = 0; $("talkBox").hidden = true; setTimeout(() => { if (S && net) mageSay(ArcMind.intro(mindCtx()), ArcVoice.LINES.intro); }, 2500); ctxAt = {}; tipSeen = []; tgtId = null; $("tgt").hidden = true; $("stip").hidden = true;
    $("invBtn").hidden = md !== "coop"; $("worldBtn").hidden = md !== "coop"; $("world").hidden = true; $("vendor").hidden = true; duelUi.reset(); social.clear(); $("partyHud").hidden = true; $("partyBtn").hidden = md !== "coop";
    $("help").textContent = md === "coop" ? "WASD: moverse · Clic: hechizo 1 · Clic der.: hechizo 2 · 1-4: hechizos · E: portal · Clic en un mago: elegirlo · Clic derecho: duelo, grupo y mazmorra · V: mapa · G: grupo · I: mochila · T: hablar con tu mago · Enter: chat" : "WASD: moverse · Clic: hechizo 1 · Clic der.: hechizo 2 · 1-4: hechizos hacia el mouse · Enter: chat";
    baseCursor = "url(" + ArcRender.cursorUrl(profile.school) + ") 16 16, crosshair"; curCursor = ""; cvs.style.cursor = baseCursor;
    say(md === "coop" ? (TOUCH ? "Mundo cooperativo: tocá un mago para retarlo o invitarlo; con un grupo de 2 se entra a la mazmorra." : "Mundo cooperativo: clic derecho en un mago para retarlo o invitarlo; con un grupo de 2 se entra a la mazmorra.") : md === "dm" ? "¡Todos contra todos! Gana quien llegue a 15 derrotas." : "¡Clan contra clan! Tu clan: " + CLAN[curTeam].n + ".", "#ffe27a");
    saveProf(); resize();
  }
  function syncDoor() {                                     // la camara del tesoro se abre cuando cae el portador de la llave
    if (!S.dun || !S.dun.open || !map.door || map.opened) return; map.opened = true; for (const i of map.door) map.t[i] = 8; buildMini();
  }
  let subAsked = false;
  function offerSub(force) {                                // al nivel 10 se ofrece la subclase
    const y = S.you; if (mode !== "coop" || !D.SUBS[y.school] || y.lvl < D.SUB_LVL || y.dead || y.duel) return;
    if (!force && (y.sub || subAsked)) return; subAsked = true; keys = {};
    ArcPaneles.subclase({ school: y.school, look: y.look, lvl: y.lvl, current: y.sub, gold: y.gold }, sub => net && net.send({ t: "sub", sub }));
  }
  function dungeonMenu() {
    if (!S || mode !== "coop" || S.you.dead || S.z === 1) return; keys = {}; ArcWorldMap.close();
    ArcPaneles.mazmorra({ lvl: S.you.lvl, size: S.party ? S.party.members.length : 1, lead: !S.party || S.party.leader === S.you.id }, d => net && net.send({ t: "dungeon", d: +d }));
  }
  const atDungeonDoor = () => S && mode === "coop" && S.z === 0 && S.you.nearPortal === 1;
  function useKey() {                                       // la tecla E sirve para todo lo que tengas al lado
    if (!net || !S) return;
    if (S.you.ghost) net.send({ t: "reclaim" }); else if (S.you.nearVendor) vendorShop(); else if (atDungeonDoor() && !S.you.dead) dungeonMenu(); else net.send({ t: "use" });
  }
  function cast(slot) { if (net && S && !S.you.dead) net.send({ t: "cast", slot, tx: cam.x + mouse.x / Z, ty: cam.y + mouse.y / Z }); }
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
    if (!$("salaBox").hidden) { if (k === "escape") showSala(false); return; }
    if (k >= "1" && k <= "4") { cast(+k - 1); e.preventDefault(); return; }
    if (ArcPaneles.open) { if (k === "escape") ArcPaneles.close(); return; }
    if (k === "e") { useKey(); return; }
    if (k === "v") { worldMap(); return; }
    if (k === "r") { if (social.selected) net.send({ t: "duel", id: social.selected }); else duelUi.challenge(); return; }
    if (k === "t") { openTalk(); e.preventDefault(); return; }
    if (k === "i" && mode === "coop") { panel("inv"); return; }
    if (k === "g" && mode === "coop") { panel("party"); return; }
    if (k === "enter") { $("chatIn").focus(); e.preventDefault(); return; }
    if (k === "+" || k === "=" || k === "add") { zoomBy(1); e.preventDefault(); return; }
    if (k === "-" || k === "_" || k === "subtract") { zoomBy(-1); e.preventDefault(); return; }
    if (k === "escape") { if (social.menuOpen || social.selected) { social.clear(); return; } if (!$("vendor").hidden) { vendorShop(false); return; } if (!$("world").hidden) { worldMap(false); return; } if (!$("inv").hidden || !$("party").hidden || !$("pow").hidden || !$("talkBox").hidden) { $("inv").hidden = true; $("party").hidden = true; $("pow").hidden = true; openTalk(false); } else togglePause(); return; }
    if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) { keys[k] = true; e.preventDefault(); }
  });
  window.addEventListener("keyup", e => { keys[e.key.toLowerCase()] = false; });
  function zoomTo(z) {
    z = clamp(z, ZMIN, ZMAX); if (Math.abs(z - Zt) < 1e-4) return; Zt = z;
    const b = $("zoomLvl"); if (b) b.textContent = Math.round(Zt * 100) + "%";
    clearTimeout(zSaveAt); zSaveAt = setTimeout(() => { try { localStorage.setItem(ZKEY, Zt.toFixed(3)); } catch (e) {} }, 400);
  }
  const zoomBy = d => zoomTo(Zt * (d > 0 ? 1.25 : 0.8));
  // rueda: cada muesca 12 %; los touchpads mandan pasos chicos y se suman proporcionales
  cvs.addEventListener("wheel", e => { e.preventDefault(); const dy = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY; zoomTo(Zt * Math.pow(1.12, -clamp(dy, -200, 200) / 100)); }, { passive: false });
  $("zoomIn").onclick = () => zoomBy(1); $("zoomOut").onclick = () => zoomBy(-1); $("zoomLvl").textContent = Math.round(Zt * 100) + "%";
  window.addEventListener("blur", () => { keys = {}; });
  cvs.addEventListener("mousemove", e => { const r = cvs.getBoundingClientRect(); mouse.x = (e.clientX - r.left) * VW / r.width; mouse.y = (e.clientY - r.top) * VH / r.height; });
  cvs.addEventListener("mousedown", e => {
    if (e.button === 0) { if (clickThing()) return; const m = mageAt(); if (m) { social.select(m.id); return; } social.clear(); cast(0); }
    else if (e.button === 2) { const m = mageAt(); if (m) social.openMenu(m.id, e.clientX, e.clientY); else { social.closeMenu(); cast(1); } }
  });
  function mageAt(slack) {                                   // mago bajo el puntero (solo en el mundo comun)
    if (!S || mode !== "coop" || S.you.dead || S.you.duel) return null;
    const wx = cam.x + mouse.x / Z, wy = cam.y + mouse.y / Z, k = slack || 0; let best = null, bd = 1e9;
    for (const p of S.players) { const dx = Math.abs(p.x - wx), dy = wy - p.y; if (dx < 11 + k && dy > -34 - k && dy < 6 + k) { const d = dx + Math.abs(dy + 14); if (d < bd) { bd = d; best = p; } } }
    return best;
  }
  let hover = null, baseCursor = "crosshair", curCursor = "";
  function thingAt(wx, wy, reach) {                          // moneda, objeto o mercader bajo el puntero
    if (!S || !map || S.you.dead || S.you.duel || mode !== "coop") return null;
    let best = null, bd = reach;
    for (const d of S.drops) { const dist = d.gold ? Math.hypot(d.x - wx, d.y - wy - 3) : Math.abs(wx - d.x) < 15 && wy > d.y - 30 && wy < d.y + 6 ? Math.hypot(d.x - wx, d.y - 12 - wy) * 0.4 : 1e9; if (dist < bd) { bd = dist; best = d; } }
    if (best) return { id: best.id, gold: !!best.gold };
    const v = map.vendor; return v && Math.abs(wx - v.x) < 24 && wy > v.y - 40 && wy < v.y + 8 ? { vendor: 1 } : null;
  }
  function clickThing(reach) {
    const h = thingAt(cam.x + mouse.x / Z, cam.y + mouse.y / Z, reach || 10); if (!h) return false;
    if (h.vendor) { if (S.you.nearVendor) vendorShop(true); else net.send({ t: "goVendor" }); } else net.send({ t: "pick", id: h.id });
    return true;
  }
  function updateCursor() {
    hover = TOUCH ? null : thingAt(cam.x + mouse.x / Z, cam.y + mouse.y / Z, 10);
    const full = hover && !hover.vendor && !hover.gold && S.you.inv.length >= D.MAXINV;
    const c = hover ? (full ? ArcScenery.cursor("Mochila llena", "#ff8a8a") : ArcScenery.cursor(hover.vendor ? "Comprar" : "Recoger")) : !TOUCH && mageAt() ? ArcScenery.cursor("Elegir") : baseCursor;
    if (c !== curCursor) { curCursor = c; cvs.style.cursor = c; }
  }
  cvs.addEventListener("contextmenu", e => e.preventDefault());
  function togglePause(force) {
    const on = force === undefined ? $("pauseBox").hidden : force; $("pauseBox").hidden = !on; if (on) ArcVoice.stop(); if (net) net.pause(on); if (on) { keys = {}; lastIn = ""; net && net.send({ t: "input", mx: 0, my: 0 }); }
  }
  $("pResume").onclick = () => togglePause(false);
  $("pSwitch").onclick = () => { saveProf(); togglePause(false); $("endBox").hidden = true; showMenu(); };
  $("pQuit").onclick = () => {
    saveProf(); togglePause(false); const nm = curProf ? curProf.name : "mago"; if (net) { net.stop(); net = null; S = null; } $("ui").hidden = true; $("menu").hidden = false;
    $("menuBody").innerHTML = `<h2>¡Hasta pronto, ${esc(nm)}!</h2><p class="dim">Tu progreso quedó guardado. Ya podés cerrar esta pestaña.</p><button id="again2" class="go">Volver a entrar</button>`; $("again2").onclick = () => showMenu(); try { window.close(); } catch (e) {}
  };
  const joyV = { mx: 0, my: 0 }, inVec = { mx: 0, my: 0 };
  function sendInput() {
    if (!net) return;
    let mx = ((keys.d || keys.arrowright) ? 1 : 0) - ((keys.a || keys.arrowleft) ? 1 : 0), my = ((keys.s || keys.arrowdown) ? 1 : 0) - ((keys.w || keys.arrowup) ? 1 : 0);
    if (joyV.mx || joyV.my) { mx = joyV.mx; my = joyV.my; }
    const s = mx + "," + my;
    inVec.mx = mx; inVec.my = my; if (s !== lastIn) { lastIn = s; net.send({ t: "input", mx, my }); }
  }
  const lbl = $("lbl"), lc = lbl.getContext("2d");
  window.addEventListener("resize", resize); if (window.visualViewport) visualViewport.addEventListener("resize", resize); window.addEventListener("orientationchange", () => setTimeout(resize, 250));
  const TOUCH = document.documentElement.classList.contains("touch");
  function resize() {
    if (TOUCH) {                                                   // celular: el mundo se ve mas ancho para llenar la pantalla (sin barras negras)
      const vv = window.visualViewport, W = vv ? vv.width : innerWidth, H = vv ? vv.height : innerHeight;
      VW = Math.max(480, Math.min(660, Math.round(VH * W / Math.max(1, H) / 2) * 2));
      if (cvs.width !== VW * RES) cvs.width = VW * RES;
      sc = Math.max(0.5, Math.min(W / VW, H / VH));
      $("stage").style.width = Math.round(VW * sc) + "px"; $("stage").style.height = Math.round(VH * sc) + "px"; lbl.width = Math.round(VW * sc); lbl.height = Math.round(VH * sc); return;
    }
    sc = TOUCH ? Math.max(0.5, Math.floor(Math.min(innerWidth / VW, innerHeight / VH) * 20) / 20) : Math.max(1.5, Math.floor(Math.min(innerWidth / VW, (innerHeight - 8) / VH) * 4) / 4); $("stage").style.width = Math.round(VW * sc) + "px"; $("stage").style.height = Math.round(VH * sc) + "px"; lbl.width = Math.round(VW * sc); lbl.height = Math.round(VH * sc); }

  // ---------- efectos ----------
  const P = o => parts.push(Object.assign({ t0: now(), life: 500, vx: 0, vy: 0 }, o));
  const burst = (x, y, c, n, sp) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = (0.4 + Math.random()) * sp; P({ k: "dot", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c, life: 350 + Math.random() * 250 }); } };
  const ring = (x, y, r, c) => P({ k: "ring", x, y, r, c, life: 420 });
  const num = (x, y, text, c) => P({ k: "num", x: x + (Math.random() - 0.5) * 6, y, text, c, vy: -22, life: 900 });
  function sound(e) {
    const A = ArcAudio;
    switch (e.t) {
      case "cast": A.sfx((e.sl === 0 ? "basic_" : "cast_") + e.s, e.id === myId ? 1 : 0.45); if (e.fin) A.sfx("release"); break; case "charge": A.sfx("charge"); break; case "hit": if (!e.dot) A.sfx(e.id === myId ? "hurt" : "hit"); break; case "heal": A.sfx("heal"); break;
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
        case "cast": burst(e.x, e.y, s.glow, 4, 24); castAt.set(e.id, now()); if (e.fin) finale(e); else shout(e); break;
        case "charge": shout(e); chg.set(e.id, { t0: now(), n: e.n, dur: e.dur, s: e.s, sl: e.sl, tx: e.tx, ty: e.ty, r: e.r, aim: e.aim }); burst(e.x, e.y, s.glow, 6, 20); break;
        case "hit": num(e.x, e.y, e.a === 0 ? "bloq" : "-" + e.a, e.id === myId ? "#ff6a5a" : e.dot ? "#ffa44a" : "#ffffff"); break;
        case "heal": num(e.x, e.y, "+" + e.a, "#7aff8a"); break;
        case "zone": ring(e.x, e.y, e.r, s.color); burst(e.x, e.y, s.glow, 12, 45); if (e.s === "druida" && e.sl === 2) { for (let i = 1; i <= 3; i++) P({ k: "ring", x: e.x, y: e.y, r: e.r * (0.4 + i * 0.22), c: i % 2 ? "#ffe0a0" : "#ffffff", life: 300 + i * 110 }); shakeUntil = now() + 300; shakeAmp = 1.8; } else if (e.s === "druida" || e.s === "hielo" || e.s === "fuego") P({ k: "erupt", x: e.x, y: e.y, r: e.r, s: e.s, life: e.s === "druida" ? 1500 : 800 }); else if (e.s === "tormenta") { if (e.sl === 2) { for (let i = 0; i < 3; i++) P({ k: "bolt", x: e.x + (i - 1) * 22, y: e.y - 130, x1: e.x + (i - 1) * e.r * 0.4, y1: e.y + 8, w: i === 1 ? 2.4 : 1.1, seed: i, life: 380 }); shakeUntil = now() + 300; shakeAmp = 2.4; ArcAudio.sfx("thunder"); } else for (let i = 0; i < 8; i++) { const a = i * 0.785; P({ k: "bolt", x: e.x, y: e.y, x1: e.x + Math.cos(a) * e.r, y1: e.y + Math.sin(a) * e.r * 0.8, w: 0.8, seed: i, life: 260 }); } } break;
        case "imp": burst(e.x, e.y, s.color, e.h ? 7 : 4, 30); if (e.b) P({ k: "golpe", x: e.x, y: e.y, s: e.s, a: e.a, life: 240 }); break;
        case "ghost": for (let i = 0; i < 20; i++) P({ k: "dot", x: e.x + (Math.random() - 0.5) * 16, y: e.y + 8, vx: (Math.random() - 0.5) * 10, vy: -18 - Math.random() * 40, c: i % 2 ? "#bfe4ff" : "#ffffff", life: 800 + Math.random() * 500 }); ring(e.x, e.y + 8, 22, "#bfe4ff"); if (e.id === myId) { ArcAudio.sfx("raise"); say("Tu espíritu está en el cementerio. Buscá tu cuerpo para revivir entero.", "#bfe4ff"); } break;
        case "dash": for (let i = 0; i <= 10; i++) { const u = i / 10; P({ k: "dot", x: e.x0 + (e.x - e.x0) * u + (rnd() - 0.5) * 6, y: e.y0 + (e.y - e.y0) * u + (rnd() - 0.5) * 8, vx: 0, vy: -6, c: e.s === "fuego" ? (i % 2 ? "#ff9a1a" : "#ffe45a") : e.s === "tormenta" ? (i % 2 ? "#fff27a" : "#5a86ff") : i % 2 ? "#fff6a0" : "#ffffff", life: 200 + u * 220 }); } if (e.s === "tormenta") P({ k: "bolt", x: e.x0, y: e.y0, x1: e.x, y1: e.y, w: 1.8, life: 320 }); ring(e.x, e.y + 8, 18, "#ffe27a"); ArcAudio.sfx("release"); break;
        case "cleave": for (let i = 0; i < 3; i++) P({ k: "slash", x: e.x + Math.cos(e.a) * (e.r * 0.45 + i * 3), y: e.y + Math.sin(e.a) * (e.r * 0.45 + i * 3), a: e.a, life: 220 + i * 50 }); for (let i = 0; i < 14; i++) { const a = e.a + (rnd() - 0.5) * 2; P({ k: "shard", x: e.x + Math.cos(a) * e.r * 0.6, y: e.y + Math.sin(a) * e.r * 0.6, vx: Math.cos(a) * 50, vy: Math.sin(a) * 40 - 10, gy: 90, c: i % 2 ? "#dff8ff" : "#7fd8ff", life: 380 }); } ArcAudio.sfx("thaw"); break;
        case "rebirth": P({ k: "beam", x: e.x, y: e.y + 8, life: 1000 }); ring(e.x, e.y, 30, "#ffe45a"); ring(e.x, e.y, 58, "#ff6a1a"); for (let i = 0; i < 46; i++) { const a = rnd() * 6.28, v = 30 + rnd() * 80; P({ k: "dot", x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, c: ["#ff3a1a", "#ff9a1a", "#ffe45a"][i % 3], life: 700 + rnd() * 600 }); } shakeUntil = now() + 400; shakeAmp = 2.5; ArcAudio.sfx("revive"); if (e.id === myId) say("¡Renaciste de las cenizas!", "#ffb020"); break;
        case "punch": ring(e.x, e.y, 6, "#fff6a0"); burst(e.x, e.y, "#ffffff", 4, 26); ArcAudio.sfx("claw"); break;
        case "gate": ring(e.x, e.y, 34, "#ff5a2a"); ring(e.x, e.y, 20, "#ff2a6a"); for (let i = 0; i < 30; i++) { const a = i / 30 * 6.283; P({ k: "dot", x: e.x + Math.cos(a) * 18, y: e.y + Math.sin(a) * 8, vx: 0, vy: -20 - rnd() * 50, c: i % 2 ? "#ff5a2a" : "#ffb030", life: 700 + rnd() * 500 }); } shakeUntil = now() + 300; shakeAmp = 2; break;
        case "chest": burst(e.x, e.y - 8, "#ffe27a", 22, 46); ring(e.x, e.y - 6, 20, "#ffe27a"); ArcAudio.sfx("win"); break;
        case "altar": ring(e.x, e.y - 20, 30, "#6ad8ff"); ring(e.x, e.y - 20, 46, "#ffffff"); burst(e.x, e.y - 24, "#bff0ff", 24, 50); ArcAudio.sfx("revive"); break;
        case "key": burst(e.x, e.y - 8, "#ffe27a", 18, 40); ArcAudio.sfx("loot"); break;
        case "portal": ring(e.x, e.y, 40, "#b36bff"); ring(e.x, e.y, 64, "#e8d8ff"); burst(e.x, e.y - 14, "#e8d8ff", 40, 80); shakeUntil = now() + 450; shakeAmp = 3; ArcAudio.sfx("portal"); break;
        case "subclass": { const c = D.SCHOOLS[e.s]; P({ k: "beam", x: e.x, y: e.y + 8, life: 1200 }); ring(e.x, e.y + 8, 30, c.glow); ring(e.x, e.y + 8, 48, c.color); burst(e.x, e.y, c.glow, 30, 60); ArcAudio.sfx("levelup"); break; }
        case "elite": say("★ ¡Apareció una criatura dorada: " + e.name + "! Seguí la flecha dorada.", "#ffe27a"); ArcAudio.sfx("revive"); break;
        case "die": deathFx(e); if (e.el) goldBurst(e.x, e.y); break;
        case "lvl": levelUp(e); break;
        case "claw": { const a = Math.atan2(e.dy, e.dx); for (let i = 0; i < 3; i++) { const o = (i - 1) * 4; P({ k: "slash", x: e.x - e.dy * o, y: e.y + e.dx * o, a, life: 260 }); } burst(e.x, e.y, "#ffffff", 5, 30); break; }
        case "shape": burst(e.x, e.y, "#7aff8a", 14, 40); ring(e.x, e.y, 14, "#7aff8a"); break;
        case "glow": burst(e.x, e.y - 6, "#ffffff", 8, 24); ring(e.x, e.y, 10, "#fff6a0"); break;
        case "revive": for (let i = 0; i < 18; i++) P({ k: "dot", x: e.x + (Math.random() - 0.5) * 14, y: e.y + 8, vx: 0, vy: -30 - Math.random() * 40, c: i % 2 ? "#fff6a0" : "#ffffff", life: 700 + Math.random() * 300 }); ring(e.x, e.y + 6, 16, "#fff6a0"); ring(e.x, e.y + 6, 26, "#ffe27a"); break;
        case "raise": for (let i = 0; i < 12; i++) P({ k: "dot", x: e.x + (Math.random() - 0.5) * 10, y: e.y, vx: 0, vy: -20 - Math.random() * 25, c: i % 2 ? "#b36bff" : "#6aff8a", life: 700 }); ring(e.x, e.y, 12, "#b36bff"); break;
        case "chain": for (let i = 1; i < e.pts.length; i++) { const [x0, y0] = e.pts[i - 1], [x1, y1] = e.pts[i]; P({ k: "bolt", x: x0, y: y0, x1, y1, w: 1.3, seed: i, t0: now() + i * 45, life: 260 }); burst(x1, y1, "#fff27a", 5, 34); } ArcAudio.sfx("zap"); break;
        case "combo": comboFx(e); break;
        case "aura": ring(e.x, e.y + 8, e.r, "#ff8a2a"); break;
        case "msg": say(e.text, e.k ? "#ff9a8a" : "#d8d0b0"); break;
        case "loot": say(e.text, e.rar >= 1 ? RAR[e.rar].c : "#9ae89a"); break;
        case "sys": say(e.text, "#ffcc66"); break;
        case "full": num(e.x, e.y - 30, "¡Mochila llena!", "#ff8a8a"); say("Tu mochila está llena (" + D.MAXINV + "/" + D.MAXINV + "). Vendé o arrojá algo para juntar más.", "#ff8a8a"); ArcAudio.sfx("full"); break;
        case "chat": say(e.n + ": " + e.text, "#ffffff"); break;
        case "shield": ring(e.x, e.y, 14, s.glow); break;
        case "resp": burst(e.x, e.y, "#ffffff", 10, 30); break;
        case "duelreq": duelUi.ask(e); break;
        case "coin": num(e.x, e.y - 6, "+" + e.a + " oro", "#ffe27a"); for (let i = 0; i < 9; i++) P({ k: "dot", x: e.x + (Math.random() - 0.5) * 8, y: e.y, vx: (Math.random() - 0.5) * 24, vy: -20 - Math.random() * 34, c: i % 2 ? "#ffe27a" : "#fff6c0", life: 380 + Math.random() * 260 }); ArcAudio.sfx("click"); break;
        case "special": { const c = D.SCHOOLS[e.s]; num(e.x, e.y - 30, "¡" + e.n + "!", c.glow); ring(e.x, e.y, 20, c.color); ring(e.x, e.y, Math.max(34, e.r), c.glow); for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283; P({ k: "dot", x: e.x + Math.cos(a) * 30, y: e.y - 8 + Math.sin(a) * 20, vx: -Math.cos(a) * 36, vy: -Math.sin(a) * 24, c: i % 2 ? c.color : c.glow, life: e.dur * 1000 }); } say("¡Un monstruo usa " + e.n + "!", c.glow); shakeUntil = now() + 250; shakeAmp = 1.2; break; }
        case "rage": ring(e.x, e.y + 6, e.r, "#ff4030"); ring(e.x, e.y + 6, e.r * 0.6, "#ff8a40"); break;
        case "bless": { const c = ArcPixel.AURA[e.s]; for (let i = 0; i < 3; i++) ring(e.x, e.y + 16, 10 + i * 9, c[i]); for (let i = 0; i < 30; i++) P({ k: "dot", x: e.x + (Math.random() - 0.5) * 18, y: e.y + 14, vx: (Math.random() - 0.5) * 16, vy: -20 - Math.random() * 55, c: c[i % 3], life: 600 + Math.random() * 700 }); if (e.id === myId) { num(e.x, e.y - 14, "+" + e.n, c[1]); say("✦ " + e.name + (e.n === 5 ? " ¡empieza a brillar!" : e.n === D.MAX_PLUS ? " ¡brillo máximo!" : ""), c[1]); } break; }
      }
    }
  }

  function goldBurst(x, y) {                                // el dorado estalla en monedas y luz
    P({ k: "beam", x, y: y + 6, life: 1300 }); ring(x, y, 30, "#ffe27a"); ring(x, y, 52, "#ffb800");
    for (let i = 0; i < 40; i++) P({ k: "dot", x, y: y - 8, vx: (Math.random() - 0.5) * 110, vy: -30 - Math.random() * 80, gy: 150, c: ["#ffe27a", "#ffb800", "#fff6c0"][i % 3], life: 800 + Math.random() * 600 });
    shakeUntil = now() + 300; shakeAmp = 2; ArcAudio.sfx("win");
  }
  function sparkles(px, py, w, h, t) {
    ArcScenery.light(g, "#ffd21a", px, py - h / 2, h * 0.8 + 8, 0.3 + 0.08 * Math.sin(t / 200));
    g.save();
    for (let i = 0; i < 7; i++) {
      const ph = (t / 700 + hsh(i, 41)) % 1, r = Math.sin(ph * Math.PI) * 3, x = Math.round(px + (hsh(i, 42) - 0.5) * (w + 14)), yy = Math.round(py - hsh(i, 43) * (h + 8));
      g.fillStyle = i % 2 ? "#fff6c0" : "#ffd21a"; g.fillRect(x - r, yy, r * 2 + 1, 1); g.fillRect(x, yy - r, 1, r * 2 + 1);
    }
    g.restore();
  }
  // barra sobre la cabeza del mago que esta cargando un poder
  function headCharge(c, px, topY, t) {
    const k = Math.max(0, Math.min(1, (t - c.t0) / (c.dur * 1000))), s = D.SCHOOLS[c.s], w = 40, x = px - w / 2;
    g.fillStyle = "#000"; g.fillRect(x - 2, topY - 2, w + 4, 9); g.fillStyle = s.glow; g.fillRect(x - 1, topY - 1, w + 2, 7); g.fillStyle = "#1a1226"; g.fillRect(x, topY, w, 5);
    g.fillStyle = s.color; g.fillRect(x, topY, w * k, 5); g.fillStyle = "rgba(255,255,255,.55)"; g.fillRect(x, topY, w * k, 1.5);
    if (k > 0 && k < 1) { g.fillStyle = "#fff"; g.fillRect(x + w * k - 1, topY - 1, 2, 7); }
    label(c.n + "…", px, topY - 4, s.glow, 11);
  }
  // barra grande de tu propio poder, encima de los botones
  function castBar(t) {
    const box = $("castBar"), c = S && S.you.chg && !S.you.dead ? chg.get(S.you.id) : null;
    if (!c) { box.hidden = true; return; }
    const k = Math.max(0, Math.min(1, (t - c.t0) / (c.dur * 1000))), s = D.SCHOOLS[c.s];
    box.hidden = false; box.style.setProperty("--c", s.color); box.style.setProperty("--g", s.glow);
    box.querySelector("b").textContent = c.n; box.querySelector("em").textContent = Math.max(0, c.dur * (1 - k)).toFixed(1) + " s"; box.querySelector("i").style.width = 100 * k + "%";
    box.classList.toggle("full", k > 0.85);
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
      case "tormenta":
        for (let i = 0; i < 6; i++) P({ k: "bolt", x, y: y + 2, x1: x + Math.cos(i * 1.05) * 20, y1: y + 2 + Math.sin(i * 1.05) * 15, w: 0.8, seed: i, life: 380 + i * 30 });
        P({ k: "bolt", x: x + 8, y: y - 100, x1: x, y1: y + 6, w: 2, life: 260 }); burst(x, y, "#fff27a", 14, 55); ring(x, y + 6, 16, "#5a86ff"); break;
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
    switch ((D.MOBS[c.k] || {}).base || c.k) {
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
    else if (p.sch === "tormenta") { src = tinted(im, Math.floor(k * 18) % 2 ? "#ffffff" : "#22307a", 0.85); jit = (rnd() - 0.5) * 3 * (1 - k); al = 1 - k * k; }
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
      case "tormenta": P({ k: "dot", x: wx + (rnd() - 0.5) * 10, y: wy + (rnd() - 0.5) * 8, vx: (rnd() - 0.5) * 46, vy: (rnd() - 0.5) * 46, c: rnd() < 0.6 ? "#fff27a" : "#9ab8ff", life: 220 }); break;
      case "druida": P({ k: "leaf", x: wx, y: wy, vx: (rnd() - 0.5) * 8, vy: -4, gy: 18, ph: rnd() * 6, c: rnd() < 0.5 ? "#74d44e" : "#4aa040", life: 1100 }); break;
    }
  }

  // combo entre dos escuelas: cartel, estallido propio y sonido
  function comboFx(e) {
    const c = D.COMBOS[e.k], mine = e.a === myId || e.b === myId;
    num(e.x, e.y - 34, "¡" + c.n.toUpperCase() + "!", c.color);
    if (e.k === "choque") {
      ring(e.x, e.y + 8, e.r * 0.6, "#ffffff"); ring(e.x, e.y + 8, e.r, "#ff8a2a"); ring(e.x, e.y + 8, e.r * 1.3, "#7fd8ff"); shards(e.x, e.y, 18); burst(e.x, e.y, "#ffb030", 26, 80);
      for (let i = 0; i < 12; i++) P({ k: "dot", x: e.x + (rnd() - 0.5) * 24, y: e.y, vx: (rnd() - 0.5) * 20, vy: -20 - rnd() * 30, c: "#e8f4ff", life: 700 + rnd() * 500 });
    } else if (e.k === "eclipse") {
      P({ k: "beam", x: e.x, y: e.y + 8, life: 900 }); ring(e.x, e.y, 14, "#14081e"); ring(e.x, e.y, e.r * 0.7, "#b36bff"); ring(e.x, e.y, e.r, "#fff6a0");
      for (let i = 0; i < 30; i++) { const a = i / 30 * 6.283, v = 45 + (i % 3) * 20; P({ k: "dot", x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7, c: i % 2 ? "#fff6a0" : "#b36bff", life: 650 }); }
    } else {
      ring(e.x, e.y, 20, "#ffffff"); ring(e.x, e.y, 40, "#fff27a"); burst(e.x, e.y, "#fff27a", 18, 70);
      for (let i = 0; i < 3; i++) P({ k: "bolt", x: e.x + (i - 1) * 18, y: e.y - 90, x1: e.x, y1: e.y, w: 1.4, seed: i, life: 300 });
    }
    shakeUntil = now() + 350; shakeAmp = mine ? 2.8 : 1.4; ArcAudio.sfx("combo_" + e.k, mine ? 1 : 0.5);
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
  // En la sala de un amigo tu mago se mueve al instante en tu pantalla (sin esperar el viaje de ida y vuelta)
  // y la foto del anfitrion lo va corrigiendo. Las paredes se respetan igual que en el mundo.
  const pred = { x: 0, y: 0, key: "", idle: 9 };
  const solidAt = (x, y) => { const tx = Math.floor(x / TS), ty = Math.floor(y / TS); return !map || tx < 0 || ty < 0 || tx >= map.w || ty >= map.h || D.SOLID[map.t[ty * map.w + tx]]; };
  const blockedAt = (x, y) => solidAt(x - 5, y - 4) || solidAt(x + 5, y - 4) || solidAt(x - 5, y + 2) || solidAt(x + 5, y + 2);
  function predictMe(y, dt) {
    if (!net || net.multi !== "guest" || y.ghost || y.dead) { pred.key = ""; return smooth("me", y.x, y.y, dt); }
    const k = mapKey + "|" + S.z, err = Math.hypot(y.x - pred.x, y.y - pred.y);
    if (pred.key !== k || err > 56) { pred.key = k; pred.x = y.x; pred.y = y.y; return pred; }   // primer cuadro, cambio de zona o teletransporte
    const len = Math.hypot(inVec.mx, inVec.my), fx = y.fx || [], duel = y.duel && (S.duels || []).find(d => d.id === y.duel);
    const stuck = y.chg || fx.includes("stun") || fx.includes("root") || fx.includes("frozen") || fx.includes("vines") || (duel && duel.st !== "fight");
    if (len > 0 && !stuck) {
      const form = y.form && D.FORMS[y.form] ? D.FORMS[y.form].spd || 1 : 1, slow = fx.includes("chill") || fx.includes("slow") ? 0.6 : 1;
      const v = 62 * (1 + ((y.gear && y.gear.spd) || 0) / 100) * form * slow * Math.min(dt, 0.05), dx = inVec.mx / len * v, dy = inVec.my / len * v;
      if (!blockedAt(pred.x + dx, pred.y)) pred.x += dx; if (!blockedAt(pred.x, pred.y + dy)) pred.y += dy;
      y.moving = true; y.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up"); y.d8 = D.dir8(dx, dy);
      pred.idle = 0; if (err > 20) { const c = Math.min(1, dt * 2); pred.x += (y.x - pred.x) * c; pred.y += (y.y - pred.y) * c; }   // muy desfasado: se acomoda de a poco
    } else { pred.idle += dt; const c = Math.min(1, dt * (pred.idle > 0.25 ? 10 : 3)); pred.x += (y.x - pred.x) * c; pred.y += (y.y - pred.y) * c; }   // quieto (o caminando solo hacia algo): sigue al anfitrion
    return pred;
  }
  if (/[?&]debug=1/.test(location.search)) window.ArcDebug = () => ({ pred: Object.assign({}, pred), you: S && { x: S.you.x, y: S.you.y }, multi: net && net.multi });
  function smooth(id, x, y, dt) {
    let d = disp.get(id); if (!d) { d = { x, y }; disp.set(id, d); }
    const k = Math.min(1, dt * 16); d.x += (x - d.x) * k; d.y += (y - d.y) * k; if (Math.abs(x - d.x) > 40 || Math.abs(y - d.y) > 40) { d.x = x; d.y = y; } return d;
  }
  const txt = () => TOUCH ? clamp(sc / 1.7, 0.72, 0.9) : 1;     // tamaño de las letras sobre el mundo
  const label = (text, x, y, c, s) => L.push({ t: text, x: x * sc * Z, y: y * sc * Z, c, s: s || 12, a: 1 });
  function bar(x, y, w, v, c) { g.fillStyle = "#000"; g.fillRect(x - 1, y - 1, w + 2, 5); g.fillStyle = "#3a0e0e"; g.fillRect(x, y, w, 3); g.fillStyle = c; g.fillRect(x, y, Math.max(0, Math.min(1, v)) * w, 3); g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(x, y, Math.max(0, Math.min(1, v)) * w, 1); }
  const diffColor = d => d <= -5 ? "#a0a8a8" : d <= -2 ? "#7aff8a" : d <= 1 ? "#ffe27a" : d <= 3 ? "#ffa040" : "#ff5a4a";
  const diffWord = d => d <= -5 ? "trivial" : d <= -2 ? "fácil" : d <= 1 ? "parejo" : d <= 3 ? "difícil" : "muy peligroso";
  function hpNum(hp, max, x, y2) { L.push({ t: hp + "/" + max, x: x * sc * Z, y: y2 * sc * Z, c: "#fff", s: 10, a: 1, al: "left" }); }
  const FXC = { aura: "#ff8a2a", burn: "#ff8a2a", poison: "#74d44e", slow: "#7fd8ff", root: "#8a6a3a", stun: "#ffe27a", frozen: "#e8fbff", chill: "#7fd8ff", vines: "#74d44e", might: "#ff5a5a", phoenix: "#ffb020", frostarmor: "#bfe8ff", curse: "#b36bff", haste: "#ffffff", hot: "#7aff8a" };
  function fxIcons(list, x, y) { const ks = [...new Set(list)].filter(k => ArcFx.BADGE[k]); ks.forEach((k, i) => ArcFx.badge(g, k, x + (i - (ks.length - 1) / 2) * 11, y - 3, now())); }
  function nameColor(e, me) { if (me) return "#ffe27a"; if (mode === "team") return CLAN[e.team].c; if (mode === "dm") return "#ffd0d0"; return e.rel === 1 ? "#9affb0" : e.wait ? "#cfe8ff" : "#e8e8ff"; }
  // ---------- movimiento elastico: respirar, rebotar al caminar, estirarse al lanzar, flotar al cargar un poder ----------
  const castAt = new Map(), chg = new Map(), stepAt = new Map(); let shakeUntil = 0, shakeAmp = 0;
  const STY = {                                             // cada escuela se mueve con su propio estilo
    fuego: { hop: 2.6, spd: 100, sway: 0.0, breath: 0.018, lean: 0.11, float: 0 },
    hielo: { hop: 0.8, spd: 150, sway: 0.7, breath: 0.012, lean: 0.05, float: 1.6 },
    oscuridad: { hop: 0.6, spd: 175, sway: 1.1, breath: 0.010, lean: 0.08, float: 0.8 },
    luz: { hop: 1.1, spd: 140, sway: 0.4, breath: 0.014, lean: 0.04, float: 2.4 },
    druida: { hop: 3.0, spd: 95, sway: 0.2, breath: 0.022, lean: 0.12, float: 0 },
    tormenta: { hop: 2.2, spd: 80, sway: 0.1, breath: 0.016, lean: 0.14, float: 1.2 }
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
  // demonios del invocador: aparecen desde un circulo abisal y su animacion de ataque arranca cuando pegan
  const demons = new Map();
  function demonFrame(e, t, stiff) {
    let d = demons.get(e.id); if (!d) demons.set(e.id, d = { born: t, atk: -1e9, was: 0 });
    if (e.ak && !d.was) d.atk = t; d.was = e.ak;
    const k = (t - d.atk) / 450;
    return ArcDemon.get(e.mk, stiff ? {} : { t, id: hid(e.id) | 0, moving: e.moving, atk: k >= 0 && k < 1 ? k : null });
  }
  function mobElastic(m, id, t) {
    const off = hid(id); let ox = 0, oy = 0, sx = 1, sy = 1; const b = Math.sin(t / 420 + off);
    sy += b * 0.018; sx -= b * 0.012;
    if (m.moving) { const w = Math.abs(Math.sin(t / ((D.MOBS[m.type].base || m.type) === "slime" ? 120 : 160) + off)), land = 1 - w; const kind = D.MOBS[m.type].base || m.type; if (kind === "slime") { oy -= w * 3.4; sy *= 1 + (w - 0.5) * 0.12; sx *= 1 - (w - 0.5) * 0.1; } else { oy -= w * (kind === "arana" || kind === "gargola" ? 0.6 : 1.1); sy *= 1 - land * 0.025; } }
    if (["gargola", "murcielago", "fantasma", "ojo"].includes(D.MOBS[m.type].base || m.type)) oy -= 3 + Math.sin(t / 260 + off) * 1.6;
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
        case "tormenta": for (let i = 0; i < 5; i++) { const a = tt * 2 + i * 1.257, r = 12 + 10 * k; g.globalAlpha = 0.5 + 0.5 * k; ArcFx.bolt(g, px + Math.cos(a) * r, py - 14 + Math.sin(a) * r * 0.5, px, py - 22, t, 0.5 + 0.5 * k, i); } g.globalAlpha = k; ArcFx.bolt(g, px + Math.sin(tt * 9) * 6, py - 100, px, py - 46, t, 0.6 + k, 9); break;
        case "druida": for (let i = 0; i < 14; i++) { const h = hsh(i, 4), a = tt * 3.6 + i * 0.9, r = 8 + (i % 4) * 3, y2 = (tt * 22 * (0.6 + h) + i * 11) % 50; g.globalAlpha = 1 - y2 / 60; g.fillStyle = i % 3 ? "#74d44e" : "#4aa040"; g.fillRect(px + Math.cos(a) * r, py - 2 - y2, 3, 1.6); g.fillRect(px + Math.cos(a) * r + 1, py - 1 - y2, 1, 2); } g.globalAlpha = 0.6; g.strokeStyle = "#4aa040"; g.lineWidth = 1.4; for (let i = 0; i < 5; i++) { const a = i * 1.257 + tt * 0.5, r = 14 + 6 * k; g.beginPath(); g.moveTo(px + Math.cos(a) * r, py + Math.sin(a) * r * 0.42); g.quadraticCurveTo(px + Math.cos(a) * r * 1.1, py - 8 * k, px + Math.cos(a + 0.4) * r * 0.9, py - 14 * k); g.stroke(); } break;
      }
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
  function shout(e) {                                       // el mago grita el nombre del poder: solo el tuyo, y el de tu rival en un duelo
    if (!e.n || !S) return;
    const mine = e.id === myId, rival = !mine && !!S.you.duel && S.players.some(p => p.id === e.id && p.duel === S.you.duel);
    if (!mine && !rival) return;
    ArcVoice.shout(e.s, e.n, { id: e.id, slot: e.sl, mine, vol: mine ? 1 : 0.7 });
  }
  // estados que se ven: avisa cuando alguien queda congelado o atrapado, y cuando se libera
  const status = new Map(), lastForm = new Map(), morph = new Map();
  function statusOf(id, fx, x, y, h, t) {
    let st = status.get(id); if (!st) { st = { frozen: 0, vines: 0, seen: t }; status.set(id, st); }
    const stale = t - st.seen > 400; st.seen = t;
    for (const k of ["frozen", "vines"]) {
      const on = fx.includes(k);
      if (on && !st[k]) {
        st[k] = t;
        if (k === "frozen") { num(x, y - h - 4, "¡Congelado!", "#bff0ff"); ring(x, y, 22, "#e8faff"); ring(x, y, 34, "#7fd8ff"); shards(x, y - h / 2, 14); ArcAudio.sfx("freeze"); }
        else { ring(x, y, 20, "#74d44e"); ArcAudio.sfx("vines"); }
      } else if (!on && st[k]) {
        st[k] = 0; if (stale) continue;
        if (k === "frozen") { shards(x, y - h / 2, 18); ArcAudio.sfx("thaw"); } else for (let i = 0; i < 10; i++) P({ k: "leaf", x: x + (rnd() - 0.5) * 16, y: y - rnd() * h * 0.6, vx: (rnd() - 0.5) * 26, vy: -10 - rnd() * 14, gy: 55, ph: rnd() * 6, c: i % 2 ? "#74d44e" : "#8a6a3a", life: 700 });
      }
    }
    return st;
  }
  function shards(x, y, n) { for (let i = 0; i < n; i++) P({ k: "shard", x: x + (rnd() - 0.5) * 10, y: y + (rnd() - 0.5) * 12, vx: (rnd() - 0.5) * 90, vy: -20 - rnd() * 55, gy: 190, c: ["#dff8ff", "#7fd8ff", "#ffffff"][i % 3], life: 450 + rnd() * 350 }); }
  // dibuja un cuerpo con sus estados encima. paint(ctx) dibuja solo el cuerpo.
  function drawWithStatus(fx, st, px, py, w, h, t, paint, gold, tint) {
    const frozen = fx.includes("frozen"), burn = fx.includes("burn"), vine = fx.includes("vines") || fx.includes("root");
    const poison = fx.includes("poison"), curse = fx.includes("curse"), stun = fx.includes("stun"), slow = fx.includes("slow") && !fx.includes("chill") && !frozen;
    if (curse) ArcFx.curse(g, px, py, w, h, t, false);
    if (slow) ArcFx.slow(g, px, py, w, h, t, false);
    if (poison) ArcFx.poison(g, px, py, w, h, t, false);
    if (burn) ArcFx.flames(g, px, py, w, h, t, false);
    if (vine) ArcFx.vines(g, px, py, w, h, t, st.vines ? t - st.vines : 999, false);
    const big = h > 44 || w > 40;
    if (frozen) ArcFx.tinted(g, px, py, paint, { big, color: "#79d8ff", a: 0.68, outline: "#e8fbff" });
    else if (fx.includes("chill")) ArcFx.tinted(g, px, py, paint, { big, color: "#79d8ff", a: 0.45, outline: "#8fe4ff" });
    else if (burn) ArcFx.tinted(g, px, py, paint, { big, color: "#ff6a10", a: 0.28 + 0.18 * Math.sin(t / 60), outline: "#ffb030" });
    else if (poison) ArcFx.tinted(g, px, py, paint, { big, color: "#5fd23a", a: 0.3 + 0.12 * Math.sin(t / 240), outline: "#2f8a1a" });
    else if (curse) ArcFx.tinted(g, px, py, paint, { big, color: "#3a1260", a: 0.38 + 0.1 * Math.sin(t / 300), outline: "#b36bff" });
    else if (tint) ArcFx.tinted(g, px, py, paint, Object.assign({ big }, tint));
    else if (gold) ArcFx.tinted(g, px, py, paint, { big, color: "#ffc81a", a: 0.55 + 0.1 * Math.sin(t / 220), outline: "#fff3a0" });
    else paint(g);
    if (vine) ArcFx.vines(g, px, py, w, h, t, st.vines ? t - st.vines : 999, true);
    if (burn) { ArcFx.flames(g, px, py, w, h, t, true); ArcScenery.light(g, "#ff8a20", px, py - h / 2, h * 0.9, 0.22); }
    if (poison) ArcFx.poison(g, px, py, w, h, t, true);
    if (curse) ArcFx.curse(g, px, py, w, h, t, true);
    if (slow) ArcFx.slow(g, px, py, w, h, t, true);
    if (stun && !frozen) ArcFx.stun(g, px, py, w, h, t);
    if (frozen) ArcFx.ice(g, px, py, w, h, t, st.frozen ? t - st.frozen : 999);
    else if (fx.includes("chill")) ArcFx.chill(g, px, py, w, h, t);
  }
  // transicion del druida: la forma vieja se envuelve en hojas, se vuelve luz y de ahi nace la nueva
  function leafSwirl(px, py, k, t, front) {
    const R = 22 * Math.sin(Math.PI * Math.min(1, k * 0.9 + 0.08));
    g.save();
    for (let i = 0; i < 22; i++) {
      const a = t / 90 + i * 0.857, isFront = Math.sin(a) > 0; if (isFront !== front) continue;
      const y = py - ((i / 22 * 40 + t / 14) % 40), x = px + Math.cos(a) * R * (1 - (i % 3) * 0.14);
      g.save(); g.translate(x, y + Math.sin(a) * 5); g.rotate(a * 2); g.fillStyle = i % 4 === 0 ? "#d0ffb0" : i % 2 ? "#74d44e" : "#3f9a30"; g.beginPath(); g.ellipse(0, 0, 3.6, 1.8, 0, 0, 7); g.fill(); g.restore();
    }
    g.restore();
  }
  function drawMorph(m, px, py, t, paintForm) {
    const k = Math.min(1, (t - m.t0) / ArcForms.DUR);
    ArcScenery.light(g, "#a8ff70", px, py - 16, 46, 0.55 * Math.sin(Math.PI * k));
    leafSwirl(px, py, k, t, false);
    if (k < 0.45) { const u = k / 0.45; ArcFx.tinted(g, px, py, c => paintForm(c, m.from), { big: true, color: "#e0ffc0", a: u, outline: "#74d44e", sx: Math.max(0.12, (1 - u * 0.75) * (0.8 + 0.2 * Math.cos(u * u * 22))), sy: 1 + u * 0.18 }); }
    else { const u = (k - 0.45) / 0.55, b = u - 1, pop = 1 + 2.7 * b * b * b + 1.7 * b * b; ArcFx.tinted(g, px, py, c => paintForm(c, m.to), { big: true, color: "#e0ffc0", a: 1 - u, outline: u < 0.8 ? "#d0ffb0" : null, sx: Math.max(0.12, pop), sy: Math.max(0.12, pop) }); }
    if (!m.popped && k >= 0.45) { m.popped = true; const x = px + cam.x, y = py + cam.y; ring(x, y - 14, 30, "#d0ffb0"); ring(x, y - 14, 44, "#74d44e"); for (let i = 0; i < 20; i++) { const a = rnd() * 6.28; P({ k: "leaf", x, y: y - 14, vx: Math.cos(a) * (30 + rnd() * 40), vy: Math.sin(a) * (22 + rnd() * 26) - 14, gy: 45, ph: rnd() * 6, c: i % 2 ? "#74d44e" : "#d0ffb0", life: 700 + rnd() * 400 }); } }
    leafSwirl(px, py, k, t, true);
    if (k >= 1) morph.delete(m.id);
  }
  const SIDES = [["up", 0, -1], ["down", 0, 1], ["left", -1, 0], ["right", 1, 0]];
  const tAt = (tx, ty) => (tx < 0 || ty < 0 || tx >= map.w || ty >= map.h) ? 1 : map.t[ty * map.w + tx];
  function terrainExtras(v, tx, ty, px, py, t) {             // espuma en la orilla, pasto sobre el camino, adornos, antorchas
    const E2 = T.edge;
    if (v === 2) { for (const [n, dx, dy] of SIDES) { const o = tAt(tx + dx, ty + dy); if (o !== 2 && o !== 1) g.drawImage(E2.foam[n], px, py); } }
    else if (v === 0 || v === 6) {
      for (const [n, dx, dy] of SIDES) if (tAt(tx + dx, ty + dy) === 2) g.drawImage(E2.shore[n], px, py);
      if (v === 0 && map.kind === "over") { const h = D.hash2(tx, ty, 17); if (h < 0.01) g.drawImage(T.deco.rock, px, py); else if (h < 0.055) g.drawImage(T.deco.mush, px, py); else if (h < 0.13) g.drawImage(T.deco.tuft[h < 0.09 ? 0 : 1], px, py); else if (h < 0.15) g.drawImage(T.deco.bloom, px, py); }
    }
    else if (v === 3) { for (const [n, dx, dy] of SIDES) { const o = tAt(tx + dx, ty + dy); if (o === 0 || o === 6) g.drawImage(E2.grass[n], px, py); } }
    else if (v === 8) { if (tAt(tx, ty - 1) === 9) g.drawImage(E2.wall, px, py); }
    else if (v === 12) { const h = D.hash2(tx, ty, 19); if (h < 0.022) g.drawImage(T.ashDeco[0], px, py); else if (h < 0.036) g.drawImage(T.ashDeco[1], px, py); else if (h < 0.07) g.drawImage(T.ashDeco[2], px, py); }
    else if (v === 9) { if (tAt(tx, ty + 1) === 8 && D.hash2(tx, ty, 41) > 0.8) g.drawImage(T.torch[Math.floor(t / 130) % 3], px, py); }
  }
  const zoneName = z => D.ZONES[z].name + " (Nv " + D.ZONES[z].lv + ")";
  const duelUi = ArcDuel.ui(c => { if (net) net.send(c); });
  const social = ArcSocial.ui(c => { if (c.t === "dungeon") dungeonMenu(); else if (net) net.send(c); });
  function draw(t, dt) {
    g.setTransform(RES, 0, 0, RES, 0, 0); g.imageSmoothingEnabled = false; g.fillStyle = "#101810"; g.fillRect(0, 0, VW, VH); L = [];
    if (Z !== Zt) { Z += (Zt - Z) * (1 - Math.exp(-Math.min(dt || 0.016, 0.1) * 14)); if (Math.abs(Z - Zt) < 0.002) Z = Zt; }
    WVW = VW / Z; WVH = VH / Z; g.setTransform(RES * Z, 0, 0, RES * Z, 0, 0); g.imageSmoothingEnabled = false;
    if (!S || !map) { lc.clearRect(0, 0, lbl.width, lbl.height); return; }
    const y = S.you, me = predictMe(y, dt), dun = ["dun", "wild", "swamp", "cave", "grave", "abyss"].includes(map.kind);
    const camAt = (c, size, view) => size <= view ? (size - view) / 2 : clamp(c - view / 2, 0, size - view);   // mapa mas chico que la vista: centrado
    cam.x = Math.round(camAt(me.x, map.w * TS, WVW)); cam.y = Math.round(camAt(me.y, map.h * TS, WVH));
    if (shakeUntil > t) { const a = shakeAmp * (shakeUntil - t) / 450; cam.x += Math.round((rnd() - 0.5) * 2 * a); cam.y += Math.round((rnd() - 0.5) * 2 * a); }
    const x0 = Math.floor(cam.x / TS), x1 = Math.ceil((cam.x + WVW) / TS), y0 = Math.floor(cam.y / TS), y1 = Math.ceil((cam.y + WVH) / TS), wf = Math.floor(t / 500) % 2;
    for (let ty = y0; ty < y1; ty++) for (let tx = x0; tx < x1; tx++) {
      if (tx < 0 || ty < 0 || tx >= map.w || ty >= map.h) continue;
      const v = map.t[ty * map.w + tx], px = tx * TS - cam.x, py = ty * TS - cam.y;
      let im; if (v === 0) im = T.grass[Math.floor(D.hash2(tx, ty, 3) * 3)]; else if (v === 1) im = T.tree[Math.floor(D.hash2(tx, ty, 9) * 3)]; else if (v === 2) im = T.water[wf]; else if (v === 3) im = T.path; else if (v === 4) im = T.floor[Math.floor(D.hash2(tx, ty, 2) * 3)]; else if (v === 5) im = T.fence; else if (v === 6) im = T.flower[(tx + ty) & 1]; else if (v === 7) im = T.statue;
      else if (v === 8) im = T.dfloor[(tx * 7 + ty * 3) & 1]; else if (v === 9) im = T.dwall; else if (v === 10) im = T.portal[Math.floor(t / 180) % 3]; else if (v === 12) im = T.ash[Math.floor(D.hash2(tx, ty, 6) * 3)]; else if (v === 13) im = T.deadtree; else if (v === 14) im = T.lava[wf]; else if (v === 15) im = T.boulder; else if (v === 16) im = T.snow[Math.floor(D.hash2(tx, ty, 6) * 3)]; else if (v === 17) im = T.pine; else if (v === 18) im = T.ice[wf]; else if (v === 19) im = T.swamp[Math.floor(D.hash2(tx, ty, 6) * 3)]; else if (v === 20) im = T.swtree; else if (v === 21) im = T.bog[wf]; else if (v >= 22 && v <= 36) { const th = T.themes[Math.floor((v - 22) / 3)], k = (v - 22) % 3; im = k === 0 ? th.floor[Math.floor(D.hash2(tx, ty, 6) * 3)] : k === 1 ? th.wall : th.liquid[wf]; } else im = T.crystal;
      if (ArcScenery.tall(v)) im = ArcScenery.floorFor(T, v, tx, ty);
      g.drawImage(im, px, py);
      if (!ArcScenery.tall(v)) terrainExtras(v, tx, ty, px, py, t);
      ArcScenery.ground(g, v, tx, ty, px, py, t, tAt);
    }
    for (const d of S.duels || []) ArcDuel.floor(g, d, cam, t);
    for (const [pt, txt, col] of [[map.portal, map.kind === "over" ? "Mazmorra" : "Volver", "#cfa8ff"], [map.portal2, zoneName(2), "#ff9a6a"], ...(map.gates || []).map(q => [q, zoneName(q.z), q.z === 3 ? "#bfeaff" : "#a8e070"])]) if (pt && pt.x > cam.x - 40 && pt.x < cam.x + VW + 40 && pt.y > cam.y - 20 && pt.y < cam.y + VH + 20) label(txt, pt.x - cam.x, pt.y - cam.y - 14, col, 11);
    for (const z of S.zones) { const c = D.SCHOOLS[z.s].color, k = 1 - z.left / Math.max(0.1, z.total); g.save(); g.globalAlpha = 0.12 + 0.25 * k; g.fillStyle = c; g.beginPath(); g.arc(z.x - cam.x, z.y - cam.y, z.r, 0, 7); g.fill(); g.globalAlpha = 0.8; g.strokeStyle = c; g.setLineDash([3, 3]); g.stroke(); g.restore(); }
    for (const s of S.storms || []) ArcFx.storm(g, s.x - cam.x, s.y - cam.y, s.r, s.s, s.left, t);
    for (const r of S.rains || []) { if (r.s === "druida") continue; g.save(); g.globalAlpha = 0.16; g.fillStyle = "#fff6a0"; g.beginPath(); g.arc(r.x - cam.x, r.y - cam.y, r.r, 0, 7); g.fill(); g.globalAlpha = 0.7; g.strokeStyle = "#fff6a0"; g.setLineDash([2, 3]); g.stroke(); g.setLineDash([]); g.fillStyle = "#fffbd0"; for (let i = 0; i < 14; i++) { const a = i * 2.4, rr = Math.sqrt((i + 1) / 14) * r.r * 0.9, dy = (t / 7 + i * 29) % 26; g.fillRect(r.x - cam.x + Math.cos(a) * rr, r.y - cam.y + Math.sin(a) * rr * 0.8 - 14 + dy, 1, 3); } g.restore(); }
    for (const c of S.corpses || []) drawCorpse(c, c.x - cam.x, c.y - cam.y, t);
    for (const d of S.drops) {                                  // objetos en el suelo: brillo segun rareza, sombra, destellos y nombre al acercarte
      if (d.gold) { const px = Math.round(d.x - cam.x), gy = Math.round(d.y - cam.y), hv = hover && hover.id === d.id; ArcScenery.coins(g, d, px, gy, t, hv); if (hv || (TOUCH && Math.hypot(d.x - y.x, d.y - y.y) < 40)) label(d.gold + " de oro", px, gy - 10, "#ffe27a", 10); continue; }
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
    ents.push({ k: "me", e: y, y: y.dead && !y.ghost ? me.y - 100 : me.y });
    if (y.body) ents.push({ k: "body", y: y.body.y - 100 });
    if (S.dun) { for (const q of S.dun.props) ents.push({ k: "obj", q, y: q.y }); if (S.dun.exit) ents.push({ k: "exit", y: S.dun.exit.y - 4 }); }
    for (const q of S.graves || []) if (q.x > cam.x - 60 && q.x < cam.x + WVW + 60 && q.y > cam.y - 40 && q.y < cam.y + WVH + 50) ents.push({ k: "grave", x: q.x, y: q.y - 18 });
    for (let ty = Math.max(0, y0); ty < Math.min(map.h, y1 + 3); ty++) for (let tx = Math.max(0, x0 - 1); tx < Math.min(map.w, x1 + 1); tx++) { const v = map.t[ty * map.w + tx]; if (ArcScenery.tall(v)) ents.push({ k: "tall", v, tx, ty, y: (ty + 1) * TS - 3 }); }
    for (const [name, x, yy] of ArcScenery.baseProps(map)) ents.push({ k: "prop", name, x, y: yy });
    ents.sort((a, b) => a.y - b.y);
    for (const o of ents) {
      if (o.k === "grave") { const gy = o.y + 18; ArcFx.graveyard(g, o.x - cam.x, gy - cam.y, t); if (Math.hypot(o.x - y.x, gy - y.y) < 90) label("Cementerio", o.x - cam.x, gy - cam.y - 40, "#cfd8ff", 11); continue; }
      if (o.k === "body") { drawBody(y, t); continue; }
      if (o.k === "obj") { const q = o.q, qx = Math.round(q.x - cam.x), qy = Math.round(q.y - cam.y); if (q.k === "altar") ArcFx.altar(g, qx, qy, q.used, t); else ArcFx.chest(g, qx, qy, q.k, q.used, t); continue; }
      if (o.k === "exit") { const ex = S.dun.exit.x - cam.x, ey = S.dun.exit.y - cam.y; ArcFx.portal(g, ex, ey, t); label("Portal de regreso", ex, ey - 52, "#e8d8ff", 13); continue; }
      if (o.k === "tall") { ArcScenery.obstacle(g, o.v, o.tx, o.ty, cam, t, y.dead ? null : me); continue; }
      if (o.k === "prop") { if (o.name === "stall") ArcMercader.world(g, o.x - cam.x, o.y - cam.y, t); else ArcScenery.drawProp(g, o.name, o.x, o.y, cam, t); if (o.name === "stall") label("Mercader", o.x - cam.x, o.y - cam.y - 54, "#8ae0ff", 11); continue; }
      const e = o.e, id = o.k === "me" ? "me" : e.id, d = o.k === "me" ? me : smooth(id, e.x, e.y, dt), px = Math.round(d.x - cam.x), py = Math.round(d.y - cam.y), fr = e.moving && Math.floor(t / 150) % 2 ? 1 : 0;
      if (o.k === "me" && y.ghost) {                                          // tu espiritu: transparente y flotando
        const bob = Math.sin(t / 330) * 2.5 - 4;
        ArcScenery.light(g, "#bfe4ff", px, py - 18 + bob, 30, 0.5);     // halo suave; el cuerpo se ve a traves
        ArcFx.tinted(g, px, py + bob, c => ArcPixel.draw(c, e.school, e.look, e.vis, { x: px, y: py + bob, dir: e.d8 || e.dir, t, moving: false }), { color: "#bfe4ff", a: 0.42, alpha: 0.62 + 0.08 * Math.sin(t / 200) });
        if (Math.random() < 0.15) P({ k: "dot", x: d.x + (Math.random() - 0.5) * 14, y: d.y - 4, vx: 0, vy: -12 - Math.random() * 10, c: "#dff0ff", life: 700 });
        label(e.name + " (espíritu)", px, py - 46 + bob, "#dff0ff"); continue;
      }
      if (o.k !== "mob" && mode === "team") { g.save(); g.strokeStyle = CLAN[e.team].c; g.globalAlpha = 0.9; g.lineWidth = 1.2; g.beginPath(); g.ellipse(px, py, 8, 3.4, 0, 0, 7); g.stroke(); g.restore(); }
      g.fillStyle = "rgba(0,0,0,.3)"; g.beginPath(); g.ellipse(px, py, o.k === "mob" ? (e.type === "boss" ? 16 : Math.max(8, e.mk ? (ArcDemon.has(e.mk) ? ArcDemon.get(e.mk, {}).bw * 0.4 : 8) : ArcRender.mob(e.type, 0).width / 3 * (D.MOBS[e.type].scale || 1))) : 9, 3.2, 0, 0, 7); g.fill();
      if (o.k === "mob") {
        const stiff = e.fx.includes("frozen"), demon = !!e.mk && ArcDemon.has(e.mk), im = demon ? demonFrame(e, t, stiff) : e.mk ? ArcEsbirro.get(e.mk, stiff ? 0 : fr, stiff ? 0 : e.ak) : e.type === "mimico" ? ArcFx.mimic(stiff ? 0 : fr, stiff ? 0 : e.ak) : ArcRender.mob(e.type, stiff ? 0 : fr, stiff ? 0 : e.ak), W2 = demon ? im.bw : im.gw || im.width, H2 = demon ? im.hh : im.gh || im.height, boss = !!D.MOBS[e.type].boss, mineM = e.own === myId, minion = !!e.own; const me2 = stiff || demon ? { ox: 0, oy: 0, sx: 1, sy: 1 } : mobElastic(e, id, t);
        const st = statusOf(id, e.fx, e.x, e.y, H2, t);
        const big = e.el ? 1.25 : D.MOBS[e.type].scale || 1, hover = (e.mk === "s4" || e.mk === "d1") && !stiff ? 3 + Math.sin(t / 260) * 1.6 : 0;
        const age = demon ? (t - demons.get(e.id).born) / 900 : 1, born = Math.min(1, age * 1.35);
        if (age < 1) ArcDemon.summon(g, px, py, age, e.mk);
        drawWithStatus(e.fx, st, px, py, Math.min(W2, H2 * 1.1) * 0.8 * big, H2 * 0.9 * big, t, c => { c.save(); c.translate(px + me2.ox, py + me2.oy - hover); c.scale(me2.sx * big, me2.sy * big); c.imageSmoothingEnabled = false; c.translate(-px, -py); const iw = demon ? im.gw : W2, ih = demon ? im.gh : H2, ax = demon ? im.cx : W2 / 2, top = demon ? py - (im.gh - im.foot) : py - H2 + 1; if (born < 1) { c.beginPath(); c.rect(px - iw, py - ih - 20, iw * 2, ih + 24); c.clip(); c.translate(0, (1 - born) * (1 - born) * H2); } if (e.dir === "left") { c.translate(px, 0); c.scale(-1, 1); c.drawImage(im, -ax, top, iw, ih); } else c.drawImage(im, px - ax, top, iw, ih); c.restore(); }, e.el, e.rv ? { color: "#4ad87a", a: 0.42, outline: "#b8ffcc" } : null);
        if (e.key) { ArcScenery.light(g, "#ffd21a", px, py - H2 / 2, H2 * 0.7, 0.3); label("🔑", px, py - H2 * big - 22, "#ffe27a", 18); }
        if (e.el) sparkles(px, py, W2 * big, H2 * big, t);
        const lift = big > 1 ? Math.round(H2 * (big - 1)) : 0, bw = boss || e.el ? 30 : 20, md = D.MOBS[e.type], dl = md.lvl - y.lvl; bar(px - bw / 2, py - H2 - 4 - lift, bw, e.hp / e.maxhp, e.el ? "#ffc41a" : boss ? "#c040ff" : minion ? "#5ad05a" : "#d04040"); hpNum(e.hp, e.maxhp, px + bw / 2 + 3, py - H2 - 1 - lift);
        if (e.rage) ArcScenery.light(g, "#ff3020", px, py - H2 / 2, H2 * 0.75, 0.35);
        if (e.casting) { ArcScenery.light(g, "#ffe27a", px, py - H2 / 2, H2 * 0.8, 0.3 + 0.3 * Math.sin(t / 60)); label("❗", px, py - H2 - 26, "#ffe27a", 16); }
        label(minion ? (e.rv ? md.n + " alzado" : mineM ? "Tu " + (D.MINION_NAMES[e.mk] || "esbirro").toLowerCase() : D.MINION_NAMES[e.mk] || "Esbirro") : "Nv " + md.lvl + " " + md.n + (dl >= 4 ? " ☠" : ""), px, py - H2 - 8 - lift, boss ? "#f0c0ff" : minion ? "#b8f0b8" : diffColor(dl)); if (e.el) label("★ DORADO ★", px, py - H2 - 20 - lift, "#ffd21a", 13); fxIcons(e.fx, px, py - H2 - 15 - lift - (e.el ? 9 : 0));
      } else {
        const s = D.SCHOOLS[e.school], dim = o.k === "me" ? y.invl > 0 && !y.duel : !!e.inv && !e.duel;
        if (e.ko) { ArcPixel.draw(g, e.school, e.look, e.vis, { x: px, y: py - 2, dir: "down", t, dead: true }); label(e.name, px, py - 20, "#c8c0d8"); continue; }
        if (e.dance) { ArcDuel.dance(g, e, px, py, t); label("¡" + e.name + " gana!", px, py - ArcPixel.TOP - 14, "#ffe27a"); continue; }
        const pup = ArcPixel.has(e.school) && !e.form;
        if (e.dead || e.ko) { const did = o.k === "me" ? y.id : e.id; lastForm.set(did, 0); morph.delete(did); status.delete(did); }
        if (mode === "coop" && !e.dead) {
          if (o.k === "pl" && social.selected === e.id) ArcSocial.marker(g, px, py, t);
          if (o.k === "me" ? !!S.party : e.rel === 1) { g.save(); g.strokeStyle = "rgba(120,255,160,.75)"; g.lineWidth = 0.8; g.setLineDash([3, 3]); g.lineDashOffset = -t / 90; g.beginPath(); g.ellipse(px, py + 0.5, 10, 3.6, 0, 0, 7); g.stroke(); g.restore(); }
        }
        if (e.dead && pup) { ArcPixel.draw(g, e.school, e.look, e.vis, { x: px, y: py - 2, dir: e.d8 || e.dir, t, dead: true, }); g.fillStyle = "#fff6a0"; g.fillRect(px - 1, py - 18 + Math.round(Math.sin(t / 300) * 2), 2, 2); label(e.name + " (caído)", px, py - 20, "#d8b0ff"); continue; }
        if (e.dead) {                                                           // el mago caido queda tendido en el suelo
          g.save(); g.translate(px, py - 3); g.rotate(Math.PI / 2); g.globalAlpha = 0.85; { const im = ArcRender.wizard(e.school, e.vis, "down", 0, 0), iw = im.gw || im.width, ih = im.gh || im.height; g.drawImage(im, -iw / 2, -ih / 2, iw, ih); } g.restore();
          g.fillStyle = "#fff6a0"; g.fillRect(px - 1, py - 14 + Math.round(Math.sin(t / 300) * 2), 2, 2);
          label(e.name + " (caído)", px, py - 14, "#d8b0ff"); continue;
        }
        const cid = o.k === "me" ? y.id : e.id, cs = chargeOf(cid, t, o.k === "me" ? !!y.chg : !!e.ch); if (cs) drawCharge(cs, px, py, t, false);
        const stiff = e.fx.includes("frozen"), form = e.form || 0, had = lastForm.get(cid);
        if (had !== undefined && had !== form) morph.set(cid, { id: cid, t0: t, from: had, to: form });
        lastForm.set(cid, form);
        const st = statusOf(cid, e.fx, o.k === "me" ? y.x : e.x, o.k === "me" ? y.y : e.y, 34, t), at = stiff && st.frozen ? st.frozen : t, walking = e.moving && !cs && !stiff;
        const el = stiff ? { ox: 0, oy: 0, sx: 1, sy: 1, lean: 0 } : elastic(e, cid, t, cs);
        const paintForm = (c, fm) => {
          c.save();
          if (dim) c.globalAlpha = 0.55 + 0.25 * Math.sin(t / 80);
          if (fm) ArcForms.draw(c, fm, { id: cid, x: px, y: py, dir: e.dir, t: at, moving: walking, attack: !!e.cast && !stiff });
          else {
            c.translate(px + el.ox, py + el.oy); c.transform(1, 0, -el.lean, 1, 0, 0); c.scale(el.sx, el.sy); c.translate(-px, -py);
            if (ArcPixel.has(e.school)) ArcPixel.draw(c, e.school, e.look, e.vis, { x: px, y: py, dir: e.d8 || e.dir, t: at, moving: walking, cast: e.cast || !!cs });
            else { const bobY = e.moving || e.cast ? 0 : (Math.floor(at / 520 + (id.length + id.charCodeAt(id.length - 1))) % 2 ? 0 : -1), im = ArcRender.wizard(e.school, e.vis, e.dir, stiff ? 0 : fr, e.cast || !!cs, walking); c.drawImage(im, px - (im.ax || 13), py - (im.ay || 41) + (im.ax ? 0 : bobY), im.gw || im.width, im.gh || im.height); }
          }
          c.restore();
        };
        if (pup && walking) dustStep(cid, e, px, py, t);
        const mm = morph.get(cid), sz = form ? ArcForms.size(form) : { w: 18, h: 34 };
        if (mm) drawMorph(mm, px, py, t, paintForm);
        else { if (e.fx.includes("phoenix")) ArcFx.phoenix(g, px, py, t); drawWithStatus(e.fx, st, px, py, sz.w, sz.h, t, c => paintForm(c, form)); if (e.fx.includes("frostarmor")) ArcFx.frostArmor(g, px, py, t); if (!form && !ArcPixel.has(e.school)) ambient(e, px, py, dt); }
        if (cs) drawCharge(cs, px, py, t, true);
        if (e.sh) { g.save(); g.strokeStyle = s.glow; g.globalAlpha = 0.6 + 0.2 * Math.sin(t / 120); g.beginPath(); g.ellipse(px, py - 10, 9, 12, 0, 0, 7); g.stroke(); g.restore(); }
        const hp = o.k === "me" ? y.hp / y.maxhp : e.hp / e.maxhp, ally = o.k === "me" || mode === "coop" || (mode === "team" && e.team === y.team);
        const wimg = e.form || pup ? null : ArcRender.wizard(e.school, e.vis, e.dir, fr, e.cast, e.moving), top = e.form ? ArcForms.size(e.form).h + 6 : pup ? ArcPixel.TOP : (wimg.gh ? wimg.gh - 3 : 46); bar(px - 10, py - top, 20, hp, ally ? "#5ad05a" : "#d04040"); hpNum(o.k === "me" ? y.hp : e.hp, o.k === "me" ? y.maxhp : e.maxhp, px + 13, py - top + 3); label((o.k === "me" || mode !== "coop" ? "" : "Nv " + e.lvl + " ") + e.name + (e.wait ? " (libre)" : "") + ((o.k === "me" ? mode === "coop" && !!S.party : mode === "coop" && e.rel === 1) ? " ◆" : ""), px, py - top - 3, nameColor(e, o.k === "me")); fxIcons(e.fx, px, py - top - 9); if (cs && (o.k === "me" ? y.chg : e.ch)) headCharge(cs, px, py - top - 18, t);
      }
    }
    for (const w of S.walls || []) ArcFx.wall(g, w.x1 - cam.x, w.y1 - cam.y, w.x2 - cam.x, w.y2 - cam.y, w.left, t);
    for (const d of S.duels || []) ArcDuel.front(g, d, cam, t);
    for (const q of S.proj) { const c = D.SCHOOLS[q.s], px = q.x - cam.x, py = q.y - cam.y; if (q.b) { ArcFx.basic(g, q.s, px, py, q.a, q.d, t + q.id * 137); continue; } if (q.k) { ArcFx.skullBolt(g, px, py, q.a, t); continue; } g.save(); g.globalAlpha = 0.35; g.fillStyle = c.color; g.beginPath(); g.arc(px, py, q.r * 2, 0, 7); g.fill(); g.globalAlpha = 1; g.fillStyle = c.color; g.beginPath(); g.arc(px, py, q.r, 0, 7); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(px, py, q.r * 0.45, 0, 7); g.fill(); g.restore(); }
    const tn = now();
    parts = parts.filter(p => tn - p.t0 < p.life);
    for (const p of parts) {
      const k = (tn - p.t0) / p.life; if (k < 0) continue; const dts = (tn - p.t0) / 1000, px = p.x + p.vx * dts - cam.x, py = p.y + p.vy * dts + (p.gy ? 0.5 * p.gy * dts * dts : 0) - cam.y;
      g.save(); g.globalAlpha = 1 - k;
      if (p.k === "dot") { g.fillStyle = p.c; g.fillRect(px, py, 2, 2); }
      else if (p.k === "dust") { const z = 2 + Math.floor(k * 3); g.globalAlpha = 0.6 * (1 - k); g.fillStyle = p.c; g.fillRect(Math.round(px - z / 2), Math.round(py - z / 2), z, z); }
      else if (p.k === "ghost") drawGhost(p, k, px, py);
      else if (p.k === "golpe") ArcFx.impact(g, p.s, px, py, p.a, k);
      else if (p.k === "erupt") { g.globalAlpha = 1; ArcFx.eruption(g, px, py, p.r, p.s, k, tn); }
      else if (p.k === "shard") { g.fillStyle = p.c; g.fillRect(px, py, 3, 2); g.fillRect(px + 1, py + 2, 1, 2); }
      else if (p.k === "leaf") { g.fillStyle = p.c; g.fillRect(px + Math.sin(dts * 6 + p.ph) * 2.5, py, 2, 1); g.fillRect(px + Math.sin(dts * 6 + p.ph) * 2.5 + 1, py + 1, 1, 1); }
      else if (p.k === "flower") { g.globalAlpha = k < 0.75 ? 1 : (1 - k) / 0.25; g.fillStyle = "#3a8a30"; g.fillRect(px, py - 3, 1, 3); g.fillStyle = p.c; g.fillRect(px - 1, py - 5, 3, 1); g.fillRect(px, py - 6, 1, 3); g.fillStyle = "#fff"; g.fillRect(px, py - 5, 1, 1); }
      else if (p.k === "bolt") { g.globalAlpha = Math.min(1, (1 - k) * 1.8); ArcFx.bolt(g, px, py, p.x1 - cam.x, p.y1 - cam.y, tn, p.w, p.seed); }
      else if (p.k === "slash") { g.strokeStyle = "#fff"; g.lineWidth = 1.6; g.beginPath(); g.arc(px, py, 9, p.a - 0.9 + k * 0.6, p.a + 0.5 + k * 0.6); g.stroke(); }
      else if (p.k === "beam") { const w = 12 * (1 - k * 0.6), gr = g.createLinearGradient(0, py - 110, 0, py); gr.addColorStop(0, "rgba(255,226,122,0)"); gr.addColorStop(1, "rgba(255,226,122,.85)"); g.fillStyle = gr; g.fillRect(px - w / 2, py - 110, w, 110); g.fillStyle = "rgba(255,250,200,.9)"; g.fillRect(px - w / 6, py - 110, w / 3, 110); }
      else if (p.k === "ring") { g.strokeStyle = p.c; g.lineWidth = 2 * (1 - k) + 0.5; g.beginPath(); g.arc(px, py, p.r * (0.3 + 0.7 * k), 0, 7); g.stroke(); }
      else L.push({ t: p.text, x: px * sc * Z, y: py * sc * Z, c: p.c, s: p.text.length > 5 ? 16 : 14, a: 1 - k });
      g.restore();
    }
    if (TOUCH && S && !S.you.dead) drawAim(t);
    ArcScenery.weather(g, map.kind === "over" && y.inBase ? "base" : map.kind, cam, t, WVW, WVH);
    g.setTransform(RES, 0, 0, RES, 0, 0);                    // la viñeta va sobre la pantalla, no sobre el mundo
    const vg = g.createRadialGradient(VW / 2, VH / 2, dun ? 90 : 140, VW / 2, VH / 2, 312); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, dun ? "rgba(10,0,24,.6)" : "rgba(0,0,20,.35)"); g.fillStyle = vg; g.fillRect(0, 0, VW, VH);
    lc.clearRect(0, 0, lbl.width, lbl.height); lc.textAlign = "center"; lc.lineJoin = "round";
    for (const l of L) { lc.textAlign = l.al || "center"; lc.globalAlpha = l.a; lc.font = "bold " + l.s * txt() + "px Georgia"; lc.lineWidth = 3 * txt(); lc.strokeStyle = "rgba(0,0,0,.9)"; lc.strokeText(l.t, l.x, l.y); lc.fillStyle = l.c; lc.fillText(l.t, l.x, l.y); }
    lc.globalAlpha = 1; lc.textAlign = "center"; drawTalk(me, cam); eliteArrow(t);
  }
  function eliteArrow(t) { if (S.you.ghost) { if (S.you.body) arrowTo(S.you.body, "#cfeaff", "✝", t); } else if (S.elite) arrowTo(S.elite, "#ffd21a", "★", t); }
  function arrowTo(m, color, mark, t) {                     // si esta fuera de la pantalla, una flecha marca para donde
    const x = (m.x - cam.x) * Z, y = (m.y - cam.y - 12) * Z; if (x > 0 && x < VW && y > 0 && y < VH) return;
    const a = Math.atan2(y - VH / 2, x - VW / 2), k = Math.min((VW / 2 - 30) / Math.abs(Math.cos(a) || 1e-6), (VH / 2 - (TOUCH ? 62 : 44)) / Math.abs(Math.sin(a) || 1e-6)), bob = Math.sin(t / 160) * 3;
    lc.save(); lc.translate((VW / 2 + Math.cos(a) * (k + bob)) * sc, (VH / 2 + Math.sin(a) * (k + bob)) * sc); lc.rotate(a);
    lc.fillStyle = color; lc.strokeStyle = "#14102a"; lc.lineWidth = 3; lc.beginPath(); lc.moveTo(18, 0); lc.lineTo(-8, -13); lc.lineTo(-2, 0); lc.lineTo(-8, 13); lc.closePath(); lc.stroke(); lc.fill();
    lc.rotate(-a); lc.font = "bold 18px Georgia"; lc.textAlign = "center"; lc.textBaseline = "middle"; lc.strokeText(mark, -Math.cos(a) * 24, -Math.sin(a) * 24); lc.fillText(mark, -Math.cos(a) * 24, -Math.sin(a) * 24); lc.restore();
  }
  function drawBody(y, t) {                                  // tu cuerpo, con una luz para encontrarlo
    const px = Math.round(y.body.x - cam.x), py = Math.round(y.body.y - cam.y);
    const gr = g.createLinearGradient(0, py - 80, 0, py); gr.addColorStop(0, "rgba(190,230,255,0)"); gr.addColorStop(1, "rgba(220,245,255,.75)"); g.fillStyle = gr; g.fillRect(px - 6, py - 80, 12, 80);
    g.strokeStyle = "#e8f8ff"; g.lineWidth = 1; g.beginPath(); g.ellipse(px, py, 14 + Math.sin(t / 200) * 3, 6 + Math.sin(t / 200) * 1.5, 0, 0, 7); g.stroke();
    ArcPixel.draw(g, y.school, y.look, y.vis, { x: px, y: py - 2, dir: "down", t, dead: true });
    label("Tu cuerpo", px, py - 24 + Math.sin(t / 260) * 2, "#e8f8ff", 13);
  }
  let seenMap = null, fog = null;                           // niebla en la mazmorra: hay que explorar para ver el mapa
  function fogOfWar(mc, y) {
    if (S.z !== 1 || !map) return;
    if (seenMap !== mapKey) { seenMap = mapKey; fog = document.createElement("canvas"); fog.width = map.w; fog.height = map.h; const f = fog.getContext("2d"); f.fillStyle = "#07040c"; f.fillRect(0, 0, map.w, map.h); }
    const f = fog.getContext("2d"); f.save(); f.globalCompositeOperation = "destination-out"; f.beginPath(); f.arc(y.x / TS, y.y / TS, 11, 0, 7); f.fill(); f.restore();
    mc.drawImage(fog, 0, 0);
    if (S.dun) for (const q of S.dun.props) if (!q.used && !f.getImageData(Math.floor(q.x / TS), Math.floor(q.y / TS), 1, 1).data[3]) { mc.fillStyle = q.k === "altar" ? "#6ad8ff" : "#ffd21a"; mc.fillRect(q.x / TS - 1, q.y / TS - 1, 3, 3); }
    if (S.dun && S.dun.exit) { mc.fillStyle = "#e8d8ff"; mc.fillRect(S.dun.exit.x / TS - 2, S.dun.exit.y / TS - 2, 5, 5); }
  }
  function buildMini() {
    mini = document.createElement("canvas"); mini.width = map.w; mini.height = map.h; const m = mini.getContext("2d"), col = ["#5a9a40", "#2f6a30", "#3a70c0", "#b89a5a", "#c8c0b0", "#7a5a3a", "#5a9a40", "#8a8478", "#4a4458", "#1a1424", "#b36bff", "#6a3aa8", "#5c525a", "#3a3036", "#d84a10", "#6a6470", "#dce8f4", "#3a6a5a", "#78b0dc", "#4a5a34", "#22361e", "#2e4a40", "#dcbc70", "#4a8a4a", "#3aa0b0", "#4a4660", "#9a6ad8", "#26507a", "#3a483e", "#a8acb4", "#26343a", "#4a2e2a", "#1c1216", "#e0560c", "#33204a", "#8a4ae0", "#0e0620"];
    for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) { m.fillStyle = col[map.t[y * map.w + x]]; m.fillRect(x, y, 1, 1); }
    const mc = $("mini"); mc.width = map.w; mc.height = map.h; mc.style.height = Math.round(192 * map.h / map.w) + "px";
  }

  // ---------- interfaz (HTML) ----------
  const tip = it => D.itemName(it) + "\n" + RAR[it.rar].n + " · nivel " + it.lvl + "\n" + Object.entries(D.itemStats(it)).map(([k, v]) => "+" + v + D.STAT_U[k] + " " + D.STAT_N[k]).join("\n");
  const mySch = () => S ? S.you.school : (curProf ? curProf.school : "fuego");
  const icons = new Map(), iconUrl = it => { const col = D.itemColor(it, mySch()), k = it.slot + col + it.rar + mySch() + (it.ci | 0); if (!icons.has(k)) icons.set(k, ArcRender.itemIcon(it.slot, col, RAR[it.rar].c, mySch(), it.ci).toDataURL()); return icons.get(k); };
  const itemHtml = (it, extra) => `<div class="it${it.plus >= 5 ? " lit" : ""}" ${extra || ""} title="${tip(it)}" style="--a:${(ArcPixel.AURA || {})[mySch()] ? ArcPixel.AURA[mySch()][0] : "#ffe27a"}"><img src="${iconUrl(it)}" alt=""><b style="color:${RAR[it.rar].c}">${D.itemName(it)}</b><small><span style="color:${RAR[it.rar].c}">${RAR[it.rar].n}</span> · ${Object.entries(D.itemStats(it)).map(([k, v]) => "+" + v + D.STAT_U[k] + " " + D.STAT_N[k]).join(" · ")}</small></div>`;
  const fmt = s => Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  function hud(t) {
    if (!S || t < hudAt) return; hudAt = t + 90; const y = S.you, sch = D.SCHOOLS[y.school];
    $("hName").textContent = y.name; $("hInfo").textContent = (y.sub ? D.SUBS[y.school][y.sub].n : sch.title) + " · Nivel " + y.lvl; $("hInfo").style.color = sch.color;
    $("hpF").style.width = 100 * y.hp / y.maxhp + "%"; $("mpF").style.width = 100 * y.mp / y.maxmp + "%"; $("xpF").style.width = (y.lvl >= D.MAXLVL || mode !== "coop" ? 100 : 100 * y.xp / y.need) + "%";
    $("hpT").textContent = y.hp + "/" + y.maxhp; $("mpT").textContent = y.mp + "/" + y.maxmp;
    $("hGold").textContent = mode === "coop" ? "Oro " + y.gold + (y.bless ? " · Bless " + y.bless : "") + " · Derrotas " + y.kills + (y.minion ? " · " + D.MINION_NAMES[y.minion] : "") + (y.form ? " · Forma " + y.formLeft + " s" : "") : "Derrotas " + (S.match.rows.find(r => r.you) || { k: 0 }).k;
    $("safe").hidden = !(y.inBase && mode === "coop"); renderTarget(y); talkTick(t, y);
    const hint = $("hint"); ghostHud(y); const prop = S.dun && !y.dead && S.dun.near; if (y.atBody) { hint.hidden = false; hint.textContent = "E: revivir en tu cuerpo"; } else if (prop) { hint.hidden = false; hint.textContent = prop === "altar" ? "E: usar el altar" : "E: abrir el cofre"; } else if (y.nearVendor && !y.dead && !y.duel) { hint.hidden = false; hint.textContent = "E: hablar con el mercader"; } else if (y.nearPortal && !y.dead) { hint.hidden = false; hint.textContent = S.z === 1 ? "E: volver por el portal" : S.z >= 2 ? "E: volver al mundo principal" : y.nearPortal >= 2 ? "E: viajar a " + zoneName(y.nearPortal) : "E: elegir mazmorra (grupo de 2 o más)"; } else hint.hidden = true;
    const hj = JSON.stringify([y.sp, !!y.form, y.lvl, y.sub]); if (hj !== hotJson) { hotJson = hj; renderHot(); renderPow(); }
    if (powTab === "mob" && !$("pow").hidden && t > powAt) { powAt = t + 400; renderPow(); }
    $("hotbar").querySelectorAll(".slot").forEach((el, i) => { const sp = y.sp[i]; showCooldown(el, y.cd[i], sp); el.classList.toggle("nomana", y.mp < sp.mana && !(i === 0 && y.form)); });
    const dk = y.dead && !y.ghost ? (!y.choose ? "a" : y.stay ? "s" : "c") : ""; $("deadBox").hidden = !y.dead || !!y.ghost || !!(S.match && S.match.over);
    if (dk !== deadKey) {
      deadKey = dk; const db = $("deadBox"); db.className = dk === "s" ? "stay" : "";
      if (dk === "c") db.innerHTML = `<h2>Has caído</h2><div class="dsub">Tu cuerpo queda en el suelo. ¿Qué querés hacer?</div><div class="dchoice"><button class="go" data-dead="release">👻 Liberar el espíritu (ir a buscar tu cuerpo)</button><button class="ghost" data-dead="home">Revivir en la base</button><button class="ghost" data-dead="stay">Esperar a un mago de luz</button></div>`;
      else if (dk === "s") db.innerHTML = `<div class="dsub">Esperás tendido en el suelo a que un <b>mago de luz</b> te reviva…</div><div class="dchoice"><button class="go" data-dead="release">👻 Liberar el espíritu</button><button class="ghost" data-dead="home">Revivir en la base</button></div>`;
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
      const dn = D.DUNGEONS[d.d].n, mod = d.mod ? `<br><small style="color:#ffd45a">✦ ${D.DUN_MODS[d.mod].n}</small>` : ""; sb.innerHTML = d.done ? `<b>¡${dn} completada!</b><br><small>Abrí el cofre del jefe y volvé por el portal</small>` : `<b>${dn}</b> · Enemigos: ${d.alive}` + mod + (d.boss ? `<br><small>${d.boss.n} ${d.boss.hp}/${d.boss.max}</small><div class="bar boss"><i style="width:${100 * d.boss.hp / d.boss.max}%"></i></div>` : "");
    } else sb.hidden = true;
    if ($("inv").hidden && !$("itip").hidden) hideItip();
    if (mode === "coop") { renderParty(); const j = JSON.stringify([y.inv, y.equip, y.gear, y.pow, y.def, y.maxhp, y.maxmp, y.bless, y.gold >= D.BLESS_PRICE, Math.floor(y.gold / 50)]); if (!$("inv").hidden && j !== invJson) { invJson = j; renderInv(); } }
    duelUi.update(S, mode); social.update(S, mode); hushTalk(); updateCursor(); if (!$("vendor").hidden) { if (!y.nearVendor || y.dead || y.duel) vendorShop(false); else renderVendor(); }
    const mc = $("mini").getContext("2d"); mc.drawImage(mini, 0, 0); fogOfWar(mc, y); mc.fillStyle = "#c0392b"; for (const m of S.mobs) mc.fillRect(m.x / TS, m.y / TS, 1, 1);
    for (const p of S.players) { mc.fillStyle = mode === "team" ? CLAN[p.team].c : mode === "coop" ? (p.rel === 1 ? "#9affb0" : "#ff9a3a") : "#ff9a3a"; mc.fillRect(p.x / TS - 1, p.y / TS - 1, 2, 2); }
    mc.fillStyle = "#b8b4c8"; for (const q of S.graves || []) { mc.fillRect(q.x / TS - 1, q.y / TS - 2, 1, 4); mc.fillRect(q.x / TS - 2, q.y / TS - 1, 3, 1); }
    if (y.body) { mc.fillStyle = Math.floor(t / 250) % 2 ? "#ffffff" : "#7fd8ff"; mc.fillRect(y.body.x / TS - 2, y.body.y / TS - 2, 5, 5); }
    if (S.elite) { mc.fillStyle = Math.floor(t / 250) % 2 ? "#ffd21a" : "#fff6c0"; mc.fillRect(S.elite.x / TS - 2, S.elite.y / TS - 2, 5, 5); }
    mc.fillStyle = "#fff"; mc.fillRect(y.x / TS - 1, y.y / TS - 1, 3, 3); mc.strokeStyle = "rgba(255,255,255,.5)"; mc.strokeRect(cam.x / TS, cam.y / TS, WVW / TS, WVH / TS);
  }

  function ghostHud(y) {                                    // mientras sos espiritu: mundo gris y las dos salidas
    const on = !!y.ghost, box = $("ghostBox");
    if (box.hidden === on) { box.hidden = !on; $("ui").classList.toggle("spirit", on); cvs.style.filter = on ? "grayscale(.85) brightness(.92) contrast(1.08)" : ""; }
    if (!on || !y.body) return;
    const d = Math.round(Math.hypot(y.body.x - y.x, y.body.y - y.y) / TS);
    box.querySelector("span").textContent = TOUCH ? (y.atBody ? "👻 Estás junto a tu cuerpo" : "👻 Cuerpo a " + d + " pasos") : y.atBody ? "Estás junto a tu cuerpo." : "Tu cuerpo está a " + d + " pasos: seguí la flecha.";
    if (TOUCH) box.querySelector('[data-dead="reclaim"]').textContent = "Revivir";
    box.querySelector('[data-dead="reclaim"]').disabled = !y.atBody;
  }
  $("ghostBox").addEventListener("click", e => { const b = e.target.closest("[data-dead]"); if (b && net) net.send({ t: b.dataset.dead }); });

  // recarga: el poder se apaga, una sombra se va abriendo como un reloj, cuenta los segundos y destella al quedar listo
  function showCooldown(el, left, sp) {
    const box = el.querySelector(".cd"), prev = +el.dataset.left || 0;
    if (left > prev + 0.05 || (left > 0 && !+el.dataset.max)) el.dataset.max = left;
    el.dataset.left = left;
    const max = +el.dataset.max || sp.cd, on = left > 0.05;
    el.classList.toggle("cooling", on);
    box.style.setProperty("--done", (on ? 360 * (1 - Math.min(1, left / max)) : 360) + "deg");
    const txt = on && max >= 1 ? (left >= 1 ? String(Math.ceil(left)) : left.toFixed(1)) : ""; if (box.textContent !== txt) box.textContent = txt;
    if (!on && prev > 0.05 && max >= 2) { el.classList.remove("ready"); void el.offsetWidth; el.classList.add("ready"); ArcAudio.sfx("ready"); }
  }

  // ---------- panel del enemigo: nivel, vida y cuantos golpes faltan ----------
  let tgtId = null, tgtUntil = 0;
  function pickTarget(y) {
    const wx = cam.x + mouse.x / Z, wy = cam.y + mouse.y / Z; let best = null, bd = 1e9;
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
    let h = minion ? `<b style="color:#b8f0b8">${m.rv ? md.n + " alzado" : D.MINION_NAMES[m.mk] || "Esbirro"}${m.own === myId ? " (tuyo)" : ""}</b>` : `<b style="color:${diffColor(d)}">Nv ${md.lvl} · ${md.n}</b> <small style="color:${diffColor(d)}">(${diffWord(d)})</small>`;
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
  const KINDN = { proj: "Proyectil: sale hacia donde apunta el mouse.", aoe_t: "Zona: cae en el punto que señalás con el mouse.", aoe_s: "Explosión alrededor tuyo.", self: "Se activa sobre vos (y aliados muy cercanos).", heal: "Cura a aliados cercanos (o a vos).", revive: "Revive a aliados caídos cercanos.", raise: "Levanta cadáveres cercanos como esbirros.", revenant: "Devuelve a la vida a un monstruo caído, de tu lado.", summon: "Llama a un aliado que pelea por vos, sin necesitar cadáveres.", chain: "Un rayo que salta de enemigo en enemigo: apuntá al primero.", gate: "Abre un portal al abismo donde señales.", ward: "Protege a tus aliados más heridos.", dash: "Saltás hacia donde apunta el mouse.", flurry: "Golpeás en ráfaga hacia donde apunta el mouse.", wall: "Levanta un muro donde señales, de través.", rebirth: "Te protege: si caés, renacés.", storm: "Una tormenta donde señales.", cleave: "Tajo cercano hacia donde apunta el mouse.", grove: "Un claro sagrado donde señales.", form: "Te transformás en un animal." };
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
    if (sp.kind === "revenant") o.push(`Alza al monstruo caído que señales: pelea para vos <b>${sp.dur} s</b>`);
    if (sp.kind === "wall") o.push(`Quema <b>${sp.dps}</b> por segundo durante ${sp.dur} s`);
    if (sp.kind === "rebirth") o.push(`Dura ${sp.dur} s · renacés con <b>${Math.round(sp.hp * 100)}%</b> de vida`);
    if (sp.kind === "storm") o.push(`Dura ${sp.dur} s · cada tanto congela ${sp.freeze} s`);
    if (sp.kind === "grove") o.push(`Cura <b>${sp.hps}</b> por segundo durante ${sp.dur} s y enreda enemigos`);
    if (sp.thorns) o.push(`Quien te pega de cerca se enfría y recibe ${sp.thorns.dmg} de daño`);
    if (sp.kind === "summon") o.push(`Invoca: <b>${D.MINION_NAMES[(sp.prefix || "d") + sp.tier]}</b> (uno solo; volver a usarlo lo renueva)`);
    if (sp.kind === "gate") o.push(`El Señor demonio pelea <b>${sp.dur} s</b>`);
    if (sp.kind === "ward") o.push(`Escudo de <b>${sp.amt}</b> a ${sp.targets} aliado${sp.targets > 1 ? "s" : ""} durante ${sp.dur} s`);
    if (sp.kind === "flurry") o.push(`${sp.hits} golpes · te curás el ${Math.round(sp.steal * 100)}% del daño`);
    if (sp.kind === "raise") o.push(`Tenés un solo esbirro: <b>${D.MINIONS[sp.tier]}</b>. Volver a usar el poder sobre un cadáver lo renueva.`);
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
      const sp = D.spellFor(y.school, i, y.lvl, y.sub); if (!sp) return; const nx = sp.nl ? D.spellFor(y.school, i, sp.nl, y.sub) : null;
      h = `<img class="ic" src="${ArcIcons.url(y.school, i, y.sub)}"><b>${sp.n}</b> <span class="stars">${st(sp.rank)}</span><div class="dim">${TOUCH ? (i === 0 ? "Poder principal (el botón grande)" : "Poder " + (i + 1)) : "Tecla " + (i + 1) + (i < 2 ? " · " + (i === 0 ? "clic izquierdo" : "clic derecho") : "")}</div>` + spellLines(sp, y).map(x => `<div>${x}</div>`).join("") + `<div class="foot">Maná ${sp.mana} · Recarga ${sp.cd} s</div>` + (nx ? `<div class="next">Nivel ${sp.nl}: ${nx.desc}</div>` : `<div class="next">Mejora máxima alcanzada</div>`);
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
    powHtml = ""; $("powBody").innerHTML = `<div class="dim" style="margin-bottom:8px">${esc(sch.title)} · Nivel ${y.lvl}</div>` + how + [0, 1, 2, 3].map(i => `<div class="powc" style="--c:${sch.color}">${spellHtml(i) || ""}</div>`).join("") + comboHtml(y.school);
  }

  function comboHtml(school) {                             // en la Guia: con quien combina tu escuela y como
    const list = Object.values(D.COMBOS), mine = list.filter(c => c.mark === school || c.hit === school), rest = list.filter(c => !mine.includes(c));
    const row = c => `<div class="howto" style="border-left:3px solid ${c.color}"><b style="color:${c.color}">⚡ ${c.n}</b> · ${D.SCHOOLS[c.mark].name} + ${D.SCHOOLS[c.hit].name}<div>${c.how}</div>${mine.includes(c) ? `<div class="dim">${c.mark === school ? "Vos preparás: tu compañero de grupo remata." : "Vos rematás lo que prepare tu compañero de grupo."}</div>` : ""}</div>`;
    return `<h4 style="margin:12px 0 6px">Combos de grupo (G para armarlo)</h4>` + mine.concat(rest).map(row).join("");
  }

  // ---------- el mago te habla: consejos de estrategia ----------
  const TIPS = ArcMind.TIPS, TIPS_GEN = ArcMind.GEN, TIPS_ARENA = ArcMind.ARENA;
  let talk = null, nextTalk = 0, ctxAt = {}, tipSeen = [];
  function sayTip(text, spoken) { const y = S.you, s = D.SCHOOLS[y.school]; talk = { text, until: now() + 8500 }; say("💬 " + y.name + ": " + text, s.glow); logTalk("mage", text); ArcVoice.talk(y.school, spoken || text); }
  function pickTip(y) {
    const all = mode === "coop" ? TIPS[y.school].concat(TIPS_GEN) : TIPS[y.school].concat(TIPS_ARENA);
    let pool = all.filter(x => !tipSeen.includes(x)); if (!pool.length) { tipSeen = []; pool = all; }
    const tx = pool[Math.floor(Math.random() * pool.length)]; tipSeen.push(tx); return tx;
  }
  function ctxTip(k, text, gap, spoken) { const t = now(); if (talk && t < talk.until) return false; if (ctxAt[k] && t - ctxAt[k] < gap) return false; ctxAt[k] = t; sayTip(text, spoken); nextTalk = t + 30000 + Math.random() * 20000; return true; }
  function talkTick(t, y) {
    if (!net || y.dead || !$("pauseBox").hidden || !$("menu").hidden || (S.match && S.match.over)) return;
    if (y.hp < y.maxhp * 0.3 && !y.inBase && ctxTip("hp", ArcVoice.LINES[mode === "coop" ? "hp" : "hpArena"], 40000)) return;
    if (y.mp < y.maxmp * 0.15 && ctxTip("mp", ArcVoice.LINES.mp, 45000)) return;
    const m = mode === "coop" ? S.mobs.find(q => !q.own && D.MOBS[q.type].lvl - y.lvl >= 4 && Math.hypot(q.x - y.x, q.y - y.y) < 120) : null;
    if (m && ctxTip("strong", "Ese " + D.MOBS[m.type].n + " es de mucho más nivel que yo… mejor no acercarse todavía.", 60000, ArcVoice.LINES.strong)) return;
    if (S.z === 1 && ctxTip("dun", ArcVoice.LINES.dun, 1e9)) return;
    if (t >= nextTalk) { sayTip(pickTip(y)); nextTalk = t + 38000 + Math.random() * 30000; }
  }
  function drawTalk(me, cam2) {
    if (!talk || now() > talk.until || !S || !view.talk || S.you.chg || S.you.dead) return;       // mientras carga, que se vea la barra
    const fs = 13, maxW = 230; lc.save(); lc.font = "bold " + fs + "px Georgia"; lc.textAlign = "left";
    const words = talk.text.split(" "), lines = []; let cur = "";
    for (const w of words) { const test = cur ? cur + " " + w : w; if (lc.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; } else cur = test; } lines.push(cur);
    const w = Math.max(...lines.map(l => lc.measureText(l).width)) + 18, h = lines.length * (fs + 3) + 12, a = Math.min(1, (talk.until - now()) / 400);
    let x = (me.x - cam2.x) * sc * Z - w / 2, yy = (me.y - cam2.y - (ArcPixel.TOP || 47) - 13) * sc * Z - h - 9;     // justo sobre el nombre y la barra de vida
    x = clamp(x, 6, lbl.width - w - 6); yy = Math.max(6, yy);
    lc.globalAlpha = a; lc.fillStyle = "rgba(250,244,224,.96)"; lc.strokeStyle = "#3a2a5a"; lc.lineWidth = 2; lc.beginPath(); lc.roundRect(x, yy, w, h, 8); lc.fill(); lc.stroke();
    const tx = clamp((me.x - cam2.x) * sc * Z, x + 12, x + w - 12); lc.beginPath(); lc.moveTo(tx - 6, yy + h); lc.lineTo(tx, yy + h + 9); lc.lineTo(tx + 6, yy + h); lc.fill();
    lc.fillStyle = "#2a1a3a"; lines.forEach((l, i) => lc.fillText(l, x + 9, yy + 6 + fs + i * (fs + 3) - 2)); lc.restore();
  }
  // ---------- dialogo con tu mago: es un personaje con voz propia; vos lo guias ----------
  const talkLog = [];
  function logTalk(w, text) { talkLog.push({ w, text }); if (talkLog.length > 40) talkLog.shift(); renderTalk(); }
  function renderTalk() {
    if ($("talkBox").hidden || !S) return; const nm = esc(S.you.name), box = $("talkLog");
    box.innerHTML = talkLog.slice(-9).map(m => `<div class="m ${m.w}"><b>${m.w === "me" ? "Vos" : nm}:</b> ${esc(m.text)}</div>`).join(""); box.scrollTop = box.scrollHeight;
  }
  function mageSay(text, spoken) { logTalk("mage", text); if (!(S && S.you.duel)) { talk = { text, until: now() + 9500 }; if (S) ArcVoice.talk(S.you.school, spoken || text); } }
  const hushTalk = () => { if (S && S.you.duel) talk = null; };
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
    if (!S) return; const b = $("talkBox"), on = force === undefined ? b.hidden : force; if (on) { $("world").hidden = true; $("inv").hidden = true; $("party").hidden = true; $("pow").hidden = true; } b.hidden = !on;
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
      el.querySelector("img").src = ArcIcons.url(y.school, claw ? 4 : back ? 5 : i, y.sub); el.classList.toggle("locked", !!lock); el.title = "";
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
    const lead = !pt || pt.leader === y.id;
    $("partyBody").innerHTML = (pt ? `<div class="pcount ${pt.members.length >= 2 ? "okp" : ""}">Magos: <b>${pt.members.length}/4</b></div>` + pt.members.map(m => `<div class="pm"><i style="background:${D.SCHOOLS[m.school].color}"></i><b>${esc(m.name)}${m.id === pt.leader ? " ★" : ""}</b><small>${D.SCHOOLS[m.school].name} · ${m.hp}/${m.maxhp}</small></div>`).join("") + `<button data-leave="1" class="ghost">Salir del grupo</button>` : `<div class="dim">Todavía no tenés grupo. Acercate a otros magos e invitalos.</div>`)
      + `<h3>Magos cercanos</h3>` + (nb.length ? nb.map(m => `<div class="pm"><i style="background:${D.SCHOOLS[m.school].color}"></i><b>${esc(m.name)}</b><small>${D.SCHOOLS[m.school].name}</small>${m.party ? "<small>ya tiene grupo</small>" : lead ? `<button data-inv="${m.id}">Invitar</button>` : ""}<button data-duel="${m.id}">⚔ Duelo</button></div>`).join("") : `<div class="dim">No hay magos cerca.</div>`)
      + `<p class="dim" style="margin-top:8px">La mazmorra necesita un grupo de al menos <b>2 magos</b>. El líder entra desde el portal, desde el panel PARTY o con clic derecho sobre un mago.</p>`;
  }
  // ---------- mochila en grilla + casilleros de equipo (arrastrar, soltar, arrojar, comparar) ----------
  const DOLL = [["head", "Cabeza", "🎩"], ["body", "Cuerpo", "👘"], ["weapon", "Manos", "🪄"], ["ring", "Anillo", "💍"]];
  let drag = null, invSel = null, invAsk = null;
  const cellHtml = (it, attrs) => `<div class="cell r${it.rar}${it.plus >= 5 ? " lit" : ""}" ${attrs} style="--rc:${RAR[it.rar].c};--a:${(ArcPixel.AURA || {})[mySch()] ? ArcPixel.AURA[mySch()][0] : "#ffe27a"}"><img src="${iconUrl(it)}" alt="" draggable="false">${it.plus ? `<i class="pl">+${it.plus}</i>` : ""}</div>`;
  function renderInv() {
    if (drag) { invJson = ""; return; }                       // no rehacer la grilla en pleno arrastre
    const y = S.you, N = D.MAXINV; hideItip();
    const dslot = ([sl, lab, ic]) => { const it = y.equip[sl];
      return `<div class="dwrap ds-${sl}">${it ? cellHtml(it, `data-src="eq" data-slot="${sl}"`) : `<div class="cell void" data-slot="${sl}"><span>${ic}</span></div>`}<small>${lab}</small>`
        + (it ? (it.plus >= D.MAX_PLUS ? '<em class="maxed">MÁX</em>' : `<button class="up" data-up="${sl}"${y.bless ? "" : " disabled"} title="Usar 1 Bless">💎 +${(it.plus | 0) + 1}</button>`) : "") + `</div>`; };
    $("doll").innerHTML = DOLL.map(dslot).join("") + `<canvas id="invMage" width="110" height="136"></canvas>`;
    $("shop").innerHTML = `<span>🪙 <b>${y.gold}</b> oro</span><span>💎 <b>${y.bless}</b> Bless</span><small>En el <b>mercader</b> de la base se compran Bless y se venden objetos.</small>`;
    let g = ""; for (let i = 0; i < N; i++) { const it = y.inv[i]; g += it ? cellHtml(it, `data-src="bag" data-id="${it.id}" data-i="${i}"${it.id === invSel ? ' data-sel="1"' : ""}`) : `<div class="cell void" data-i="${i}"></div>`; }
    $("bag").innerHTML = g; $("bagN").textContent = y.inv.length + "/" + N; $("bagN").classList.toggle("full", y.inv.length >= N);
    const cv = $("invMage"), x = cv.getContext("2d"); x.clearRect(0, 0, cv.width, cv.height);
    ArcPixel.draw(x, y.school, y.look, y.vis, { x: cv.width / 2, y: cv.height - 12, dir: "down", t: 0, scale: 3 });
    $("stats").textContent = `Poder +${Math.round((y.pow - 1) * 100)}%  ·  Defensa ${Math.round(y.def * 100)}%  ·  Vida ${y.maxhp}  ·  Maná ${y.maxmp}`;
    if (invSel && TOUCH) { const el = $("bag").querySelector(`[data-id="${invSel}"]`); if (el) showItip(el, true); else invSel = null; }
    askBar();
  }
  const findIt = el => { if (!el || !S) return null; const y = S.you; return el.dataset.src === "eq" ? y.equip[el.dataset.slot] : el.dataset.src === "bag" ? y.inv.find(i => i.id === el.dataset.id) : null; };
  // tarjeta: nombre, calidad y numeros; si se compara, cada numero lleva la diferencia con lo que tenes puesto
  function card(it, vs, head) {
    const a = D.itemStats(it), b = vs ? D.itemStats(vs) : null, keys = [...new Set([...Object.keys(a), ...(b ? Object.keys(b) : [])])];
    const row = k => { const v = a[k] || 0, w = b ? b[k] || 0 : null, d = w === null ? 0 : v - w, u = D.STAT_U[k];
      return `<div class="st${v ? "" : " lose"}"><span>${v ? "+" + v + u : "—"} ${D.STAT_N[k]}</span>${w !== null && d ? `<b class="${d > 0 ? "up" : "dn"}">${d > 0 ? "▲ +" : "▼ "}${d}${u}</b>` : ""}</div>`; };
    return `<div class="tcard" style="--rc:${RAR[it.rar].c}">${head ? `<div class="th">${head}</div>` : ""}<div class="tn">${esc(D.itemName(it))}</div><div class="tq">${RAR[it.rar].n} · ${D.SLOT_N[it.slot]} · nivel ${it.lvl}</div>${keys.map(row).join("")}</div>`;
  }
  function showItip(el, pin) {
    const it = findIt(el); if (!it) return hideItip(); const y = S.you, fromBag = el.dataset.src === "bag", cur = fromBag ? y.equip[it.slot] : null;
    let h = card(it, fromBag ? cur : null, fromBag ? "En la mochila" : "Puesto");
    if (fromBag) {
      if (cur) { h += card(cur, null, "Lo que usás ahora"); const A = D.itemStats(it), B = D.itemStats(cur), ds = [...new Set([...Object.keys(A), ...Object.keys(B)])].map(k => (A[k] || 0) - (B[k] || 0)).filter(d => d);
        const up = ds.every(d => d > 0), dn = ds.every(d => d < 0); h += `<div class="tv ${up ? "up" : dn ? "dn" : ""}">${!ds.length ? "Es igual a lo que tenés" : up ? "Mejor en todo" : dn ? "Peor en todo" : "Ganás en algo y perdés en otro"}</div>`; }
      else h += `<div class="tv up">No tenés nada en ${DOLL.find(d => d[0] === it.slot)[1]}: todo suma</div>`;
    }
    h += pin ? `<div class="tb">${fromBag ? `<button data-act="eq">Equipar</button>` : `<button data-act="un">Guardar</button>`}<button data-act="toss" class="bad">Arrojar</button></div>`
             : `<div class="th2">${fromBag ? "Clic o arrastrá al casillero para equipar · arrastrá afuera para arrojar" : "Clic o arrastrá a la mochila para guardar"}</div>`;
    const t = $("itip"); t.innerHTML = h; t.hidden = false; t.classList.toggle("pin", !!pin); t.dataset.for = fromBag ? it.id : "eq:" + it.slot;
    const r = el.getBoundingClientRect(), tw = t.offsetWidth, th = t.offsetHeight;
    let lx = r.left - tw - 10; if (lx < 6) lx = r.right + 10; if (lx + tw > innerWidth - 6) lx = Math.max(6, innerWidth - tw - 6);
    t.style.left = lx + "px"; t.style.top = Math.max(6, Math.min(innerHeight - th - 6, r.top + r.height / 2 - th / 2)) + "px";
  }
  function hideItip() { const t = $("itip"); if (t) t.hidden = true; }
  // tirar un raro, un epico o algo con bless pide confirmar (sin ventanas del navegador)
  function toss(it, fromSlot) {
    if (!it || !net) return;
    if ((it.rar || it.plus) && !(invAsk && invAsk.id === it.id)) { invAsk = { id: it.id, slot: fromSlot }; askBar(); return; }
    invAsk = null; net.send({ t: "discard", id: it.id, slot: fromSlot || undefined }); invSel = null; hideItip(); invJson = ""; askBar();
  }
  function askBar() {
    const b = $("invAsk"); if (!invAsk || !S) { b.hidden = true; return; }
    const y = S.you, it = invAsk.slot ? y.equip[invAsk.slot] : y.inv.find(i => i.id === invAsk.id); if (!it) { invAsk = null; b.hidden = true; return; }
    b.innerHTML = `<span>¿Arrojar <b style="color:${RAR[it.rar].c}">${esc(D.itemName(it))}</b>? Queda en el suelo.</span><button data-ask="y" class="bad">Arrojar</button><button data-ask="n">No</button>`; b.hidden = false;
  }
  $("invAsk").addEventListener("click", e => { const a = e.target.closest("[data-ask]"); if (!a || !S) return; const q = invAsk; if (a.dataset.ask === "y" && q) toss(q.slot ? S.you.equip[q.slot] : S.you.inv.find(i => i.id === q.id), q.slot); else { invAsk = null; askBar(); } });
  $("itip").addEventListener("click", e => {
    const b = e.target.closest("[data-act]"); if (!b || !net || !S) return; const f = $("itip").dataset.for, y = S.you;
    const slot = f.startsWith("eq:") ? f.slice(3) : null, it = slot ? y.equip[slot] : y.inv.find(i => i.id === f);
    if (b.dataset.act === "eq") net.send({ t: "equip", id: f }); else if (b.dataset.act === "un") unequipTo(slot); else if (b.dataset.act === "toss") toss(it, slot);
    invSel = null; hideItip(); invJson = "";
  });
  function unequipTo(slot) { if (S.you.inv.length >= D.MAXINV) { say("La mochila está llena (" + D.MAXINV + "/" + D.MAXINV + ")", "#ffcc66"); return; } net.send({ t: "unequip", slot }); }
  $("inv").addEventListener("pointerover", e => { if (drag || TOUCH || e.pointerType === "touch") return; const c = e.target.closest(".cell[data-src]"); if (c) showItip(c); });
  $("inv").addEventListener("pointerout", e => { if (drag || TOUCH || e.pointerType === "touch") return; const c = e.target.closest(".cell[data-src]"); if (c && !c.contains(e.relatedTarget)) hideItip(); });
  $("inv").addEventListener("click", e => {
    const up = e.target.closest("[data-up]"); if (!net) return;
    if (up) { net.send({ t: "bless", slot: up.dataset.up }); invJson = ""; }
  });
  $("inv").addEventListener("pointerdown", e => {
    const c = e.target.closest(".cell[data-src]"); if (!c || !net || e.button > 0) return; e.preventDefault();
    drag = { el: c, it: findIt(c), src: c.dataset.src, slot: c.dataset.slot, x0: e.clientX, y0: e.clientY, on: false, id: e.pointerId };
  });
  addEventListener("pointermove", e => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.on) { if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 6) return; drag.on = true; hideItip(); invAsk = null; askBar();
      const g = document.createElement("img"); g.src = drag.el.querySelector("img").src; g.id = "dragGhost"; g.style.setProperty("--rc", RAR[drag.it.rar].c); document.body.appendChild(g); drag.g = g;
      drag.el.classList.add("lift"); $("inv").classList.add("dragging");
      const ok = drag.src === "bag" ? $("doll").querySelector(`.cell[data-slot="${drag.it.slot}"]`) : null; if (ok) ok.classList.add("ok"); }
    drag.g.style.left = e.clientX + "px"; drag.g.style.top = e.clientY + "px";
    const t = drop(e), ov = document.querySelector(".cell.over"); if (ov && ov !== t.el) ov.classList.remove("over"); if (t.el) t.el.classList.add("over");
    $("inv").classList.toggle("outside", t.k === "toss");
  });
  // a donde cae lo que se suelta
  function drop(e) {
    const el = document.elementFromPoint(e.clientX, e.clientY), inInv = el && el.closest("#inv");
    if (!inInv || el.closest("#trash")) return { k: "toss", el: el && el.closest("#trash") };
    const ds = el.closest("#doll .cell"); if (ds) return ds.dataset.slot === drag.it.slot && drag.src === "bag" ? { k: "equip", el: ds } : { k: "none" };
    const bc = el.closest("#bag .cell"); if (bc) return drag.src === "eq" ? { k: "unequip", el: bc } : { k: "move", el: bc, to: +bc.dataset.i };
    if (el.closest("#bag")) return drag.src === "eq" ? { k: "unequip" } : { k: "none" };
    return { k: "none" };
  }
  function endDrag(e) {
    if (!drag || e.pointerId !== drag.id) return; const d = drag;
    if (!d.on) { drag = null;                                  // fue un toque, no un arrastre
      if (TOUCH || e.pointerType === "touch") { invSel = d.it.id; showItip(d.el, true); return; }
      if (d.src === "bag") net.send({ t: "equip", id: d.it.id }); else unequipTo(d.slot); invJson = ""; return; }
    const t = e.type === "pointercancel" ? { k: "none" } : drop(e);
    d.g.remove(); d.el.classList.remove("lift"); $("inv").classList.remove("dragging", "outside"); document.querySelectorAll("#inv .cell.ok, #inv .cell.over").forEach(c => c.classList.remove("ok", "over"));
    drag = null;
    if (t.k === "equip") net.send({ t: "equip", id: d.it.id });
    else if (t.k === "unequip") unequipTo(d.slot);
    else if (t.k === "move") { const n = S.you.inv.length; net.send({ t: "invMove", id: d.it.id, to: Math.min(t.to, n - 1) }); }
    else if (t.k === "toss") toss(d.it, d.src === "eq" ? d.slot : null);
    invJson = "";
  }
  addEventListener("pointerup", endDrag); addEventListener("pointercancel", endDrag);
  document.addEventListener("pointerdown", e => { if (invSel && !e.target.closest("#itip") && !e.target.closest("#inv .cell")) { invSel = null; hideItip(); } }, true);
  $("party").addEventListener("click", e => { const iv = e.target.closest("[data-inv]"), lv = e.target.closest("[data-leave]"), du = e.target.closest("[data-duel]"); if (!net) return; if (du) { net.send({ t: "duel", id: du.dataset.duel }); $("party").hidden = true; return; } if (iv) net.send({ t: "invite", id: iv.dataset.inv }); else if (lv) net.send({ t: "leave" }); partyJson = ""; });
  // ventanas: se abre una por vez; cada una tiene su boton de cerrar (✕)
  function panel(id, force) {
    const el = $(id), on = force === undefined ? el.hidden : force;
    if (on) ArcWorldMap.close();
    if (on) { for (const o of ["inv", "party", "pow"]) if (o !== id) $(o).hidden = true; if (id !== "talkBox" && !$("talkBox").hidden) openTalk(false); }
    el.hidden = !on; invJson = ""; partyJson = ""; invSel = null; invAsk = null; hideItip(); if (id === "pow" && on) renderPow();
  }
  let vendorHtml = "", vendorTab = "buy", sellId = null;
  function sellHtml(y) {                                    // se toca un objeto para verlo y despues se confirma la venta
    if (!y.inv.length) return `<div class="vsay">«Tu mochila está vacía. Traeme lo que encuentres por ahí.»</div><div class="vhave"><span>🪙 <b>${y.gold}</b> oro</span></div>`;
    const sel = y.inv.find(i => i.id === sellId), common = y.inv.filter(i => i.rar === 0 && !i.plus), sum = common.reduce((a, i) => a + D.sellPrice(i), 0);
    return `<div class="sellgrid">${y.inv.map(it => `<button data-pick="${it.id}" class="${it.id === sellId ? "sel" : ""}" style="border-color:${RAR[it.rar].c}" title="${tip(it)}"><img src="${iconUrl(it)}" alt=""><em>${D.sellPrice(it)} 🪙</em></button>`).join("")}</div>`
      + (sel ? `<div class="sellone"><div><b style="color:${RAR[sel.rar].c}">${D.itemName(sel)}</b><small>${RAR[sel.rar].n} · ${Object.entries(D.itemStats(sel)).map(([k, v]) => "+" + v + D.STAT_U[k] + " " + D.STAT_N[k]).join(" · ")}</small></div><button data-sell="${sel.id}">Vender por ${D.sellPrice(sel)} 🪙</button></div>` : `<div class="vfoot">Tocá un objeto para ver qué es y venderlo.</div>`)
      + `<div class="vbuy"><button data-sellc="1"${common.length ? "" : " disabled"}>Vender los comunes (${common.length}) · ${sum} 🪙</button></div><div class="vhave"><span>🪙 <b>${y.gold}</b> oro</span></div>`;
  }
  let vendorRaf = 0;
  const drawVendorFace = () => {                            // la escena de la tienda, animada mientras esta abierta
    cancelAnimationFrame(vendorRaf);
    const loop = t => { if ($("vendor").hidden) return; ArcMercader.shop($("vendorFace"), t); vendorRaf = requestAnimationFrame(loop); };
    vendorRaf = requestAnimationFrame(loop);
  };
  function renderVendor() {
    const y = S.you, can = Math.floor(y.gold / D.BLESS_PRICE);
    const tabs = `<div class="vtabs"><button data-vt="buy" class="${vendorTab === "buy" ? "sel" : ""}">Comprar</button><button data-vt="sell" class="${vendorTab === "sell" ? "sel" : ""}">Vender (${y.inv.length})</button>${y.sub ? `<button data-sub="1">Subclase</button>` : ""}</div>`;
    const html = tabs + (vendorTab === "sell" ? sellHtml(y) : `<div class="vsay">${can ? "«¡Bless frescos, del mejor cristal! Con cada uno, una pieza tuya sube un nivel.»" : "«Volvé cuando juntes " + D.BLESS_PRICE + " de oro, viajero. Los monstruos andan cargados.»"}</div>
      <div class="vitem"><i></i><div><b>Joya Bless</b><small>+1 a una pieza puesta (hasta +${D.MAX_PLUS})</small></div><em>${D.BLESS_PRICE} 🪙</em></div>
      <div class="vhave"><span>🪙 <b>${y.gold}</b> oro</span><span>💎 <b>${y.bless}</b> Bless</span></div>
      <div class="vbuy"><button data-n="1"${can ? "" : " disabled"}>Comprar 1</button><button data-n="5"${can >= 5 ? "" : " disabled"}>Comprar 5</button><button data-n="99"${can > 1 ? "" : " disabled"}>Máximo (${can})</button></div>
      <div class="vfoot">Para usarlos, abrí la mochila y tocá <b>💎 +1</b> junto a la pieza.</div>`);
    if (html !== vendorHtml) { vendorHtml = html; $("vendorBody").innerHTML = html; }
  }
  function vendorShop(force) {
    const on = force === undefined ? $("vendor").hidden : force;
    if (on) { if (!S || !S.you.nearVendor) return; $("inv").hidden = true; $("party").hidden = true; $("pow").hidden = true; openTalk(false); ArcWorldMap.close(); keys = {}; vendorHtml = ""; renderVendor(); drawVendorFace(); }
    $("vendor").hidden = !on;
  }
  $("vendorX").onclick = () => vendorShop(false);
  $("vendorBody").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b || !net || !S) return; const d = b.dataset;
    if (d.sub) { vendorShop(false); offerSub(true); return; }
    if (d.n) net.send({ t: "buyBless", n: +d.n });
    else if (d.vt) { vendorTab = d.vt; sellId = null; } else if (d.pick) sellId = d.pick;
    else if (d.sell) { net.send({ t: "sell", id: d.sell }); sellId = null; } else if (d.sellc) { net.send({ t: "sellCommon" }); sellId = null; }
    renderVendor();
  });
  function worldMap(force) {                                // mapa del mundo: elegir zona y viajar
    if (!S || mode !== "coop") return; const on = force === undefined ? $("world").hidden : force;
    if (!on) { ArcWorldMap.close(); return; }
    $("inv").hidden = true; $("party").hidden = true; $("pow").hidden = true; openTalk(false); keys = {};
    ArcWorldMap.open({ z: S.z === 1 ? 0 : S.z, inDun: S.z === 1, lvl: S.you.lvl, dead: S.you.dead }, z => { ArcWorldMap.close(); if (z === "dun") dungeonMenu(); else net.send({ t: "travel", z }); });
  }
  $("worldBtn").onclick = () => worldMap(); $("worldX").onclick = () => worldMap(false);
  $("invBtn").onclick = () => panel("inv"); $("partyBtn").onclick = () => panel("party");
  $("powBtn").onclick = () => panel("pow"); $("powX").onclick = () => panel("pow", false);
  $("invX").onclick = () => panel("inv", false); $("partyX").onclick = () => panel("party", false);

  let last = now();
  function frame() { const t = now(), dt = Math.min(0.1, (t - last) / 1000); last = t; sendInput(); draw(t, dt); castBar(t); hud(t); requestAnimationFrame(frame); }
  setInterval(saveProf, 5000); window.addEventListener("beforeunload", saveProf);
  window.ARC = { get net() { return net; }, get S() { return S; }, get mode() { return mode; }, cast, start, showMenu, showModes };
  resize(); requestAnimationFrame(frame);
  Promise.race([Promise.all([ArcRender.loadSheets(), ArcPixel.ready, ArcForms.ready]), new Promise(r => setTimeout(r, 2500))]).then(() => showMenu());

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
    mouse.x = (ax - cam.x) * Z; mouse.y = (ay - cam.y) * Z;
  }
  function castAuto(slot) { if (!net || !S || S.you.dead) return; aimAuto(); cast(slot); }

  // ---------- apuntar arrastrando (celular) ----------
  // Tocar un poder: sale solo hacia el enemigo marcado con el circulo.
  // Mantener y arrastrar: aparece una guia desde tu mago; al soltar sale hacia ahi. Volver al centro y soltar: cancela.
  const AIM_DEAD = 16, AIM_FULL = 70, NOAIM = { self: 1, aoe_s: 1, form: 1, rebirth: 1, summon: 1, ward: 1 };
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
  function castAim(slot) { if (!net || !S || S.you.dead) return; const p = aimPoint(slot); mouse.x = (p.x - cam.x) * Z; mouse.y = (p.y - cam.y) * Z; cast(slot); }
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
    zoomGet: () => Zt, zoomTo,
    tap(clientX, clientY) { if (!net || !S) return; const r = cvs.getBoundingClientRect(); mouse.x = (clientX - r.left) * VW / r.width; mouse.y = (clientY - r.top) * VH / r.height; if (clickThing(18)) return; const m = mageAt(8); if (m) { social.select(m.id); return; } social.clear(); cast(0); },
    use() { useKey(); },
    pause() { if (net && $("menu").hidden) togglePause(); },
    chat() { const c = $("chatIn"); c.focus(); },
    say(text) { if (net && text.trim()) net.send({ t: "chat", text }); },
    world() { worldMap(); },
    duel() { duelUi.challenge(); },
    closeAll() { $("vendor").hidden = true; $("world").hidden = true; $("inv").hidden = true; $("party").hidden = true; $("pow").hidden = true; openTalk(false); },
    toggleView(k) { setView(k); },
    panel(id) { if (mode !== "coop" && (id === "inv" || id === "party")) return; panel(id); },
    talk() { openTalk(); }
  };
})();
