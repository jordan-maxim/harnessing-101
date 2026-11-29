---
id: PU-1
title: Opción powerUps y aparición determinista del escudo
status: testing
assignee:
  - '@worker-motor'
created_date: '2026-11-29T02:34:14Z'
updated_date: '2026-11-29T02:41:01Z'
labels:
  - engine
dependencies: []
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Toca: src/engine/powerups.ts (nuevo), src/engine/state.ts, src/engine/step.ts, src/runner/runMatch.ts. No toca: src/contract.ts, render, audio, play. Forma de la opción en specs/powerups.md (Decisiones). 1 escudo cada 25 ticks si no hay ninguno, en casilla libre, con fork('powerup'). Emite PowerUpSpawned.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Criterio 1: misma seed => mismas casillas y ticks de aparición, siempre en casilla libre (test)
- [x] #2 Criterio 5: con la opción apagada (default) el golden de la seed 7 sigue pasando
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 scripts/check en verde
- [x] #2 Test del criterio en src/engine/powerups.test.ts
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Spawn in src/engine/powerups.ts, wired via step() 4th arg powerUpRng and runMatch options. Deviation: src/engine/state.ts untouched; createState takes no options because frozen GameState has no field to keep the flag (see spec Decisiones). Tests: src/engine/powerups.test.ts; golden unchanged and green; scripts/simulate 100 seeds ok.

Review: pass. Spawn uses only fork('powerup').fork('tick:N'), order-independent free-cell scan, max 1; golden unchanged and green; step pure. Deviation (no createState option, flag = optional powerUpRng on step) accepted: GameState is frozen. Nit: specs/powerups.md 'Forma' line still says createState(map, botNames, options?) and contradicts the new Decisión; fix the spec text.
<!-- SECTION:NOTES:END -->
