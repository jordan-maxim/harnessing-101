import type { GameEvent, PowerUp, Projectile, Tank } from '../contract';

/** One snapshot of the game, as the renderer draws it. */
export interface Frame {
  /** Ticks already played. */
  turn: number;
  tanks: Tank[];
  projectiles: Projectile[];
  powerUps: PowerUp[];
  /** Events of the tick that produced this frame. */
  events: GameEvent[];
  result: { winnerId: string | null; reason: string } | null;
}
