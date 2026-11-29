---
id: PU-3
title: El escudo absorbe un disparo
status: testing
assignee:
  - '@worker-motor'
created_date: '2026-11-29T02:34:16Z'
updated_date: '2026-11-29T02:41:01Z'
labels:
  - engine
dependencies: []
ordinal: 3000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Toca: src/engine/fire.ts (+ fire.test.ts). No toca: contract, render, audio, play. Tanque con escudo alcanzado: no pierde vida, shield = false, el proyectil se consume, emite solo ShieldAbsorbed (sin TankHit). Dos disparos el mismo tick: en orden de creación, el primero se absorbe y el segundo daña.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Criterio 3: con escudo, un impacto no quita vida, quita el escudo y emite ShieldAbsorbed sin TankHit (test)
- [x] #2 Desempate: dos disparos el mismo tick => ShieldAbsorbed y luego TankHit (test)
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 scripts/check en verde
- [x] #2 Tests en src/engine/fire.test.ts
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Absorb rule in src/engine/fire.ts (hit()). Deviation: step.ts also touched (outside the task's file list), minimally: it creates the shared shieldsUsed set in FireContext (like hp) and clears shield on the final tanks. Without it a used shield could not persist or be shared across the tick's projectiles. Tests in fire.test.ts, incl. same-tick pickup protects.

Review: pass. Shielded hit -> only ShieldAbsorbed, projectile consumed, shield cleared in returned state via local shieldsUsed (no input mutation). Hits resolve in array order (in-flight then new by id), never string-sorted. Same-tick pickup protects (tested). step.ts touch accepted: required for sharing/persisting.
<!-- SECTION:NOTES:END -->
