---
id: PU-4
title: Encender power-ups en el juego del navegador
status: testing
assignee:
  - '@worker-motor'
created_date: '2026-11-29T02:34:16Z'
updated_date: '2026-11-29T02:41:01Z'
labels:
  - play
dependencies: []
ordinal: 4000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Toca: src/play/session.ts, src/play/main.ts (solo la llamada a createSession). Solo cableado: pasar { powerUps: true }. No toca: engine, render, audio, contract. Hacerla después de las 3 tareas de engine.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 createSession acepta options y el navegador lo llama con { powerUps: true } (test en session.test.ts)
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 scripts/check en verde
- [x] #2 scripts/simulate en verde
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
createSession(bots, humanIndex, seed, map?, options?) forks 'powerup' and passes it to step(); main.ts passes { powerUps: true } in both createSession calls (start and restart). Tests in session.test.ts (option on/off; main.ts source check). Render/audio do not yet draw PowerUpSpawned/Collected/ShieldAbsorbed (other workers).

Review: pass. createSession options forks 'powerup' only when on; both main.ts calls pass { powerUps: true }. Source-regex test on main.ts accepted (DOM entry point, not importable in vitest). scripts/check 125 tests green, scripts/simulate 100 seeds ok.
<!-- SECTION:NOTES:END -->
