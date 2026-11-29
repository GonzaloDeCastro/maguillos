// Pantallas para elegir: subclase (nivel 10) y mazmorra.
// ArcPaneles.subclase({school, look, lvl, current, price}, elegir) · ArcPaneles.mazmorra({lvl, size, lead}, entrar) · .close()
(function () {
  "use strict";
  const D = ArcData, $ = id => document.getElementById(id);
  let raf = 0, onPick = null;
  const box = () => $("pick");
  function close() { cancelAnimationFrame(raf); raf = 0; onPick = null; box().hidden = true; }
  function open(title, sub, cards, foot, pick) {
    onPick = pick; const b = box();
    b.innerHTML = `<div class="pk"><button class="px" data-x="1" title="Cerrar">✕</button><h2>${title}</h2><p>${sub}</p><div class="pkc">${cards}</div>${foot || ""}</div>`; b.hidden = false;
    cancelAnimationFrame(raf);
    const loop = t => {
      b.querySelectorAll("canvas[data-sub]").forEach(c => { const g = c.getContext("2d"); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); ArcPixel.draw(g, c.dataset.school, c.look, { sub: c.dataset.sub }, { x: c.width / 2, y: c.height - 10, dir: "down", t, scale: 3.4 }); });
      b.querySelectorAll("canvas[data-boss]").forEach(c => { const g = c.getContext("2d"), md = D.MOBS[c.dataset.boss], im = ArcRender.mob(c.dataset.boss, Math.floor(t / 420) % 2), k = Math.min((c.width - 8) / im.width, (c.height - 6) / im.height); g.imageSmoothingEnabled = false; g.clearRect(0, 0, c.width, c.height); g.drawImage(im, (c.width - im.width * k) / 2, c.height - 2 - im.height * k, im.width * k, im.height * k); });
      raf = requestAnimationFrame(loop);
    }; raf = requestAnimationFrame(loop);
  }
  function subclase(o, pick) {
    const school = o.school, subs = D.SUBS[school]; if (!subs) return;
    const change = !!o.current;
    const cards = Object.entries(subs).map(([k, s]) => {
      const pows = [2, 3].map(i => { const sp = D.spellFor(school, i, o.lvl, k); return `<div class="pkp"><img src="${ArcIcons.url(school, i, k)}" alt=""><div><b>${sp.n}</b><small>${sp.desc}</small></div></div>`; }).join("");
      const mine = o.current === k;
      return `<div class="pkcard" style="--c:${D.SCHOOLS[school].color}"><canvas data-sub="${k}" data-school="${school}" width="110" height="130"></canvas><h3>${s.n}</h3><p>${s.desc}</p>${pows}<button data-pick="${k}"${mine || (change && o.gold < D.RESPEC_PRICE) ? " disabled" : ""}>${mine ? "Tu subclase actual" : change ? "Cambiar por " + D.RESPEC_PRICE + " 🪙" : "Ser " + s.n}</button></div>`;
    }).join("");
    open(change ? "Cambiar de subclase" : "¡Elegí tu camino!", change ? "Conservás tus poderes 1 y 2." : "Llegaste al nivel " + D.SUB_LVL + ". Conservás tus poderes 1 y 2; cambian el 3 y el 4.", cards, change ? "" : `<small class="pkf">Más adelante podés cambiar pagando ${D.RESPEC_PRICE} de oro al mercader.</small>`, pick);
    box().querySelectorAll("canvas[data-sub]").forEach(c => { c.look = o.look; });
  }
  function mazmorra(o, pick) {
    const why = d => o.size < 2 ? "Armá un grupo de 2 o más" : !o.lead ? "Solo entra el líder del grupo" : o.lvl < d.min ? "Pide nivel " + d.min : "";
    const cards = D.DUNGEONS.map(d => { const no = why(d), b = D.MOBS[d.boss]; return `<div class="pkcard dun d${d.k}"><canvas data-boss="${d.boss}" width="120" height="90"></canvas><h3>${d.n}</h3><em>Nivel ${d.lv} · ${["Normal", "Difícil", "Muy difícil"][d.k]}</em><p>${d.desc}</p><p class="boss">Jefe: <b>${b.n}</b></p><button data-pick="${d.k}"${no ? " disabled" : ""}>${no || "Entrar"}</button></div>`; }).join("");
    open("Elegí una mazmorra", "Cada visita es distinta: cofres, altares, emboscadas, un portador de llave y, a veces, una maldición o una bendición.", cards, "", pick);
  }
  window.addEventListener("DOMContentLoaded", () => box().addEventListener("click", e => {
    if (e.target.closest("[data-x]") || e.target === box()) return close();
    const b = e.target.closest("[data-pick]"); if (b && !b.disabled && onPick) { const f = onPick; close(); f(b.dataset.pick); }
  }));
  window.ArcPaneles = { subclase, mazmorra, close, get open() { return !box().hidden; } };
})();
