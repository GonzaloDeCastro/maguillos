// Formas animales del druida con las hojas del usuario (assets/sprites/formas-druida): 4 x 4 cuadros de 64 px.
// Si un PNG falta, se usa el dibujo por codigo de monsters.js.
(function () {
  "use strict";
  const CELL = 64;
  // cuadro = [fila, columna, espejado]
  const f = (r, c, m) => [r, c, m ? 1 : 0];
  const GATITO = {
    base: [62, 62, 62, 62],                                 // linea de los pies de cada fila
    down: { idle: [f(0, 0)], walk: [f(0, 1), f(0, 0), f(0, 2), f(0, 0)], hit: [f(0, 3)] },
    up: { idle: [f(3, 0)], walk: [f(3, 1), f(3, 0), f(3, 2), f(3, 0)], hit: [f(3, 3)] },
    right: { idle: [f(2, 0)], walk: [f(2, 1), f(2, 0), f(2, 2), f(2, 0)], hit: [f(2, 3)] },
    left: { idle: [f(1, 0)], walk: [f(1, 1), f(1, 0), f(1, 2), f(1, 0)], hit: [f(2, 3, 1)] }
  };
  const OSO = {
    base: [59, 57, 57, 62],
    down: { idle: [f(0, 0)], walk: [f(0, 1), f(0, 0), f(0, 1, 1), f(0, 0)], hit: [f(0, 3), f(0, 2)] },
    up: { idle: [f(3, 0)], walk: [f(3, 1), f(3, 0), f(3, 1, 1), f(3, 0)], hit: [f(3, 1)] },
    right: { idle: [f(1, 0)], walk: [f(1, 1), f(1, 0), f(1, 2), f(1, 3)], hit: [f(3, 3)] },
    left: { idle: [f(2, 0)], walk: [f(2, 1), f(2, 0), f(2, 2), f(2, 0)], hit: [f(3, 3, 1)] }
  };
  // el tigre solo tiene vistas de costado (mirando a la derecha): arriba y abajo usan el ultimo costado
  const side = m => ({ idle: [f(3, 0, m)], walk: [f(1, 0, m), f(1, 1, m), f(1, 2, m), f(1, 3, m)], hit: [f(2, 1, m), f(3, 1, m)] });
  const TIGRE = { base: [48, 47, 59, 61], right: side(0), left: side(1), sideOnly: true };

  // una forma por rango: gatito, oso, tigre y tigre alfa (el tigre mas grande y con aura)
  const FORM = [null,
    { img: "gatito", map: GATITO, k: 0.5, h: 30, w: 22, step: 120 },
    { img: "osito", map: OSO, k: 0.75, h: 37, w: 40, step: 170 },
    { img: "tigre", map: TIGRE, k: 0.75, h: 28, w: 44, step: 100 },
    { img: "tigre", map: TIGRE, k: 1, h: 38, w: 58, step: 95, aura: "#b8ff6a" }];

  const imgs = {};
  const ready = Promise.all(["gatito", "osito", "tigre"].map(n => new Promise(res => { const im = new Image(); im.onload = () => { imgs[n] = im; res(); }; im.onerror = () => res(); im.src = "assets/sprites/formas-druida/" + n + ".png"; })));

  const lastSide = new Map(), hitAt = new Map();
  const old = form => ArcRender.beast(form, 0);
  const size = form => { const F = FORM[form]; return imgs[F.img] ? { w: F.w, h: F.h } : { w: old(form).width, h: old(form).height }; };

  // o: { id, x, y (pies), dir, t, moving, attack }
  function draw(g, form, o) {
    const F = FORM[form], im = imgs[F.img], dir = o.dir || "down";
    if (dir === "left" || dir === "right") lastSide.set(o.id, dir);
    if (!im) {
      const c = ArcRender.beast(form, o.moving && Math.floor(o.t / 150) % 2 ? 1 : 0);
      g.save(); g.translate(o.x, o.y); if (dir === "left") g.scale(-1, 1); g.drawImage(c, -c.width / 2, -c.height + 1); g.restore(); return;
    }
    if (o.attack) { if (!hitAt.has(o.id)) hitAt.set(o.id, o.t); } else hitAt.delete(o.id);
    const view = F.map.sideOnly && (dir === "up" || dir === "down") ? lastSide.get(o.id) || "right" : dir, V = F.map[view];
    const list = o.attack ? V.hit : o.moving ? V.walk : V.idle;
    const i = o.attack ? Math.min(list.length - 1, Math.floor((o.t - hitAt.get(o.id)) / 130)) : Math.floor(o.t / F.step) % list.length;
    const [r, c, mirror] = list[i], k = F.k, breath = !o.moving && !o.attack ? Math.sin(o.t / 330) * 0.02 : 0;
    g.save(); g.translate(o.x, o.y); g.imageSmoothingEnabled = false;
    if (F.aura) {
      g.globalAlpha = 0.28 + 0.12 * Math.sin(o.t / 180); const gr = g.createRadialGradient(0, -14, 3, 0, -14, 36); gr.addColorStop(0, F.aura); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.beginPath(); g.ellipse(0, -14, 38, 26, 0, 0, 7); g.fill();
      g.globalAlpha = 0.8; g.strokeStyle = F.aura; g.lineWidth = 1; g.beginPath(); g.ellipse(0, 0, 24, 7, 0, 0, 7); g.stroke(); g.globalAlpha = 1;
    }
    if (mirror) g.scale(-1, 1);
    g.scale(1 - breath * 0.5, 1 + breath);
    g.drawImage(im, c * CELL, r * CELL, CELL, CELL, -CELL / 2 * k, -(F.map.base[r] - 1) * k, CELL * k, CELL * k);
    g.restore();
  }
  window.ArcForms = { ready, draw, size, DUR: 850 };
})();
