// Sonido y musica generados por codigo con WebAudio (no hay archivos). Musica y efectos se silencian por separado.
// ArcAudio.init() (al primer clic/tecla) · ArcAudio.music("world"|"dungeon"|"arena"|null) · ArcAudio.sfx(nombre, volumen)
(function () {
  "use strict";
  const KEY = "arcanos_audio_v1";
  let st = { music: true, sfx: true }; try { Object.assign(st, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) {}
  let ctx = null, master, musG, sfxG, verb, noiseBuf, timer = null, track = null, want = null, nextT = 0, step = 0, lastSfx = {};
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };

  function init() {
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC(); master = ctx.createGain(); master.gain.value = 0.85; master.connect(ctx.destination);
    musG = ctx.createGain(); sfxG = ctx.createGain(); musG.connect(master); sfxG.connect(master);
    const len = ctx.sampleRate * 2, ir = ctx.createBuffer(2, len, ctx.sampleRate);                       // reverb simple: ruido que se apaga
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    verb = ctx.createConvolver(); verb.buffer = ir; const wet = ctx.createGain(); wet.gain.value = 0.35; verb.connect(wet); wet.connect(musG);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    apply(); timer = setInterval(tick, 90); if (want) music(want);
  }
  function apply() { if (!ctx) return; musG.gain.setTargetAtTime(st.music ? 0.5 : 0, ctx.currentTime, 0.15); sfxG.gain.setTargetAtTime(st.sfx ? 0.8 : 0, ctx.currentTime, 0.05); }
  function setMusic(v) { st.music = v === undefined ? !st.music : !!v; save(); apply(); ui(); return st.music; }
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
    portal: t => { tone(200, t, 0.8, "sine", 0.2, sfxG, { to: 900, rel: 0.3, vib: 14 }); noise(t, 0.8, 0.12, "bandpass", 500, 3000, sfxG); },
    win: t => { [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.14, 0.3, "triangle", 0.2, sfxG, { rel: 0.6, send: 0.3 })); }
  };
  function sfx(name, vol) {
    if (!ctx || !st.sfx || !SFX[name]) return; const n = ctx.currentTime, lim = name === "hit" || name === "imp" ? 0.05 : 0.025;
    if (lastSfx[name] && n - lastSfx[name] < lim) return; lastSfx[name] = n;
    const t = n + 0.005; if (vol === undefined || vol >= 1) SFX[name](t); else { const old = sfxG.gain.value; SFX[name](t); }
  }

  // ---------- musica ----------
  const TRACKS = {
    world: { bpm: 74, root: 62, chords: [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]], bassRoot: [0, -3, -7, -5], scale: [0, 2, 4, 7, 9], pad: "sine", lead: "triangle", mel: 0.62, arp: 0.5, perc: 0 },
    dungeon: { bpm: 56, root: 57, chords: [[0, 3, 7], [-4, 0, 3], [-2, 2, 5], [-5, -2, 2]], bassRoot: [0, -4, -2, -5], scale: [0, 3, 5, 7, 10], pad: "sawtooth", lead: "sine", mel: 0.3, arp: 0.18, perc: 0, bell: 1 },
    arena: { bpm: 116, root: 52, chords: [[0, 3, 7], [-4, 0, 3], [-2, 2, 5], [-5, -2, 2]], bassRoot: [0, -4, -2, -5], scale: [0, 3, 5, 7, 10], pad: "sawtooth", lead: "square", mel: 0.7, arp: 0.35, perc: 1 }
  };
  function music(name) {
    want = name; if (!ctx) return; if (name === track) return;
    track = name; step = 0; nextT = ctx.currentTime + 0.15; if (!name) return;
  }
  function tick() {
    if (!ctx || !track || !st.music) { if (ctx && track) nextT = Math.max(nextT, ctx.currentTime); return; }
    const T = TRACKS[track], beat = 60 / T.bpm, sub = beat / 2;
    while (nextT < ctx.currentTime + 0.5) { play(T, step, nextT, beat); nextT += sub; step++; }
  }
  function play(T, s, t, beat) {
    const bar = Math.floor(s / 8) % T.chords.length, pos = s % 8, ch = T.chords[bar], root = T.root;
    if (pos === 0) {                                                                // pad: acorde largo
      for (const n of ch) tone(mtof(root + n), t, beat * 3.8, T.pad, T.pad === "sawtooth" ? 0.028 : 0.07, musG, { att: 0.5, rel: 1.2, send: 0.4 });
      tone(mtof(root + T.bassRoot[bar] - 12), t, beat * 3.6, "sine", 0.16, musG, { att: 0.05, rel: 0.6 });
    }
    if (T.perc) {                                                                   // arena: bombo, platillo y bajo marcado
      if (pos % 2 === 0) { tone(110, t, 0.12, "sine", 0.3, musG, { to: 45, rel: 0.05 }); }
      if (pos % 2 === 1) noise(t, 0.05, 0.06, "highpass", 7000, 8000, musG);
      tone(mtof(root + T.bassRoot[bar] - 12), t, beat * 0.4, "sawtooth", 0.07, musG, { rel: 0.05 });
    }
    if (!T.perc && pos % 2 === 0 && Math.random() < T.arp) { const n = ch[(pos / 2 + bar) % ch.length | 0]; tone(mtof(root + n + 12), t, 0.1, "triangle", 0.08, musG, { rel: 0.5, send: 0.5 }); }       // arpegio de arpa
    if (T.perc && pos % 2 === 0) { const n = ch[(pos / 2) % ch.length | 0]; tone(mtof(root + n + 12), t, 0.1, "square", 0.025, musG, { rel: 0.1 }); }
    if (pos % 2 === 0 && Math.random() < T.mel) {                                   // melodia al azar sobre la escala
      const oct = Math.random() < 0.3 ? 24 : 12, n = T.scale[Math.floor(Math.random() * T.scale.length)], len = [0.5, 1, 1, 1.5, 2][Math.floor(Math.random() * 5)] * beat;
      tone(mtof(root + n + oct), t, len, T.lead, T.lead === "square" ? 0.04 : 0.1, musG, { att: 0.04, rel: 0.5, vib: 5.5, send: 0.55 });
    }
    if (T.bell && pos === 0 && Math.random() < 0.5) tone(mtof(root + T.scale[Math.floor(Math.random() * 5)] + 36), t + beat, 0.05, "sine", 0.06, musG, { rel: 2, send: 0.8 });
  }

  window.ArcAudio = { init, music, sfx, setMusic, setSfx, get state() { return st; }, get running() { return ctx ? ctx.state : "none"; } };
  window.addEventListener("DOMContentLoaded", () => { ui(); const a = document.getElementById("aMus"), b = document.getElementById("aSfx"); if (a) a.onclick = () => { init(); setMusic(); }; if (b) b.onclick = () => { init(); setSfx(); }; });
  ["pointerdown", "keydown"].forEach(ev => window.addEventListener(ev, () => init(), { once: false, passive: true }));
})();
