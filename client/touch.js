// Controles tactiles (celular / tablet). Se activa solo si el dispositivo es tactil, o con ?mobile=1 en la direccion.
//  - Joystick flotante: tocá y arrastrá en la mitad izquierda de la pantalla.
//  - Hechizos: los 4 botones de la derecha apuntan solos al enemigo mas cercano (o hacia donde mirás).
//  - Tocar en la mitad derecha del juego: lanza el hechizo 1 hacia ese punto.
// Usa ArcTouchApi (definido al final de game.js).
(function () {
  "use strict";
  if (!document.documentElement.classList.contains("touch")) return;
  const $ = id => document.getElementById(id), stage = $("stage");
  const el = (tag, id, cls, html) => { const e = document.createElement(tag); if (id) e.id = id; if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };
  const zone = el("div", "tzone"), base = el("div", "joyBase"), knob = el("div", "joyKnob"); base.appendChild(knob); base.hidden = true;
  stage.insertBefore(zone, $("ui")); stage.appendChild(base);
  const inGame = () => !$("ui").hidden && $("menu").hidden && $("pauseBox").hidden;
  const R = 65;                                          // radio del joystick (px de pantalla)
  let joyId = null, cx = 0, cy = 0, aimId = null;

  function joyMove(x, y) {
    let dx = x - cx, dy = y - cy; const d = Math.hypot(dx, dy);
    if (d > R) { dx = dx / d * R; dy = dy / d * R; }
    knob.style.transform = "translate(" + dx + "px," + dy + "px)";
    const k = Math.hypot(dx, dy) / R, dead = 0.18;
    if (k < dead) ArcTouchApi.joy(0, 0); else ArcTouchApi.joy(Math.round(dx / R * 20) / 20, Math.round(dy / R * 20) / 20);
  }
  function joyEnd() { joyId = null; base.hidden = true; knob.style.transform = ""; ArcTouchApi.joy(0, 0); }
  // pellizcar con dos dedos (apoyados casi juntos) = zoom; mientras dura, no hay joystick ni disparos
  const pts = new Map(); let pinch = null;
  const gap = () => { const [a, b] = [...pts.values()]; return Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)); };
  zone.addEventListener("pointerdown", e => {
    if (!inGame()) return; e.preventDefault();
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now() });
    if (pts.size === 2 && ArcTouchApi.zoomTo) {
      const [a, b] = [...pts.values()];
      if (Math.abs(a.t - b.t) < 350 || pinch) { if (joyId !== null) joyEnd(); aimId = null; pinch = { d0: gap(), z0: ArcTouchApi.zoomGet() }; try { zone.setPointerCapture(e.pointerId); } catch (er) {} return; }
    }
    if (pinch) return; const r = stage.getBoundingClientRect(), left = e.clientX - r.left < r.width * 0.5;
    if (left && joyId === null) {
      joyId = e.pointerId; zone.setPointerCapture(e.pointerId); cx = e.clientX; cy = e.clientY;
      base.style.left = (cx - r.left - R) + "px"; base.style.top = (cy - r.top - R) + "px"; base.hidden = false; joyMove(cx, cy);
    } else if (!left && aimId === null) { aimId = e.pointerId; ArcTouchApi.tap(e.clientX, e.clientY); }
  });
  zone.addEventListener("pointermove", e => {
    const q = pts.get(e.pointerId); if (q) { q.x = e.clientX; q.y = e.clientY; }
    if (pinch && pts.size >= 2) { e.preventDefault(); ArcTouchApi.zoomTo(pinch.z0 * gap() / pinch.d0); return; }
    if (e.pointerId === joyId) { e.preventDefault(); joyMove(e.clientX, e.clientY); }
  });
  const up = e => { pts.delete(e.pointerId); if (pinch && pts.size < 2) { pinch = pts.size ? pinch : null; return; } if (e.pointerId === joyId) joyEnd(); if (e.pointerId === aimId) aimId = null; };
  zone.addEventListener("pointerup", up); zone.addEventListener("pointercancel", up);
  window.addEventListener("blur", joyEnd);

  // botones extra: portal (solo aparece cuando estás al lado de uno), pausa y chat. Cada boton lleva su nombre debajo.
  const bE = el("button", "tE", "tbtn", "🌀"), bP = el("button", "tPause", "tbtn", "❚❚"), bC = el("button", "tChat", "tbtn", "💬");
  bE.title = "Usar portal"; bP.title = "Pausa"; bC.title = "Chat"; bE.dataset.l = "Entrar"; bP.dataset.l = "Pausa"; bC.dataset.l = "Chat"; bE.hidden = true;
  const back = el("div", "sheetBack");                                    // fondo oscuro detras de las ventanas: tocarlo las cierra
  $("ui").append(back, bE, bP, bC);
  const press = (b, fn) => b.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); lastTap = performance.now(); if (inGame() || b === bP) fn(); });
  press(bE, () => ArcTouchApi.use()); press(bP, () => ArcTouchApi.pause());
  back.addEventListener("pointerdown", e => { e.preventDefault(); ArcTouchApi.closeAll(); });

  // chat: barra abajo con caja de texto, Enviar y ✕
  const html = document.documentElement, chatIn = $("chatIn"), bar = el("div", "chatBar");
  const send = el("button", "", "cbtn", "Enviar"), cx2 = el("button", "", "px", "✕"); cx2.title = "Cerrar";
  chatIn.placeholder = "Escribí un mensaje…"; chatIn.enterKeyHint = "send"; bar.append(chatIn, send, cx2); $("ui").appendChild(bar);
  const chatOpen = on => { html.classList.toggle("chat-open", on); if (on) { ArcTouchApi.closeAll(); setTimeout(() => chatIn.focus(), 20); } else { chatIn.blur(); chatIn.value = ""; } };
  press(bC, () => chatOpen(!html.classList.contains("chat-open")));
  send.addEventListener("pointerdown", e => { e.preventDefault(); ArcTouchApi.say(chatIn.value); chatOpen(false); });
  cx2.addEventListener("pointerdown", e => { e.preventDefault(); chatOpen(false); });
  chatIn.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === "Escape") setTimeout(() => chatOpen(false), 0); });

  $("talkIn").placeholder = "Escribile a tu mago…"; $("talkIn").enterKeyHint = "send";
  // mochila, hablar y grupo: botones redondos con icono y nombre, debajo de tu vida
  // Los botones responden al apoyar el dedo (no esperan al "clic"), asi andan aunque tengas otro dedo en el joystick.
  // Despues se ignora el "clic" fantasma que manda el celular, para que no toque lo que quedó debajo.
  let lastTap = 0;
  document.addEventListener("click", e => { if (performance.now() - lastTap < 350) { e.stopPropagation(); e.preventDefault(); } }, true);
  const tap = (b, fn) => { b.onclick = null; b.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); lastTap = performance.now(); fn(); }); };
  [["invBtn", "🎒", "Mochila", () => ArcTouchApi.panel("inv")], ["talkBtn", "🧙", "Hablar", () => ArcTouchApi.talk()], ["partyBtn", "👥", "Grupo", () => ArcTouchApi.panel("party")], ["worldBtn", "🗺️", "Mundo", () => ArcTouchApi.world()], ["powBtn", "📖", "Guía", () => ArcTouchApi.panel("pow")]].forEach(([id, ic, t, fn]) => { const b = $(id); b.textContent = ic; b.title = t; b.dataset.l = t; b.classList.add("tround"); tap(b, () => { if (inGame()) fn(); }); });
  ["invX", "partyX", "powX", "talkX", "worldX", "vendorX"].forEach(id => tap($(id), () => ArcTouchApi.closeAll()));

  // tocar la vida la achica (solo barras) y tocarla de nuevo la agranda; tocar el mapa lo esconde y queda un boton 🗺️ para volver a verlo
  const bM = el("button", "mapBtn", "tbtn", "🗺️"); bM.title = "Mostrar mapa"; bM.dataset.l = "Mapa"; $("ui").appendChild(bM);
  press(bM, () => ArcTouchApi.toggleView("map"));
  $("mini").addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); ArcTouchApi.toggleView("map"); });
  $("hudL").addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); ArcTouchApi.toggleView("hud"); });
  // estado de la pantalla: en juego / en pausa / ventana abierta. En juego los botones de sonido van dentro de la pausa.
  const aud = $("audioBtns"), pbox = document.querySelector("#pauseBox .pbox"), hint = $("hint");
  function sync() {
    const playing = !$("ui").hidden && $("menu").hidden, paused = playing && !$("pauseBox").hidden;
    html.classList.toggle("ingame", playing);
    html.classList.toggle("sheet-open", playing && (!$("inv").hidden || !$("party").hidden || !$("pow").hidden || !$("world").hidden || !$("vendor").hidden || !$("talkBox").hidden));
    if (!playing || paused) html.classList.remove("chat-open");
    const home = paused ? pbox : stage; if (aud.parentNode !== home) home.appendChild(aud);
    const near = playing && !hint.hidden; if (bE.hidden === near) bE.hidden = !near;               // portal: solo cuando hay uno al lado
    if (near) { const h = hint.textContent.toLowerCase(), l = /revivir/.test(h) ? "Revivir" : /salir/.test(h) ? "Salir" : /volver/.test(h) ? "Volver" : /viajar/.test(h) ? "Viajar" : /mercader/.test(h) ? "Comprar" : "Entrar"; if (bE.dataset.l !== l) bE.dataset.l = l; }
  }
  new MutationObserver(sync).observe(stage, { subtree: true, attributes: true, attributeFilter: ["hidden"] }); sync();

  // pantalla completa + horizontal: boton en los menus, y automatico al entrar a jugar (donde el celular lo permite)
  const goFull = () => {
    const d = document.documentElement; if (document.fullscreenElement || !d.requestFullscreen) return Promise.resolve();
    return d.requestFullscreen({ navigationUI: "hide" }).then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock("landscape").catch(() => {})).catch(() => {});
  };
  const bF = el("button", "aFull"); bF.textContent = "⛶ Pantalla completa"; $("audioBtns").appendChild(bF);
  bF.onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else goFull(); };
  document.addEventListener("click", e => { if (e.target.closest(".card.mode:not(.locked), #again, #again2")) goFull(); }, true);
  // aviso para girar el celular
  document.body.appendChild(el("div", "rot", "", "<div>📱↻<br>Girá el celular en horizontal para jugar<br><small style=\"font-size:14px;color:#cbbfe8;font-weight:400\">Tip: agregá el juego a la pantalla de inicio para jugar en pantalla completa</small></div>"));
  // evitar gestos del navegador (zoom, recargar al deslizar, menu contextual)
  document.addEventListener("gesturestart", e => e.preventDefault());
  document.addEventListener("contextmenu", e => e.preventDefault());
  document.addEventListener("touchmove", e => { if (e.target.closest("#inv, #party, #pow, #world, #vendor, #menu, #talkLog, #talkQ, #endBox, .pbox")) return; e.preventDefault(); }, { passive: false });
})();
