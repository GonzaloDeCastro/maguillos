// Efectos generados por codigo con WebAudio y musica desde archivos. Musica y efectos se silencian por separado.
// ArcAudio.init() (al primer clic/tecla) · ArcAudio.music("menu"|"z0".."z9"|"dm"|"team"|null) · ArcAudio.sfx(nombre, volumen)
(function () {
  "use strict";
  const KEY = "arcanos_audio_v1";
  let st = { music: true, sfx: true }; try { Object.assign(st, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) {}
  let ctx = null, master, sfxG, verb, noiseBuf, timer = null, track = null, want = null, lastSfx = {};
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };

  function init() {
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC(); master = ctx.createGain(); master.gain.value = 0.85; master.connect(ctx.destination);
    sfxG = ctx.createGain(); sfxG.connect(master);
    const len = ctx.sampleRate * 2, ir = ctx.createBuffer(2, len, ctx.sampleRate);                       // reverb simple: ruido que se apaga
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    verb = ctx.createConvolver(); verb.buffer = ir; const wet = ctx.createGain(); wet.gain.value = 0.35; verb.connect(wet); wet.connect(sfxG);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    apply(); timer = setInterval(fade, 60); if (want) music(want);
  }
  function apply() { if (!ctx) return; sfxG.gain.setTargetAtTime(st.sfx ? 0.8 : 0, ctx.currentTime, 0.05); }
  function setMusic(v) { st.music = v === undefined ? !st.music : !!v; save(); apply(); ui(); if (!st.music && el) { setLevel(0); el.pause(); } return st.music; }
  function setSfx(v) { st.sfx = v === undefined ? !st.sfx : !!v; save(); apply(); ui(); return st.sfx; }
  function ui() { const a = document.getElementById("aMus"), b = document.getElementById("aSfx"); if (a) a.classList.toggle("off", !st.music); if (b) b.classList.toggle("off", !st.sfx); }

  // ---------- voces ----------
  function tone(f, t, dur, type, vol, dest, o) {
    o = o || {}; const os = ctx.createOscillator(), g = ctx.createGain(), att = o.att || 0.01, rel = o.rel || 0.15;
    os.type = type; os.frequency.setValueAtTime(f, t); if (o.to) os.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t + dur);
    if (o.vib) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = o.vib; lg.gain.value = f * 0.008; l.connect(lg); lg.connect(os.frequency); l.start(t); l.stop(t + dur + rel + 0.1); }
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.setValueAtTime(vol, Math.max(t + att, t + dur)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + rel);
    os.connect(g); g.connect(dest); if (o.send && verb) { const s = ctx.createGain(); s.gain.value = o.send; g.connect(s); s.connect(verb); }
    os.start(t); os.stop(t + dur + rel + 0.05);
  }
  function noise(t, dur, vol, ftype, f0, f1, dest, q, att) {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const fl = ctx.createBiquadFilter(), g = ctx.createGain(); fl.type = ftype; fl.Q.value = q || 1; fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(att || 0.02, dur / 2)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(fl); fl.connect(g); g.connect(dest); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }

  // ---------- efectos ----------
  const SFX = {
    click: t => tone(660, t, 0.04, "triangle", 0.18, sfxG, { rel: 0.06 }),
    full: t => { tone(392, t, 0.07, "triangle", 0.13, sfxG, { rel: 0.08 }); tone(262, t + 0.11, 0.14, "triangle", 0.13, sfxG, { rel: 0.14 }); },
    charge: t => { tone(180, t, 1.3, "sawtooth", 0.07, sfxG, { to: 900, att: 0.7, rel: 0.2 }); tone(360, t, 1.3, "sine", 0.1, sfxG, { to: 1900, vib: 9, rel: 0.2 }); noise(t, 1.3, 0.1, "bandpass", 300, 3200, sfxG, 2); },
    release: t => { tone(110, t, 0.5, "sine", 0.4, sfxG, { to: 38, rel: 0.3 }); noise(t, 0.5, 0.4, "lowpass", 2600, 150, sfxG); tone(880, t, 0.25, "triangle", 0.12, sfxG, { to: 1760, rel: 0.4, send: 0.4 }); },
    // poder basico: se repite todo el tiempo, asi que es corto, suave, sin ondas asperas y cambia un poco cada vez
    basic_fuego: (t, r) => { noise(t, 0.2, 0.11, "lowpass", 1300 * r, 320, sfxG, 0.5, 0.025); tone(210 * r, t, 0.07, "sine", 0.07, sfxG, { to: 120, att: 0.02, rel: 0.1 }); },
    basic_hielo: (t, r) => { tone(1175 * r, t, 0.03, "sine", 0.07, sfxG, { att: 0.006, rel: 0.22, send: 0.25 }); tone(1760 * r, t + 0.025, 0.02, "sine", 0.035, sfxG, { att: 0.006, rel: 0.2, send: 0.25 }); },
    basic_oscuridad: (t, r) => { tone(250 * r, t, 0.12, "sine", 0.12, sfxG, { to: 140 * r, att: 0.03, rel: 0.16, send: 0.2 }); noise(t, 0.18, 0.05, "bandpass", 700 * r, 280, sfxG, 1.2, 0.05); },
    basic_luz: (t, r) => { tone(880 * r, t, 0.04, "sine", 0.065, sfxG, { att: 0.012, rel: 0.2, send: 0.25 }); tone(1319 * r, t + 0.03, 0.03, "sine", 0.045, sfxG, { att: 0.012, rel: 0.22, send: 0.25 }); },
    basic_druida: (t, r) => { noise(t, 0.13, 0.08, "bandpass", 850 * r, 1700 * r, sfxG, 1.1, 0.04); tone(330 * r, t + 0.03, 0.025, "sine", 0.08, sfxG, { to: 250 * r, att: 0.005, rel: 0.09 }); },
    basic_tormenta: (t, r) => { noise(t, 0.07, 0.07, "bandpass", 2600 * r, 1200, sfxG, 1.4, 0.006); tone(620 * r, t, 0.04, "triangle", 0.07, sfxG, { to: 240, att: 0.004, rel: 0.07 }); },
    zap: (t, r) => { [0, 0.045, 0.09].forEach((d, i) => noise(t + d, 0.05, 0.12 - i * 0.025, "bandpass", (2400 - i * 500) * r, 900, sfxG, 1.5, 0.004)); tone(340 * r, t, 0.1, "triangle", 0.07, sfxG, { to: 110 }); },
    thunder: t => { noise(t, 0.09, 0.28, "highpass", 2200, 900, sfxG, 0.7, 0.004); noise(t + 0.03, 1, 0.34, "lowpass", 700, 70, sfxG, 0.6, 0.03); tone(75, t, 0.5, "sine", 0.3, sfxG, { to: 34, rel: 0.5, send: 0.3 }); },
    cast_tormenta: t => { noise(t, 0.3, 0.16, "bandpass", 700, 3200, sfxG, 1, 0.05); tone(220, t, 0.18, "triangle", 0.1, sfxG, { to: 660, rel: 0.2, send: 0.25 }); noise(t + 0.12, 0.35, 0.18, "lowpass", 900, 120, sfxG, 0.6, 0.02); },
    die_tormenta: t => { noise(t, 0.12, 0.25, "highpass", 3000, 1200, sfxG, 0.8, 0.004); noise(t + 0.08, 0.6, 0.25, "lowpass", 900, 90, sfxG, 0.6, 0.02); tone(500, t, 0.3, "triangle", 0.08, sfxG, { to: 70 }); },
    combo_choque: t => { noise(t, 0.12, 0.3, "highpass", 5000, 2000, sfxG, 0.8, 0.004); tone(130, t, 0.45, "sine", 0.34, sfxG, { to: 40, rel: 0.3 }); noise(t + 0.05, 0.6, 0.22, "lowpass", 2400, 200, sfxG, 0.6, 0.02); [2300, 1700, 1200].forEach((f, i) => tone(f, t + 0.04 + i * 0.05, 0.06, "triangle", 0.08, sfxG, { to: f * 0.6, rel: 0.2, send: 0.3 })); },
    combo_eclipse: t => { tone(98, t, 0.5, "sine", 0.3, sfxG, { to: 49, rel: 0.4, send: 0.3 }); [523, 659, 784, 1047].forEach((f, i) => tone(f, t + 0.15 + i * 0.06, 0.2, "sine", 0.1, sfxG, { rel: 0.5, send: 0.4 })); },
    combo_sobrecarga: t => { tone(160, t, 0.2, "triangle", 0.14, sfxG, { to: 900, att: 0.1 }); noise(t + 0.2, 0.1, 0.3, "highpass", 2500, 1000, sfxG, 0.8, 0.004); noise(t + 0.22, 0.7, 0.3, "lowpass", 800, 80, sfxG, 0.6, 0.02); tone(80, t + 0.2, 0.35, "sine", 0.28, sfxG, { to: 36, rel: 0.4 }); },
    // poderes grandes: mas cuerpo y cola, sin dientes de sierra
    cast_fuego: t => { noise(t, 0.5, 0.22, "lowpass", 400, 2000, sfxG, 0.6, 0.08); tone(150, t, 0.3, "sine", 0.18, sfxG, { to: 70, att: 0.03, rel: 0.2 }); },
    cast_hielo: t => { [988, 1319, 1976].forEach((f, i) => tone(f, t + i * 0.05, 0.08, "sine", 0.1 - i * 0.02, sfxG, { rel: 0.35, send: 0.35 })); noise(t, 0.3, 0.05, "highpass", 3500, 5000, sfxG, 0.5, 0.08); },
    cast_oscuridad: t => { tone(146, t, 0.35, "sine", 0.22, sfxG, { to: 82, vib: 7, att: 0.06, rel: 0.3, send: 0.3 }); tone(220, t, 0.3, "triangle", 0.06, sfxG, { to: 123, att: 0.08, rel: 0.3, send: 0.3 }); },
    cast_luz: t => { [659, 831, 988, 1319].forEach((f, i) => tone(f, t + i * 0.05, 0.12, "sine", 0.08, sfxG, { att: 0.02, rel: 0.35, send: 0.35 })); },
    cast_druida: t => { noise(t, 0.35, 0.11, "bandpass", 600, 1500, sfxG, 1, 0.1); [392, 523].forEach((f, i) => tone(f, t + i * 0.07, 0.07, "triangle", 0.08, sfxG, { att: 0.015, rel: 0.2, send: 0.2 })); },
    hit: (t, r) => { tone(150 * r, t, 0.04, "sine", 0.13, sfxG, { to: 75, att: 0.004, rel: 0.07 }); noise(t, 0.06, 0.08, "lowpass", 900 * r, 250, sfxG, 0.5, 0.005); },
    hurt: (t, r) => { tone(120 * r, t, 0.08, "sine", 0.24, sfxG, { to: 55, att: 0.005, rel: 0.12 }); noise(t, 0.12, 0.16, "lowpass", 800 * r, 160, sfxG, 0.5, 0.008); },
    heal: t => { tone(660, t, 0.1, "sine", 0.16, sfxG, { rel: 0.25 }); tone(990, t + 0.07, 0.12, "sine", 0.14, sfxG, { rel: 0.3 }); },
    zone: t => { tone(90, t, 0.4, "sine", 0.35, sfxG, { to: 40, rel: 0.2 }); noise(t, 0.35, 0.3, "lowpass", 900, 120, sfxG); },
    imp: (t, r) => noise(t, 0.08, 0.05, "lowpass", 1100 * r, 300, sfxG, 0.5, 0.01),
    shield: t => { tone(500, t, 0.25, "triangle", 0.15, sfxG, { to: 900, rel: 0.2 }); },
    claw: (t, r) => noise(t, 0.12, 0.14, "bandpass", 1700 * r, 700, sfxG, 0.8, 0.02),
    shape: t => { tone(220, t, 0.4, "sawtooth", 0.1, sfxG, { to: 660, rel: 0.2 }); noise(t, 0.3, 0.12, "bandpass", 600, 2500, sfxG); },
    raise: t => { tone(80, t, 0.6, "sawtooth", 0.2, sfxG, { to: 55, vib: 9, rel: 0.3 }); noise(t, 0.5, 0.18, "lowpass", 400, 120, sfxG); },
    revive: t => { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, t + i * 0.08, 0.2, "sine", 0.17, sfxG, { rel: 0.5, send: 0.2 })); },
    loot: t => { tone(1200, t, 0.05, "square", 0.08, sfxG, { rel: 0.05 }); tone(1600, t + 0.06, 0.08, "square", 0.08, sfxG, { rel: 0.12 }); },
    die_fuego: t => { noise(t, 0.6, 0.35, "bandpass", 3000, 600, sfxG, 0.6); noise(t + 0.1, 0.4, 0.2, "highpass", 5000, 3000, sfxG); },
    die_hielo: t => { tone(1800, t, 0.2, "triangle", 0.1, sfxG, { to: 600 }); [0.38, 0.41, 0.46].forEach((d, i) => tone(2600 - i * 500, t + d, 0.1, "triangle", 0.14, sfxG, { to: 900, rel: 0.1 })); },
    die_oscuridad: t => { tone(300, t, 0.6, "sine", 0.25, sfxG, { to: 60, vib: 12, rel: 0.3 }); },
    die_luz: t => { [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, t + i * 0.07, 0.18, "sine", 0.12, sfxG, { rel: 0.4 })); },
    die_druida: t => { noise(t, 0.5, 0.18, "bandpass", 2200, 700, sfxG, 1.2); tone(400, t + 0.3, 0.2, "triangle", 0.1, sfxG, { to: 700 }); },
    die_default: t => { noise(t, 0.25, 0.25, "lowpass", 1200, 150, sfxG); tone(160, t, 0.25, "sine", 0.2, sfxG, { to: 60 }); },
    levelup: t => { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, t + i * 0.1, i > 5 ? 0.5 : 0.14, "triangle", 0.2, sfxG, { rel: 0.5, send: 0.25 })); tone(262, t, 1, "sine", 0.18, sfxG, { rel: 0.6 }); },
    freeze: t => { [2200, 2900, 3600].forEach((f, i) => tone(f, t + i * 0.03, 0.08, "triangle", 0.13, sfxG, { to: f * 0.8, rel: 0.25, send: 0.2 })); noise(t, 0.3, 0.22, "highpass", 6000, 2500, sfxG); },
    thaw: t => { noise(t, 0.18, 0.3, "highpass", 3500, 1500, sfxG); [1900, 1500].forEach((f, i) => tone(f, t + i * 0.04, 0.05, "triangle", 0.1, sfxG, { to: 700 })); },
    vines: t => { noise(t, 0.45, 0.28, "bandpass", 300, 900, sfxG, 2.5); tone(110, t, 0.3, "sawtooth", 0.1, sfxG, { to: 180, vib: 16 }); },
    ready: t => { tone(880, t, 0.05, "sine", 0.1, sfxG, { rel: 0.12 }); tone(1320, t + 0.05, 0.06, "sine", 0.09, sfxG, { rel: 0.18 }); },
    portal: t => { tone(200, t, 0.8, "sine", 0.2, sfxG, { to: 900, rel: 0.3, vib: 14 }); noise(t, 0.8, 0.12, "bandpass", 500, 3000, sfxG); },
    win: t => { [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.14, 0.3, "triangle", 0.2, sfxG, { rel: 0.6, send: 0.3 })); }
  };
  const GAP = { hit: 0.09, imp: 0.09 };                     // los que se amontonan en las peleas se espacian mas
  function sfx(name, vol) {
    if (!ctx || !st.sfx || !SFX[name]) return; const n = ctx.currentTime, lim = GAP[name] || (name.startsWith("basic_") ? 0.07 : 0.025);
    if (lastSfx[name] && n - lastSfx[name] < lim) return; lastSfx[name] = n;
    const r = 0.94 + Math.random() * 0.12, out = sfxG;     // r: pequenia variacion de tono; vol < 1: lo de otros suena mas bajo
    if (vol !== undefined && vol < 1) { sfxG = ctx.createGain(); sfxG.gain.value = vol; sfxG.connect(out); }
    SFX[name](n + 0.005, r); sfxG = out;
  }

  // ---------- musica: los temas del usuario (assets/sonidos/musica), repartidos por pantalla ----------
  const TEMAS = { plaza: "Glimmering Town Square.mp3", campo: "Gathering at the Field.mp3", campo2: "Gathering at the Field 2.mp3" };
  const PANTALLAS = {
    menu: "plaza",
    z0: "campo",      // mundo comun
    z1: "campo2",     // mazmorra
    z2: "plaza",      // Tierras Malditas
    z3: "campo2",     // Cumbres Heladas
    z4: "campo2",     // Pantano Sombrio
    z5: "plaza",      // Desierto
    z6: "campo2",     // Cavernas
    z7: "campo",      // Bosque de las Animas
    z8: "plaza",      // Volcan
    z9: "campo2",     // Abismo
    dm: "campo2", team: "plaza"
  };
  const VOL = 0.34, VOL_VOZ = 0.13;                        // baja mientras habla un mago
  // UN SOLO reproductor para todos los temas: asi nunca suenan dos a la vez. En el celular, ademas, solo deja arrancar
  // audio al reproductor que ya se activo con un toque, y el iPhone no permite cambiarle el volumen: por eso en la
  // web el volumen se maneja con WebAudio (abriendo el archivo con doble clic se usa el volumen comun).
  let el = null, gain = null, cur = null, level = 0;
  const pos = {};                                          // cada tema sigue donde habia quedado
  function deck() {
    if (el) return el;
    el = new Audio(); el.loop = true; el.preload = "auto";
    el.addEventListener("loadedmetadata", () => { const t = pos[cur]; if (t && t < el.duration - 1) el.currentTime = t; });
    if (ctx && /^https?:$/.test(location.protocol)) { gain = ctx.createGain(); gain.gain.value = 0; ctx.createMediaElementSource(el).connect(gain); gain.connect(ctx.destination); }
    else el.volume = 0;
    return el;
  }
  function setLevel(v) { level = v; if (gain) gain.gain.value = v; else el.volume = v; }
  function load(k) {
    if (cur && el.currentTime) pos[cur] = el.currentTime;
    cur = k; el.src = "assets/sonidos/musica/" + encodeURIComponent(TEMAS[k]);
  }
  function play() { if (el.paused) { const p = el.play(); if (p && p.catch) p.catch(() => {}); } }
  const wanted = () => st.music && !document.hidden && !window.ArcIntroPlaying;
  function music(name) { want = name; track = PANTALLAS[name] || null; }
  function fade() {                                         // baja el tema que suena, cambia y sube el nuevo
    if (!ctx) return;                                       // hasta el primer clic el navegador no deja sonar nada
    const a = deck();
    if (!wanted() || !track) { if (!st.music) setLevel(0); else setLevel(Math.max(0, level - 0.05)); if (level < 0.005 && !a.paused) a.pause(); return; }
    if (cur !== track) { if (level > 0.005 && !a.paused) { setLevel(Math.max(0, level - 0.03)); return; } setLevel(0); load(track); }
    play();
    const top = window.ArcVoice && ArcVoice.speaking ? VOL_VOZ : VOL;
    setLevel(Math.max(0, Math.min(1, level + Math.max(-0.025, Math.min(0.018, top - level)))));
  }
  function unlock() {                                      // el primer play tiene que salir de un toque
    init(); if (!ctx || !track || !wanted()) return; deck(); if (cur !== track && (el.paused || !cur)) load(track); play();
  }

  window.ArcAudio = { init, music, sfx, setMusic, setSfx, get playing() { return el && !el.paused ? [cur + " " + level.toFixed(2)] : []; }, get state() { return st; }, get running() { return ctx ? ctx.state : "none"; } };
  window.addEventListener("DOMContentLoaded", () => { ui(); const a = document.getElementById("aMus"), b = document.getElementById("aSfx"); if (a) a.onclick = () => { init(); setMusic(); }; if (b) b.onclick = () => { init(); setSfx(); }; });
  ["pointerdown", "pointerup", "touchend", "click", "keydown"].forEach(ev => window.addEventListener(ev, () => unlock(), { passive: true }));
})();
