// Duelos en pantalla: el coliseo que se abre en el mapa, el marcador, la invitacion y el baile del ganador.
// El duelo en si (reglas, vida, quien gana) vive en shared/sim.js.
(function () {
  "use strict";
  const $ = id => document.getElementById(id), D = ArcData;
  let floorCv = null;
  function paintFloor(r) {                                  // arena con losas en el borde y un emblema en el centro
    if (floorCv) return floorCv;
    const c = document.createElement("canvas"), s = r * 2 + 4; c.width = s; c.height = s; const g = c.getContext("2d"), m = s / 2;
    const disc = (rr, col) => { g.fillStyle = col; g.beginPath(); g.arc(m, m, rr, 0, 7); g.fill(); };
    disc(r + 2, "#4a3a2c"); disc(r, "#8a7a66"); disc(r - 12, "#d8b87a");
    g.save(); g.beginPath(); g.arc(m, m, r - 12, 0, 7); g.clip();
    for (let i = 0; i < 2600; i++) { const x = D.hash2(i, 1, 91) * s, y = D.hash2(i, 2, 93) * s; g.fillStyle = i % 3 === 0 ? "#c4a064" : i % 3 === 1 ? "#e8cc90" : "#b89458"; g.fillRect(Math.round(x), Math.round(y), i % 7 ? 1 : 2, 1); }
    g.restore();
    g.strokeStyle = "#5a4a3a"; g.lineWidth = 1;
    for (let i = 0; i < 48; i++) { const a = i / 48 * 6.283; g.beginPath(); g.moveTo(m + Math.cos(a) * (r - 12), m + Math.sin(a) * (r - 12)); g.lineTo(m + Math.cos(a) * r, m + Math.sin(a) * r); g.stroke(); }
    g.strokeStyle = "rgba(122,42,26,.55)"; g.lineWidth = 2; for (const rr of [26, 34, r - 22]) { g.beginPath(); g.arc(m, m, rr, 0, 7); g.stroke(); }
    g.fillStyle = "rgba(122,42,26,.45)"; g.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, rr = i % 2 ? 8 : 24; g.lineTo(m + Math.cos(a) * rr, m + Math.sin(a) * rr); } g.fill();
    return (floorCv = c);
  }
  const posts = d => Array.from({ length: 12 }, (_, i) => { const a = i / 12 * 6.283 + 0.26; return [d.x + Math.cos(a) * (d.r - 3), d.y + Math.sin(a) * (d.r - 3)]; });
  function floor(g, d, cam, t) {
    const f = paintFloor(d.r); g.drawImage(f, Math.round(d.x - cam.x - f.width / 2), Math.round(d.y - cam.y - f.height / 2));
    g.save(); g.strokeStyle = "#ffb030"; g.globalAlpha = 0.45 + 0.2 * Math.sin(t / 200); g.lineWidth = 2; g.setLineDash([6, 5]); g.lineDashOffset = -t / 60;
    g.beginPath(); g.arc(d.x - cam.x, d.y - cam.y, d.r - 3, 0, 7); g.stroke(); g.restore();
  }
  function front(g, d, cam, t) {                            // antorchas alrededor
    for (const [i, [x, y]] of posts(d).entries()) {
      const px = Math.round(x - cam.x), py = Math.round(y - cam.y), fl = Math.floor(t / 120 + i) % 3;
      g.fillStyle = "rgba(0,0,0,.3)"; g.fillRect(px - 4, py, 9, 3); g.fillStyle = "#5a4a3a"; g.fillRect(px - 2, py - 14, 5, 15); g.fillStyle = "#8a7660"; g.fillRect(px - 2, py - 14, 2, 15); g.fillStyle = "#3a2c20"; g.fillRect(px - 3, py - 16, 7, 3);
      g.fillStyle = "#ff6a1a"; g.fillRect(px - 2, py - 21 - fl, 5, 5 + fl); g.fillStyle = "#ffd24a"; g.fillRect(px - 1, py - 20 - (fl === 1 ? 1 : 0), 3, 4); g.fillStyle = "#fff4b8"; g.fillRect(px, py - 18, 1, 2);
    }
  }
  function dance(g, e, px, py, t) {                         // el ganador salta, gira, levanta el baston y llueven papelitos
    const step = Math.floor(t / 170), hop = Math.abs(Math.sin(t / 170 * Math.PI)) * 9, dir = ["down", "left", "down", "right", "down", "up"][Math.floor(t / 340) % 6], sway = Math.sin(t / 220) * 3;
    g.fillStyle = "rgba(0,0,0,.3)"; g.beginPath(); g.ellipse(px, py, 9 - hop * 0.3, 3, 0, 0, 7); g.fill();
    ArcPixel.draw(g, e.school, e.look, e.vis, { x: px + sway, y: py - hop, dir, t, moving: step % 4 < 2, cast: step % 2 === 0 });
    const cols = ["#ff5a6a", "#ffe27a", "#6aff8a", "#6ac8ff", "#d890ff"];
    for (let i = 0; i < 26; i++) { const k = ((t / 1400 + i * 0.137) % 1), x = px + Math.sin(i * 2.4) * 34 + Math.sin(t / 200 + i) * 3, y = py - 52 + k * 56; g.fillStyle = cols[i % 5]; g.fillRect(Math.round(x), Math.round(y), i % 3 ? 2 : 1, i % 2 ? 2 : 3); }
    g.fillStyle = "#fff6c0";
    for (let i = 0; i < 3; i++) { const k = (t / 900 + i / 3) % 1, x = Math.round(px - 20 + i * 20 + Math.sin(k * 8) * 4), y = Math.round(py - 22 - k * 24); g.globalAlpha = 1 - k; g.fillRect(x, y, 3, 3); g.fillRect(x + 2, y - 7, 1, 8); g.fillRect(x + 3, y - 7, 2, 2); }   // notas musicales
    g.globalAlpha = 1;
  }

  function ui(send) {                                       // boton de reto, invitacion y marcador
    let near = null, askTimer = 0, askFrom = null, hudHtml = "", S = null;
    const btn = $("duelBtn"), hud = $("duelHud"), req = $("duelReq");
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
    const hideAsk = () => { req.hidden = true; askFrom = null; clearTimeout(askTimer); };
    function challenge() { if (near && S && !S.you.duel && !S.you.dead) send({ t: "duel", id: near.id }); }
    btn.addEventListener("click", challenge);
    hud.addEventListener("pointerdown", e => { if (e.target.closest("[data-quit]")) { e.preventDefault(); send({ t: "duelQuit" }); } });
    req.addEventListener("pointerdown", e => { const b = e.target.closest("button"); if (!b || !askFrom) return; e.preventDefault(); e.stopPropagation(); send({ t: "duelAnswer", from: askFrom, yes: b.className === "yes" }); hideAsk(); });
    return {
      challenge,
      reset() { hideAsk(); btn.hidden = true; hud.hidden = true; hudHtml = ""; near = null; },
      ask(e) {
        askFrom = e.from; req.innerHTML = `<div>⚔ <b style="color:${D.SCHOOLS[e.school].color}">${esc(e.name)}</b> (nivel ${e.lvl}) te reta a un duelo</div><button class="yes">¡Acepto!</button><button class="no">Ahora no</button>`;
        req.hidden = false; clearTimeout(askTimer); askTimer = setTimeout(hideAsk, 15000);
      },
      update(snap, mode) {
        S = snap; const y = S.you;
        near = null;
        if (mode === "coop" && !y.duel && !y.dead && S.z !== 1) {
          let best = 70;
          for (const p of S.players) { const d = Math.hypot(p.x - y.x, p.y - y.y); if (!p.dead && !p.duel && d < best) { best = d; near = p; } }
        }
        const txt = near ? "⚔ Retar a " + near.name + " (nivel " + near.lvl + ")" + (document.documentElement.classList.contains("touch") ? "" : " · R") : "";
        if (btn.hidden !== !near) btn.hidden = !near; if (near && btn.textContent !== txt) btn.textContent = txt;
        const d = y.duel && (S.duels || []).find(q => q.id === y.duel);
        if (!d || !d.a || !d.b) { hud.hidden = true; hudHtml = ""; return; }
        const side = f => `<div><b style="color:${D.SCHOOLS[f.school].color}">${esc(f.name)}</b> <small>Nv ${f.lvl}</small><div class="bar2"><i style="width:${100 * f.hp / f.max}%"></i></div></div>`;
        const mid = d.st === "count" ? Math.ceil(d.left) : d.st === "fight" ? Math.ceil(d.left) + "s" : "FIN";
        const foot = d.st === "count" ? `<div class="big">Preparate…</div>` : d.st === "fight" ? `<button data-quit>Rendirse</button>` : `<div class="big">${!d.win ? "¡Empate!" : d.win === y.id ? "🏆 ¡Ganaste el duelo!" : "Ganó " + esc(d.win === d.a.id ? d.a.name : d.b.name)}</div>`;
        const html = side(d.a) + `<div class="mid">${mid}</div>` + side(d.b) + foot;
        hud.hidden = false; if (html !== hudHtml) { hudHtml = html; hud.innerHTML = html; }
      }
    };
  }
  window.ArcDuel = { floor, front, dance, ui };
})();
