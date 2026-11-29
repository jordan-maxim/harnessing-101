# AGENTS.md

Bot Arena: juego 3D de tanques, 1 jugador contra 3 bots, para demos en vivo con proyector.

## Dónde vive el conocimiento
- Producto: `docs/product.md` · Diseño: `docs/design.md` · Arquitectura: `docs/architecture.md`
- Términos: `docs/glossary.md` · Decisiones: `docs/decisions/` · Specs: `specs/`

## Comandos
- Instalar y correr: `npm install` · `npm run dev`
- Verificar (un cambio no está terminado sin esto): `scripts/check`. Partidas headless: `scripts/simulate`.

## Convenciones
- `y` crece hacia abajo (norte = `y - 1`). En estado y eventos, `turn` = índice de tick.
- Aleatoriedad solo con el `Rng` de `src/rng.ts`, con un `fork(label)` por sistema; nunca el rng raíz directo.
- `src/engine/`: una regla por archivo; `step.ts` solo orquesta. `step()` es pura, no depende del
  orden de `state.tanks` y emite eventos ordenados por id de tanque.
- Los tanques con `hp <= 0` siguen en `state.tanks`, pero no actúan, no bloquean ni recogen nada.
- El render solo dibuja Frames: no calcula colisiones ni reglas.
- Valores visuales y de sonido en `render/theme.ts` y `audio/config.ts` (deben leerse desde el fondo de la sala).
- Un bot nuevo se registra en `bots/index.ts`. Los hunters persiguen al tanque `"you"` (nombre duplicado en `bots/hunter.ts` y `src/play/main.ts`).
- Los tests van junto al código (`*.test.ts`); fuera de `src/` o `bots/` no corren.

## Qué no se toca
- `src/contract.ts` sin una spec (y nunca con lógica).
- `src/play/`: solo conecta piezas; la lógica de juego va en `engine/`.
- Las reglas de ESLint: no se desactivan para que un cambio pase.
- El pre-commit (`.githooks/`): nunca `--no-verify`. Si falla, se arregla el código.
- `src/runner/golden/seed-7.json`: no se regenera para que un test pase. Si cambia, es una regresión.
