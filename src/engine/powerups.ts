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

/**
 * Rule: a living tank without a shield that ends its move on a power-up collects it.
 * A shielded tank rolls over it: nothing happens and no event is emitted (no stacking).
 * `step.ts` calls this only for tanks that actually moved, so blocked tanks never collect.
 */
export function collectPowerUp(
  tank: Tank,
  powerUps: PowerUp[],
  turn: number,
): { tank: Tank; powerUps: PowerUp[]; event: GameEvent | null } {
  if (tank.shield || tank.hp <= 0) return { tank, powerUps, event: null };
  const found = powerUps.find((p) => p.position.x === tank.position.x && p.position.y === tank.position.y);
  if (!found) return { tank, powerUps, event: null };
  return {
    tank: { ...tank, shield: true },
    powerUps: powerUps.filter((p) => p !== found),
    event: { type: 'PowerUpCollected', turn, powerUpId: found.id, kind: found.kind, tankId: tank.id, position: { ...found.position } },
  };
}
