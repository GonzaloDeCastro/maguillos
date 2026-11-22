# Arcanos (nombre de trabajo)

MMORPG 2D de magos, en el navegador. Combate en tiempo real, vista desde arriba estilo GBA.
**Estado: primera versión jugable sin conexión** (el mundo corre dentro de la página, con otros magos controlados por bots).
La estructura ya está pensada para pasar a online sin rehacer el juego (ver `DISENO.md`).

## Cómo jugar

Abrí `index.html` con doble clic (no necesita instalar nada) y creá tu mago.

- **Elegís una escuela de magia y queda para siempre:** Fuego, Hielo, Oscuridad, Luz o Druida. Cada una tiene 4 hechizos propios.
- **Moverse:** WASD o flechas. **Hechizos:** clic izquierdo (1.º), clic derecho (2.º), o teclas 1-4 hacia donde apunta el mouse.
- **La base** (zona segura, con cerca) es donde reapareces al morir. Dentro no se puede atacar ni te pueden atacar.
- Fuera de la base, **los otros magos pueden matarte** (y vos a ellos). Al morir perdés el 10 % del oro y volvés a la base.
- Los monstruos dan experiencia, oro y objetos (sombreros, túnicas, báculos, anillos) de 4 rarezas. **I** abre la mochila.
- Tu personaje se guarda solo en el navegador.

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
