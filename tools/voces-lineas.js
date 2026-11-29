// Junta todo lo que los magos dicen en voz alta y lo imprime en JSON (lo usa generar-voces.py).
const D = require("../shared/data.js");
global.window = {};
require("../client/mago.js");
const V = require("../client/voces.js");
const M = window.ArcMind;
const out = [];
for (const school of Object.keys(D.SCHOOLS)) {
  const seen = new Set();
  const add = (text, kind) => { const k = text.replace(/[«»]/g, ""); if (!seen.has(k)) { seen.add(k); out.push({ school, text: k, kind }); } };
  for (const sp of D.SPELLS[school]) add(sp.n, "grito");
  for (const k in D.SUBS[school] || {}) for (const i in D.SUB_SPELLS[k] || {}) add(D.SUB_SPELLS[k][i].n, "grito");
  const talk = [].concat(M.TIPS[school], M.GEN, M.ARENA, Object.values(V.LINES), M.BIO[school], M.COMBO[school], M.OPEN[school]);
  for (const t of talk) for (const s of V.sentences(t.replace(/[«»]/g, ""))) add(s, "frase");
}
process.stdout.write(JSON.stringify(out));
