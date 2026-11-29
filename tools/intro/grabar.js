// Graba el video de intro: abre el juego en Chrome sin ventana, con un reloj virtual, y saca cuadro por cuadro.
// node tools/intro/grabar.js <carpeta-de-trabajo> [muestra]     (muestra = 1 foto por segundo en jpg, para revisar)
// Necesita FFMPEG=<ruta a ffmpeg> para grabar. Despues: python tools/intro/armar.py <carpeta-de-trabajo>
"use strict";
const http = require("http"), fs = require("fs"), path = require("path"), { spawn } = require("child_process");
const ROOT = path.resolve(__dirname, "../.."), OUT = path.resolve(process.argv[2] || "intro-tmp"), SAMPLE = process.argv[3] === "muestra";
const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe", PORT = 8791, DPORT = 9341;
const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.mkdirSync(OUT, { recursive: true });

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".png": "image/png", ".jpg": "image/jpeg", ".mp3": "audio/mpeg", ".svg": "image/svg+xml", ".json": "application/json" };
const server = http.createServer((q, r) => {
  const rel = decodeURIComponent(q.url.split("?")[0]), file = path.join(ROOT, rel === "/" ? "index.html" : rel);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" }); fs.createReadStream(file).pipe(r);
});

// reloj virtual: el juego solo avanza cuando se lo pedimos, asi el video sale parejo aunque la captura sea lenta
const CLOCK = `(() => {
  let T = 1000, id = 1; const timers = new Map(), rafs = new Map();
  performance.now = () => T; const D0 = Date.now(); Date.now = () => D0 + T;
  window.setTimeout = (f, ms, ...a) => { timers.set(++id, { at: T + (ms || 0), f, a }); return id; };
  window.setInterval = (f, ms, ...a) => { timers.set(++id, { at: T + ms, f, a, every: Math.max(1, ms) }); return id; };
  window.clearTimeout = window.clearInterval = i => timers.delete(i);
  window.requestAnimationFrame = f => { rafs.set(++id, f); return id; }; window.cancelAnimationFrame = i => rafs.delete(i);
  HTMLMediaElement.prototype.play = () => Promise.resolve();
  let seed = 12345; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  window.__tick = ms => {
    const end = T + ms;
    for (;;) { let k = null, m = null; for (const [i, v] of timers) if (v.at <= end && (!m || v.at < m.at)) { k = i; m = v; } if (!m) break; T = Math.max(T, m.at); if (m.every) m.at += m.every; else timers.delete(k); try { m.f(...m.a); } catch (e) { console.error(e.stack || e); } }
    T = end; const q = [...rafs.values()]; rafs.clear(); for (const f of q) try { f(T); } catch (e) { console.error(e.stack || e); }
  };
  try { localStorage.clear(); localStorage.setItem("arcanos_vista", JSON.stringify({ hud: 1, map: 1, feed: 0, talk: 0 })); } catch (e) {}
})();`;

(async () => {
  await new Promise(r => server.listen(PORT, "127.0.0.1", r));
  const chrome = spawn(CHROME, ["--headless=new", "--remote-debugging-port=" + DPORT, "--user-data-dir=" + path.join(OUT, "perfil"), "--window-size=1200,758", "--hide-scrollbars", "--mute-audio", "--no-first-run", "about:blank"], { stdio: "ignore" });
  let ws, ff;
  try {
    let target; for (let i = 0; i < 60 && !target; i++) { await sleep(250); try { target = (await (await fetch(`http://127.0.0.1:${DPORT}/json`)).json()).find(t => t.type === "page"); } catch (e) {} }
    ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
    let n = 0; const wait = new Map(), errors = [];
    ws.onmessage = ev => {
      const m = JSON.parse(ev.data);
      if (m.id) { const w = wait.get(m.id); wait.delete(m.id); m.error ? w.j(new Error(m.error.message)) : w.r(m.result); }
      else if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails.exception && m.params.exceptionDetails.exception.description);
      else if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") errors.push(m.params.args.map(a => a.value || a.description).join(" "));
    };
    const send = (method, params) => new Promise((r, j) => { wait.set(++n, { r, j }); ws.send(JSON.stringify({ id: n, method, params: params || {} })); });
    const js = async expr => { const r = await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception.description); return r.result.value; };
    await send("Page.enable"); await send("Runtime.enable");
    await send("Emulation.setDeviceMetricsOverride", { width: 1200, height: 758, deviceScaleFactor: 1, mobile: false });
    await send("Page.addScriptToEvaluateOnNewDocument", { source: CLOCK });
    await send("Page.navigate", { url: `http://127.0.0.1:${PORT}/index.html?grabando=1` });
    await sleep(2500);
    for (let i = 0; i < 100; i++) { await js("__tick(100)"); await sleep(40); if (await js("!!window.ARC && !document.getElementById('menu').hidden && document.getElementById('menuBody').innerHTML.length > 0")) break; }
    await js(fs.readFileSync(path.join(__dirname, "director.js"), "utf8"));
    await js("window.__d = IntroDirector(); 0"); await sleep(500);
    const total = await js("__d.total()");
    if (!SAMPLE) {
      ff = spawn(process.env.FFMPEG, ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", "30", "-i", "-", "-c:v", "libx264", "-preset", "slow", "-crf", "24", "-pix_fmt", "yuv420p", path.join(OUT, "mudo.mp4")], { stdio: ["pipe", "inherit", "inherit"] });
    }
    let count = 0, lastScene = -1;
    for (;;) {
      const st = await js("(() => { const s = __d.before(); if (!s) return null; __tick(1000 / 30); __d.after(); return s; })()");
      if (!st) break;
      if (st.scene !== lastScene) { lastScene = st.scene; console.log("escena", st.scene, "cuadro", count, "/", total); }
      if (!st.capture) continue;
      const keep = !SAMPLE || count % 30 === 20;
      if (keep) {
        const shot = Buffer.from((await send("Page.captureScreenshot", { format: "jpeg", quality: SAMPLE ? 80 : 94, clip: { x: 0, y: 4, width: 1200, height: 750, scale: 1 } })).data, "base64");
        if (SAMPLE) fs.writeFileSync(path.join(OUT, "m" + String(count).padStart(5, "0") + ".jpg"), shot);
        else { if (!ff.stdin.write(shot)) await new Promise(r => ff.stdin.once("drain", r)); if (count % 150 === 75) fs.writeFileSync(path.join(OUT, "v" + count + ".jpg"), shot); }
      }
      count++;
    }
    const events = await js("__d.log");
    fs.writeFileSync(path.join(OUT, "sonidos.json"), JSON.stringify({ dur: count / 30, events }));
    if (ff) { ff.stdin.end(); await new Promise(r => ff.on("close", r)); }

    // banda de efectos: los mismos sonidos del juego, generados fuera de tiempo real, mas golpes y coros de pelicula
    const wav = await js(`(${renderSfx.toString()})(${JSON.stringify(events.filter(e => e.k === "sfx"))}, ${count / 30})`);
    fs.writeFileSync(path.join(OUT, "efectos.wav"), Buffer.from(wav, "base64"));
    console.log("cuadros:", count, "errores:", errors.length); for (const e of [...new Set(errors)].slice(0, 12)) console.log("  ", e);
  } finally {
    if (ws) ws.close(); chrome.kill(); server.close();
  }
})().catch(e => { console.error(e); process.exit(1); });

// corre dentro de la pagina
async function renderSfx(events, dur) {
  const SR = 44100; let T = 0;
  const off = new OfflineAudioContext(2, Math.ceil(SR * (dur + 0.5)), SR);
  Object.defineProperty(off, "currentTime", { get: () => T });
  const AC = window.AudioContext; window.AudioContext = function () { return off; };
  const src = await (await fetch("client/audio.js?otra=1")).text();
  new Function(src)(); const A = window.ArcAudio; A.init(); window.AudioContext = AC;

  const out = off.createGain(); out.gain.value = 0.9; out.connect(off.destination);
  const noiseBuf = off.createBuffer(1, SR * 3, SR), nd = noiseBuf.getChannelData(0); let s = 7; for (let i = 0; i < nd.length; i++) { s = (s * 16807) % 2147483647; nd[i] = s / 1073741823 - 1; }
  const env = (t, att, hold, rel, vol) => { const g = off.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.setValueAtTime(vol, t + att + hold); g.gain.exponentialRampToValueAtTime(0.0001, t + att + hold + rel); g.connect(out); return g; };
  const osc = (type, f0, f1, t, len, dest) => { const o = off.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); o.connect(dest); o.start(t); o.stop(t + len + 0.05); };
  const noise = (type, f0, f1, t, len, dest) => { const n = off.createBufferSource(); n.buffer = noiseBuf; n.loop = true; const f = off.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len); n.connect(f); f.connect(dest); n.start(t); n.stop(t + len); };
  const BIG = {
    boom: t => { osc("sine", 90, 28, t, 1.8, env(t, 0.01, 0.1, 1.7, 0.8)); noise("lowpass", 1400, 60, t, 1.4, env(t, 0.005, 0.05, 1.3, 0.55)); },
    hitbig: t => { osc("sine", 140, 40, t, 0.6, env(t, 0.005, 0.02, 0.55, 0.45)); noise("lowpass", 3000, 200, t, 0.4, env(t, 0.005, 0, 0.38, 0.25)); },
    whoosh: t => { const a = Math.max(0, t - 0.18); noise("bandpass", 250, 3800, a, 0.55, env(a, 0.18, 0, 0.35, 0.3)); },
    roar: t => { const g = env(t, 0.15, 0.7, 0.8, 0.22); osc("sawtooth", 85, 45, t, 1.7, g); osc("sawtooth", 91, 52, t, 1.7, g); noise("lowpass", 600, 180, t, 1.6, env(t, 0.2, 0.5, 0.8, 0.3)); },
    drone: t => { const g = env(t, 1.5, 2.5, 1.2, 0.07); for (const f of [55, 55.6, 82.5, 110.4]) osc("sawtooth", f, f * 1.005, t, 5.3, g); },
    choir: t => { for (const f of [220, 261.6, 329.6, 440]) for (const d of [0.996, 1.004]) osc("triangle", f * d, f * d, t, 5.8, env(t, 1.4, 2.6, 1.7, 0.022)); }
  };
  for (const e of events.slice().sort((a, b) => a.t - b.t)) { T = e.t; if (BIG[e.n]) BIG[e.n](e.t); else A.sfx(e.n); }
  const buf = await off.startRendering(), n = buf.length, v = new DataView(new ArrayBuffer(44 + n * 4));
  const str = (o, x) => { for (let i = 0; i < x.length; i++) v.setUint8(o + i, x.charCodeAt(i)); };
  str(0, "RIFF"); v.setUint32(4, 36 + n * 4, true); str(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, SR, true); v.setUint32(28, SR * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); str(36, "data"); v.setUint32(40, n * 4, true);
  for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < n; i++) v.setInt16(44 + i * 4 + c * 2, Math.max(-1, Math.min(1, d[i])) * 32767, true); }
  const bytes = new Uint8Array(v.buffer); let bin = ""; for (let i = 0; i < bytes.length; i += 32768) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768));
  return btoa(bin);
}
