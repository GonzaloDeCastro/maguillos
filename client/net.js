// "Cable" entre la pantalla y el mundo. Todas las formas devuelven EXACTAMENTE la misma interfaz
// (send / onSnapshot / exportProfile / stop / pause), asi que el resto del cliente (dibujo, controles, menus) no cambia.
//   - local: el mundo corre dentro de esta pagina (sin conexion).
//   - host:  igual que local, pero ademas abre una SALA: otros jugadores se conectan directo a este navegador (WebRTC)
//            y este navegador corre el mundo para todos. No hace falta servidor propio.
//   - join:  entra a la sala de un amigo; manda ordenes y recibe fotos del mundo (snapshots) por la conexion.
// Para "presentarse" los navegadores usan el servidor publico y gratuito de PeerJS (solo intercambia los datos de conexion;
// el juego viaja directo entre navegadores). La libreria se carga recien cuando se usa una sala.
(function () {
  "use strict";
  const SAME = ["sp", "inv", "equip", "gear", "vis"];   // partes de "tu mago" que casi nunca cambian
  const PST = ["name", "look", "school", "team", "sub", "vis", "bot", "lvl", "maxhp"];   // partes de los otros magos que casi nunca cambian
  const PROTO = 2, PREFIX = "maguitos-", MAX_GUESTS = 4, CHUNK = 15000;
  const PEER_CDN = "https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js";
  const qs = new URLSearchParams(location.search);

  // ---------- mundo local (comun a "local" y "host") ----------
  function runWorld(profile, opts, onTick) {
    const world = new ArcSim.World(opts.seed || 1337, { mode: opts.mode || "coop" });
    const me = world.addPlayer(profile, { team: opts.mode === "team" ? (opts.team || 0) : null });
    world.populate(me);
    let listener = null, last = performance.now(), acc = 0, paused = false;
    const timer = (opts.steady ? steadyInterval : setInterval)(() => {
      const now = performance.now(); acc += Math.min(0.25, (now - last) / 1000); last = now; if (paused) acc = 0;
      while (acc >= ArcSim.TICK) { world.step(ArcSim.TICK); acc -= ArcSim.TICK; }
      const snap = world.snapshot(me.id);
      if (snap && listener) listener(JSON.parse(JSON.stringify(snap)));   // pasa por JSON, como pasaria por internet
      if (onTick) onTick(world);
    }, 33);
    return {
      world, me,
      api: {
        mode: opts.mode || "coop", id: me.id, seed: world.seed,
        send: cmd => world.command(me.id, cmd),
        onSnapshot: fn => { listener = fn; },
        exportProfile: () => world.exportProfile(me.id),
        stop: () => { if (timer && timer.stop) timer.stop(); else clearInterval(timer); }, pause: v => { paused = !!v; },
        _world: world
      }
    };
  }

  // El anfitrion no puede frenarse si cambia de pestana o minimiza (el navegador frena los setInterval a 1 por segundo):
  // el ritmo lo marca un Worker, que no se frena. Si no se puede crear, se usa setInterval comun.
  function steadyInterval(fn, ms) {
    try {
      const url = URL.createObjectURL(new Blob(["setInterval(()=>postMessage(0)," + ms + ")"], { type: "text/javascript" })), w = new Worker(url);
      w.onmessage = fn; return { stop: () => { w.terminate(); URL.revokeObjectURL(url); } };
    } catch (e) { const id = setInterval(fn, ms); return { stop: () => clearInterval(id) }; }
  }

  // ---------- transporte: mensajes de texto con troceo (los canales cortan mensajes grandes) ----------
  function framed(rawSend) {
    let seq = 0; const parts = new Map();
    return {
      send(obj) {
        const s = JSON.stringify(obj);
        if (s.length <= CHUNK) { rawSend(s); return; }
        const id = (++seq).toString(36), n = Math.ceil(s.length / CHUNK);
        for (let i = 0; i < n; i++) rawSend("#" + id + "/" + i + "/" + n + "|" + s.slice(i * CHUNK, (i + 1) * CHUNK));
      },
      recv(s, cb) {
        if (typeof s !== "string") return;
        if (s[0] !== "#") { try { cb(JSON.parse(s)); } catch (e) {} return; }
        const bar = s.indexOf("|"), [id, i, n] = s.slice(1, bar).split("/");
        let p = parts.get(id); if (!p) { p = { got: 0, list: new Array(+n) }; parts.set(id, p); }
        if (p.list[+i] === undefined) { p.list[+i] = s.slice(bar + 1); p.got++; }
        if (p.got === +n) { parts.delete(id); try { cb(JSON.parse(p.list.join(""))); } catch (e) {} }
      }
    };
  }
  // un "enlace" = una conexion con otro jugador: { send(obj), onMsg(fn), onClose(fn), busy(), close() }
  function makeLink(rawSend, rawClose, busyFn) {
    const f = framed(rawSend); let onMsg = null, onClose = null, closed = false;
    const send = o => { if (!closed) try { f.send(o); } catch (e) {} };
    return {
      send, sendFast: send, route: () => Promise.resolve(null),
      _msg: o => onMsg && onMsg(o),
      onMsg: fn => { onMsg = fn; }, onClose: fn => { onClose = fn; },
      busy: busyFn || (() => false),
      close: () => { if (!closed) { closed = true; try { rawClose(); } catch (e) {} } },
      _in: s => f.recv(s, o => onMsg && onMsg(o)),
      _closed: () => { if (closed && !onClose) return; const was = closed; closed = true; if (onClose) { const fn = onClose; onClose = null; fn(was); } }
    };
  }

  function loadPeer() {
    if (window.Peer) return Promise.resolve();
    return new Promise((ok, ko) => {
      const s = document.createElement("script"); s.src = PEER_CDN; s.async = true;
      s.onload = () => window.Peer ? ok() : ko(new Error("No se pudo preparar la conexión"));
      s.onerror = () => ko(new Error("No se pudo cargar la conexión. ¿Hay internet?"));
      document.head.appendChild(s);
    });
  }
  function peerOpts() {                                     // ?peer=host:puerto usa otro servidor de presentacion (para pruebas)
    const o = { debug: 0 }, q = qs.get("peer"); if (!q) return o;
    const [host, port] = q.split(":"); Object.assign(o, { host, port: +port || 9000, path: "/", secure: false });
    if (host === "localhost" || host === "127.0.0.1") o.config = { iceServers: [] };
    return o;
  }
  const peerErr = e => {
    const t = e && e.type;
    if (t === "peer-unavailable") return "No se encontró la sala. Puede que tu amigo la haya cerrado o que el código esté mal.";
    if (t === "unavailable-id") return "Ese código de sala ya está en uso. Probá de nuevo.";
    if (t === "network" || t === "server-error" || t === "socket-error" || t === "socket-closed") return "No se pudo conectar con el servicio de salas. Revisá tu internet.";
    if (t === "browser-incompatible") return "Este navegador no permite jugar en sala.";
    return "Falló la conexión" + (t ? " (" + t + ")" : "") + ".";
  };
  const wrapConn = conn => {
    const L = makeLink(s => conn.send(s), () => conn.close(), () => { const dc = conn.dataChannel; return (!!dc && dc.bufferedAmount > 256 * 1024) || (conn.bufferSize || 0) > 4; });
    conn.on("data", d => L._in(d)); conn.on("close", () => L._closed()); conn.on("error", () => L._closed());
    // Canal rapido para las fotos del mundo: sin orden ni reintentos. Si se pierde una, la siguiente la reemplaza
    // (en el canal seguro, un paquete perdido frena todo lo que viene detras hasta que se reenvia).
    const pc = conn.peerConnection;
    try {
      const ch = pc.createDataChannel("fotos", { negotiated: true, id: 100, ordered: false, maxRetransmits: 0 });
      ch.onmessage = ev => { let o = null; try { o = JSON.parse(ev.data); } catch (e) {} if (o) L._msg(o); };
      L.sendFast = o => {
        if (ch.readyState === "open") { const s = JSON.stringify(o); if (s.length < 60000) { if (ch.bufferedAmount < 128 * 1024) try { ch.send(s); } catch (e) {} return; } }
        L.send(o);
      };
    } catch (e) {}
    L.route = () => pc && pc.getStats ? pc.getStats().then(st => {                 // conexion directa o por un servidor intermedio
      let pair = null;
      st.forEach(r => { if (r.type === "transport" && r.selectedCandidatePairId) pair = st.get(r.selectedCandidatePairId); });
      if (!pair) st.forEach(r => { if (r.type === "candidate-pair" && r.nominated && r.state === "succeeded") pair = r; });
      if (!pair) return null; const lc = st.get(pair.localCandidateId), rc = st.get(pair.remoteCandidateId);
      return { relay: !!((lc && lc.candidateType === "relay") || (rc && rc.candidateType === "relay")) };
    }).catch(() => null) : Promise.resolve(null);
    return L;
  };
  // Transporte de prueba: ?red=local conecta pestanas del mismo navegador (BroadcastChannel), sin internet.
  const LAG = Math.min(1000, +qs.get("lag") || 0);         // ?lag=150 simula una conexion lenta (solo pruebas)
  const post = (ch, m) => LAG ? setTimeout(() => { try { ch.postMessage(m); } catch (e) {} }, LAG / 2) : ch.postMessage(m);
  const BC = {
    host(code, onLink) {
      const ch = new BroadcastChannel("maguitos-sala-" + code), links = new Map();
      ch.onmessage = ev => {
        const m = ev.data; if (!m || !m.from) return;
        if (m.k === "hi" && !links.has(m.from)) {
          const L = makeLink(s => post(ch, { to: m.from, k: "d", s }), () => { ch.postMessage({ to: m.from, k: "bye" }); links.delete(m.from); });
          links.set(m.from, L); ch.postMessage({ to: m.from, k: "ok" }); onLink(L);
        } else if (links.has(m.from)) { const L = links.get(m.from); if (m.k === "d") L._in(m.s); else if (m.k === "bye") { links.delete(m.from); L._closed(); } }
      };
      return Promise.resolve({ close: () => { for (const L of links.values()) L.close(); setTimeout(() => ch.close(), 50); } });
    },
    join(code) {
      return new Promise((ok, ko) => {
        const ch = new BroadcastChannel("maguitos-sala-" + code), me = Math.random().toString(36).slice(2); let L = null;
        ch.onmessage = ev => {
          const m = ev.data; if (!m || m.to !== me) return;
          if (m.k === "ok" && !L) { L = makeLink(s => post(ch, { from: me, k: "d", s }), () => { ch.postMessage({ from: me, k: "bye" }); setTimeout(() => ch.close(), 50); }); ok(L); }
          else if (L && m.k === "d") L._in(m.s); else if (L && m.k === "bye") L._closed();
        };
        ch.postMessage({ from: me, k: "hi" });
        setTimeout(() => { if (!L) { ch.close(); ko(new Error("No se encontró la sala.")); } }, 3000);
      });
    }
  };
  const PEER = {
    host(code, onLink) {
      return loadPeer().then(() => new Promise((ok, ko) => {
        const peer = new window.Peer(PREFIX + code, peerOpts()); let opened = false;
        peer.on("open", () => { opened = true; ok({ close: () => { try { peer.destroy(); } catch (e) {} } }); });
        peer.on("connection", conn => { conn.on("open", () => onLink(wrapConn(conn))); });
        peer.on("disconnected", () => { if (opened && !peer.destroyed) try { peer.reconnect(); } catch (e) {} });   // las conexiones ya hechas siguen; se reabre para nuevos amigos
        peer.on("error", e => { if (!opened) { try { peer.destroy(); } catch (x) {} const er = new Error(peerErr(e)); er.type = e && e.type; ko(er); } });
      }));
    },
    join(code) {
      return loadPeer().then(() => new Promise((ok, ko) => {
        const peer = new window.Peer(peerOpts()); let done = false;
        const fail = msg => { if (done) return; done = true; try { peer.destroy(); } catch (e) {} ko(new Error(msg)); };
        const to = setTimeout(() => fail("No se pudo conectar con la sala (tardó demasiado). Puede que alguna red bloquee la conexión."), 20000);
        peer.on("open", () => {
          const conn = peer.connect(PREFIX + code, { serialization: "raw", reliable: true });
          conn.on("open", () => { if (done) return; done = true; clearTimeout(to); const L = wrapConn(conn), c0 = L.close; L.close = () => { c0(); setTimeout(() => { try { peer.destroy(); } catch (e) {} }, 100); }; ok(L); });
          conn.on("error", () => fail("Falló la conexión con la sala."));
        });
        peer.on("error", e => { clearTimeout(to); fail(peerErr(e)); });
      }));
    }
  };
  const transport = () => qs.get("red") === "local" ? BC : PEER;

  const ALPHA = "abcdefghjkmnpqrstuvwxyz23456789";
  const newCode = () => { let s = ""; const r = new Uint32Array(7); crypto.getRandomValues(r); for (const v of r) s += ALPHA[v % ALPHA.length]; return s; };
  const cleanCode = s => { s = String(s || "").trim(); const m = s.match(/[?&]sala=([a-z0-9]+)/i); if (m) s = m[1]; return s.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 16); };
  function roomLink(code) {
    const u = new URL(location.href); u.search = ""; u.hash = "";
    for (const k of ["peer", "red"]) if (qs.get(k)) u.searchParams.set(k, qs.get(k));
    u.searchParams.set("sala", code); return u.toString();
  }

  const ArcNet = {
    // opts: { mode: "coop" | "dm" | "team", team: 0|1 (solo clanes), seed }
    local(profile, opts) { return runWorld(profile, opts || {}).api; },

    // Crea una sala: devuelve una promesa con la interfaz de siempre + { room, link, players(), onRoom(fn) }.
    host(profile, opts) {
      opts = Object.assign({ mode: "coop" }, opts || {}, { steady: true });
      const code = newCode(), guests = new Map();          // id del jugador -> { link, name }
      let roomFn = null; const notify = () => roomFn && roomFn(list());
      const list = () => [...guests.values()].map(g => g.name);
      const W = runWorld(profile, opts, world => {
        for (const [id, g] of guests) {
          if (g.link.busy()) continue;                      // ~30 fotos por segundo; si la conexion va lenta se espera (los eventos se juntan)
          const s = world.snapshot(id); if (!s) continue;
          // Lo que no se puede perder (eventos y cambios de equipo/aspecto) va por el canal seguro, solo cuando cambia.
          // La foto (posiciones, vida...) va por el canal rapido.
          if (s.ev.length) g.link.send({ t: "ev", ev: s.ev }); delete s.ev;
          const yd = {}; let ych = false;
          for (const k of SAME) { const j = JSON.stringify(s.you[k]); if (g.last[k] !== j) { g.last[k] = j; yd[k] = s.you[k]; ych = true; } delete s.you[k]; }
          if (ych) g.link.send({ t: "you", d: yd });
          for (const o of s.players) {
            const st = {}; for (const k of PST) { st[k] = o[k]; delete o[k]; }
            const j = JSON.stringify(st); if (g.pl.get(o.id) !== j) { g.pl.set(o.id, j); g.link.send({ t: "pl", id: o.id, d: st }); }
          }
          s.n = ++g.n; g.link.sendFast({ t: "s", s });
        }
      });
      const world = W.world;
      const onLink = link => {
        let pid = null;
        link.onMsg(m => {
          if (!m) return;
          if (m.t === "hello" && !pid) {
            if (m.v !== PROTO) { link.send({ t: "no", why: "Tu versión del juego es distinta a la de tu amigo. Recargá la página (Ctrl+F5) los dos." }); setTimeout(link.close, 300); return; }
            if (guests.size >= MAX_GUESTS) { link.send({ t: "no", why: "La sala está llena (máximo " + (MAX_GUESTS + 1) + " jugadores)." }); setTimeout(link.close, 300); return; }
            const p = world.addPlayer(m.profile || {}, {}); pid = p.id; guests.set(pid, { link, name: p.name, last: {}, pl: new Map(), st: null, n: 0 });
            link.send({ t: "welcome", id: pid, mode: world.mode });
            world.ev({ t: "msg", text: "🔗 " + p.name + " entró a la partida" }); notify();
          } else if (m.t === "c" && pid) world.command(pid, m.c);
          else if (m.t === "ping") link.send({ t: "pong", at: m.at });
          else if (m.t === "st" && pid) { const g = guests.get(pid); if (g) { g.st = { ping: m.ping | 0, ups: m.ups | 0, relay: typeof m.relay === "boolean" ? m.relay : null }; notify(); } }
        });
        link.onClose(() => {
          if (!pid) return; const g = guests.get(pid), p = world.players.get(pid); guests.delete(pid);
          if (p) { world.removePlayer(pid); world.ev({ t: "msg", text: "🔗 " + (g ? g.name : p.name) + " salió de la partida" }); }
          pid = null; notify();
        });
      };
      return transport().host(code, onLink).then(room => {
        const api = W.api, stop0 = api.stop;
        return Object.assign(api, {
          room: code, link: roomLink(code), multi: "host",
          players: list, onRoom: fn => { roomFn = fn; },
          guestStats: () => [...guests.values()].map(g => Object.assign({ name: g.name }, g.st || {})),
          pause: () => {},                                  // con amigos conectados el mundo no se detiene
          stop: () => { stop0(); for (const g of guests.values()) { g.link.send({ t: "bye" }); setTimeout(g.link.close, 150); } guests.clear(); setTimeout(room.close, 300); }
        });
      }, err => { W.api.stop(); throw err; });
    },

    // Entra a la sala de un amigo. Devuelve una promesa con la interfaz de siempre + { onEnd(fn) }.
    join(code, profile) {
      code = cleanCode(code);
      if (!code) return Promise.reject(new Error("Falta el código de la sala."));
      return transport().join(code).then(link => new Promise((ok, ko) => {
        let listener = null, last = null, ended = false, endFn = null, welcomed = false, statFn = null;
        let youSt = {}, pend = [], lastT = -1, frames = 0; const plSt = new Map(), stats = { ping: 0, ups: 0, relay: null };
        const end = why => { if (ended) return; ended = true; clearInterval(meter); link.close(); if (endFn) endFn(why); };
        const meter = setInterval(() => {                    // cada 2 s: demora (ping), fotos por segundo y tipo de conexion
          if (ended) return; stats.ups = Math.round(frames / 2); frames = 0; link.send({ t: "ping", at: performance.now() });
          link.route().then(r => { if (r) stats.relay = r.relay; link.send({ t: "st", ping: stats.ping, ups: stats.ups, relay: stats.relay }); if (statFn) statFn(stats); });
        }, 2000);
        const api = {
          mode: "coop", id: null, seed: 0, room: code, link: roomLink(code), multi: "guest",
          send: cmd => link.send({ t: "c", c: cmd }),
          onSnapshot: fn => { listener = fn; },
          onEnd: fn => { endFn = fn; }, onStats: fn => { statFn = fn; }, stats: () => stats,
          exportProfile: () => {                            // el progreso de tu mago viene en cada foto del mundo
            const y = last && last.you; if (!y) return null;
            return { name: y.name, school: y.school, sub: y.sub, look: y.look, lvl: y.lvl, xp: y.xp, gold: y.gold, bless: y.bless, kills: y.kills, deaths: y.deaths, inv: y.inv, equip: y.equip };
          },
          stop: () => { ended = true; clearInterval(meter); link.close(); }, pause: () => {}
        };
        const to = setTimeout(() => { if (!welcomed) { clearInterval(meter); link.close(); ko(new Error("La sala no respondió.")); } }, 10000);
        link.onMsg(m => {
          if (m.t === "s") {
            const s = m.s; if (s.n <= lastT || !SAME.every(k => k in youSt)) return;   // foto vieja (llego tarde) o todavia falta tu mago
            lastT = s.n; Object.assign(s.you, youSt);
            s.players = s.players.filter(o => plSt.has(o.id)).map(o => Object.assign(o, plSt.get(o.id)));
            s.ev = pend; pend = []; frames++; last = s; if (listener) listener(s);
          }
          else if (m.t === "ev") { for (const e of m.ev) pend.push(e); if (pend.length > 400) pend.splice(0, pend.length - 400); }
          else if (m.t === "you") Object.assign(youSt, m.d);
          else if (m.t === "pl") plSt.set(m.id, m.d);
          else if (m.t === "pong") stats.ping = Math.round(performance.now() - m.at);
          else if (m.t === "welcome") { welcomed = true; clearTimeout(to); api.id = m.id; api.mode = m.mode; ok(api); }
          else if (m.t === "no") { clearTimeout(to); clearInterval(meter); link.close(); ko(new Error(m.why)); }
          else if (m.t === "bye") end("Tu amigo cerró la partida.");
        });
        link.onClose(() => { if (!welcomed) { clearTimeout(to); clearInterval(meter); ko(new Error("Se cortó la conexión con la sala.")); } else end("Se perdió la conexión con la partida."); });
        link.send({ t: "hello", v: PROTO, profile });
      }));
    },
    roomFromUrl: () => cleanCode(qs.get("sala")),
    cleanCode
  };
  window.ArcNet = ArcNet;
})();
