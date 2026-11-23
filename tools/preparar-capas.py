#!/usr/bin/env python3
"""Prepara las capas de un mago a partir de las hojas que entrega el usuario.

Entrada (en assets/sprites/magos/):  mago_<escuela>_desnudo.png, _tunica.png, _gorro.png, _vaculo.png|_baculo.png
Salida  (en assets/sprites/magos/capas/): <escuela>_cuerpo.png, _tunica.png, _cabeza.png, _gorro.png, _baculo.png

Lo que hace:
  - limpia los bordes semitransparentes (alpha duro);
  - le pone botas oscuras al cuerpo (la tunica no las trae);
  - recorta la cabeza del cuerpo ("_cabeza") para volver a dibujarla ENCIMA de la tunica y que el cuello alto no tape la cara.
Uso:  python tools/preparar-capas.py fuego
"""
import sys, os
import numpy as np
from PIL import Image

CELL = 288
BOOT = (74, 48, 32)

def load(path):
    im = Image.open(path).convert("RGBA"); a = np.array(im)
    a[:, :, 3] = np.where(a[:, :, 3] < 110, 0, 255)
    return a

def cells(a):
    rows, cols = a.shape[0] // CELL, a.shape[1] // CELL
    for r in range(rows):
        for c in range(cols):
            yield r, c, (r * CELL, c * CELL)

def main(school, base):
    names = {"cuerpo": "desnudo", "tunica": "tunica", "gorro": "gorro"}
    src = {}
    for k, v in names.items(): src[k] = load(os.path.join(base, f"mago_{school}_{v}.png"))
    for nm in ("baculo", "vaculo"):
        p = os.path.join(base, f"mago_{school}_{nm}.png")
        if os.path.exists(p): src["baculo"] = load(p); break
    body, robe = src["cuerpo"], src["tunica"]
    head = np.zeros_like(body); legs = body.copy()
    for r, c, (y0, x0) in cells(body):
        b = body[y0:y0 + CELL, x0:x0 + CELL]; t = robe[y0:y0 + CELL, x0:x0 + CELL]
        ys, xs = np.where(b[:, :, 3] > 0)
        # cabeza: desde la coronilla hasta el cuello (fila mas angosta cerca de la cabeza)
        cnt = (b[:, :, 3] > 0).sum(axis=1); top = int(np.argmax(cnt >= 4))
        cx = int(np.median(np.where(b[top:top + 20, :, 3] > 0)[1]))
        band = (b[:, max(0, cx - 40):cx + 40, 3] > 0).sum(axis=1)
        lo, hi = top + 28, top + 95
        neck = lo + int(np.argmin(band[lo:hi])); chin = neck + 2
        h = np.zeros_like(b); h[:chin] = b[:chin]; head[y0:y0 + CELL, x0:x0 + CELL] = h
        # botas: todo lo que queda por debajo del borde inferior de la tunica
        ty = np.where(t[:, :, 3] > 0)[0]; hem = int(ty.max()) - 8 if len(ty) else int(ys.max()) - 30
        lum = (b[:, :, :3].astype(float) @ np.array([0.299, 0.587, 0.114])) / 255.0
        m = (b[:, :, 3] > 0); m[:hem] = False
        sh = np.clip(0.45 + 1.1 * lum, 0.4, 1.25)
        for k in range(3): b[:, :, k] = np.where(m, np.clip(BOOT[k] * sh, 0, 255), b[:, :, k])
        legs[y0:y0 + CELL, x0:x0 + CELL] = b
    out = os.path.join(base, "capas"); os.makedirs(out, exist_ok=True)
    for k, arr in (("cuerpo", legs), ("tunica", robe), ("cabeza", head), ("gorro", src["gorro"]), ("baculo", src.get("baculo"))):
        if arr is not None: Image.fromarray(arr.astype(np.uint8)).save(os.path.join(out, f"{school}_{k}.png"))
    print("capas listas en", out)

if __name__ == "__main__":
    school = sys.argv[1] if len(sys.argv) > 1 else "fuego"
    main(school, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "sprites", "magos"))
