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

**Poderes que crecen con el nivel.** Cada escuela tiene siempre 4 poderes y cada uno mejora de forma relacionada al subir de nivel (se ve con estrellas en la barra de hechizos; al pasar el mouse dice la próxima mejora). Ejemplos:
- Fuego: la bola de fuego quema 1 s, luego 2, 3 y 4 s (y al final explota en área).
- Druida: la forma animal pasa de gatito a gato montés, a tigre y a tigre alfa (en forma animal se ataca con zarpazos).
- Luz: la curación sana a 1, luego a 2 aliados, luego hace una lluvia que cura por zona. Su 4.º poder **revive** aliados caídos.
- Oscuridad: **levanta muertos** como esbirros que te siguen y pelean; se acumulan hasta un máximo que sube con el nivel.

**Si morís (campaña):** tu cuerpo queda en el suelo y elegís *revivir en casa* (volvés a la zona segura) o *dejar aquí* para que te revive un mago de luz.

**Varios magos:** podés crear hasta 6 magos; cada uno guarda su nivel, equipo y oro.

**Modos de juego**

- **Campaña cooperativa (mundo común):** subí de nivel con calma, cazá monstruos, juntá objetos y mejorá tu mago (se guarda). No hay combate entre magos.
  Con la tecla **G** armás un grupo de hasta 4 magos; para entrar a la **mazmorra** hacen falta al menos **3 escuelas distintas**.
  El líder abre el portal de la base con **E**. Los monstruos de la mazmorra sufren más daño de una escuela y resisten otra; al final hay un jefe.
- **Todos contra todos:** arena. **Solo con un mago de nivel máximo (20).** Gana quien llegue a 15 derrotas o tenga más a los 5 minutos.
- **Clan contra clan:** 4 contra 4, también solo con nivel máximo. Sin fuego amigo. Gana el clan con más derrotas.

Al subir de nivel aparece un efecto dorado (rayo de luz, anillos, destello) y un cartel con lo que mejoró.

**Controles:** WASD o flechas para moverse · clic izquierdo: hechizo 1 · clic derecho: hechizo 2 · teclas 1-4: hechizos hacia el mouse ·
E: portal · G: grupo · I: mochila · Enter: chat.

**En el celular** (horizontal): joystick en la mitad izquierda. Tocar un poder lo lanza al enemigo marcado con el círculo punteado; mantener y arrastrar muestra una guía para apuntar y al soltar sale hacia ahí (volver al centro y soltar cancela). Tocar la mitad derecha del juego lanza el poder 1 hacia ese punto.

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

## Detalles visuales
- Cada criatura muere distinto según la escuela que la mató: **fuego** la reduce a cenizas con brasas, **hielo** la congela y estalla en cristales, **oscuridad** absorbe su alma, **luz** la disuelve en luz dorada y **druida** la cubre de hojas y deja flores.
- Los objetos tienen ícono propio por tipo (sombrero, túnica, báculo, anillo), en el suelo y en la mochila, con brillo según la rareza.
- Todos los magos y monstruos tienen contorno y sombreado, detalles nuevos en la ropa y brillos que salen de su arma.
- **Esc** abre el menú: continuar, cambiar de personaje o salir del juego (el juego se pausa).
- Los magos se dibujan estilo Ragnarok Online (`client/mages.js`): cabeza grande, ojos con brillo, pelo, sombrero/capucha, túnica con detalles y arma propia (báculo, varita, grimorio, cetro). Cada monstruo deja su propio cadáver (slime, lobo, esqueleto, elementales, sombra, raíz).
- **Pantalla más grande:** ahora se ven 24x15 casilleros (antes 15x10), así los personajes quedan chicos respecto al mundo.
- **Magos estilizados** (cuerpo alto y delgado, 40 px) en lugar del estilo cabezón.
- **Sonido y música** generados por código (sin archivos): tres temas (mundo, mazmorra, arenas) y efectos por escuela. Botones arriba a la derecha para silenciar la música y el sonido por separado (atajos **M** y **N**).

## Tierras Malditas y poderes con carga
- **Segunda zona**: en el extremo este del camino hay una puerta (tecla **E**) a las *Tierras Malditas*: ceniza, arboles muertos y lava, con zombis, aranas gigantes, gargolas, ogros y caballeros malditos (nivel 8 a 15, mucha mas experiencia). Si caes volves a la base.
- **Poderes con tiempo de carga** (el mago queda quieto y concentra su poder; un aturdimiento la rompe): Meteoro (fuego), Escarcha (hielo), Drenar almas (oscuridad), Resurreccion (luz) y Forma animal (druida). Cada escuela tiene su animacion y al liberarlo la pantalla tiembla.
- **Movimiento elastico**: cada escuela respira, rebota o flota distinto y se estira al lanzar.
- Para ver todos los monstruos juntos: `tools/ver-monstruos.html` desde un servidor estatico.

## Tu mago es un personaje (tecla T)
- Tu mago tiene voz propia: habla solo de vez en cuando (en primera persona) y podes **hablar con el** con la tecla **T** o el boton "Hablar": preguntas rapidas (como estas, que me sugeris, que pensas de ese monstruo, que poderes uso, donde nos conviene ir, como vamos de nivel, contame de vos) o texto libre. Sus respuestas dependen de la situacion real: su vida y mana, el enemigo que apuntas, el lugar, su nivel y los objetos de la mochila.
- Cada poder tiene su **icono** en la barra y en el cuadro de ayuda.
- **Colores por escuela**: los objetos siempre toman la paleta de tu escuela (fuego = rojos/naranjas/amarillos, hielo = azules/blancos, oscuridad = violetas, luz = blancos/dorados, druida = verdes/marrones); lo que cambia entre objetos es la forma y las estadisticas.
- **Bots**: ahora hay 11. Los 6 cazadores nacen con un nivel parecido al tuyo, suben de nivel y, desde el nivel 8, viajan a las Tierras Malditas a cazar. Los 5 de la base siguen esperando para armar grupos.
