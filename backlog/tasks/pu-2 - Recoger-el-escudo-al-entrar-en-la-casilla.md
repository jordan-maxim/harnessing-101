---
id: PU-2
title: Recoger el escudo al entrar en la casilla
status: testing
assignee:
  - '@worker-motor'
created_date: '2026-11-29T02:34:15Z'
updated_date: '2026-11-29T02:41:01Z'
labels:
  - engine
dependencies: []
ordinal: 2000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Toca: src/engine/powerups.ts, src/engine/step.ts. No toca: contract, fire.ts, render, audio, play. Un tanque vivo sin escudo que termina su movimiento en la casilla lo recoge: shield = true, se quita del mapa, emite PowerUpCollected. Con escudo pasa por encima sin evento.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Criterio 2: tanque sin escudo entra => lo recoge y se emite PowerUpCollected (test)
- [x] #2 Criterio 4: un tanque destruido nunca recoge (test)
- [x] #3 Criterio 6: dos tanques que llegan a la vez => ninguno entra, nadie recoge (test)
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 scripts/check en verde
- [x] #2 Tests en src/engine/powerups.test.ts
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
collectPowerUp in src/engine/powerups.ts, called from step.ts only for tanks that actually moved; PowerUpCollected is pushed right after that tank's TankMoved. Decision (in spec): pickup only on entering; a tank already standing on a power-up (e.g. rolled over it shielded, later lost the shield) does not collect until it enters a power-up cell again. Tests in src/engine/powerups.test.ts.

Review: pass. Pickup only on an unblocked TankMoved, event right after it, sorted by tank id. Criteria 2/4/6 tested. Note: hp guard in collectPowerUp is unreachable (dead tanks never get an intent); criterion 4 holds via step's filter.
<!-- SECTION:NOTES:END -->
