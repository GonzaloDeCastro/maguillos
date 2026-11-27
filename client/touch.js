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
  const R = 54;                                          // radio del joystick (px de pantalla)
  let joyId = null, cx = 0, cy = 0, aimId = null;

  function joyMove(x, y) {
    let dx = x - cx, dy = y - cy; const d = Math.hypot(dx, dy);
    if (d > R) { dx = dx / d * R; dy = dy / d * R; }
    knob.style.transform = "translate(" + dx + "px," + dy + "px)";
    const k = Math.hypot(dx, dy) / R, dead = 0.18;
    if (k < dead) ArcTouchApi.joy(0, 0); else ArcTouchApi.joy(Math.round(dx / R * 20) / 20, Math.round(dy / R * 20) / 20);
  }
  function joyEnd() { joyId = null; base.hidden = true; knob.style.transform = ""; ArcTouchApi.joy(0, 0); }
  zone.addEventListener("pointerdown", e => {
    if (!inGame()) return; e.preventDefault(); const r = stage.getBoundingClientRect(), left = e.clientX - r.left < r.width * 0.5;
    if (left && joyId === null) {
      joyId = e.pointerId; zone.setPointerCapture(e.pointerId); cx = e.clientX; cy = e.clientY;
      base.style.left = (cx - r.left - R) + "px"; base.style.top = (cy - r.top - R) + "px"; base.hidden = false; joyMove(cx, cy);
    } else if (!left && aimId === null) { aimId = e.pointerId; ArcTouchApi.tap(e.clientX, e.clientY); }
  });
  zone.addEventListener("pointermove", e => { if (e.pointerId === joyId) { e.preventDefault(); joyMove(e.clientX, e.clientY); } });
  const up = e => { if (e.pointerId === joyId) joyEnd(); if (e.pointerId === aimId) aimId = null; };
  zone.addEventListener("pointerup", up); zone.addEventListener("pointercancel", up);
  window.addEventListener("blur", joyEnd);

  // botones extra (E: usar portal, pausa, chat). Mochila, grupo y hablar ya existen como botones.
  const bE = el("button", "tE", "tbtn", "E"), bP = el("button", "tPause", "tbtn", "II"), bC = el("button", "tChat", "tbtn", "💬");
  bE.title = "Usar / portal"; bP.title = "Pausa"; bC.title = "Chat";
  $("ui").append(bE, bP, bC);
  const press = (b, fn) => b.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); if (inGame() || b === bP) fn(); });
  press(bE, () => ArcTouchApi.use()); press(bP, () => ArcTouchApi.pause());
  // chat: la caja de texto solo aparece al tocar 💬 y se esconde al terminar
  const chatIn = $("chatIn"); chatIn.placeholder = "Escribí y tocá Enviar…"; chatIn.enterKeyHint = "send";
  press(bC, () => { chatIn.classList.add("open"); ArcTouchApi.chat(); });
  chatIn.addEventListener("blur", () => chatIn.classList.remove("open"));

  // mochila, hablar y grupo: botones redondos con icono debajo de tu vida
  [["invBtn", "🎒", "Mochila"], ["talkBtn", "🧙", "Hablar con tu mago"], ["partyBtn", "👥", "Grupo"]].forEach(([id, ic, t]) => { const b = $(id); b.textContent = ic; b.title = t; b.classList.add("tround"); });

  // estado de la pantalla: en juego / en pausa. En juego los botones de sonido van dentro del menu de pausa.
  const html = document.documentElement, aud = $("audioBtns"), pbox = document.querySelector("#pauseBox .pbox");
  function sync() {
    const playing = !$("ui").hidden && $("menu").hidden, paused = playing && !$("pauseBox").hidden;
    html.classList.toggle("ingame", playing);
    const home = paused ? pbox : stage; if (aud.parentNode !== home) home.appendChild(aud);
  }
  new MutationObserver(sync).observe(stage, { subtree: true, attributes: true, attributeFilter: ["hidden"] }); sync();

  // pantalla completa + horizontal (boton en la barra de arriba)
  const bF = el("button", "aFull"); bF.textContent = "⛶ Pantalla"; $("audioBtns").appendChild(bF);
  bF.onclick = () => {
    const d = document.documentElement, on = document.fullscreenElement;
    if (on) { document.exitFullscreen(); return; }
    (d.requestFullscreen ? d.requestFullscreen() : Promise.reject()).then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock("landscape").catch(() => {})).catch(() => {});
  };
  // aviso para girar el celular
  document.body.appendChild(el("div", "rot", "", "<div>📱↻<br>Girá el celular en horizontal para jugar</div>"));
  // evitar gestos del navegador (zoom, recargar al deslizar, menu contextual)
  document.addEventListener("gesturestart", e => e.preventDefault());
  document.addEventListener("contextmenu", e => e.preventDefault());
  document.addEventListener("touchmove", e => { if (e.target.closest("#inv, #party, #menu, #talkBox")) return; e.preventDefault(); }, { passive: false });
})();
