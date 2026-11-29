import type { GameEvent, GameMap, Position, Projectile, Tank } from '../contract';
import { FORWARD, samePosition } from './move';

/**
 * Rule: `fire` launches a projectile that flies straight, `PROJECTILE_SPEED` cells per
 * tick. It disappears on a wall or the grid edge, and deals `DAMAGE` to the first tank
 * it reaches. A tank can have only one projectile in flight. A tank at 0 HP is destroyed.
 * A shielded tank loses its shield instead of HP, and only `ShieldAbsorbed` is emitted.
 */

export const PROJECTILE_SPEED = 2;
export const DAMAGE = 1;

export interface FireContext {
  map: GameMap;
  turn: number;
  /** Tanks that can be hit, with their position this tick. */
  targets: Tank[];
  /** Running HP per tank, shared by all projectiles of the tick so hits add up. */
  hp: Map<string, number>;
  /** Tanks whose shield was used up this tick, shared like `hp` so a second hit does damage. */
  shieldsUsed: Set<string>;
  events: GameEvent[];
}

export function canFire(projectiles: Projectile[], tankId: string): boolean {
  return !projectiles.some((projectile) => projectile.ownerId === tankId);
}

/**
 * Flies `projectile` up to `cells` cells and records what happens.
 * Returns the projectile if it is still flying, or `null` if it expired or hit a tank.
 */
export function fly(projectile: Projectile, cells: number, ctx: FireContext): Projectile | null {
  const step = FORWARD[projectile.facing];
  let position: Position = projectile.position;

  for (let i = 0; i < cells; i++) {
    const target = { x: position.x + step.x, y: position.y + step.y };

    const inBounds = target.x >= 0 && target.x < ctx.map.width && target.y >= 0 && target.y < ctx.map.height;
    if (!inBounds) return expire(projectile, 'bounds', target, ctx);
    if (ctx.map.walls.some((wall) => samePosition(wall, target))) return expire(projectile, 'wall', target, ctx);

    const victim = ctx.targets.find((tank) => samePosition(tank.position, target));
    if (victim) return hit(projectile, victim, ctx);

    position = target;
  }

  ctx.events.push({
    type: 'ProjectileMoved',
    turn: ctx.turn,
    projectileId: projectile.id,
    from: projectile.position,
    to: position,
  });
  return { ...projectile, position };
}

function expire(projectile: Projectile, reason: 'wall' | 'bounds', target: Position, ctx: FireContext): null {
  ctx.events.push({ type: 'ProjectileExpired', turn: ctx.turn, projectileId: projectile.id, reason, target });
  return null;
}

function hit(projectile: Projectile, victim: Tank, ctx: FireContext): null {
  if (victim.shield && !ctx.shieldsUsed.has(victim.id)) {
    ctx.shieldsUsed.add(victim.id);
    ctx.events.push({
      type: 'ShieldAbsorbed',
      turn: ctx.turn,
      tankId: victim.id,
      shooterId: projectile.ownerId,
      projectileId: projectile.id,
    });
    return null;
  }
  const before = ctx.hp.get(victim.id) ?? victim.hp;
  const hp = Math.max(before - DAMAGE, 0);
  ctx.hp.set(victim.id, hp);
  ctx.events.push({
    type: 'TankHit',
    turn: ctx.turn,
    tankId: victim.id,
    shooterId: projectile.ownerId,
    projectileId: projectile.id,
    hp,
  });
  if (before > 0 && hp === 0) ctx.events.push({ type: 'TankDestroyed', turn: ctx.turn, tankId: victim.id });
  return null;
}
