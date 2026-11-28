// Mapa del mundo: pergamino ilustrado por codigo con todas las zonas, su nivel y viaje directo.
// ArcWorldMap.open(estado, viajar) / .close()  ·  estado = { z, lvl }
(function () {
  "use strict";
  const D = ArcData, W = 960, H = 600, $ = id => document.getElementById(id);
  // z = zona del mundo; "dun" es la mazmorra (se entra por el portal de la base)
  const PLACES = [
    { id: 0,     z: 0, x: 170, y: 262, r: 105, icon: "🏰", name: "Mundo común", lv: [1, 7],   land: "grass",   desc: "La base segura y los campos de alrededor: ideal para empezar.", mobs: ["slime", "lobo", "esqueleto"] },
    { id: "dun", z: 0, x: 118, y: 400, r: 48,  icon: "🌀", name: "Mazmorra",    lv: [6, 10],  land: "ruins",   desc: "Para grupos de 2 a 4 magos, con un jefe al final. El líder puede entrar desde acá.", mobs: ["fuegoel", "hieloel", "sombra", "raiz", "boss"] },
    { id: 3,     z: 3, x: 292, y: 106, r: 80,  icon: "❄️", land: "snow",    desc: "Nieve, pinos y lagos helados. El fuego manda acá." },
    { id: 4,     z: 4, x: 285, y: 412, r: 78,  icon: "🐸", land: "swamp",   desc: "Barro y agua estancada: cuidado con quedar arrinconado." },
    { id: 2,     z: 2, x: 408, y: 262, r: 84,  icon: "💀", land: "ash",     desc: "Ceniza, árboles muertos y lava. Caballeros al este." },
    { id: 5,     z: 5, x: 530, y: 398, r: 86,  icon: "🌵", land: "desert",  desc: "Dunas abiertas, escorpiones y momias que despiertan." },
    { id: 6,     z: 6, x: 510, y: 122, r: 80,  icon: "💎", land: "cave",    desc: "Cavernas de cristal: murciélagos veloces y gólems durísimos." },
    { id: 7,     z: 7, x: 636, y: 252, r: 80,  icon: "🪦", land: "grave",   desc: "Un bosque de lápidas donde las almas no descansan." },
    { id: 8,     z: 8, x: 788, y: 368, r: 90,  icon: "🌋", land: "volcano", desc: "Ríos de lava, gólems de magma y los primeros dragones." },
    { id: 9,     z: 9, x: 790, y: 116, r: 90,  icon: "👁️", land: "abyss",   desc: "El fin del mundo. Solo para magos casi al máximo." }
  ];
  const PATHS = [[0, 3], [0, 4], [0, 2], [0, "dun"], [3, 6], [2, 5], [2, 7], [6, 7], [5, 8], [7, 8], [7, 9]];
  for (const p of PLACES) if (p.z >= 2) { const z = D.ZONES[p.z]; p.name = z.name; p.lv = z.lv.split("-").map(Number); p.mobs = z.mobs; }
  const byId = id => PLACES.find(p => p.id === id);

  const LAND = { grass: ["#7cae4e", "#5e8f3a"], ruins: ["#8a8070", "#645c50"], snow: ["#eef4fb", "#b8cce4"], swamp: ["#6d7c40", "#4c5a2c"], ash: ["#7a6a70", "#54464e"],
    desert: ["#e8c878", "#c49a50"], cave: ["#8a86b0", "#5c5888"], grave: ["#5c7064", "#3c4e46"], volcano: ["#6a3a30", "#45221e"], abyss: ["#4a2c6a", "#241240"] };

  let painted = null;
  function paint() {
    if (painted) return painted;
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const g = cv.getContext("2d"), rnd = D.mulberry32(7);
    const ell = (x, y, rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
    const poly = (c, pts) => { g.fillStyle = c; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill(); };
    const blob = (x, y, rx, ry, jag) => { g.beginPath(); const n = 40; for (let i = 0; i <= n; i++) { const a = i % n / n * 6.2832, k = 1 + (D.hash2(i % n, Math.round(x + y), 5) - 0.5) * jag; const px = x + Math.cos(a) * rx * k, py = y + Math.sin(a) * ry * k; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.closePath(); };
    // mar
    const sea = g.createRadialGradient(W / 2, H / 2, 100, W / 2, H / 2, 600); sea.addColorStop(0, "#4a8ab8"); sea.addColorStop(1, "#1c3a62"); g.fillStyle = sea; g.fillRect(0, 0, W, H);
    g.strokeStyle = "rgba(255,255,255,.18)"; g.lineWidth = 1.5;
    for (let i = 0; i < 220; i++) { const x = rnd() * W, y = rnd() * H; g.beginPath(); g.arc(x, y, 5, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); }
    // continente: orilla clara, playa y tierra
    const coast = (grow, color) => { g.fillStyle = color; for (const p of PLACES) { blob(p.x, p.y, p.r * 1.12 + grow, p.r * 0.9 + grow, 0.22); g.fill(); } for (const [a, b] of PATHS) { const A = byId(a), B = byId(b); g.strokeStyle = color; g.lineCap = "round"; g.lineWidth = 78 + grow * 2; g.beginPath(); g.moveTo(A.x, A.y); g.lineTo(B.x, B.y); g.stroke(); } };
    coast(16, "rgba(170,225,235,.35)"); coast(8, "#e6d3a0"); coast(0, "#93a860");
    // cada region con su color
    for (const p of PLACES) { const [c, d] = LAND[p.land]; g.save(); g.shadowColor = c; g.shadowBlur = 22; blob(p.x, p.y, p.r, p.r * 0.78, 0.3); g.fillStyle = c; g.fill(); g.restore();
      for (let i = 0; i < p.r * 2; i++) { const a = rnd() * 6.28, k = Math.sqrt(rnd()); g.fillStyle = i % 2 ? d : "rgba(255,255,255,.16)"; g.fillRect(p.x + Math.cos(a) * k * p.r * 0.92, p.y + Math.sin(a) * k * p.r * 0.7, 3, 2); } }
    // adornos de cada region
    const shadow = (x, y, rx) => ell(x, y + 1, rx, rx * 0.3, "rgba(0,0,0,.28)");
    const tree = (x, y, s, c) => { shadow(x, y, 8 * s); g.fillStyle = "#5a3a20"; g.fillRect(x - 1.5 * s, y - 6 * s, 3 * s, 6 * s); ell(x, y - 10 * s, 7 * s, 7 * s, c); ell(x - 2 * s, y - 12 * s, 3 * s, 3 * s, "rgba(255,255,255,.25)"); };
    const pine = (x, y, s) => { shadow(x, y, 8 * s); for (let i = 0; i < 3; i++) poly("#2c6a58", [[x, y - (22 - i * 5) * s], [x + (5 + i * 2) * s, y - (11 - i * 5) * s], [x - (5 + i * 2) * s, y - (11 - i * 5) * s]]); poly("#fff", [[x, y - 22 * s], [x + 3 * s, y - 16 * s], [x - 3 * s, y - 16 * s]]); };
    const mountain = (x, y, s, rock, cap) => { shadow(x, y, 24 * s); poly(rock, [[x - 26 * s, y], [x, y - 38 * s], [x + 26 * s, y]]); poly("rgba(0,0,0,.25)", [[x, y - 38 * s], [x + 26 * s, y], [x + 4 * s, y]]); poly(cap, [[x - 9 * s, y - 25 * s], [x, y - 38 * s], [x + 9 * s, y - 25 * s], [x + 3 * s, y - 28 * s], [x - 2 * s, y - 23 * s]]); };
    const cactus = (x, y, s) => { shadow(x, y, 7 * s); g.strokeStyle = "#3a8a4a"; g.lineCap = "round"; g.lineWidth = 4 * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 18 * s); g.moveTo(x, y - 8 * s); g.lineTo(x - 7 * s, y - 9 * s); g.lineTo(x - 7 * s, y - 15 * s); g.moveTo(x, y - 11 * s); g.lineTo(x + 7 * s, y - 12 * s); g.lineTo(x + 7 * s, y - 17 * s); g.stroke(); };
    const crystal = (x, y, s, c) => { shadow(x, y, 7 * s); poly(c, [[x, y - 22 * s], [x + 6 * s, y - 10 * s], [x + 3 * s, y], [x - 3 * s, y], [x - 6 * s, y - 10 * s]]); poly("rgba(255,255,255,.55)", [[x, y - 22 * s], [x + 1, y], [x - 3 * s, y], [x - 6 * s, y - 10 * s]]); };
    const tomb = (x, y, s) => { shadow(x, y, 7 * s); g.fillStyle = "#b8bcc0"; g.beginPath(); g.moveTo(x - 5 * s, y); g.lineTo(x - 5 * s, y - 9 * s); g.arc(x, y - 9 * s, 5 * s, Math.PI, 0); g.lineTo(x + 5 * s, y); g.fill(); g.fillStyle = "#5a6068"; g.fillRect(x - 1, y - 11 * s, 2, 7 * s); g.fillRect(x - 3 * s, y - 9 * s, 6 * s, 2); };
    const dead = (x, y, s) => { shadow(x, y, 7 * s); g.strokeStyle = "#2c242c"; g.lineWidth = 2.5 * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 17 * s); g.moveTo(x, y - 8 * s); g.lineTo(x - 7 * s, y - 15 * s); g.moveTo(x, y - 11 * s); g.lineTo(x + 7 * s, y - 18 * s); g.stroke(); };
    const around = (p, n, fn) => { const pts = []; for (let i = 0, t = 0; i < n && t < 400; t++) { const a = rnd() * 6.28, k = 0.25 + Math.sqrt(rnd()) * 0.7, x = p.x + Math.cos(a) * k * p.r, y = p.y + Math.sin(a) * k * p.r * 0.7 + 8; if (pts.some(q => Math.hypot(q[0] - x, q[1] - y) < 17)) continue; pts.push([x, y]); i++; } pts.sort((a, b) => a[1] - b[1]).forEach(([x, y], i) => fn(x, y, 0.75 + rnd() * 0.4, i)); };
    // caminos punteados (debajo de los adornos)
    g.setLineDash([3, 9]); g.lineCap = "round";
    for (const [a, b] of PATHS) { const A = byId(a), B = byId(b), mx = (A.x + B.x) / 2 + (B.y - A.y) * 0.12, my = (A.y + B.y) / 2 - (B.x - A.x) * 0.12;
      for (const [w, c] of [[8, "rgba(60,36,16,.55)"], [4, "#f4e0ac"]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(A.x, A.y); g.quadraticCurveTo(mx, my, B.x, B.y); g.stroke(); } }
    g.setLineDash([]);
    around(byId(0), 20, (x, y, s, i) => tree(x, y, s, i % 3 ? "#3f8434" : "#559a40"));
    around(byId("dun"), 6, (x, y, s) => { shadow(x, y, 8); g.fillStyle = "#a8a096"; g.fillRect(x - 3, y - 16 * s, 6, 16 * s); g.fillStyle = "#c8c0b4"; g.fillRect(x - 5, y - 18 * s, 10, 3); });
    around(byId(3), 13, (x, y, s, i) => i % 4 === 1 ? mountain(x, y, s * 0.9, "#8aa0bc", "#ffffff") : pine(x, y, s));
    around(byId(4), 13, (x, y, s, i) => i % 3 ? tree(x, y, s, "#33501f") : ell(x, y, 13 * s, 5 * s, "#3a6a5c"));
    around(byId(2), 11, (x, y, s, i) => i % 4 === 2 ? (ell(x, y, 12 * s, 5 * s, "#d84a10"), ell(x - 2, y - 1, 6 * s, 2 * s, "#ffb030")) : dead(x, y, s));
    around(byId(5), 11, (x, y, s, i) => i % 3 === 0 ? (shadow(x, y, 18), poly("#d8b060", [[x - 18 * s, y], [x, y - 20 * s], [x + 18 * s, y]]), poly("#b8903c", [[x, y - 20 * s], [x + 18 * s, y], [x + 2, y]])) : cactus(x, y, s));
    around(byId(6), 12, (x, y, s, i) => i % 3 === 0 ? mountain(x, y, s * 0.85, "#6a648c", "#a8a0d0") : crystal(x, y, s, i % 2 ? "#6ad8e8" : "#c080ff"));
    around(byId(7), 14, (x, y, s, i) => i % 3 === 0 ? dead(x, y, s * 1.1) : tomb(x, y, s));
    const v = byId(8); around(v, 7, (x, y, s) => mountain(x, y, s * 0.8, "#4a2a28", "#8a3a20"));
    mountain(v.x, v.y + 18, 2, "#5a2a24", "#ff7a1a"); g.strokeStyle = "#ff8a20"; g.lineWidth = 4; g.beginPath(); g.moveTo(v.x - 2, v.y - 50); g.quadraticCurveTo(v.x - 14, v.y - 20, v.x - 4, v.y + 18); g.stroke();
    for (let i = 0; i < 5; i++) ell(v.x + 6 + i * 7, v.y - 66 - i * 9, 7 + i * 2, 6 + i, "rgba(70,60,70," + (0.7 - i * 0.12) + ")");
    const a = byId(9); for (let i = 5; i > 0; i--) ell(a.x, a.y + 4, i * 12, i * 6.5, i % 2 ? "#1a0a30" : "#6a30a8");
    around(a, 9, (x, y, s) => crystal(x, y, s, "#8a3ae0"));
    // islotes, barco y monstruo marino
    for (const [x, y, r] of [[60, 70, 16], [915, 250, 13], [640, 505, 18], [40, 500, 12], [920, 430, 11]]) { ell(x, y, r + 6, (r + 6) * 0.55, "#e6d3a0"); ell(x, y - 2, r, r * 0.5, "#7cae4e"); tree(x, y - 2, 0.6, "#3f8434"); }
    poly("#7a4a24", [[868, 500], [930, 500], [918, 515], [880, 515]]); g.fillStyle = "#4a2c14"; g.fillRect(897, 462, 3, 38); poly("#f4ecd8", [[901, 464], [926, 494], [901, 494]]); poly("#d8ccb0", [[895, 470], [876, 494], [895, 494]]);
    g.save(); g.translate(240, -500); g.strokeStyle = "#2c8a7a"; g.lineWidth = 9; g.lineCap = "round"; for (const x of [370, 398, 426]) { g.beginPath(); g.arc(x, 540, 11, Math.PI, 0); g.stroke(); } g.beginPath(); g.moveTo(437, 540); g.quadraticCurveTo(452, 505, 470, 520); g.stroke(); ell(470, 521, 9, 7, "#2c8a7a"); ell(473, 519, 2, 2, "#ffe040"); g.restore();
    // rosa de los vientos
    const rx = 62, ry = 538; ell(rx, ry, 34, 34, "rgba(244,224,172,.85)"); for (let i = 0; i < 8; i++) { const an = i * Math.PI / 4, L = i % 2 ? 18 : 31; poly(i % 2 ? "#8a6a3a" : "#7a2a1a", [[rx + Math.cos(an) * L, ry + Math.sin(an) * L], [rx + Math.cos(an + 1.57) * 5, ry + Math.sin(an + 1.57) * 5], [rx + Math.cos(an - 1.57) * 5, ry + Math.sin(an - 1.57) * 5]]); }
    ell(rx, ry, 4, 4, "#ffe27a"); g.fillStyle = "#fff6d8"; g.font = "bold 13px Georgia, serif"; g.textAlign = "center"; g.fillText("N", rx, ry - 38);
    // marco de pergamino
    const vg = g.createRadialGradient(W / 2, H / 2, 260, W / 2, H / 2, 580); vg.addColorStop(0, "rgba(60,30,0,0)"); vg.addColorStop(1, "rgba(40,18,0,.55)"); g.fillStyle = vg; g.fillRect(0, 0, W, H);
    g.strokeStyle = "#caa45a"; g.lineWidth = 8; g.strokeRect(4, 4, W - 8, H - 8); g.strokeStyle = "#6a4a1a"; g.lineWidth = 2; g.strokeRect(11, 11, W - 22, H - 22);
    return (painted = cv);
  }

  let state = null, travel = null, sel = null, built = false;
  const here = p => p.id === (state.inDun ? "dun" : state.z);
  const grade = p => state.lvl < p.lv[0] - 1 ? "hard" : state.lvl > p.lv[1] + 1 ? "easy" : "ok";
  const GRADE = { hard: "Peligroso para tu nivel", ok: "Ideal para tu nivel", easy: "Fácil para vos" };
  function build() {
    if (built) return; built = true;
    const box = $("worldBox"), cv = $("worldCv"); cv.width = W; cv.height = H; cv.getContext("2d").drawImage(paint(), 0, 0);
    for (const p of PLACES) {
      const b = document.createElement("button"); b.className = "wpin"; b.dataset.id = p.id; b.style.left = p.x / W * 100 + "%"; b.style.top = (p.y + (p.id === "dun" ? 14 : 28)) / H * 100 + "%";
      b.innerHTML = `<i>${p.icon}</i><b>${p.name}</b><small>Nivel ${p.lv[0]} a ${p.lv[1]}</small>`;
      b.addEventListener("click", () => { sel = p.id; render(); }); box.appendChild(b);
    }
    $("worldGo").addEventListener("click", () => { const p = byId(sel); if (p) travel(p.id === "dun" ? "dun" : p.z); });
  }
  function render() {
    for (const b of $("worldBox").querySelectorAll(".wpin")) { const p = PLACES.find(q => String(q.id) === b.dataset.id); b.className = "wpin " + grade(p) + (p.id === sel ? " sel" : "") + (here(p) ? " here" : ""); }
    const p = byId(sel), names = [...new Set(p.mobs.map(m => D.MOBS[m].n))].join(", ");
    $("worldInfo").innerHTML = `<b>${p.icon} ${p.name}</b> <span class="lv">Nivel ${p.lv[0]} a ${p.lv[1]}</span> <em class="${grade(p)}">${GRADE[grade(p)]}</em><div>${p.desc}</div><small>Monstruos: ${names}</small>`;
    const go = $("worldGo"); go.textContent = p.id === "dun" ? "Entrar con tu grupo" : here(p) ? (p.z ? "Volver a la entrada" : "Volver a la base") : "Viajar";
    go.disabled = !!state.dead;
  }
  window.ArcWorldMap = {
    PLACES,
    open(st, onTravel) { state = st; travel = onTravel; build(); sel = st.inDun ? "dun" : st.z; $("world").hidden = false; $("worldLvl").textContent = "Tu nivel: " + st.lvl; render(); },
    close() { $("world").hidden = true; }
  };
})();
