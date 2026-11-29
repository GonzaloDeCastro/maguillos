// Voces de los magos: audios grabados (assets/voces, se generan con tools/generar-voces.py), una voz de viejito por escuela.
// ArcVoice.shout(escuela, poder, {id, slot, mine, vol}) · ArcVoice.talk(escuela, frase) · ArcVoice.stop()
(function () {
  "use strict";
  const KEY = "arcanos_voces";
  let on = true; try { on = localStorage.getItem(KEY) !== "0"; } catch (e) {}
  // frases fijas de aviso (el generador de voces tambien las lee de aca)
  const LINES = {
    hp: "¡Estoy muy herido! Alejémonos, usemos un escudo o volvamos a la base.",
    hpArena: "¡Poca vida! Escondete detrás de algún obstáculo.",
    mp: "Casi no me queda maná: dejemos de lanzar un momento, se recupera solo.",
    strong: "Ese monstruo es de mucho más nivel que yo… mejor no acercarse todavía.",
    dun: "Cada elemental de la mazmorra tiene una debilidad: mirá el panel del enemigo y dejemos que lo ataque la escuela correcta.",
    intro: "Estoy listo. Vos me guiás, pero pensar lo pienso yo: apretá T cuando quieras hablar conmigo."
  };
  const sentences = text => (String(text).match(/[^.!?…]+[.!?…]*/g) || []).map(s => s.trim()).filter(s => /[a-záéíóúñ]/i.test(s));
  const list = () => (typeof window !== "undefined" && window.ArcVoiceList) || {};
  const file = (school, text) => (list()[school] || {})[text];

  let speech = null, queue = [];                            // lo que esta diciendo tu mago (dialogo)
  const shouting = new Map(), lastAt = new Map();           // gritos de poder, uno por mago

  function play(src, vol) { const a = new Audio("assets/voces/" + src); a.volume = Math.max(0, Math.min(1, vol)); const p = a.play(); if (p && p.catch) p.catch(() => {}); return a; }
  function hush() { queue = []; if (speech) { speech.onended = null; speech.pause(); speech = null; } if (window.speechSynthesis) speechSynthesis.cancel(); }
  function stop() { hush(); for (const a of shouting.values()) a.pause(); shouting.clear(); }

  function shout(school, name, o) {
    const src = file(school, name); if (!on || !src || o.vol <= 0.05) return;
    const t = performance.now(), key = o.id + ":" + o.slot, gap = o.slot === 0 ? (o.mine ? 6000 : 12000) : 1500;     // el poder basico se repite mucho: no lo grita siempre
    if (t - (lastAt.get(key) || -1e9) < gap) return;
    const cur = shouting.get(o.id); if (cur && !cur.ended && o.slot === 0) return;
    if (o.mine && speech && !speech.ended) { if (o.slot === 0) return; hush(); }
    lastAt.set(key, t); if (cur) cur.pause(); shouting.set(o.id, play(src, o.vol));
  }

  function next(vol) { if (!queue.length) { speech = null; return; } speech = play(queue.shift(), vol); speech.onended = () => next(vol); }
  // voz masculina del navegador, solo para respuestas armadas en el momento (con nombres y numeros)
  const maleVoice = () => window.speechSynthesis ? speechSynthesis.getVoices().find(v => /^es/i.test(v.lang) && /pablo|raul|raúl|alvaro|álvaro|jorge|tomas|tomás|diego|enrique|carlos|\bmale\b|hombre/i.test(v.name)) : null;
  const SYN = { fuego: [0.7, 0.98], hielo: [0.95, 0.82], oscuridad: [0.35, 0.8], luz: [0.8, 0.88], druida: [0.55, 0.86], tormenta: [0.85, 1.02] };

  function talk(school, text) {
    if (!on) return; hush();
    const clean = String(text).replace(/[«»]/g, ""), parts = file(school, clean) ? [clean] : sentences(clean), found = parts.map(s => file(school, s));
    if (!found.every(Boolean)) {
      const v = maleVoice();
      if (v) { const u = new SpeechSynthesisUtterance(clean), p = SYN[school] || SYN.fuego; u.voice = v; u.lang = v.lang; u.pitch = p[0]; u.rate = p[1]; speechSynthesis.speak(u); return; }
    }
    queue = found.filter(Boolean); next(0.95);               // sin voz masculina en el navegador: dice las partes que tiene grabadas
  }

  function set(v) { on = v === undefined ? !on : !!v; try { localStorage.setItem(KEY, on ? "1" : "0"); } catch (e) {} if (!on) stop(); ui(); return on; }
  function ui() { const b = document.getElementById("aVox"); if (b) b.classList.toggle("off", !on); }

  const api = { LINES, sentences, shout, talk, stop, set, get on() { return on; }, get speaking() { return !!(speech && !speech.ended && !speech.paused) || [...shouting.values()].some(a => !a.ended && !a.paused) || !!(typeof window !== "undefined" && window.speechSynthesis && speechSynthesis.speaking); } };
  if (typeof module === "object" && module.exports) { module.exports = api; return; }
  window.ArcVoice = api;
  window.addEventListener("DOMContentLoaded", () => { ui(); const b = document.getElementById("aVox"); if (b) b.onclick = () => set(); });
  window.addEventListener("keydown", e => { const a = document.activeElement; if (e.key.toLowerCase() === "b" && !(a && a.tagName === "INPUT")) set(); });
})();
