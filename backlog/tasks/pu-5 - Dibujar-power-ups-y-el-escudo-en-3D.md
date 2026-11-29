---
id: PU-5
title: Dibujar power-ups y el escudo en 3D
status: claimed
assignee:
  - '@worker-render'
created_date: '2026-11-29T02:34:17Z'
updated_date: '2026-11-29T02:37:25Z'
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
- [x] #1 Frame incluye powerUps y el render dibuja uno por power-up (test de lógica pura en src/render, p. ej. motion/world)
- [ ] #2 Un tanque con shield = true se ve distinto; ShieldAbsorbed dispara un efecto (captura de pantalla adjunta)
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 scripts/check en verde
- [ ] #2 Captura de pantalla adjunta a la tarea
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Drawn in src/render/draw3d.ts: power-up = cyan (#3dffe0) octahedron gem hovering 0.7u, bobbing/spinning, glow disc + point light; shield = translucent cyan sphere (r 0.85, opacity 0.32, pulsing) on tanks with shield=true; ShieldAbsorbed flares it (opacity 0.9, 450ms) via absorbedTankIds. All values in theme.ts. Pure helpers + tests in motion.ts. NOT visually verified: AC #2 and DoD #2 (screenshot) left unticked; a human must check with npm run dev once the engine worker's branch (emits powerUps/shield/ShieldAbsorbed) is merged.

Review FAIL: (1) src/render/draw3d.ts updatePowerUps remove loop (~l.157): only scene.remove(group); the 2 MeshBasicMaterials from buildPowerUp are never disposed (and PointLight not released). Dispose materials on removal (or share one material per kind). (2) Literal sizes outside theme.ts: disc opacity 0.45 and y 0.03 (buildPowerUp), flare*0.4 scale (updateTanks), shield y offset +0.1 (buildTank). Move to theme. Everything else OK: scope, imports, tests, scripts/check green.
<!-- SECTION:NOTES:END -->
