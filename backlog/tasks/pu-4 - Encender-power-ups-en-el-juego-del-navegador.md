---
id: PU-4
title: Encender power-ups en el juego del navegador
status: pending
assignee:
  - '@worker-motor'
created_date: '2026-11-29T02:34:16Z'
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
- [ ] #1 createSession acepta options y el navegador lo llama con { powerUps: true } (test en session.test.ts)
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 scripts/check en verde
- [ ] #2 scripts/simulate en verde
<!-- DOD:END -->
