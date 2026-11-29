// Director del video de intro. Lo inyecta grabar.js dentro del juego: escenas inventadas (dibujadas en un lienzo
// encima) y partidas del juego real manejadas solas. Todo avanza cuadro por cuadro con el reloj virtual.
window.IntroDirector = function () {
  "use strict";
  const W = 1200, H = 750, FPS = 30, D = ArcData, TS = D.TS;
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  cv.style.cssText = "position:fixed;left:0;top:4px;width:1200px;height:750px;z-index:9999;pointer-events:none";
  document.body.appendChild(cv);
  const g = cv.getContext("2d");
  const css = document.createElement("style");
  css.textContent = "#help,#hint,#feed,#audioBtns,#chatIn,#talkBox,#talkBtn,#invBtn,#partyBtn,#powBtn,#worldBtn,#castBar,#lvlB,#flash,#who,#ctx,#duelReq{display:none!important}";
  document.head.appendChild(css);

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };
  const rnd = (i, s) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
  const log = [];                                            // sonidos: {t, k: "sfx"|"voz", n}
  let now = 0;                                               // segundos de video
  const snd = n => log.push({ t: now, k: "sfx", n });
  const sfx0 = ArcAudio.sfx; ArcAudio.sfx = n => { if (live) snd(n); };
  ArcAudio.music = () => {};
  ArcVoice.shout = (school, name, o) => { const f = ((window.ArcVoiceList || {})[school] || {})[name]; if (live && o.mine && f && now - lastVoice > 2.2) { lastVoice = now; log.push({ t: now, k: "voz", n: f }); } };
  ArcVoice.talk = () => {};
  let live = false, lastVoice = -9;

  // ---------- ayudas de dibujo ----------
  function text(s, x, y, size, color, o) {
    o = o || {}; g.save(); g.globalAlpha *= o.a === undefined ? 1 : o.a; g.textAlign = o.al || "center"; g.textBaseline = "middle";
    g.font = (o.it ? "italic " : "") + (o.w || 700) + " " + size + "px Georgia, serif"; if (o.sp) g.letterSpacing = o.sp + "px";
    g.shadowColor = o.glow || "rgba(0,0,0,.9)"; g.shadowBlur = o.glow ? 26 : 10; g.lineJoin = "round"; g.lineWidth = Math.max(3, size / 11); g.strokeStyle = "rgba(10,4,20,.85)";
    g.strokeText(s, x, y); g.fillStyle = color; g.fillText(s, x, y); if (o.glow) g.fillText(s, x, y); g.restore();
  }
  const inOut = (t, d, f) => Math.min(ease(t / (f || 0.5)), ease((d - t) / (f || 0.5)));
  function bars() { g.fillStyle = "#000"; g.fillRect(0, 0, W, 54); g.fillRect(0, H - 54, W, 54); }
  function vignette(a) { const gr = g.createRadialGradient(W / 2, H / 2, 200, W / 2, H / 2, 760); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(0,0,0," + (a || 0.75) + ")"); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
  function glow(x, y, r, color, a) { g.save(); g.globalCompositeOperation = "lighter"; g.globalAlpha = a; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, color); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); }
  function sky(top, mid, bot) { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, top); gr.addColorStop(0.6, mid); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
  function stars(t) { for (let i = 0; i < 170; i++) { g.globalAlpha = 0.3 + 0.6 * Math.abs(Math.sin(t * (0.5 + rnd(i, 3)) + i)); g.fillStyle = "#fff"; const s = rnd(i, 4) > 0.9 ? 3 : 2; g.fillRect(rnd(i, 1) * W, rnd(i, 2) * H * 0.65, s, s); } g.globalAlpha = 1; }
  function ridge(base, amp, color, off, seed) {
    g.fillStyle = color; g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W + 12; x += 12) { const u = (x + off) / 90, i = Math.floor(u), f = u - i, v = rnd(i, seed) * (1 - f) + rnd(i + 1, seed) * f; g.lineTo(x, base - v * amp - rnd(Math.floor((x + off) / 12), seed + 9) * 8); }
    g.lineTo(W, H); g.fill();
  }
  function tower(x, y, s, lit) {
    g.fillStyle = "#07040f";
    const spire = (dx, w, h) => { g.fillRect(x + dx * s - w * s / 2, y - h * s, w * s, h * s); g.beginPath(); g.moveTo(x + dx * s - w * s * 0.8, y - h * s); g.lineTo(x + dx * s, y - (h + w * 1.7) * s); g.lineTo(x + dx * s + w * s * 0.8, y - h * s); g.fill(); };
    spire(0, 34, 190); spire(-40, 20, 110); spire(42, 22, 135); spire(-66, 14, 66); spire(68, 14, 72);
    for (const [dx, dy] of [[0, 160], [0, 120], [-40, 82], [42, 100], [0, 70], [42, 60]]) { g.fillStyle = lit; g.fillRect(x + (dx - 3) * s, y - dy * s, 6 * s, 11 * s); glow(x + dx * s, y - (dy - 5) * s, 22 * s, lit, 0.35); }
  }
  function mage(school, x, y, s, t, o) {
    o = o || {};
    ArcPixel.draw(g, school, LOOK[school], VIS[school] || {}, { x, y, dir: o.dir || "down", t: t * 1000, moving: !!o.moving, cast: !!o.cast, scale: s });
  }
  const LOOK = { fuego: { s: 1, e: 1, es: 0, hs: 1, hc: 0, b: 1, sk: 1 }, hielo: { s: 0, e: 0, es: 0, hs: 1, hc: 3, b: 1, sk: 1 }, oscuridad: { s: 0, e: 2, es: 0, hs: 1, hc: 0, b: 0, sk: 1 }, luz: { s: 1, e: 0, es: 0, hs: 1, hc: 2, b: 1, sk: 1 }, druida: { s: 2, e: 3, es: 0, hs: 1, hc: 1, b: 1, sk: 1 } };
  const VIS = {};
  const SCH = ["fuego", "hielo", "oscuridad", "luz", "druida"];
  const COL = k => D.SCHOOLS[k].color, GLOW = k => D.SCHOOLS[k].glow;

  // particulas propias de cada escuela (todas calculadas a partir del tiempo)
  function magic(school, x, y, t, power) {
    const c = COL(school), c2 = GLOW(school), n = Math.round(90 * power);
    g.save(); g.globalCompositeOperation = "lighter";
    for (let i = 0; i < n; i++) {
      const life = 0.8 + rnd(i, 5) * 1.2, p = ((t + rnd(i, 6) * life) % life) / life, a = rnd(i, 7) * 6.283;
      let px, py, s = 3 + rnd(i, 8) * 7;
      if (school === "fuego") { px = x + (rnd(i, 9) - 0.5) * 330 * (1 - p * 0.5) + Math.sin(t * 4 + i) * 14; py = y + 40 - p * (200 + rnd(i, 10) * 260); }
      else if (school === "hielo") { px = x + (rnd(i, 9) - 0.5) * 560 + Math.sin(t * 1.5 + i) * 30 + p * 80; py = y - 430 + p * 500; }
      else if (school === "oscuridad") { const r = (1 - p) * (120 + rnd(i, 9) * 240); px = x + Math.cos(a + p * 3) * r; py = y - 120 + Math.sin(a + p * 3) * r * 0.6; }
      else if (school === "luz") { px = x + (rnd(i, 9) - 0.5) * 300; py = y + 20 - p * (260 + rnd(i, 10) * 220); s *= 0.8; }
      else { const r = 80 + rnd(i, 9) * 200; px = x + Math.cos(a + t * 1.4) * r; py = y - 30 - p * 300 + Math.sin(a + t * 1.4) * r * 0.25; }
      g.globalAlpha = Math.sin(p * Math.PI) * 0.85; g.fillStyle = i % 3 ? c : c2;
      g.save(); g.translate(px, py); if (school === "hielo" || school === "druida") g.rotate(a + t * 2);
      if (school === "druida") { g.beginPath(); g.ellipse(0, 0, s * 1.3, s * 0.55, 0, 0, 7); g.fill(); }
      else if (school === "hielo") { g.fillRect(-s, -1.5, s * 2, 3); g.fillRect(-1.5, -s, 3, s * 2); }
      else g.fillRect(-s / 2, -s / 2, s, s);
      g.restore();
    }
    g.restore();
    if (school === "luz") for (let i = 0; i < 5; i++) { g.save(); g.globalCompositeOperation = "lighter"; g.translate(x, -80); g.rotate((i - 2) * 0.2 + Math.sin(t * 0.7 + i) * 0.05); g.globalAlpha = 0.09 * power; g.fillStyle = c2; g.beginPath(); g.moveTo(-8, 0); g.lineTo(8, 0); g.lineTo(60, 900); g.lineTo(-60, 900); g.fill(); g.restore(); }
  }
  function runeRing(x, y, rx, color, t, a) {
    g.save(); g.translate(x, y); g.scale(1, 0.3); g.globalAlpha = a; g.strokeStyle = color; g.shadowColor = color; g.shadowBlur = 20; g.lineWidth = 5;
    for (const r of [rx, rx * 0.82]) { g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); }
    g.rotate(t * 0.7); for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.strokeRect(rx * 0.86, -9, 18, 18); }
    g.restore();
  }
  function monster(type, fr, x, y, s, o) {
    o = o || {}; const im = ArcRender.mob(type, fr), w = im.width * s, h = im.height * s;
    let src = im;
    if (o.dark) { src = document.createElement("canvas"); src.width = im.width; src.height = im.height; const c = src.getContext("2d"); c.drawImage(im, 0, 0); c.globalCompositeOperation = "source-atop"; c.globalAlpha = o.dark; c.fillStyle = "#0a0316"; c.fillRect(0, 0, im.width, im.height); }
    g.save(); g.imageSmoothingEnabled = false; g.translate(x, y); if (o.flip) g.scale(-1, 1); g.drawImage(src, -w / 2, -h, w, h); g.restore();
  }

  // ---------- escenas inventadas ----------
  function sHistoria(t, d) {
    const k = t / d;
    sky("#05030f", "#1c1240", "#4a2860"); stars(t);
    glow(900, 170, 220, "#cfd8ff", 0.35); g.fillStyle = "#eef0ff"; g.beginPath(); g.arc(900, 170, 62, 0, 7); g.fill(); g.fillStyle = "#c8ccec"; for (const [x, y, r] of [[880, 152, 13], [918, 188, 18], [925, 145, 8]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    ridge(540 + 30 * (1 - k), 190, "#2a1a4a", t * 8, 11); tower(600, 560, 1.2 + k * 0.35, "#ffd45a"); ridge(620, 130, "#170e2e", t * 18, 23); ridge(700, 90, "#0a0618", t * 34, 37);
    for (let i = 0; i < 40; i++) { const p = (t * 0.12 + rnd(i, 20)) % 1; glow(rnd(i, 21) * W + Math.sin(t + i) * 20, H - p * 420, 6 + rnd(i, 22) * 6, SCH.map(COL)[i % 5], 0.7 * Math.sin(p * Math.PI)); }
    vignette(0.7);
  }
  function sSombras(t, d) {
    const k = t / d;
    sky("#08020a", "#3a0c20", "#8a2418");
    glow(600, 450, 520, "#ff4a1a", 0.25 + 0.08 * Math.sin(t * 5));
    ridge(500, 150, "#2a0a14", t * 10, 51);
    monster("boss_dragon", Math.floor(t * 3) % 2, 600, 560 - ease(k * 1.4) * 40, 5 + k * 1.4, { dark: 0.82 });
    for (const [ex, ey] of [[0, 0]]) glow(600 + ex, 330 + ey - k * 40, 90, "#ff2a10", 0.25 * ease((t - 1) / 1));
    const army = ["esqueleto", "lobo", "ogro", "gargola", "caballero", "esqueleto", "zombi", "lobo", "ogro", "caballero", "arana", "esqueleto"];
    army.forEach((m, i) => { const row = i % 2, x = ((i * 113 + 60) % 1180) + Math.sin(i) * 20 + (i % 3 - 1) * t * 6, y = 640 + row * 66 - Math.abs(Math.sin(t * 4 + i)) * 9; monster(m, Math.floor(t * 4 + i) % 2, x, y + (1 - ease(k * 2)) * 80, 3.2 + row * 1.1, { dark: 0.72 - row * 0.2, flip: x > 600 }); });
    ridge(750, 60, "#080206", t * 30, 61);
    for (let i = 0; i < 70; i++) { const p = (t * 0.25 + rnd(i, 30)) % 1; g.globalAlpha = Math.sin(p * Math.PI); g.fillStyle = i % 2 ? "#ff7a2a" : "#ffd24a"; g.fillRect(rnd(i, 31) * W + Math.sin(t * 2 + i) * 30, H - p * H, 3, 3); }
    g.globalAlpha = 1; vignette(0.8);
  }
  const LEMA = { fuego: ["FUEGO", "Daño explosivo. Letal desde lejos."], hielo: ["HIELO", "Frena, congela y controla el combate."], oscuridad: ["OSCURIDAD", "Roba vidas y levanta a los muertos."], luz: ["LUZ", "Cura, protege y resucita."], druida: ["DRUIDA", "Raíces, veneno y forma de bestia."] };
  function sEscuela(school) {
    return (t, d) => {
      const left = SCH.indexOf(school) % 2 === 0, k = t / d, mx = left ? 330 : 870, tx = left ? 800 : 400, c = COL(school), cast = t > 1.0;
      sky("#07040f", "#120a24", "#1e1030");
      glow(mx, 460, 560, c, 0.3 + 0.07 * Math.sin(t * 6));
      ridge(640, 70, "#0b0716", t * 14 * (left ? 1 : -1), 71);
      runeRing(mx, 640, 190 + k * 30, c, t, 0.85);
      magic(school, mx, 600, t, cast ? 1 : 0.4);
      const slide = (1 - ease(t / 0.45)) * (left ? -300 : 300);
      mage(school, mx + slide, 650, 12 + k * 1.6, t, { cast });
      if (t > 1.0 && t < 1.4) glow(mx, 450, 600, GLOW(school), 0.7 * (1 - (t - 1) / 0.4));
      const a = ease((t - 0.25) / 0.45);
      text(LEMA[school][0], tx + (1 - a) * 90, 330, school === "oscuridad" ? 68 : 88, GLOW(school), { a, glow: c, sp: 4 });
      g.globalAlpha = a; g.fillStyle = c; g.fillRect(tx - 190 * a, 390, 380 * a, 4); g.globalAlpha = 1;
      text(LEMA[school][1], tx, 430, 25, "#efe6d4", { a: ease((t - 0.6) / 0.4), w: 400 });
      D.SPELLS[school].forEach((sp, i) => {
        const a2 = ease((t - 0.9 - i * 0.14) / 0.3); if (!a2) return; const x = tx - 150 + i * 100;
        const im = icons[school + i]; if (im && im.complete) { g.globalAlpha = a2; g.imageSmoothingEnabled = false; g.drawImage(im, x - 34, 478 + (1 - a2) * 30, 68, 68); g.strokeStyle = c; g.lineWidth = 3; g.strokeRect(x - 34, 478 + (1 - a2) * 30, 68, 68); g.globalAlpha = 1; }
      });
      vignette(0.65);
    };
  }
  const icons = {}; for (const s of SCH) for (let i = 0; i < 4; i++) { const im = new Image(); im.src = ArcIcons.url(s, i); icons[s + i] = im; }

  function sBatalla(t, d) {                                  // los cinco juntos contra el dragon
    const k = t / d, shake = t > 3.4 && t < 4.4 ? 9 * (4.4 - t) : 0;
    g.save(); g.translate((rnd(Math.floor(t * 30), 1) - 0.5) * shake, (rnd(Math.floor(t * 30), 2) - 0.5) * shake);
    sky("#0a0312", "#34102c", "#7a2a20");
    ridge(470, 170, "#220a1c", 200, 81);
    glow(870, 330, 330, "#ff4a1a", 0.35);
    g.globalAlpha = 1 - ease((t - 3.6) / 0.9); monster("boss_dragon", Math.floor(t * 3) % 2, 900 - ease(k) * 40 + (t > 3.4 ? Math.sin(t * 60) * 12 : 0), 600, 7, { flip: true, dark: t > 3.4 ? 0 : 0.15 }); g.globalAlpha = 1;
    ridge(720, 50, "#12060e", 40, 91);
    const order = ["druida", "oscuridad", "fuego", "hielo", "luz"], pos = [[90, 700], [200, 640], [330, 710], [440, 645], [545, 712]];
    const charge = ease((t - 1.2) / 2);
    order.forEach((s, i) => { const [x, y] = pos[i], walk = 1 - ease(t / 1.2); runeRing(x, y, 62, COL(s), t, charge); if (charge) glow(x, y - 90, 120, COL(s), 0.5 * charge); mage(s, x - walk * 380, y, 6.4, t + i, { dir: "right", moving: walk > 0.02, cast: t > 1.6 }); });
    if (t > 2.6) order.forEach((s, i) => {                  // rayos de las cinco escuelas
      const u = ease((t - 2.6 - i * 0.07) / 0.7), [x, y] = pos[i], x0 = x + 40, y0 = y - 110, x1 = 850, y1 = 380;
      for (let j = 0; j < 22; j++) { const v = u - j * 0.025; if (v <= 0 || (u >= 1 && t > 3.5)) continue; const px = x0 + (x1 - x0) * v, py = y0 + (y1 - y0) * v - Math.sin(v * Math.PI) * (90 + i * 25); glow(px, py, 34 - j, j < 3 ? "#ffffff" : COL(s), 0.85 - j * 0.035); }
    });
    if (t > 3.4) { const u = (t - 3.4) / 1.1; glow(850, 380, 150 + u * 900, "#fff4d0", Math.max(0, 1 - u * 0.5)); g.strokeStyle = "#fff"; g.lineWidth = 8; g.globalAlpha = Math.max(0, 1 - u); g.beginPath(); g.arc(850, 380, u * 800, 0, 7); g.stroke(); g.globalAlpha = 1; }
    vignette(0.7); g.restore();
    const w = ease((t - d + 0.7) / 0.6); if (w) { g.globalAlpha = w; g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
  }
  function sTitulo(t, d) {
    sky("#05030c", "#180e34", "#2e1850"); stars(t);
    g.save(); g.translate(600, 300); g.rotate(t * 0.08); g.globalCompositeOperation = "lighter"; for (let i = 0; i < 16; i++) { g.rotate(Math.PI / 8); g.globalAlpha = 0.07; g.fillStyle = i % 2 ? "#b36bff" : "#ffe27a"; g.beginPath(); g.moveTo(0, 0); g.lineTo(900, -55); g.lineTo(900, 55); g.fill(); } g.restore();
    const z = 1 + Math.pow(1 - ease(t / 0.5), 2) * 2.2;
    g.save(); g.translate(600, 285); g.scale(z, z);
    const grad = g.createLinearGradient(0, -80, 0, 70); grad.addColorStop(0, "#fffbe0"); grad.addColorStop(0.5, "#ffd45a"); grad.addColorStop(1, "#c8761a");
    text("ARCANOS", 0, 0, 170, grad, { glow: "#b36bff", sp: 12, a: ease(t / 0.35) });
    g.restore();
    SCH.forEach((s, i) => { const a = ease((t - 0.7 - i * 0.12) / 0.4), x = 360 + i * 120; if (!a) return; glow(x, 470, 70, COL(s), 0.55 * a); g.globalAlpha = a; mage(s, x, 520 + (1 - a) * 30, 4.2, t + i * 0.3); g.globalAlpha = 1; });
    text("Cinco escuelas. Un solo destino.", 600, 580, 34, "#efe6d4", { a: ease((t - 1.5) / 0.6), it: 1, w: 400 });
    text("¿Cuál vas a elegir?", 600, 645, 40, "#ffe27a", { a: ease((t - 2.5) / 0.6), glow: "#8a4ad0" });
    const f = 1 - ease(t / 0.6); if (f) { g.globalAlpha = f; g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    vignette(0.6);
  }

  // ---------- partidas reales ----------
  let world = null, me = null, allies = [], pilot = null;
  const R = D.mulberry32(777);
  function begin(school, lvl, o) {
    o = o || {};
    ArcPaneles.close();
    ARC.start({ id: "intro", name: o.name || "Merlín", school, lvl, sub: o.sub, look: Object.assign({}, LOOK[school]), gold: 5230, bless: 3 }, o.mode || "coop", 0);
    world = ARC.net._world; me = world.players.get(ARC.net.id); allies = []; pilot = null;
    for (const m of ["stepElite"]) world[m] = () => {};
    for (let i = 0; i < 5; i++) world.outfit(me, R);
    for (const k in me.equip) me.equip[k].plus = o.plus === undefined ? 5 : o.plus;
    world.recalc(me);
  }
  function free(x, y, z, r) { let n = 0; for (let dx = -r; dx <= r; dx += 20) for (let dy = -r; dy <= r; dy += 20) if (!world.blocked(x + dx, y + dy, z)) n++; return n; }
  function openSpot(z, cx, cy, rad) {                        // el lugar mas despejado cerca de un punto
    let best = null, score = -1;
    for (let dx = -rad; dx <= rad; dx += 32) for (let dy = -rad; dy <= rad; dy += 32) { const x = cx + dx, y = cy + dy; if (world.blocked(x, y, z) || world.inBase(x, y, z)) continue; const s = free(x, y, z, 100) - Math.hypot(dx, dy) / 500; if (s > score) { score = s; best = { x, y }; } }
    return best || { x: cx, y: cy };
  }
  function place(p, z, x, y) { p.z = z; for (let i = 0; i < 40; i++) { const a = i * 2.4, r = i * 3, nx = x + Math.cos(a) * r, ny = y + Math.sin(a) * r; if (!world.blocked(nx, ny, z)) { p.x = nx; p.y = ny; return; } } p.x = x; p.y = y; }
  function horde(types, n, r0, r1) {
    for (const [id, m] of [...world.mobs]) if (m.z === me.z && !D.MOBS[m.type].boss && Math.hypot(m.x - me.x, m.y - me.y) < 340) world.mobs.delete(id);
    for (let i = 0, k = 0; k < n && i < 200; i++) { const a = i * 2.39, r = r0 + rnd(i, 55) * (r1 - r0), x = me.x + Math.cos(a) * r * 1.3, y = me.y + Math.sin(a) * r * 0.8; if (!world.blocked(x, y, me.z)) { world.addMob(types[k % types.length], x, y, me.z); k++; } }
  }
  function ally(school, lvl, sub, dx, dy) {
    const p = world.addPlayer({ name: ["Morgana", "Thalion", "Ysolde", "Kaelen", "Nimue"][allies.length], school, lvl, sub, look: Object.assign({}, LOOK[school]) }, { bot: true });
    for (let i = 0; i < 5; i++) world.outfit(p, R);
    place(p, me.z, me.x + dx, me.y + dy); world.invite(me, p.id); allies.push(p); return p;
  }
  function autopilot(slots, o) {
    o = o || {}; let next = o.first === undefined ? 0.15 : o.first, k = 0, ak = 0;
    pilot = t => {
      for (const p of [me, ...allies]) { p.hp = p.maxhp; p.mp = p.maxmp; p.dead = false; }
      let tgt = null, bd = 1e9;
      const foes = o.pvp ? [...world.players.values()].filter(p => p.team !== me.team && !p.dead) : [...world.mobs.values()].filter(m => !m.dead && !m.owner && m.z === me.z);
      for (const m of foes) { const dd = Math.hypot(m.x - me.x, m.y - me.y); if (dd < bd) { bd = dd; tgt = m; } }
      let mx = 0, my = 0;
      if (tgt) { const dx = tgt.x - me.x, dy = tgt.y - me.y, L = Math.hypot(dx, dy) || 1, want = o.range || 80; if (L > want + 12) { mx = dx / L; my = dy / L; } else if (L < want - 24) { mx = -dx / L; my = -dy / L; } else { mx = -dy / L * 0.7; my = dx / L * 0.7; } }
      else if (o.walk) { mx = o.walk[0]; my = o.walk[1]; }
      if (!me.charge) world.command(me.id, { t: "input", mx, my });
      if (tgt && t >= next && !me.charge) { const slot = slots[k++ % slots.length]; me.cd[slot] = 0; world.cast(me, slot, tgt.x, tgt.y - 6); next = t + (o.gap || 0.7); }
      if (tgt && o.allyCast && allies.length && t >= ak) { const p = allies[Math.floor(t * 3) % allies.length], s = Math.floor(t * 7) % (o.allySlots || 3); if (!p.charge) { p.cd[s] = 0; world.cast(p, s, tgt.x, tgt.y - 6); } ak = t + 0.45; }
    };
  }
  const SETUP = {
    base() {
      begin("luz", 8, { plus: 0 });
      const v = world.map.vendor, s = { x: v.x - 90, y: v.y + 46 }; place(me, 0, s.x, s.y);
      pilot = t => { world.command(me.id, { t: "input", mx: t < 1.6 ? 1 : 0.15, my: t < 1.6 ? 0 : 1 }); };
    },
    campo() {
      begin("fuego", 9);
      const s = openSpot(0, world.map.base.x * TS + 520, world.map.base.y * TS + 90, 260); place(me, 0, s.x, s.y);
      horde(["slime", "lobo", "esqueleto", "slime", "lobo"], 11, 55, 150); me.xp = D.xpNeed(9) - 90;
      autopilot([0, 0, 1, 0, 2], { range: 75, gap: 0.62 });
    },
    nieve() {
      begin("hielo", 20, { sub: "criomante" });
      const e = world.maps[3].entrance, s = openSpot(3, e.x + 330, e.y, 220); place(me, 3, s.x, s.y);
      horde(["lobo_nieve", "hieloel", "yeti", "lobo_nieve"], 10, 60, 150);
      ally("luz", 18, "sacerdote", -34, 18); ally("fuego", 18, "piromante", 30, 30);
      autopilot([2, 0, 1, 0, 3], { range: 80, gap: 0.75, allyCast: 1, first: 0.05 });
    },
    muertos() {
      begin("oscuridad", 20, { sub: "invocador" });
      const e = world.maps[4].entrance, s = openSpot(4, e.x + 330, e.y, 220); place(me, 4, s.x, s.y);
      horde(["slime_toxico", "raiz", "zombi", "arana_pantano"], 10, 60, 150);
      autopilot([3, 2, 0, 1, 0], { range: 85, gap: 0.75, first: 0.05 });
    },
    bestia() {
      begin("druida", 22, { sub: "cambiaformas" });
      const e = world.maps[5].entrance, s = openSpot(5, e.x + 300, e.y, 220); place(me, 5, s.x, s.y);
      horde(["escorpion", "momia", "arana_arena"], 9, 80, 160);
      const slot = [0, 1, 2, 3].find(i => { const sp = D.spellFor("druida", i, 22, "cambiaformas"); return sp && sp.kind === "form"; });
      autopilot([0, 1], { range: 26, gap: 0.45, first: 99 });
      const fight = pilot; let went = false, nx = 0;
      pilot = t => {
        if (!went && t > 0.2) { went = true; me.cd[slot] = 0; world.cast(me, slot, me.x, me.y); }
        fight(t);
        if (me.form && t >= nx) { const m = [...world.mobs.values()].filter(m => !m.dead && m.z === me.z).sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0]; if (m) { me.cd[0] = 0; world.cast(me, 0, m.x, m.y - 6); } nx = t + 0.4; }
      };
    },
    mapa() { begin("luz", 20, { sub: "monje" }); let open = false; pilot = () => { if (!open && ARC.S) { dispatchEvent(new KeyboardEvent("keydown", { key: "v" })); open = !document.getElementById("world").hidden; } }; },
    jefe() {
      begin("fuego", 28, { sub: "piromante" });
      const a = ally("druida", 26, "bosque", -30, 10), b = ally("luz", 26, "sacerdote", 30, 10), c = ally("oscuridad", 26, "nigromante", 0, 30);
      world.command(me.id, { t: "dungeon", d: 2 });
      const boss = world.mobs.get(world.dun.bossId), s = openSpot(1, boss.x - 110, boss.y + 20, 70);
      place(me, 1, s.x, s.y); place(a, 1, s.x - 20, s.y - 40); place(b, 1, s.x - 40, s.y + 20); place(c, 1, s.x - 10, s.y + 44);
      autopilot([2, 0, 3, 1, 0], { range: 105, gap: 0.6, allyCast: 1, allySlots: 2, first: 0.05 });
      const f = pilot; pilot = t => { f(t); boss.hp = Math.max(boss.hp, boss.maxhp * 0.45); };
    },
    arena() {
      begin("hielo", 20, { mode: "team", sub: "caballero" });
      const cx = world.map.w * TS / 2, cy = world.map.h * TS / 2, s = openSpot(0, cx, cy, 160);
      let i = 0; for (const p of world.players.values()) { const side = p.team === me.team ? -1 : 1; place(p, 0, s.x + side * (50 + (i % 4) * 12), s.y + ((i++ % 4) - 1.5) * 36); }
      allies = [...world.players.values()].filter(p => p !== me && p.team === me.team);
      autopilot([0, 2, 1, 3, 0], { range: 60, gap: 0.55, pvp: 1, allyCast: 1, first: 0.05 });
    }
  };
  function closeUp(z) {                                      // primer plano: se amplia la partida alrededor de tu mago
    const a = document.getElementById("game"), b = document.getElementById("lbl");
    g.imageSmoothingEnabled = false;
    for (const c of [a, b]) { const sw = c.width / z, sh = c.height / z; g.drawImage(c, (c.width - sw) / 2, (c.height - sh) / 2 - c.height * 0.02, sw, sh, 0, 0, W, H); }
    g.imageSmoothingEnabled = true; vignette(0.5);
  }
  function game(name, title, sub, zoom) {
    return {
      setup: SETUP[name], warm: name === "mapa" ? 12 : 20, game: true,
      step: t => { if (pilot) pilot(t); },
      draw: (t, d) => {
        if (zoom) closeUp(zoom[0] + (zoom[1] - zoom[0]) * ease(t / d));
        const a = inOut(t - 0.25, d - 0.35, 0.35);
        if (a > 0) {
          const y = name === "mapa" ? 78 : 590, gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0.1, "rgba(8,4,18,0)"); gr.addColorStop(0.5, "rgba(8,4,18,.82)"); gr.addColorStop(0.9, "rgba(8,4,18,0)");
          g.globalAlpha = a; g.fillStyle = gr; g.fillRect(0, y - 42, W, sub ? 100 : 80); g.globalAlpha = 1;
          text(title, W / 2, y - 6, 44, "#ffe27a", { a, glow: "#6a30b0" }); if (sub) text(sub, W / 2, y + 36, 23, "#efe6d4", { a, w: 400 });
        }
      }
    };
  }
  const cine = (d, draw, cues, vo) => ({ d, draw, cues, vo });
  const SCENES = [
    cine(6.2, (t, d) => { sHistoria(t, d); bars(); text("Hace mil años, la magia se partió en cinco…", 600, 130, 34, "#efe6d4", { a: inOut(t - 0.8, d - 1, 0.8), it: 1, w: 400 }); }, [[0, "drone"], [0.1, "choir"]], [[0.8, "n1"]]),
    cine(5.4, (t, d) => { sSombras(t, d); bars(); text("Y de las cenizas… despertaron las sombras.", 600, 130, 34, "#ffd8c0", { a: inOut(t - 0.5, d - 0.7, 0.6), it: 1, w: 400 }); }, [[0, "boom"], [1.4, "roar"]], [[0.4, "n2"]]),
    ...SCH.map((s, i) => cine(2.7, sEscuela(s), [[0, "whoosh"], [1.0, "cast_" + s], [1.02, "hitbig"]], i === 0 ? [[0.1, "n3"]] : [])),
    Object.assign(game("base", "Un mundo por explorar", "Tu base, el mercader y los portales"), { d: 3.6, cues: [[0, "boom"]], vo: [[0.3, "n4"]] }),
    Object.assign(game("campo", "Cazá monstruos y subí de nivel", "Juntá oro y equipo para tu mago", [1.5, 1.35]), { d: 6, cues: [[0, "whoosh"]] }),
    Object.assign(game("nieve", "Nueve tierras salvajes", "Armá tu grupo: de las cumbres heladas al abismo"), { d: 5, cues: [[0, "whoosh"]], vo: [[0.3, "n5"]] }),
    Object.assign(game("muertos", "Elegí tu camino", "Dos subclases por escuela desde el nivel 10", [1.7, 2]), { d: 4.5, cues: [[0, "whoosh"]] }),
    Object.assign(game("bestia", "Transformate en bestia", "", [2.6, 2.1]), { d: 4, cues: [[0, "whoosh"]] }),
    Object.assign(game("mapa", "Viajá por todo el mapa", ""), { d: 2.6, cues: [[0, "whoosh"]] }),
    Object.assign(game("jefe", "Mazmorras y jefes colosales", "Solos no pueden: entren juntos", [1.55, 1.2]), { d: 6.5, cues: [[0, "boom"], [0.3, "roar"]], vo: [[0.4, "n6"]] }),
    Object.assign(game("arena", "Duelos y guerra de clanes", "Demostrá quién es el mejor mago"), { d: 5, cues: [[0, "hitbig"]], vo: [[0.3, "n7"]] }),
    cine(5.2, (t, d) => { sBatalla(t, d); bars(); }, [[0, "drone"], [1.2, "charge"], [2.6, "release"], [3.4, "boom"], [3.45, "roar"]], [[0.4, "n8"]]),
    cine(6.5, sTitulo, [[0, "boom"], [0.02, "win"], [0.1, "choir"]], [[0.6, "n9"]])
  ];

  let si = -1, sf = 0, frames = 0, warm = 0;
  return {
    W, H, FPS, log,
    total: () => SCENES.reduce((a, s) => a + Math.round(s.d * FPS), 0),
    // devuelve null cuando termino; {capture:false} mientras una partida se acomoda sin grabarse
    before() {
      const s = SCENES[si];
      if (si < 0 || (!warm && sf >= Math.round(s.d * FPS))) {
        si++; sf = 0; live = false; const n = SCENES[si]; if (!n) return null;
        if (n.setup) { n.setup(); warm = n.warm; g.clearRect(0, 0, W, H); } else { warm = 0; pilot = null; if (window.ARC.net) ARC.net.pause(true); }
      }
      const c = SCENES[si];
      if (warm) { for (const p of [me, ...allies]) { p.hp = p.maxhp; p.dead = false; } return { capture: false, scene: si }; }
      now = frames / FPS;
      if (sf === 0) { live = !!c.game; for (const [dt, n] of c.cues || []) log.push({ t: now + dt, k: "sfx", n }); for (const [dt, n] of c.vo || []) log.push({ t: now + dt, k: "narra", n }); }
      if (c.step) c.step(sf / FPS);
      return { capture: true, scene: si };
    },
    after() {
      const c = SCENES[si];
      if (warm) { warm--; return; }
      const t = sf / FPS, d = c.d;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.globalAlpha = 1;
      c.draw(t, d);
      // fundido entre escenas (a negro; la batalla final sale en blanco y el titulo entra desde blanco)
      const f = Math.max(si === SCENES.length - 1 ? 0 : 1 - t / 0.25, si >= SCENES.length - 2 ? 0 : 1 - (d - t) / 0.2, si === SCENES.length - 1 ? (t - d + 1) / 1 : 0);
      if (f > 0) { g.globalAlpha = clamp(f, 0, 1); g.fillStyle = "#000"; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
      sf++; frames++;
    }
  };
};
