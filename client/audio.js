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
  function setMusic(v) { st.music = v === undefined ? !st.music : !!v; save(); apply(); ui(); if (!st.music) for (const k in players) players[k].pause(); return st.music; }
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
  function noise(t, dur, vol, ftype, f0, f1, dest, q) {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const fl = ctx.createBiquadFilter(), g = ctx.createGain(); fl.type = ftype; fl.Q.value = q || 1; fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.02, dur / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(fl); fl.connect(g); g.connect(dest); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }

  // ---------- efectos ----------
  const SFX = {
    click: t => tone(660, t, 0.04, "triangle", 0.18, sfxG, { rel: 0.06 }),
    charge: t => { tone(180, t, 1.3, "sawtooth", 0.07, sfxG, { to: 900, att: 0.7, rel: 0.2 }); tone(360, t, 1.3, "sine", 0.1, sfxG, { to: 1900, vib: 9, rel: 0.2 }); noise(t, 1.3, 0.1, "bandpass", 300, 3200, sfxG, 2); },
    release: t => { tone(110, t, 0.5, "sine", 0.4, sfxG, { to: 38, rel: 0.3 }); noise(t, 0.5, 0.4, "lowpass", 2600, 150, sfxG); tone(880, t, 0.25, "triangle", 0.12, sfxG, { to: 1760, rel: 0.4, send: 0.4 }); },
    cast_fuego: t => { noise(t, 0.35, 0.35, "bandpass", 500, 2200, sfxG, 0.8); tone(180, t, 0.25, "sawtooth", 0.12, sfxG, { to: 90 }); },
    cast_hielo: t => { tone(1400, t, 0.18, "sine", 0.2, sfxG, { to: 2400, rel: 0.2 }); tone(2100, t + 0.04, 0.14, "sine", 0.12, sfxG, { to: 3200 }); noise(t, 0.12, 0.08, "highpass", 4000, 6000, sfxG); },
    cast_oscuridad: t => { tone(150, t, 0.35, "sine", 0.3, sfxG, { to: 70, vib: 18, rel: 0.2 }); tone(300, t, 0.3, "triangle", 0.08, sfxG, { to: 120 }); },
    cast_luz: t => { [784, 988, 1175].forEach((f, i) => tone(f, t + i * 0.045, 0.14, "triangle", 0.15, sfxG, { rel: 0.25 })); },
    cast_druida: t => { noise(t, 0.3, 0.16, "bandpass", 1800, 900, sfxG, 1.5); tone(520, t, 0.1, "triangle", 0.14, sfxG, { to: 690 }); },
    hit: t => { noise(t, 0.09, 0.3, "lowpass", 1800, 300, sfxG); tone(120, t, 0.08, "sine", 0.25, sfxG, { to: 60 }); },
    hurt: t => { noise(t, 0.14, 0.4, "lowpass", 1400, 200, sfxG); tone(95, t, 0.16, "sawtooth", 0.18, sfxG, { to: 50 }); },
    heal: t => { tone(660, t, 0.1, "sine", 0.16, sfxG, { rel: 0.25 }); tone(990, t + 0.07, 0.12, "sine", 0.14, sfxG, { rel: 0.3 }); },
    zone: t => { tone(90, t, 0.4, "sine", 0.35, sfxG, { to: 40, rel: 0.2 }); noise(t, 0.35, 0.3, "lowpass", 900, 120, sfxG); },
    imp: t => noise(t, 0.06, 0.12, "bandpass", 1500, 600, sfxG),
    shield: t => { tone(500, t, 0.25, "triangle", 0.15, sfxG, { to: 900, rel: 0.2 }); },
    claw: t => noise(t, 0.12, 0.3, "bandpass", 3000, 1200, sfxG, 0.7),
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
  function sfx(name, vol) {
    if (!ctx || !st.sfx || !SFX[name]) return; const n = ctx.currentTime, lim = name === "hit" || name === "imp" ? 0.05 : 0.025;
    if (lastSfx[name] && n - lastSfx[name] < lim) return; lastSfx[name] = n;
    const t = n + 0.005; if (vol === undefined || vol >= 1) SFX[name](t); else { const old = sfxG.gain.value; SFX[name](t); }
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
  const players = {};
  function player(k) {
    if (!players[k]) { const a = new Audio("assets/sonidos/musica/" + encodeURIComponent(TEMAS[k])); a.loop = true; a.preload = "auto"; a.volume = 0; players[k] = a; }
    return players[k];
  }
  function music(name) { want = name; track = PANTALLAS[name] || null; if (track && ctx) player(track); }
  function fade() {                                         // funde de un tema al otro; cada tema sigue donde habia quedado
    if (!ctx) return;                                       // hasta el primer clic el navegador no deja sonar nada
    const top = window.ArcVoice && ArcVoice.speaking ? VOL_VOZ : VOL;
    if (track) player(track);
    for (const k in players) {
      const a = players[k], goal = st.music && k === track && !document.hidden && !window.ArcIntroPlaying ? top : 0;
      if (goal > 0 && a.paused) { const p = a.play(); if (p && p.catch) p.catch(() => {}); }
      const v = a.volume + Math.max(-0.025, Math.min(0.018, goal - a.volume)); a.volume = Math.max(0, Math.min(1, v));
      const fixed = Math.abs(a.volume - Math.max(0, Math.min(1, v))) > 0.001;   // iPhone: el volumen no se deja cambiar
      if (goal === 0 && !a.paused && (a.volume < 0.005 || fixed || !st.music)) a.pause();
    }
  }

  window.ArcAudio = { init, music, sfx, setMusic, setSfx, get playing() { return Object.keys(players).filter(k => !players[k].paused).map(k => k + " " + players[k].volume.toFixed(2)); }, get state() { return st; }, get running() { return ctx ? ctx.state : "none"; } };
  window.addEventListener("DOMContentLoaded", () => { ui(); const a = document.getElementById("aMus"), b = document.getElementById("aSfx"); if (a) a.onclick = () => { init(); setMusic(); }; if (b) b.onclick = () => { init(); setSfx(); }; });
  ["pointerdown", "keydown"].forEach(ev => window.addEventListener(ev, () => init(), { once: false, passive: true }));
})();
