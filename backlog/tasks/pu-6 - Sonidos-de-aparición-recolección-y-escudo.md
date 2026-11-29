---
id: PU-6
title: Sonidos de aparición, recolección y escudo
status: in_review
assignee:
  - '@worker-audio'
created_date: '2026-11-29T02:34:18Z'
updated_date: '2026-11-29T02:35:52Z'
labels:
  - audio
dependencies: []
ordinal: 6000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Toca: src/audio/cues.ts, src/audio/config.ts, src/audio/audio.ts (+ cues.test.ts). No toca: engine, render, contract, play. PowerUpSpawned, PowerUpCollected y ShieldAbsorbed producen cues nuevos con volumen por distancia.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 cuesFor convierte los 3 eventos nuevos en cues con volumen por distancia (test en cues.test.ts)
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 scripts/check en verde
- [x] #2 Tests en src/audio/cues.test.ts
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Humano: escuchar los 3 sonidos (powerup-spawn, powerup-collect, shield) en el navegador y ajustar audioConfig.powerUp. El escudo reemplaza el sonido de golpe (el motor no emite TankHit con escudo).
<!-- SECTION:NOTES:END -->
