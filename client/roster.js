// Pantalla "Tus magos": horizontal y sin scroll. Arriba el mago elegido en grande (animado, con sus poderes y equipo)
// y abajo la fila con todos. ArcRoster.show(contenedor, magos, { max, play, create, remove })
(function () {
  "use strict";
  const D = ArcData;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  let sel = null, raf = 0;
  const visOf = p => Object.assign(D.visOf(p.equip, p.school, p.lvl), { sub: p.sub });
  const stars = r => "★".repeat(r) + (r < 4 ? "<i>" + "★".repeat(4 - r) + "</i>" : "");   // las que faltan van apagadas

  // ---- fondo y efectos del escenario ----
  function backdrop(g, w, h, s, t) {
    g.clearRect(0, 0, w, h);
    const glow = g.createRadialGradient(w / 2, h * 0.62, 10, w / 2, h * 0.62, h * 0.7); glow.addColorStop(0, s.color + "66"); glow.addColorStop(1, s.color + "00"); g.fillStyle = glow; g.fillRect(0, 0, w, h);
    g.save(); g.translate(w / 2, h - 52); g.scale(1, 0.3);                      // pedestal con circulo magico girando
    g.fillStyle = "#1a1230"; g.beginPath(); g.arc(0, 18, 118, 0, 7); g.fill(); g.fillStyle = "#3a2c5c"; g.beginPath(); g.arc(0, 0, 118, 0, 7); g.fill();
    g.strokeStyle = s.color; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 100, 0, 7); g.stroke(); g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 76, 0, 7); g.stroke();
    g.strokeStyle = s.glow; g.beginPath(); for (let i = 0; i <= 5; i++) { const a = t / 1500 + i * 4 * Math.PI / 5; i ? g.lineTo(Math.cos(a) * 76, Math.sin(a) * 76) : g.moveTo(Math.cos(a) * 76, Math.sin(a) * 76); } g.stroke();
    for (let i = 0; i < 12; i++) { const a = -t / 1200 + i / 12 * 6.283; g.fillStyle = s.glow; g.fillRect(Math.cos(a) * 88 - 4, Math.sin(a) * 88 - 4, 8, 8); }
    g.restore();
    for (let i = 0; i < 16; i++) { const k = (t / 3200 + i * 0.173) % 1, x = w / 2 + Math.sin(i * 2.7) * 130 + Math.sin(t / 500 + i) * 6, y = h - 50 - k * (h - 80); g.globalAlpha = Math.sin(k * Math.PI) * 0.8; g.fillStyle = i % 2 ? s.glow : s.color; g.fillRect(Math.round(x), Math.round(y), 3, 3); }
    g.globalAlpha = 1;
  }
  function spellFx(g, w, h, s, kind, k, t) {                                 // k: 0..1 avance del poder
    const cx = w / 2, cy = h - 120, ring = (x, y, r, c, a) => { g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = 4; g.beginPath(); g.ellipse(x, y, r, r * 0.4, 0, 0, 7); g.stroke(); g.globalAlpha = 1; };
    const orb = (x, y, r) => { g.globalAlpha = 0.35; g.fillStyle = s.color; g.beginPath(); g.arc(x, y, r * 2, 0, 7); g.fill(); g.globalAlpha = 1; g.fillStyle = s.color; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(x, y, r * 0.45, 0, 7); g.fill(); };
    if (kind === "proj") for (let i = 0; i < 3; i++) { const p = k * 1.5 - i * 0.2; if (p > 0 && p < 1) orb(cx + 50 + p * 130, cy + 8 - Math.sin(p * Math.PI) * 14, 9 - i * 2); }
    else if (kind === "aoe_t" || kind === "aoe_s") { for (let i = 0; i < 3; i++) { const p = (k + i / 3) % 1; ring(cx, h - 52, 30 + p * 140, i % 2 ? s.glow : s.color, 1 - p); } for (let i = 0; i < 10; i++) { const p = (k * 2 + i * 0.1) % 1; orb(cx + Math.sin(i * 2.4) * 120, h - 230 + p * 180, 3); } }
    else if (kind === "raise") for (let i = 0; i < 14; i++) orb(cx + Math.sin(i * 1.9) * 100, h - 40 - ((k + i * 0.07) % 1) * 90, 3);
    else { for (let i = 0; i < 22; i++) { const p = (k + i * 0.045) % 1, a = i * 0.9 + t / 300; g.globalAlpha = 1 - p; g.fillStyle = i % 2 ? s.glow : "#fff"; const x = cx + Math.cos(a) * (66 - p * 24), y = h - 52 - p * 170 + Math.sin(a) * 12; g.fillRect(x - 1, y - 4, 3, 9); g.fillRect(x - 4, y - 1, 9, 3); } g.globalAlpha = 1; ring(cx, h - 52, 90, s.glow, 1 - k); }
  }

  function show(box, list, api) {
    cancelAnimationFrame(raf);
    if (!list.some(p => p.id === sel)) sel = list[0].id;
    let armed = false, power = 0, since = performance.now(), forced = 0;
    box.innerHTML = `<div id="roster">
      <div class="rhead">Tus magos<small>Elegí con cuál jugar</small></div>
      <div class="rmain"><div class="rstage"><canvas id="heroCv" width="420" height="340"></canvas><div class="rlvl" id="rLvl"></div></div><div class="rinfo" id="rInfo"></div></div>
      <div class="rstrip">${list.map(p => `<button class="rthumb" data-id="${p.id}" style="--c:${D.SCHOOLS[p.school].color}"><canvas width="90" height="104"></canvas><b>${esc(p.name)}</b><small>Nivel ${p.lvl}</small></button>`).join("")}
        ${list.length < api.max ? `<button class="rthumb new" id="newc"><i>+</i><b>Crear mago</b><small>${list.length}/${api.max}</small></button>` : ""}</div></div>`;
    const q = s => box.querySelector(s), cur = () => list.find(p => p.id === sel);
    function info() {
      const p = cur(), s = D.SCHOOLS[p.school], max = p.lvl >= D.MAXLVL, pct = max ? 100 : Math.min(100, 100 * (p.xp | 0) / D.xpNeed(p.lvl));
      q("#roster").style.setProperty("--c", s.color);
      q("#rLvl").innerHTML = `<small>NIVEL</small>${p.lvl}`;
      const gear = D.SLOTS.map(sl => { const it = (p.equip || {})[sl]; return `<span class="rgear${it && it.plus >= 5 ? " shine" : ""}"${it ? ` style="border-color:${D.RARITY[it.rar | 0].c}"` : ""}><small>${D.SLOT_N[sl]}</small>${it ? esc(String(it.name).split(" ")[0]) + (it.plus ? " <em>+" + it.plus + "</em>" : "") : "—"}</span>`; }).join("");
      q("#rInfo").innerHTML = `<div class="rname">${esc(p.name)}<small>${p.sub && D.SUBS[p.school] ? D.SUBS[p.school][p.sub].n : s.title}${p.lvl >= 30 ? " · Leyenda" : p.lvl >= 25 ? " · Maestro" : ""}</small></div>
        <div class="rxp"><i style="width:${pct}%"></i><span>${max ? "Nivel máximo" : "Experiencia " + (p.xp | 0) + " / " + D.xpNeed(p.lvl)}</span></div>
        <div class="rstats"><span>🪙 <b>${p.gold | 0}</b> oro</span><span>💎 <b>${p.bless | 0}</b> bless</span><span>⚔ <b>${p.kills | 0}</b> derrotas</span><span>❤ <b>${80 + (p.lvl - 1) * 12}</b> vida base</span></div>
        <div class="rgears">${gear}</div>
        <div class="rpowers">${[0, 1, 2, 3].map(i => { const sp = D.spellFor(p.school, i, p.lvl, p.sub); return `<button class="rpow${i === power ? " sel" : ""}" data-pow="${i}"><img src="${ArcIcons.url(p.school, i, p.sub)}" alt=""><b>${sp.n}</b><em>${stars(sp.rank)}</em></button>`; }).join("")}</div>
        <div class="rdesc">${D.spellFor(p.school, power, p.lvl, p.sub).desc}</div>
        <div class="ractions"><button class="rplay" id="rPlay">▶ Jugar</button><button class="rdel" id="rDel">${armed ? "¿Seguro? Borrar" : "Borrar"}</button></div>`;
      box.querySelectorAll(".rthumb[data-id]").forEach(b => b.classList.toggle("sel", b.dataset.id === sel));
    }
    q("#roster").addEventListener("click", e => {
      const th = e.target.closest(".rthumb[data-id]"), pw = e.target.closest("[data-pow]");
      if (th) { if (sel !== th.dataset.id) { sel = th.dataset.id; armed = false; power = 0; since = performance.now(); forced = 0; info(); } }
      else if (pw) { power = +pw.dataset.pow; forced = performance.now(); info(); }
      else if (e.target.closest("#rPlay")) api.play(cur());
      else if (e.target.closest("#newc")) api.create();
      else if (e.target.closest("#rDel")) { if (!armed) { armed = true; info(); } else api.remove(sel); }
    });
    q("#roster").addEventListener("dblclick", e => { if (e.target.closest(".rthumb[data-id]")) api.play(cur()); });
    info();

    const hero = q("#heroCv"), hg = hero.getContext("2d"), thumbs = [...box.querySelectorAll(".rthumb[data-id] canvas")];
    const loop = () => {
      if (!hero.isConnected) return;
      const t = performance.now(), p = cur(), s = D.SCHOOLS[p.school], w = hero.width, h = hero.height;
      // ciclo: quieto, caminar, girar y lanzar un poder (o el que se toco)
      let ph = (t - since) % 6800, dir = "down", moving = false, cast = false, k = -1;
      if (forced && t - forced < 1500) { dir = "right"; cast = true; k = (t - forced) / 1500; }
      else if (ph > 2600 && ph < 4600) { moving = true; dir = ["down", "right", "up", "left"][Math.floor((ph - 2600) / 500)]; }
      else if (ph >= 5000 && ph < 6500) { dir = "right"; cast = true; k = (ph - 5000) / 1500; }
      backdrop(hg, w, h, s, t); hg.imageSmoothingEnabled = false;
      const bob = moving || cast ? 0 : Math.sin(t / 420) * 3;
      if (k >= 0) spellFx(hg, w, h, s, D.spellFor(p.school, power, p.lvl, p.sub).kind, k, t);
      ArcPixel.draw(hg, p.school, p.look, visOf(p), { x: w / 2, y: h - 50 + bob, dir, t, moving, cast, scale: 5.4 });
      thumbs.forEach((c, i) => { const m = list[i], g = c.getContext("2d"), on = m.id === sel; g.clearRect(0, 0, c.width, c.height); ArcPixel.draw(g, m.school, m.look, visOf(m), { x: c.width / 2, y: c.height - 8, dir: "down", t: on ? t : 0, moving: on, scale: 2.1 }); });
      raf = requestAnimationFrame(loop);
    };
    loop();
  }
  window.ArcRoster = { show, select: id => { sel = id; } };
})();
