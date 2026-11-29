---
id: PU-5
title: Dibujar power-ups y el escudo en 3D
status: pending
assignee:
  - '@worker-render'
created_date: '2026-11-29T02:34:17Z'
labels:
  - render
dependencies: []
ordinal: 5000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Toca: src/render/* (frame.ts, draw3d.ts, theme.ts) y en src/play/main.ts solo frameOf (pasar state.powerUps al Frame). No toca: engine, audio, contract. Malla del power-up en el suelo, indicador de escudo en el tanque (tank.shield), efecto al recibir ShieldAbsorbed. Valores en theme.ts, legibles desde el fondo de la sala.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Frame incluye powerUps y el render dibuja uno por power-up (test de lógica pura en src/render, p. ej. motion/world)
- [ ] #2 Un tanque con shield = true se ve distinto; ShieldAbsorbed dispara un efecto (captura de pantalla adjunta)
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 scripts/check en verde
- [ ] #2 Captura de pantalla adjunta a la tarea
<!-- DOD:END -->
