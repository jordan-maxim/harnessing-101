import type { GameEvent, GameMap, Position, PowerUp, Rng, Tank } from '../contract';

/**
 * Rule: power-ups (specs/powerups.md). Every `SPAWN_INTERVAL` ticks, if the map holds none,
 * one shield appears on a random free cell: inside the grid, not a wall, not a living tank's
 * cell, not another power-up's cell. Destroyed tanks do not block.
 */

/** Ticks between spawns. TODO (human): tune by playing. */
export const SPAWN_INTERVAL = 25;

/**
 * Spawns at the end of tick `turn` when it is due. `tanks` are the positions after this tick.
 * `rng` is the match's `fork('powerup')`; it is forked again per tick, so the result depends only
 * on the seed and the tick, which keeps `step()` pure.
 */
export function spawnPowerUp(
  map: GameMap,
  turn: number,
  tanks: Tank[],
  powerUps: PowerUp[],
  rng: Rng,
): { powerUps: PowerUp[]; event: GameEvent | null } {
  if ((turn + 1) % SPAWN_INTERVAL !== 0 || powerUps.length > 0) return { powerUps, event: null };

  const taken: Position[] = [...map.walls, ...tanks.filter((tank) => tank.hp > 0).map((tank) => tank.position)];
  const free: Position[] = [];
  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      if (!taken.some((cell) => cell.x === x && cell.y === y)) free.push({ x, y });
    }
  }
  const position = free[rng.fork(`tick:${turn}`).int(free.length)];
  if (!position) return { powerUps, event: null };

  // At most one spawn per tick, so the tick makes a unique id.
  const powerUp: PowerUp = { id: `pu-${turn}`, kind: 'shield', position };
  return {
    powerUps: [...powerUps, powerUp],
    event: { type: 'PowerUpSpawned', turn, powerUpId: powerUp.id, kind: powerUp.kind, position: { ...position } },
  };
}
