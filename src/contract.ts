/**
 * Shared types for the whole project. No logic lives here.
 *
 * Coordinates: `y` grows downward, so north is `y - 1` and south is `y + 1`.
 *
 * Time: the game is real time, simulated in fixed ticks. Every field and event called
 * `turn` is the index of one tick. Wall-clock speed is the player's business, never the engine's.
 */

export interface Position {
  x: number;
  y: number;
}

export type Facing = 'N' | 'E' | 'S' | 'W';

export interface Tank {
  id: string;
  botName: string;
  position: Position;
  facing: Facing;
  hp: number;
  /** Absorbs the next hit instead of losing HP. At most one per tank. See specs/powerups.md. */
  shield: boolean;
}

export type Action =
  | { type: 'move' } // one cell forward in the facing direction
  | { type: 'turn'; dir: 'left' | 'right' }
  | { type: 'fire' } // launches a projectile forward; only one per tank can be in flight
  | { type: 'wait' };

/** Seeded random number generator. See `src/rng.ts`. */
export interface Rng {
  /** Float in [0, 1). */
  next(): number;
  /** Integer in [0, maxExclusive). */
  int(maxExclusive: number): number;
  /** Derives an independent, deterministic generator from this one's seed and a label. */
  fork(label: string): Rng;
}

export interface Projectile {
  id: string;
  ownerId: string;
  position: Position;
  facing: Facing;
}

export type PowerUpKind = 'shield';

/** A power-up lying on a free cell, waiting to be collected. See specs/powerups.md. */
export interface PowerUp {
  id: string;
  kind: PowerUpKind;
  position: Position;
}

export interface Spawn {
  position: Position;
  facing: Facing;
}

export interface GameMap {
  width: number;
  height: number;
  walls: Position[];
  /** Tank number `i` (the i-th bot of the match) starts at `spawns[i]`. */
  spawns: Spawn[];
}

/** Full match state, owned by the engine. */
export interface GameState {
  /** Number of ticks already resolved. */
  turn: number;
  map: GameMap;
  /** Tanks with `hp <= 0` are destroyed: they stay in the list but no longer act or block. */
  tanks: Tank[];
  projectiles: Projectile[];
  powerUps: PowerUp[];
  nextProjectileId: number;
  over: boolean;
}

/** What a bot is allowed to see. Always a fresh copy: mutating it changes nothing. */
export interface BotView {
  turn: number;
  width: number;
  height: number;
  self: Tank;
  /** Tanks still alive, other than `self`. */
  others: Tank[];
  projectiles: Projectile[];
  walls: Position[];
}

export interface Bot {
  name: string;
  act(view: BotView, rng: Rng): Action;
}

export type BlockReason = 'wall' | 'tank' | 'bounds';

/** The game has no time limit: it ends only when at most one tank is left. */
export type GameEndReason = 'last-standing';

export type GameEvent =
  | { type: 'TankMoved'; turn: number; tankId: string; from: Position; to: Position }
  | { type: 'TankTurned'; turn: number; tankId: string; from: Facing; to: Facing }
  | { type: 'TankBlocked'; turn: number; tankId: string; reason: BlockReason; target: Position }
  | { type: 'ProjectileFired'; turn: number; projectileId: string; tankId: string; position: Position; facing: Facing }
  | { type: 'ProjectileMoved'; turn: number; projectileId: string; from: Position; to: Position }
  | { type: 'ProjectileExpired'; turn: number; projectileId: string; reason: 'wall' | 'bounds'; target: Position }
  | { type: 'TankHit'; turn: number; tankId: string; shooterId: string; projectileId: string; hp: number }
  | { type: 'TankDestroyed'; turn: number; tankId: string }
  | { type: 'PowerUpSpawned'; turn: number; powerUpId: string; kind: PowerUpKind; position: Position }
  | { type: 'PowerUpCollected'; turn: number; powerUpId: string; kind: PowerUpKind; tankId: string; position: Position }
  | { type: 'ShieldAbsorbed'; turn: number; tankId: string; shooterId: string; projectileId: string }
  | { type: 'BotErrored'; turn: number; tankId: string; message: string }
  | { type: 'TurnEnded'; turn: number }
  | { type: 'GameEnded'; turn: number; winnerId: string | null; reason: GameEndReason };

/**
 * A complete match. Tank ids are `tank-0`, `tank-1`, ... in the order of `bots`,
 * and tank `i` starts at `map.spawns[i]` facing `map.spawns[i].facing` with full HP.
 */
export interface Replay {
  seed: number;
  map: GameMap;
  bots: string[];
  events: GameEvent[];
}
