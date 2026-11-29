# Producto (borrador)

> Deducido del código, del README y de notas del equipo. Lo marcado con **TODO (humano)** sigue abierto.

## Qué es
Juego de tanques en el navegador, en tiempo real y en 3D. Un jugador humano maneja un tanque contra
bots en una cuadrícula con muros. **Gana el último tanque en pie**, y no hay límite de tiempo.

## Para quién y para qué
- Es un juego para **demostrar agentes en un taller en vivo**.
- Se juega en una laptop conectada a un proyector, frente a una sala.
- Formato: **1 jugador contra 3 bots** (ver [ADR 0001](decisions/0001-jugador-contra-bots.md)).

## Criterio de éxito
- **Los bots deben ser vencibles**: si el jugador pierde siempre, la demo no funciona.
- Lo divertido es **moverse y esquivar**.
- TODO (humano): ¿hay métricas? (p. ej. una tasa de victorias objetivo o una duración de partida)

## Qué hace hoy (comportamiento observable)
- Partidas de 2 a 4 tanques (`MIN_TANKS`/`MAX_TANKS`). Por defecto son 4: el humano en la posición 0 y 3 `hunter`.
- Cada tanque empieza con 3 HP, y cada impacto le quita 1.
- Acciones: avanzar una celda, girar 90°, disparar o esperar. Cada tanque solo puede tener un proyectil en vuelo.
- Controles: ↑/W avanza (se puede mantener), ←/→ o A/D giran, Espacio dispara (se puede mantener),
  R reinicia y M silencia.
- La cámara sigue al tanque del humano en tercera persona. Si el humano muere, pasa a una vista desde arriba.
- El HUD muestra la vida de cada tanque. Al final aparece un banner ("You were destroyed" o "you win").
- Sonido y música sintetizados, sin archivos de audio.
- Configuración por URL: `bots`, `you` (posición del humano), `seed`, `map`.
- Mapas: `arena-30` (default) y `arena-20`, simétricos para que ningún spawn tenga ventaja.
- Bots: `hunter` (persigue al humano y dispara cuando lo tiene en línea) y `wanderer` (aleatorio).
- Power-ups: cada ~5.5 s aparece un escudo en el mapa. El tanque que lo recoge aguanta un disparo sin
  perder vida (`specs/powerups.md`). Los bots todavía no los buscan.

## Fuera de alcance
- Multijugador: hay un solo humano.
- Según el historial de git, se eliminaron el CLI, el reproductor de replays y los archivos de replay:
  el juego es solo web (`a9fcc25`).
- Según el historial de git, se eliminó el límite de turnos (`b604e4f`).
- TODO (humano): ¿estas eliminaciones son definitivas o fueron temporales?

## Preguntas abiertas
- TODO (humano): ¿los participantes del taller deben poder escribir sus propios bots? El contrato
  `Bot`/`BotView` y el registro de `bots/` lo permitirían, pero no hay ningún flujo para cargarlos.
- TODO (humano): ¿qué tan difíciles deben ser los bots, más allá de "vencibles"? (hoy el `hunter` espera
  el 30 % de los ticks y da un giro al azar el 5 %)
- TODO (humano): ¿soporte para móvil o mando? Hoy solo hay teclado.
- TODO (humano): ¿roadmap o próximas funcionalidades?
