# Cómo entregar los sprites

Todo en **PNG con fondo transparente**, pixel art **sin suavizado** (nada de bordes difuminados), luz desde arriba a la izquierda.
Cada personaje/monstruo es **una sola hoja (spritesheet)** con los cuadros en una grilla. Todos los cuadros de una hoja miden **exactamente lo mismo**.
El juego calcula el tamaño del cuadro solo (ancho de la hoja ÷ columnas, alto ÷ filas), así que podés usar el tamaño que quieras
mientras sea **igual para los 5 magos** (recomendado **32 × 48 px por cuadro**; el mago ocupa ~40 px de alto dentro del cuadro).

**Pies siempre pegados al borde de abajo, centrados horizontalmente.** Dejá 1–2 px de margen transparente alrededor.

## 1. Magos → `assets/sprites/magos/`

Archivos (uno por escuela, con estos nombres exactos):
`fuego.png`  `hielo.png`  `oscuridad.png`  `luz.png`  `druida.png`

Grilla de **4 columnas × 3 filas** (4 filas si querés agregar el cuerpo caído):

```
             col 0        col 1        col 2        col 3
fila 0 ABAJO   quieto     paso izq.    paso der.    lanzando hechizo   (mira hacia la cámara)
fila 1 DERECHA quieto     paso izq.    paso der.    lanzando hechizo   (la IZQUIERDA la genero yo espejando)
fila 2 ARRIBA  quieto     paso izq.    paso der.    lanzando hechizo   (de espalda)
fila 3 (opcional) CAÍDO: col 0 = mago tendido en el suelo (si no lo hacés, giro el sprite de pie)
```
Con 32×48 la hoja mide **128 × 144 px** (o 128 × 192 con la fila opcional).
Para que el espejo funcione bien, dibujá el arma en la mano que quede del lado derecho del dibujo en la fila DERECHA y en ABAJO.

## 2. Monstruos → `assets/sprites/monstruos/`

Nombres exactos: `slime.png`  `lobo.png`  `esqueleto.png`  `fuegoel.png` (elemental de fuego)  `hieloel.png` (elemental de hielo)
`sombra.png`  `raiz.png`  `esbirro.png` (esqueleto invocado por el nigromante)  `boss.png` (Archimago corrupto)

Grilla de **3 columnas × 1 fila**, **mirando a la DERECHA** (la izquierda la genero espejando):
`col 0` = quieto / paso A · `col 1` = paso B · `col 2` = atacando.
Tamaños sugeridos por cuadro: slime 24×24 · lobo 40×32 · esqueleto 32×40 · elementales 32×40 · sombra 32×40 · raíz 32×40 · esbirro 32×40 · **boss 64×72**.
(Si el monstruo es de un tamaño distinto, avisame; el juego lo acomoda solo.)

## 3. Formas del druida → `assets/sprites/formas-druida/`

`gatito.png`  `gato.png`  `tigre.png`  `tigre-alfa.png` — misma grilla que un monstruo: **3 columnas × 1 fila**, mirando a la derecha
(quieto/paso A · paso B · zarpazo). Tamaños sugeridos: gatito 24×20 · gato 32×28 · tigre 40×32 · tigre alfa 48×40.

## 4. Cadáveres (opcional) → `assets/sprites/cadaveres/`

Un solo cuadro por monstruo, con el mismo nombre que el monstruo: `slime.png`, `lobo.png`, `esqueleto.png`, `fuegoel.png`, `hieloel.png`, `sombra.png`, `raiz.png`.
Si no están, el juego sigue usando los cadáveres dibujados por código.

## Cosas a tener en cuenta
- Mientras no exista un archivo, el juego usa el dibujo hecho por código (podés ir entregando de a poco, uno por uno).
- El **color del equipo** (sombrero, túnica, báculo) hoy cambia el dibujo del mago. Con tus sprites ese cambio de color no se aplica; si lo querés,
  habría que dibujar el equipo por capas aparte (lo vemos después).
- Los efectos de hechizos, la muerte por escuela, los íconos de objetos y los dibujos del mapa quedan como están, salvo que me pidas cambiarlos.

## Monstruos hechos con IA (flujo actual)
1. Poné los PNG (3 cuadros en fila, mirando a la derecha, fondo transparente) en `assets/sprites/monstruos/` con nombres como `poring.png`, `Lobo1.png`, `esqueleto.png`, `ogro.png`, `gargola.png`.
2. Corré `python tools/preparar-monstruos.py`: separa los cuadros, los alinea por los pies, los achica al tamaño del juego y deja las hojas en `assets/sprites/monstruos/listos/` (más una `_vista-previa.png`). Tus originales no se tocan.
3. El juego usa lo que haya en `listos/` (cuadro 1 y 2 al caminar, cuadro 3 al atacar) y dibuja por código lo que falte.
