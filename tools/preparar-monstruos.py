#!/usr/bin/env python3
"""Prepara los sprites de monstruos generados con IA para el juego.

Lee los PNG de assets/sprites/monstruos/ (3 cuadros en fila, o una grilla de poses como lobo/gargola/ogro/zombie.png: ver GRILLAS, mirando a la derecha, fondo transparente) y escribe en
assets/sprites/monstruos/listos/<tipo>.png una hoja lista para el juego (3 columnas x 1 fila):
  - separa los 3 cuadros (por los huecos entre ellos) y los alinea por los pies y por el centro de masa del cuerpo
  - reduce todo al tamano que tendra en el juego (altura objetivo por monstruo, ver ALTO) y limpia los bordes semitransparentes
  - todos los cuadros de la hoja miden exactamente lo mismo
Tambien crea listos/_vista-previa.png (ampliada x4) para revisar el resultado.
Tus archivos originales no se tocan.

Uso:  python tools/preparar-monstruos.py
Nombres reconocidos (mayusculas y numero final no importan): poring/slime, lobo, esqueleto, esbirro, fuegoel, hieloel, sombra, raiz,
zombi, arana, gargola, ogro, caballero, boss.  Si hay varios (Lobo1, Lobo2) se usa el de numero mas bajo.
"""
import os, re
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

AQUI = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(AQUI, "..", "assets", "sprites", "monstruos")
OUT = os.path.join(SRC, "listos")
ALIAS = {"poring": "slime", "slime": "slime", "lobo": "lobo", "esqueleto": "esqueleto", "esbirro": "esbirro", "fuegoel": "fuegoel", "hieloel": "hieloel",
         "sombra": "sombra", "raiz": "raiz", "zombi": "zombi", "zombie": "zombi", "arana": "arana", "gargola": "gargola", "ogro": "ogro", "caballero": "caballero", "boss": "boss"}
# alto (en pixeles del juego) que ocupa el monstruo mas alto de la hoja; el mago mide ~56
ALTO = {"slime": 19, "lobo": 22, "esqueleto": 37, "esbirro": 36, "fuegoel": 36, "hieloel": 36, "sombra": 38, "raiz": 42, "zombi": 37,
        "arana": 24, "gargola": 48, "ogro": 62, "caballero": 46, "boss": 76}


# Hojas en grilla (256x256, varias poses y variantes): tipo -> (columnas, filas, [(fila, col) paso A, paso B, ataque], espejar)
# Se elige la variante de cada monstruo y se recortan sus 3 cuadros; espejar=True si el dibujo original mira a la izquierda.
GRILLAS = {"lobo": (4, 4, [(0, 0), (0, 1), (1, 1)], False),
           "gargola": (4, 4, [(0, 1), (2, 0), (3, 1)], False),
           "ogro": (3, 4, [(3, 0), (3, 1), (3, 2)], False),
           "zombi": (4, 4, [(1, 2), (1, 3), (0, 3)], True)}


def celdas(a, tipo):
    """Recorta los 3 cuadros de una hoja en grilla segun GRILLAS; None si el tipo no es de grilla o la imagen no es una grilla."""
    if tipo not in GRILLAS:
        return None
    cols, filas, elegidos, espejar = GRILLAS[tipo]
    h, w = a.shape[:2]
    if w // cols < 48:
        return None
    xs = [round(i * w / cols) for i in range(cols + 1)]; ys = [round(i * h / filas) for i in range(filas + 1)]
    out = []
    for r, c in elegidos:
        f = a[ys[r]:ys[r + 1], xs[c]:xs[c + 1]].copy()
        out.append(f[:, ::-1].copy() if espejar else f)
    return out


def separar(a):
    """Devuelve 3 imagenes (una por cuadro) usando piezas conectadas; funciona aunque los cuadros se solapen en horizontal."""
    mask = a[:, :, 3] > 40
    lab, n = ndi.label(ndi.binary_dilation(mask, structure=np.ones((3, 3)), iterations=2), structure=np.ones((3, 3)))
    comps = []
    for i in range(1, n + 1):
        m = (lab == i) & mask
        if m.sum() < 30:
            continue
        xs = np.where(m.any(axis=0))[0]; comps.append((m, (xs[0] + xs[-1]) / 2))
    if len(comps) < 3:
        return None
    cmin, cmax = min(c for _, c in comps), max(c for _, c in comps)
    grupos = [np.zeros_like(mask) for _ in range(3)]
    for m, c in comps:
        grupos[min(2, int((c - cmin) / (cmax - cmin + 1e-9) * 3))] |= m
    if any(not g.any() for g in grupos):
        return None
    out = []
    for g in grupos:
        f = a.copy(); f[~g] = 0; out.append(f)
    return out


def procesar(ruta, tipo):
    a = np.array(Image.open(ruta).convert("RGBA"))
    partes = celdas(a, tipo) or separar(a)
    if partes is None:
        w = a.shape[1]; cortes = [round(i * w / 3) for i in range(4)]
        partes = [a[:, cortes[i]:cortes[i + 1]] for i in range(3)]
        print("   aviso: no pude separar los cuadros; uso tercios iguales")
    frames = []
    for sub in partes:
        occ = sub[:, :, 3] > 40
        ys = np.where(occ.any(axis=1))[0]; xs = np.where(occ.any(axis=0))[0]
        sub = sub[ys[0]:ys[-1] + 1, xs[0]:xs[-1] + 1]; occ = sub[:, :, 3] > 40
        masa = float((occ.sum(axis=0) * np.arange(occ.shape[1])).sum() / occ.sum())
        frames.append((sub, masa))
    izq = max(int(round(m)) for _, m in frames); der = max(s.shape[1] - int(round(m)) for s, m in frames)
    cw, ch = izq + der, max(s.shape[0] for s, _ in frames)
    k = ALTO.get(tipo, 38) / ch                                  # factor de reduccion
    fw, fh = max(1, round(cw * k)), max(1, round(ch * k))
    hoja = Image.new("RGBA", (fw * 3, fh), (0, 0, 0, 0))
    for i, (s, m) in enumerate(frames):
        grande = np.zeros((ch, cw, 4), dtype=np.uint8)
        ox = izq - int(round(m)); oy = ch - s.shape[0]
        grande[oy:oy + s.shape[0], ox:ox + s.shape[1]] = s
        chico = np.array(Image.fromarray(grande).resize((fw, fh), Image.BOX))
        chico[:, :, 3] = np.where(chico[:, :, 3] >= 128, 255, 0)  # bordes nitidos, sin semitransparencias
        chico[chico[:, :, 3] == 0] = 0
        hoja.paste(Image.fromarray(chico), (i * fw, 0))
    os.makedirs(OUT, exist_ok=True)
    hoja.save(os.path.join(OUT, tipo + ".png"))
    print("  %-10s <- %-14s %d cuadros de %dx%d (reducido x%.3f)" % (tipo, os.path.basename(ruta), 3, fw, fh, k))
    return hoja


def main():
    elegidos = {}
    for f in sorted(os.listdir(SRC)):
        if not f.lower().endswith(".png"):
            continue
        tipo = ALIAS.get(re.sub(r"\d+$", "", os.path.splitext(f)[0].lower()))
        if tipo and tipo not in elegidos:
            elegidos[tipo] = os.path.join(SRC, f)
    if not elegidos:
        print("No encontre sprites en", os.path.abspath(SRC)); return
    print("Procesando", len(elegidos), "monstruos:")
    hojas = {t: procesar(r, t) for t, r in sorted(elegidos.items())}
    K, pad = 4, 6
    ancho = max(h.width for h in hojas.values()) * K + 2 * pad; alto = sum(h.height * K + pad for h in hojas.values()) + pad
    prev = Image.new("RGBA", (ancho, alto), (74, 106, 58, 255)); y = pad
    for t, h in hojas.items():
        im = h.resize((h.width * K, h.height * K), Image.NEAREST); prev.alpha_composite(im, (pad, y)); y += im.height + pad
    prev.save(os.path.join(OUT, "_vista-previa.png"))
    print("Listo. Revisa", os.path.abspath(os.path.join(OUT, "_vista-previa.png")))


if __name__ == "__main__":
    main()
