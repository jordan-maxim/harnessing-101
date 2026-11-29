# Diseño (borrador)

> Diseño de juego y visual/sonoro tal como está implementado. Los valores salen de `src/render/theme.ts`,
> `src/audio/config.ts`, `src/engine/*` y `src/play/main.ts`.

## Reglas del juego
| Regla | Valor | Dónde |
|---|---|---|
| HP inicial | 3 | `engine/state.ts` |
| Daño por impacto | 1 | `engine/fire.ts` |
| Velocidad de proyectil | 2 celdas/tick (1 en el tick del disparo) | `engine/fire.ts` |
| Proyectiles en vuelo por tanque | 1 | `engine/fire.ts` |
| Duración de un tick | 220 ms | `play/main.ts` |
| Fin | ≤ 1 tanque vivo; si mueren todos a la vez, empate | `engine/ending.ts` |
| Power-up (escudo) | 1 cada 25 ticks si no hay ninguno, en casilla libre; absorbe 1 disparo | `engine/powerups.ts`, `engine/fire.ts` |

- La resolución es simultánea: todos declaran su acción y se resuelve todo junto.
- Colisiones: dos tanques no pueden terminar en la misma celda ni intercambiarse. En ese caso se bloquea
  a **todos** los involucrados, no a uno solo.
- Un proyectil recién disparado avanza 1 celda, así que un tanque justo enfrente recibe el impacto de inmediato.
- Disparar tiene prioridad sobre moverse si el humano mantiene ambas teclas. Los giros se encolan (máximo 2).
- **Un solo proyectil en vuelo por tanque es una decisión de diseño**: lo divertido es moverse y esquivar.
- **Los bots deben ser vencibles**: si el jugador pierde siempre, la demo no funciona.
- TODO (humano): ¿el resto de los números (HP, daño, velocidad, duración del tick) están balanceados a
  propósito o son provisionales? ¿Quién los ajusta?

## Visual
- **Requisito: todo lo visual tiene que leerse desde el fondo de la sala.** Se juega en una laptop
  conectada a un proyector.
- Fondo oscuro (`#0b0f14`) con niebla. Hay un color de alto contraste por tanque, según el orden de spawn
  (rojo, azul, amarillo, verde).
- Cámara en tercera persona: 4.6 u detrás y 4.4 u arriba, mira 3 u hacia adelante, FOV 55, con suavizado.
- El movimiento se interpola entre ticks (`render/motion.ts`). El juego solo conoce celdas enteras.
- Efectos: destello de impacto (260 ms) y explosión (650 ms).
- Power-ups: gema magenta `#ff4dff` que flota y gira sobre un disco. El escudo es una burbuja magenta
  translúcida (opacidad 0.16) que deja ver el color del tanque y destella al absorber. El magenta reemplazó
  al cian, que el designer rechazó porque se confundía con los tanques azul y verde.
- TODO (humano): ¿hay una guía visual o una referencia de marca? ¿Accesibilidad para daltonismo?
  ¿Tamaños mínimos concretos para leer desde el fondo?

## Sonido
- Todo se sintetiza con Web Audio y arranca tras el primer gesto del usuario (restricción del navegador).
- Cues: `fire`, `hit`, `explosion`, `win`, `lose`, `powerup-spawn`, `powerup-collect` y `shield` (que
  reemplaza a `hit` cuando el escudo absorbe). El volumen baja con la distancia al tanque del humano
  (alcance de 24 celdas, mínimo 0.15).
- Música: un loop Am–F–C–G a 112 bpm, con bajo y arpegio. Hay un zumbido de motor más agudo al moverse.
- TODO (humano): ¿la música debe cambiar con la intensidad de la partida o queda fija?

## Mapas
- Se definen en ASCII (`#` = muro). Son simétricos para que ningún spawn tenga ventaja.
- TODO (humano): ¿qué criterios debe cumplir un mapa nuevo? (tamaño, número de spawns, cobertura)
