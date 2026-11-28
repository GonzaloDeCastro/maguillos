// Magos con los que se interactua: elegirlos (clic), menu de opciones (clic derecho), ficha del elegido,
// panel del grupo con la vida de cada uno y la banderita "PARTY" en la espalda.
(function () {
  "use strict";
  const D = ArcData, $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

  // letras de 3x5 para la bandera
  const FONT = { P: ["###", "#.#", "###", "#..", "#.."], A: [".#.", "#.#", "###", "#.#", "#.#"], R: ["##.", "#.#", "##.", "#.#", "#.#"], T: ["###", ".#.", ".#.", ".#.", ".#."], Y: ["#.#", "#.#", ".#.", ".#.", ".#."] };
  function flag(g, px, py, t) {                              // estandarte que sale de la espalda
    const wave = x => Math.round(Math.sin(t / 190 + x / 5) * (x / 22));
    g.fillStyle = "#1a1008"; g.fillRect(px - 9, py - 34, 3, 27); g.fillStyle = "#c89050"; g.fillRect(px - 8, py - 33, 1, 25); g.fillStyle = "#ffe27a"; g.fillRect(px - 9, py - 36, 3, 3);
    for (let x = 0; x < 23; x++) { const y = py - 33 + wave(x), X = px - 10 - x; g.fillStyle = "#1a1008"; g.fillRect(X, y - 1, 1, 11); g.fillStyle = x > 20 ? "#ffd84a" : "#1f7a3a"; g.fillRect(X, y, 1, 9); g.fillStyle = "#3aa858"; g.fillRect(X, y, 1, 1); }
    "PARTY".split("").forEach((ch, i) => FONT[ch].forEach((row, j) => [...row].forEach((c, k) => { if (c !== "#") return; const x = 20 - (i * 4 + k); g.fillStyle = "#fff6c0"; g.fillRect(px - 10 - x, py - 31 + j + wave(x), 1, 1); })));
  }
  function marker(g, px, py, t) {                            // aro bajo el mago elegido
    g.save(); g.strokeStyle = "#ffe27a"; g.lineWidth = 1.2; g.setLineDash([4, 3]); g.lineDashOffset = -t / 70; g.beginPath(); g.ellipse(px, py - 1, 13, 5.5, 0, 0, 7); g.stroke(); g.restore();
    const y = py - 52 + Math.sin(t / 220) * 2; g.fillStyle = "#1a1008"; g.fillRect(px - 5, y - 1, 11, 4); g.fillStyle = "#ffe27a"; g.fillRect(px - 4, y, 9, 2); g.fillRect(px - 2, y + 2, 5, 2); g.fillRect(px, y + 4, 1, 2);
  }

  function ui(send) {
    let sel = null, S = null, mode = "coop", menuFor = null, whoHtml = "", partyHtml = "", menuHtml = "";
    const who = $("who"), menu = $("ctx"), panel = $("partyHud");
    const find = id => S && S.players.find(p => p.id === id);
    const members = () => (S && S.party ? S.party.members : []);
    const inParty = id => members().some(m => m.id === id);
    function options(p) {                                    // que se puede hacer con ese mago, y por que no
      const y = S.you, pt = S.party, near = Math.hypot(p.x - y.x, p.y - y.y), lead = !pt || pt.leader === y.id, size = members().length, list = [];
      list.push({ a: "duel", n: "⚔ Retar a duelo", no: p.dead ? "está caído" : p.duel || y.duel ? "hay un duelo en curso" : S.z === 1 ? "no en la mazmorra" : near > 200 ? "acercate" : "" });
      list.push(inParty(p.id) ? { a: "leave", n: "🚪 Salir del grupo", no: "" } : { a: "invite", n: "👥 Invitar al grupo", no: !lead ? "solo el líder" : p.party ? "ya tiene grupo" : size >= 4 ? "grupo completo" : near > 160 ? "acercate" : "" });
      list.push({ a: "dungeon", n: "🌀 Ir a la mazmorra", no: S.z === 1 ? "ya están adentro" : size < 2 ? "armá un grupo" : !lead ? "solo el líder" : "" });
      return list;
    }
    const buttons = p => options(p).map(o => `<button data-a="${o.a}"${o.no ? " disabled" : ""}>${o.n}${o.no ? `<small>${o.no}</small>` : ""}</button>`).join("");
    function run(a, id) {
      if (a === "duel") send({ t: "duel", id }); else if (a === "invite") send({ t: "invite", id }); else if (a === "leave") send({ t: "leave" }); else if (a === "dungeon") send({ t: "dungeon" });
      closeMenu();
    }
    const closeMenu = () => { menu.hidden = true; menuFor = null; };
    const press = (el, fn) => el.addEventListener("pointerdown", e => { const b = e.target.closest("button, [data-sel]"); e.stopPropagation(); if (!b) return; e.preventDefault(); if (!b.disabled) fn(b); });
    press(menu, b => run(b.dataset.a, menuFor));
    press(who, b => { if (b.dataset.a === "close") { sel = null; who.hidden = true; } else run(b.dataset.a, sel); });
    press(panel, b => { if (b.dataset.a) run(b.dataset.a); else if (find(b.dataset.sel)) sel = b.dataset.sel; });
    document.addEventListener("pointerdown", e => { if (!menu.hidden && !menu.contains(e.target)) closeMenu(); }, true);
    return {
      get selected() { return sel; },
      select(id) { sel = id; whoHtml = ""; },
      clear() { sel = null; who.hidden = true; closeMenu(); },
      get menuOpen() { return !menu.hidden; },
      closeMenu,
      openMenu(id, clientX, clientY) {
        const p = find(id); if (!p) return; sel = id; menuFor = id; whoHtml = "";
        menuHtml = `<div class="ct"><b style="color:${D.SCHOOLS[p.school].color}">${esc(p.name)}</b> <small>Nv ${p.lvl}</small></div>${buttons(p)}`; menu.innerHTML = menuHtml; menu.hidden = false;
        const r = $("stage").getBoundingClientRect(), w = menu.offsetWidth, h = menu.offsetHeight;
        menu.style.left = Math.max(4, Math.min(r.width - w - 4, clientX - r.left)) + "px"; menu.style.top = Math.max(4, Math.min(r.height - h - 4, clientY - r.top)) + "px";
      },
      update(snap, md) {
        S = snap; mode = md; const y = S.you;
        if (mode !== "coop") { who.hidden = panel.hidden = true; closeMenu(); return; }
        // ficha del mago elegido
        const p = sel && find(sel);
        if (!p || y.duel) { if (sel && !p) sel = null; who.hidden = true; if (!p) closeMenu(); }
        else {
          const html = `<div class="wh"><b style="color:${D.SCHOOLS[p.school].color}">${esc(p.name)}</b><small>${D.SCHOOLS[p.school].title} · Nv ${p.lvl}</small><button data-a="close" class="x">✕</button></div><div class="hpb"><i style="width:${100 * p.hp / p.maxhp}%"></i><span>${p.hp} / ${p.maxhp}</span></div><div class="wb">${buttons(p)}</div>`;
          who.hidden = false; if (html !== whoHtml) { whoHtml = html; who.innerHTML = html; }
        }
        // panel del grupo (como en el MU: nombre, vida y donde esta cada uno)
        const pt = S.party;
        if (!pt) { panel.hidden = true; partyHtml = ""; return; }
        const zone = z => z === 1 ? "en la mazmorra" : z >= 2 ? D.ZONES[z].name : "mundo común", lead = pt.leader === y.id;
        const html = `<div class="ph">👥 PARTY <small>${pt.members.length}/4</small></div>` + pt.members.map(m => `<div class="pr${m.dead ? " dead" : ""}" data-sel="${m.id}"><span><b style="color:${D.SCHOOLS[m.school].color}">${m.id === pt.leader ? "★ " : ""}${esc(m.name)}</b>${m.id === y.id ? " <small>(vos)</small>" : ""}</span><div class="hpb"><i style="width:${100 * m.hp / m.maxhp}%"></i><span>${m.dead ? "caído" : m.hp + "/" + m.maxhp}</span></div>${m.z !== S.z ? `<small>📍 ${zone(m.z)}</small>` : ""}</div>`).join("")
          + `<div class="pf">${lead && S.z !== 1 ? `<button data-a="dungeon">🌀 Mazmorra</button>` : ""}<button data-a="leave">Salir</button></div>`;
        panel.hidden = false; if (html !== partyHtml) { partyHtml = html; panel.innerHTML = html; }
      }
    };
  }
  window.ArcSocial = { ui, flag, marker };
})();
