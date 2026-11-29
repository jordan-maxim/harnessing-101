# Glosario (borrador)

| Término | Significado en este código |
|---|---|
| **Tick** | Una unidad de simulación. En el código se llama `turn` (`GameState.turn`, `event.turn`) y en el navegador dura 220 ms. |
| **Turn (acción)** | Girar 90° a `left`/`right` sin moverse. No confundir con el tick. |
| **Tank** | Una entidad en la grilla: `id`, `botName`, `position`, `facing`, `hp`. |
| **Facing** | La dirección `N`/`E`/`S`/`W`. Norte = `y - 1`. |
| **Action** | Lo que declara un tanque en un tick: `move`, `turn`, `fire` o `wait`. |
| **Bot** | `{ name, act(view, rng) → Action }`. Decide por un tanque. |
| **BotView** | Lo que un bot puede ver: él mismo, los tanques vivos, los proyectiles y los muros. Es una copia. |
| **Humano / "you"** | El tanque controlado por teclado. Se llama `"you"`, y los `hunter` lo persiguen. |
| **hunter** | Bot que persigue al humano (o al más cercano) con BFS y dispara cuando lo tiene en línea. |
| **wanderer** | Bot aleatorio de ejemplo. |
| **Projectile** | Disparo en vuelo: `id`, `ownerId`, `position`, `facing`. |
| **Hit / Destroyed** | Un impacto resta 1 HP, y un tanque con 0 HP queda destruido (no actúa ni bloquea). |
| **Blocked** | Un movimiento que no ocurre por `wall`, `bounds` o `tank`. |
| **Step** | La función pura que resuelve un tick: `step(state, actions, errors, powerUpRng?)`. |
| **GameEvent** | Un registro de lo ocurrido en un tick (`TankMoved`, `TankHit`, `GameEnded`…). Es la única entrada del render y del audio. |
| **Session** | Una partida en vivo en la que un tanque usa la acción del humano. |
| **Match / runMatch** | Una partida headless completa que devuelve un `Replay`. |
| **Replay** | `{ seed, map, bots, events }`. TODO (humano): ¿sigue siendo un concepto vigente? Ya no hay reproductor. |
| **Frame** | Snapshot que dibuja el render: tanques, proyectiles, eventos y resultado. |
| **Spawn** | La posición y orientación inicial. El tanque `i` usa `spawns[i]`. |
| **Seed / Rng / fork** | La semilla de la partida. `fork(label)` crea un generador independiente por bot. |
| **Power-up** | Objeto en el suelo (`PowerUp { id, kind, position }`, id `pu-<tick>`). Hoy solo existe `kind: 'shield'`. |
| **Escudo / shield** | `Tank.shield`: absorbe el próximo impacto. Se gasta al absorber. Máximo 1 por tanque. |
| **ShieldAbsorbed** | Evento de un impacto absorbido por el escudo. Reemplaza a `TankHit`: el tanque no pierde vida. |
| **powerUpRng** | `fork('powerup')` que `runMatch`/`createSession` pasan a `step()`. Sin él no aparecen power-ups. |
| **Golden** | Log de eventos de la seed 7 guardado antes de la feature (`src/runner/golden/seed-7.json`). |
| **Cue** | Un sonido (`fire`, `hit`, `explosion`, `win`, `lose`, `powerup-spawn`, `powerup-collect`, `shield`) y su volumen, derivado de los eventos. |
| **Last standing** | La única condición de fin: queda ≤ 1 tanque vivo. Si mueren todos a la vez, es empate (`winnerId: null`). |
| **Arena** | Un mapa (`arena-30`, `arena-20`) o la vista 3D (`Arena3D`). |
