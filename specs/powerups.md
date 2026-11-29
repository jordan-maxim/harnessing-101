# Spec: power-ups

**Estado: implementada** en `mi-harness` (PU-1 a PU-6 en `done`; PU-7 queda como `later`). Esta spec
describe el código tal como quedó.

## Objetivo
Los power-ups dan una ventaja temporal. El primero es un **escudo que absorbe un disparo**.

## Criterios de aceptación
Cada criterio se responde con sí o no.

1. **Determinismo del spawn.** Dada la misma seed, cuando se juega la partida, entonces los power-ups
   aparecen en las mismas casillas y en los mismos ticks, y siempre en casillas libres.
2. **Recoger.** Dado un power-up en una casilla, cuando un tanque **sin escudo** entra en esa casilla,
   entonces lo recoge y se emite `PowerUpCollected`. Un tanque con escudo no lo recoge (ver Decisiones).
3. **El escudo absorbe.** Dado un tanque con escudo, cuando lo alcanza un disparo, entonces no pierde
   vida, pierde el escudo y se emite `ShieldAbsorbed`.
4. **Los destruidos no recogen.** Dado un tanque destruido, cuando un power-up está en su casilla,
   entonces nunca lo recoge.
5. **Sin regresión.** Dada la seed 7 con los power-ups apagados, cuando se juega la partida, entonces
   el log de eventos es idéntico al de antes de esta feature.
6. **Llegada simultánea.** Dados dos tanques que intentan entrar en el mismo tick a la casilla de un
   power-up, cuando se resuelve el tick, entonces ninguno entra y nadie lo recoge. Lo resuelve la regla
   de bloqueo que ya existe (`src/engine/collisions.ts`). _(Fuente: artículo, Módulo 4, Paso 2.)_

## Contrato
Eventos nuevos en `src/contract.ts`, todos con `type` y `turn` como los existentes _(decisión humana)_:
- `PowerUpSpawned`: `{ turn, powerUpId, kind: 'shield', position }`
- `PowerUpCollected`: `{ turn, powerUpId, kind, tankId, position }`
- `ShieldAbsorbed`: `{ turn, tankId, shooterId, projectileId }`

Tipos de estado _(decisión humana)_:
- `GameState` gana `powerUps: PowerUp[]`.
- `Tank` gana `shield: boolean`.
- `BotView` no cambia: los bots todavía no ven los power-ups.

## Fuera de alcance
- Otros power-ups además del escudo.
- Una UI para elegir qué power-ups están activos.

## Decisiones
_Se completa durante la implementación: cuánto dura el escudo, cada cuánto aparecen…_ _(Fuente: artículo.)_

- **Impacto con escudo** _(decisión humana)_: se emite solo `ShieldAbsorbed`, sin `TankHit`, porque el
  tanque no pierde vida. El render y el audio reaccionan a `ShieldAbsorbed`.
- **Encendido y apagado** _(decisión humana)_: es una opción de `runMatch`/`createSession` y viene
  **apagada por defecto**, así que las partidas headless y el golden de la seed 7 no cambian. El juego
  en el navegador la enciende.
  Forma _(decisión de implementación, para que todas las piezas coincidan)_:
  `runMatch(bots, seed, tickLimit, map?, options?)` y `createSession(bots, humanIndex, seed, map?, options?)`,
  con `options?: { powerUps?: boolean }`. `createState` no cambia (ver la decisión del worker más abajo).
- **Aparición** _(decisión humana)_: aparece 1 escudo cada N ticks, solo si no hay ninguno en el mapa
  (máximo 1 a la vez). Es determinista con su propio `fork('powerup')`. N es una constante del motor.
  N es `SPAWN_INTERVAL = 25` ticks (≈ 5.5 s) en `src/engine/powerups.ts`. TODO (humano): ajustarlo jugando.
- **Casilla libre** _(decisión humana)_: cualquier casilla dentro de la grilla que no sea muro, ni la
  casilla de un tanque vivo, ni la de otro power-up. Los tanques destruidos no bloquean.
- **Sin acumulación** _(decisión humana)_: un tanque que ya tiene escudo pasa por encima sin recogerlo y
  no se emite ningún evento. Cada tanque tiene como máximo 1 escudo.
- **Duración** _(decisión humana)_: el escudo dura hasta absorber un disparo, y los power-ups del suelo
  no expiran. La recolección ocurre con el movimiento, antes de que vuelen los proyectiles, así que un
  escudo recogido protege en ese mismo tick (coincide con el orden de `step.ts`).
- **Desempate** _(decisión humana)_: si dos proyectiles alcanzan en el mismo tick a un tanque con escudo,
  se resuelven en orden de creación (`proj-0`, `proj-1`…; ojo, es orden numérico, no de string), como ya
  itera `step.ts`. El primero se absorbe (`ShieldAbsorbed`) y el segundo hace daño (`TankHit`).
- **Golden** _(decisión humana)_: el test de la seed 7 compara solo `events` de
  `src/runner/golden/seed-7.json` (lineup `hunter,hunter,hunter,wanderer`, `arena-30`).

- **Dónde vive el encendido** _(decisión de implementación, @worker-motor)_: `GameState` está congelado y
  no tiene campo para la opción, así que `createState` no la recibe (no tendría dónde guardarla). La
  llevan `runMatch`/`createSession`, que pasan `rng.fork('powerup')` como 4.º argumento de
  `step(state, actions, errors, powerUpRng?)`; sin ese argumento no aparece nada.
- **Cuándo y dónde aparece** _(decisión de implementación, @worker-motor)_: al final de los ticks con
  `(turn + 1) % 25 === 0` (el primero en `turn` 24), después de movimientos e impactos, así que un
  tanque destruido en ese tick ya no bloquea. Se sortea entre las casillas libres en orden fila a fila
  con `fork('powerup').fork('tick:<turn>')`, para que `step()` siga pura. Id: `pu-<turn>`. El evento
  va justo antes de `TurnEnded`. Si no hay casilla libre, ese tick no aparece.
- **Recoger solo al entrar** _(decisión de implementación, @worker-motor)_: se recoge al terminar un
  `TankMoved` en la casilla, y `PowerUpCollected` va justo después de ese `TankMoved`. Un tanque que ya
  está parado sobre un power-up (pasó con escudo y luego lo perdió) no lo recoge hasta volver a entrar.

- **Visual** _(designer, 2.ª revisión)_: la gema y la burbuja son magenta `#ff4dff`, no cian, porque el
  cian se confundía con los tanques azul y verde. Valores en `src/render/theme.ts` (`powerUp`, `shield`).
- **Sonido** _(@worker-audio)_: tres cues nuevos (`powerup-spawn`, `powerup-collect`, `shield`) con
  volumen por distancia. El de `shield` reemplaza al de impacto. Valores en `audioConfig.powerUp`.

## Dónde se prueba cada criterio
| Criterio | Test |
|---|---|
| 1 Determinismo del spawn | `src/engine/powerups.test.ts` › power-up spawn (same seed, free cell) y `scripts/simulate` |
| 2 Recoger | `src/engine/powerups.test.ts` › power-up pickup (enters the cell / shielded rolls over) |
| 3 El escudo absorbe | `src/engine/fire.test.ts` › shield (absorbs, two hits, same-tick pickup) |
| 4 Los destruidos no recogen | `src/engine/powerups.test.ts` › destroyed tank never collects y `scripts/simulate` |
| 5 Sin regresión | `src/runner/golden.test.ts` (seed 7, solo `events`) |
| 6 Llegada simultánea | `src/engine/powerups.test.ts` › two tanks entering the same cell |

## Preguntas abiertas
Las 25 preguntas del Paso 2 están respondidas (ver Decisiones). Quedan las del playtest:
- TODO (humano): ajustar N jugando.
- TODO (humano): balance. Un autopilot con puntería perfecta les ganó a 3 hunters solo en 6 de 20 seeds.
  ¿El jugador humano puede ganar? (ver `docs/product.md`, criterio de éxito)
- TODO (humano): la cámara de seguimiento casi nunca muestra dónde está el escudo, y el HUD no muestra
  quién lo tiene. ¿Hace falta un indicador? Sería una spec nueva.
