# Genera el icono del juego en pixel art (cara de maguito con sombrero puntudo).
# Salida: assets/icono.svg, assets/icono-180.png, assets/icono-512.png y el favicon embebido en index.html.
#   python tools/favicon.py
import os, re, urllib.parse
from PIL import Image

N = 32
C = {"K": "#1a0e22", "P": "#7a46c8", "p": "#a878f0", "d": "#4a2488", "B": "#6a3a1a", "b": "#8a5a2a", "G": "#ffe27a", "g": "#c8901a",
     "S": "#f4c898", "s": "#d0946a", "E": "#1a0e22", "W": "#f4f0f8", "w": "#c0b8d8", "R": "#ff9a8a"}
px = {}
def put(x, y, c):
    if 0 <= x < N and 0 <= y < N: px[(x, y)] = c

# sombrero: cono que se curva hacia la derecha arriba
for y in range(4, 16):
    k = (y - 4) / 11
    cx = 15.5 + (1 - k) ** 2 * 5.5
    hw = 0.6 + k * 6.2
    x0, x1 = round(cx - hw), round(cx + hw)
    for x in range(x0, x1 + 1):
        put(x, y, "p" if x == x0 else "d" if x >= x1 - (1 if y > 9 else 0) else "P")
put(21, 3, "P"); put(22, 3, "d"); put(23, 4, "d")            # puntita caida
# cinta y hebilla
for y in (14, 15):
    for x in range(9, 23):
        if (x, y) in px: put(x, y, "b" if y == 14 else "B")
for x, y in [(15, 14), (16, 14), (15, 15), (16, 15)]: put(x, y, "G")
put(15, 14, "G"); put(16, 15, "g")
# ala del sombrero
for y in (16, 17):
    for x in range(4, 28):
        dx = (x - 15.5) / 12
        if dx * dx + ((y - 16.4) / 1.6) ** 2 <= 1: put(x, y, "d" if y == 17 else ("p" if x < 8 else "P"))
# cara
for y in range(18, 23):
    for x in range(10, 22):
        put(x, y, "s" if y == 18 else "S")
put(13, 19, "E"); put(18, 19, "E"); put(13, 20, "S"); put(11, 20, "R"); put(20, 20, "R")
# barba
for y in range(21, 30):
    hw = 6.2 - max(0, y - 23) * 1.0
    for x in range(round(15.5 - hw), round(15.5 + hw) + 1):
        if hw > 0: put(x, y, "w" if x >= round(15.5 + hw) - 1 or y >= 28 or (y > 22 and x == round(15.5 - hw)) else "W")
for x in (14, 15, 16, 17): put(x, 21, "W")                    # bigote
put(15, 22, "s"); put(16, 22, "s")
# estrellita dorada en la punta
for x, y in [(25, 2), (24, 3), (25, 3), (26, 3), (25, 4)]: put(x, y, "G")

# contorno automatico
filled = dict(px)
for (x, y) in list(filled):
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        q = (x + dx, y + dy)
        if q not in filled and 0 <= q[0] < N and 0 <= q[1] < N: px[q] = "K"

def rects():
    out = []
    for y in range(N):
        x = 0
        while x < N:
            c = px.get((x, y))
            if not c: x += 1; continue
            x2 = x
            while x2 + 1 < N and px.get((x2 + 1, y)) == c: x2 += 1
            out.append(f'<rect x="{x}" y="{y}" width="{x2 - x + 1}" height="1" fill="{C[c]}"/>'); x = x2 + 1
    return "".join(out)

svg = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" shape-rendering="crispEdges">'
       '<defs><radialGradient id="a" cx=".5" cy=".42" r=".6"><stop offset="0" stop-color="#5a2a9a"/><stop offset="1" stop-color="#140c24"/></radialGradient></defs>'
       '<rect width="32" height="32" rx="6" fill="url(#a)"/>' + rects() + '</svg>')
root = os.path.join(os.path.dirname(__file__), "..")
open(os.path.join(root, "assets", "icono.svg"), "w", encoding="utf-8").write(svg)

img = Image.new("RGBA", (N, N), (0, 0, 0, 0))
bg = Image.new("RGBA", (N, N), (28, 18, 48, 255))
mask = Image.new("L", (N, N), 0)
from PIL import ImageDraw
ImageDraw.Draw(mask).rounded_rectangle([0, 0, N - 1, N - 1], 6, fill=255)
img.paste(bg, (0, 0), mask)
for (x, y), c in px.items(): img.putpixel((x, y), tuple(int(C[c][i:i + 2], 16) for i in (1, 3, 5)) + (255,))
for s in (180, 512): img.resize((s, s), Image.NEAREST).save(os.path.join(root, "assets", f"icono-{s}.png"))

p = os.path.join(root, "index.html"); h = open(p, encoding="utf-8").read()
data = "data:image/svg+xml," + urllib.parse.quote(svg.replace('"', "'"), safe=" =:/.,-()'")
h = re.sub(r'<link rel="icon"[^>]*>', lambda m: f'<link rel="icon" type="image/svg+xml" href="{data}"><link rel="apple-touch-icon" href="assets/icono-180.png">', h, count=1)
h = h.replace('<link rel="apple-touch-icon" href="assets/icono-180.png"><link rel="apple-touch-icon" href="assets/icono-180.png">', '<link rel="apple-touch-icon" href="assets/icono-180.png">')
open(p, "w", encoding="utf-8", newline="").write(h)
print("icono listo")
