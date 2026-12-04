# Diseño: de sin conexión a MMORPG

## Idea central
El juego se divide en dos partes que solo hablan por mensajes simples:

1. **Mundo** (`shared/sim.js`, `shared/data.js`): decide todo (movimiento, hechizos, daño, muertes, botín).
   No sabe nada de pantallas. Recibe *órdenes* (`command`) y avanza el tiempo (`step`). Devuelve *fotos* (`snapshot`).
2. **Cliente** (`client/`): dibuja las fotos y manda las órdenes del jugador. No decide nada del juego.

El "cable" entre ambos es `client/net.js`. Hoy es **local** (el mundo corre en la misma página). Para ir online se agrega
`ArcNet.online(url, perfil)` con la **misma interfaz** (`send`, `onSnapshot`, `exportProfile`) y el resto del cliente no cambia.

### Salas entre navegadores (ya implementado)
`ArcNet.host(perfil)` corre el mundo como `local` y además abre una sala (PeerJS/WebRTC): cada amigo que entra con `ArcNet.join(código, perfil)`
se suma con `addPlayer`, sus órdenes van a `command` y recibe `snapshot(id)` unas 20 veces por segundo. Es el mismo contrato que tendrá el servidor.

### Mensajes (ya definidos)
- Cliente → mundo: `{t:"input",mx,my}`, `{t:"cast",slot,tx,ty}`, `{t:"equip",id}`, `{t:"unequip",slot}`, `{t:"discard",id}`, `{t:"chat",text}`
- Mundo → cliente: `snapshot` (tu estado completo + lo que hay cerca + eventos nuevos). Ya pasa por JSON, como pasaría por internet.

## Pasos para pasar a online
1. **Servidor Node** (`server/server.js`): carga `shared/sim.js`, crea un `World`, y por cada conexión WebSocket hace `addPlayer`,
   reenvía órdenes a `command` y manda `snapshot(id)` ~20-30 veces por segundo. (El código del mundo no se toca.)
2. **Cliente online**: `ArcNet.online` abre el WebSocket y expone la misma interfaz que `local`.
3. **Cuentas y persistencia**: hoy el perfil va a `localStorage`. En el servidor: usuario + contraseña (con hash) y una base
   (SQLite al principio) donde se guarda `exportProfile`. La escuela de magia queda fija por personaje.
4. **Anti-trampa**: ya está la base (el servidor decide el daño, el maná y los tiempos de recarga; el cliente solo pide).
   Falta validar la tasa de órdenes por segundo y desconectar a quien abuse.
5. **Suavidad**: predicción del movimiento propio en el cliente y corrección con el snapshot (hoy no hace falta: es local).
6. **Muchos jugadores**: el snapshot ya filtra por cercanía (solo ves lo que está a ~280 px). Más adelante, zonas/instancias.
7. **Hosting**: GitHub Pages sigue sirviendo el cliente; el servidor necesita un servicio que corra Node todo el tiempo.

## Modos (ya implementados en `shared/sim.js`)
El mundo recibe `new World(seed, {mode})` con `mode` = `coop` | `dm` | `team`. Las reglas de quién puede dañar a quién están en `hostile()`/`friendly()`.
La mazmorra es otra zona (`z = 1`) con su propio mapa: cada entidad lleva `z` y el snapshot solo muestra lo de tu zona.
En arenas todos juegan a nivel 10 sin equipo para que sea parejo (se cambia en `recalc`).

## Hoja de ruta de juego
- [x] Escuelas (5) con 4 hechizos cada una, combate en tiempo real, PvP con reaparición
- [x] Tres modos: cooperativo con mazmorra y jefe, todos contra todos, clan contra clan
- [x] Grupos (hasta 4) y regla de 3 escuelas distintas para la mazmorra; aspecto propio por escuela
- [x] Monstruos, experiencia, niveles (hasta 20), objetos con rarezas y equipo
- [ ] Más zonas y monstruos, jefes, misiones
- [ ] Más objetos (con aspecto visible), comerciante en la base, mejora de equipo
- [ ] Grupos / gremios, chat global
- [ ] Sonido y música
- [ ] Servidor online
