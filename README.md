# Arcanos (nombre de trabajo)

MMORPG 2D de magos, en el navegador. Combate en tiempo real, vista desde arriba estilo GBA.
**Estado: primera versión jugable sin conexión** (el mundo corre dentro de la página, con otros magos controlados por bots).
La estructura ya está pensada para pasar a online sin rehacer el juego (ver `DISENO.md`).

## Cómo jugar

Abrí `index.html` con doble clic (no necesita instalar nada), creá tu mago y elegí un modo.

**Tu escuela de magia queda para siempre.** Cada una tiene su propio estilo y 4 hechizos:

| Escuela | Estilo | Arma |
|---|---|---|
| Fuego | sombrero alto con llama, túnica con borde de fuego | báculo con llama |
| Hielo | sombrero con piel blanca, cuello de piel | varita pequeña de cristal |
| Oscuridad | capucha con ojos brillantes, capa raída | grimorio (libro) |
| Luz | aureola dorada, túnica blanca y oro | cetro con estrella |
| Druida | corona de hojas con astas, túnica de hojas | báculo nudoso |

**Modos de juego**

- **Cooperativo (mundo común):** cazá monstruos, juntá objetos y mejorá tu mago (se guarda). No hay combate entre magos.
  Con la tecla **G** armás un grupo de hasta 4 magos; para entrar a la **mazmorra** hacen falta al menos **3 escuelas distintas**.
  El líder abre el portal de la base con **E**. Los monstruos de la mazmorra sufren más daño de una escuela y resisten otra; al final hay un jefe.
- **Todos contra todos:** arena. Gana quien llegue a 15 derrotas o tenga más a los 5 minutos. Todos nivel 10.
- **Clan contra clan:** 4 contra 4, solo jugás con tu clan. Sin fuego amigo. Gana el clan con más derrotas.

**Controles:** WASD o flechas para moverse · clic izquierdo: hechizo 1 · clic derecho: hechizo 2 · teclas 1-4: hechizos hacia el mouse ·
E: portal · G: grupo · I: mochila · Enter: chat.

## Estructura

| Carpeta | Qué hace |
|---|---|
| `shared/` | El **mundo**: datos (escuelas, hechizos, monstruos, mapa, objetos) y la simulación. No dibuja nada. Es el código que correrá en el servidor. |
| `client/` | La **pantalla**: dibujo, controles, menús, y el "cable" (`net.js`) hacia el mundo. |
| `tools/test-sim.js` | Prueba del mundo sin pantalla: `node tools/test-sim.js` |

## Probar el mundo sin pantalla

```bash
node tools/test-sim.js
```
