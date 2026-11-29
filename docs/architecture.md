# Arquitectura (borrador)

TypeScript estricto, Vite (dev/build), Vitest (tests), ESLint. Runtime: navegador y Three.js. No hay backend.

## Capas y dependencias
```
contract.ts  ← tipos compartidos, sin lógica (todos dependen de él)
   ▲
engine/  ← reglas puras: state, step, move, turn, fire, collisions, ending, view, action, powerups
   ▲
runner/runMatch.ts  ← loop headless + decide() (manejo seguro de bots)
   ▲
play/session.ts  ← igual que runMatch, pero un tanque usa la acción del humano
   ▲
play/main.ts  ← entrada del navegador: URL, teclado, setInterval de ticks, HUD/banner
   │
   ├──► render/  (solo contract + render; lo hace cumplir ESLint)
   └──► audio/   (cues puros + síntesis Web Audio)

bots/  ← implementan `Bot` y solo ven `BotView`
maps/  ← datos de mapas en ASCII
rng.ts ← mulberry32 con fork(label) determinista
```

## Flujo de un tick
1. `main.ts` (cada 220 ms) guarda el frame anterior y toma la acción del humano (taps encolados y luego teclas mantenidas).
2. `session.play()`: cada bot vivo recibe `viewFor(state, id)` (una copia) y su `Rng` propio, y
   `decide()` valida lo que devuelve.
3. `step(state, actions, errors, powerUpRng?)` devuelve `{ state, events }` sin mutar nada:
   giros y planes de movimiento → colisiones entre tanques → los que avanzan recogen power-ups
   (`powerups.ts`) → avanzan los proyectiles en vuelo → se lanzan los nuevos (el escudo absorbe en
   `fire.ts`) → quizá aparece un power-up (solo si llega `powerUpRng`) → `TurnEnded` → `GameEnded` si corresponde.
4. `cuesFor(events)` produce los sonidos, y `render(frame, previous, t)` interpola en cada `requestAnimationFrame`.

## Invariantes
- Determinismo: misma semilla + mismos bots + mismas acciones = mismos eventos. Sin `Math.random`
  ni `Date.now` en engine, runner ni bots (ESLint). Los forks de RNG dependen solo de la semilla y de la
  etiqueta (`bot:tank-N`, `powerup`, y por tick `tick:<n>`).
- El resultado de `step` no depende del orden de `state.tanks`.
- Los bots no pueden romper la partida: una excepción o una acción inválida se convierten en `wait` + `BotErrored`.
- Las ids son `tank-<índice>`, `proj-<n>` y `pu-<tick>`, y el tanque `i` usa `map.spawns[i]`.
- Power-ups: apagados salvo que `runMatch`/`createSession` reciban `{ powerUps: true }`. En ese caso
  pasan `fork('powerup')` a `step()`. `GameState` no guarda el flag. El navegador los enciende.

## Verificación
- `scripts/check`: typecheck, lint y tests. Es el único criterio de "terminado".
- `scripts/simulate`: 100 seeds headless con power-ups encendidos. Falla con una excepción o si un tanque
  destruido recoge un power-up.
- Golden: `src/runner/golden.test.ts` compara los `events` de la seed 7 (power-ups apagados) con
  `src/runner/golden/seed-7.json`, capturado antes de la feature.
- `.githooks/pre-commit` (`git config core.hooksPath .githooks`) corre `scripts/check` si el commit
  toca `src/` o `bots/`, o mueve una tarea a `in_review`/`testing`/`done`.
- `.claude/hooks/lector.mjs` registra cada uso de herramienta de los agentes en
  `$(git rev-parse --git-common-dir)/lector.log`.

## Restos y deuda observada (sin cambiar)
- `Replay` en `contract.ts` sobrevive a la eliminación de replays y del CLI. `runMatch()` sigue vivo: lo
  usan los tests, el golden y `scripts/simulate`. El juego solo usa `decide()`.
- El comentario de `bots/index.ts` todavía dice "available to the CLI".
- `session.ts` duplica el loop de `runMatch`, incluido el armado de `powerUpRng`.
- El nombre `"you"` está duplicado en `bots/hunter.ts` y `play/main.ts`.
- TODO (humano): ¿se conserva `runMatch`/`Replay` a propósito (simulaciones, torneos de bots) o se puede borrar?

## Despliegue
- `npm run build` genera `dist/` estático.
- TODO (humano): ¿dónde se publica? No hay CI en el repo; el freno local es el pre-commit.
