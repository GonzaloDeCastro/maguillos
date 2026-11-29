// Video de intro (assets/video/intro.mp4). Aparece la primera vez que se abre el juego y se puede volver a ver con el boton "Intro".
// El video se vuelve a generar con tools/intro (ver grabar.js y armar.py).
(function () {
  "use strict";
  const KEY = "arcanos_intro_v1", stage = document.getElementById("stage");
  const css = document.createElement("style");
  css.textContent = `#intro{position:absolute;inset:0;z-index:90;background:#000;display:flex;align-items:center;justify-content:center}
    #intro video{width:100%;height:100%;object-fit:contain;background:#000;cursor:pointer}
    #intro button{position:absolute;font:700 14px Georgia,serif;color:#fff3d6;border:2px solid #ffe27a;border-radius:24px;background:rgba(40,20,80,.85);cursor:pointer}
    #intro [hidden]{display:none}
    #intro .skip{right:14px;bottom:14px;padding:8px 18px}
    #intro .play{left:50%;top:10px;transform:translateX(-50%);padding:8px 28px;font-size:18px;background:linear-gradient(180deg,#8a4ad0,#4c2a8a);box-shadow:0 0 28px #b36bff}
    #stage:has(#intro) > #audioBtns{display:none}
    .pbox #aIntro{display:none}`;
  document.head.appendChild(css);
  let box = null;
  const seen = () => { try { return localStorage.getItem(KEY) === "1"; } catch (e) { return false; } };
  function close() {
    if (!box) return; const v = box.querySelector("video"); v.onerror = null; v.pause(); v.removeAttribute("src"); v.load(); box.remove(); box = null; window.ArcIntroPlaying = false;
    removeEventListener("keydown", keys, true); vertical.removeEventListener("change", turned);
    try { localStorage.setItem(KEY, "1"); } catch (e) {}
  }
  const vertical = matchMedia("(orientation: portrait)"), phone = () => document.documentElement.classList.contains("touch");
  function turned() {                                       // celular en vertical: el juego se oculta, asi que el video espera
    const v = box && box.querySelector("video"); if (!v || !phone() || !window.ArcIntroPlaying) return;
    if (vertical.matches) v.pause(); else v.play().catch(() => {});
  }
  function keys(e) { e.stopPropagation(); if (["Escape", "Enter", " "].includes(e.key)) { e.preventDefault(); close(); } }
  function open(now) {                                      // now = ya hubo un clic: el navegador deja reproducir con sonido
    if (box) return;
    box = document.createElement("div"); box.id = "intro";
    box.innerHTML = `<video playsinline preload="auto" poster="assets/video/intro.jpg" src="assets/video/intro.mp4?v=2"></video><button class="play">▶ Ver la intro</button><button class="skip">Saltar ⏭</button>`;
    stage.appendChild(box); addEventListener("keydown", keys, true); vertical.addEventListener("change", turned);
    const v = box.querySelector("video"), b = box.querySelector(".play");
    const play = () => { window.ArcIntroPlaying = true; b.hidden = true; const p = v.play(); if (p && p.catch) p.catch(() => { window.ArcIntroPlaying = false; b.hidden = false; }); };
    b.onclick = play; v.onclick = () => { if (v.paused) play(); };          // un toque sin querer no la corta: para eso esta Saltar
    v.onended = close; v.onerror = close;
    box.querySelector(".skip").onclick = close;
    if (now) play();
  }
  const btn = document.createElement("button"); btn.id = "aIntro"; btn.title = "Ver el video de intro"; btn.textContent = "🎬 Intro"; btn.onclick = () => { if (!window.ARC || !ARC.net) open(true); };
  const bar = document.getElementById("audioBtns"); if (bar) bar.appendChild(btn);
  // en una partida el boton no hace falta: solo se muestra en los menus
  setInterval(() => { btn.hidden = !!(window.ARC && ARC.net); }, 500);
  window.ArcIntro = { open, close };
  if (!seen() && !/[?&](grabando|nointro)=1/.test(location.search)) open(false);
})();
