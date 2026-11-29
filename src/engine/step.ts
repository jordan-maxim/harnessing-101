import type { Action, GameEvent, GameState, Projectile, Rng, Tank } from '../contract';
import { checkEnd } from './ending';
import { findTankCollisions, type Trajectory } from './collisions';
import { canFire, fly, PROJECTILE_SPEED, type FireContext } from './fire';
import { planMove, type MovePlan } from './move';
import { collectPowerUp, spawnPowerUp } from './powerups';
import { turnFacing } from './turn';

/**
 * Orchestrates one tick. Every bot has already declared its action; here they all
 * resolve at once, so nothing below may depend on the order of `state.tanks`.
 *
 *   1. Each living tank turns, waits, fires, or plans a move against the terrain.
 *   2. Moves are checked against each other (`collisions.ts`); a tank that moves may collect a power-up.
 *   3. Projectiles already in flight advance and hit things (`fire.ts`).
 *   4. New projectiles are launched.
 *   5. Maybe a power-up spawns (`powerups.ts`), only when `powerUpRng` is given.
 *   6. Events are emitted sorted by tank id, then `TurnEnded`, then maybe `GameEnded`.
 */

export interface StepResult {
  state: GameState;
  events: GameEvent[];
}

/** One tank's decision for this tick, before collisions. */
interface Intent {
  tank: Tank;
  error: string | undefined;
  action: Action;
  plan: MovePlan | null;
}

/**
 * Pure: never mutates `state`.
 * `actions` is keyed by tank id (a missing entry means `wait`).
 * `errors` is keyed by tank id for bots that threw or returned garbage; those tanks wait.
 * `powerUpRng` is the match's `fork('powerup')`; leaving it out turns power-up spawning off.
 */
export function step(
  state: GameState,
  actions: Record<string, Action>,
  errors: Record<string, string> = {},
  powerUpRng?: Rng,
): StepResult {
  if (state.over) throw new Error('Cannot step a finished game');

  const turn = state.turn;
  const events: GameEvent[] = [];

  const intents: Intent[] = state.tanks
    .filter((tank) => tank.hp > 0)
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
    .map((tank) => {
      const error = errors[tank.id];
      const action: Action = error === undefined ? (actions[tank.id] ?? { type: 'wait' }) : { type: 'wait' };
      return { tank, error, action, plan: action.type === 'move' ? planMove(tank, state.map) : null };
    });

  const trajectories: Trajectory[] = intents.map(({ tank, plan }) => ({
    tankId: tank.id,
    from: tank.position,
    to: plan?.kind === 'advance' ? plan.to : tank.position,
  }));
  const blockedByTanks = findTankCollisions(trajectories);

  const next = new Map<string, Tank>();
  const shooterIds: string[] = [];
  let powerUps = state.powerUps;
  for (const { tank, error, action, plan } of intents) {
    let updated = tank;

    if (error !== undefined) {
      events.push({ type: 'BotErrored', turn, tankId: tank.id, message: error });
    } else if (action.type === 'turn') {
      const facing = turnFacing(tank.facing, action.dir);
      updated = { ...tank, facing };
      events.push({ type: 'TankTurned', turn, tankId: tank.id, from: tank.facing, to: facing });
    } else if (action.type === 'fire') {
      if (canFire(state.projectiles, tank.id)) shooterIds.push(tank.id);
    } else if (plan?.kind === 'blocked') {
      events.push({ type: 'TankBlocked', turn, tankId: tank.id, reason: plan.reason, target: plan.target });
    } else if (plan?.kind === 'advance') {
      if (blockedByTanks.has(tank.id)) {
        events.push({ type: 'TankBlocked', turn, tankId: tank.id, reason: 'tank', target: plan.to });
      } else {
        events.push({ type: 'TankMoved', turn, tankId: tank.id, from: plan.from, to: plan.to });
        // Collisions let at most one tank into a cell, so this never depends on tank order.
        const collected = collectPowerUp({ ...tank, position: { ...plan.to } }, powerUps, turn);
        updated = collected.tank;
        powerUps = collected.powerUps;
        if (collected.event) events.push(collected.event);
      }
    }
    next.set(tank.id, updated);
  }

  const moved = state.tanks.map((tank) => next.get(tank.id) ?? tank);

  // Projectiles already in flight advance, all against the same tank positions.
  const hp = new Map<string, number>();
  const shieldsUsed = new Set<string>();
  const context = (targets: Tank[]): FireContext => ({ map: state.map, turn, targets, hp, shieldsUsed, events });
  const flying: Projectile[] = [];
  const inFlightTargets = moved.filter((tank) => tank.hp > 0);
  for (const projectile of state.projectiles) {
    const still = fly(projectile, PROJECTILE_SPEED, context(inFlightTargets));
    if (still) flying.push(still);
  }

  // New projectiles start in the shooter's cell and fly one cell, so a tank right in front is hit at once.
  let nextProjectileId = state.nextProjectileId;
  const launchTargets = moved.filter((tank) => (hp.get(tank.id) ?? tank.hp) > 0);
  for (const shooterId of shooterIds) {
    const shooter = next.get(shooterId);
    if (!shooter) continue;
    const projectile: Projectile = {
      id: `proj-${nextProjectileId++}`,
      ownerId: shooter.id,
      position: { ...shooter.position },
      facing: shooter.facing,
    };
    events.push({
      type: 'ProjectileFired',
      turn,
      projectileId: projectile.id,
      tankId: shooter.id,
      position: { ...shooter.position },
      facing: shooter.facing,
    });
    const still = fly(projectile, 1, context(launchTargets));
    if (still) flying.push(still);
  }

  const tanks = moved.map((tank) => ({
    ...tank,
    hp: hp.get(tank.id) ?? tank.hp,
    shield: tank.shield && !shieldsUsed.has(tank.id),
  }));

  if (powerUpRng) {
    const spawned = spawnPowerUp(state.map, turn, tanks, powerUps, powerUpRng);
    powerUps = spawned.powerUps;
    if (spawned.event) events.push(spawned.event);
  }
  events.push({ type: 'TurnEnded', turn });

  const outcome = checkEnd(tanks);
  if (outcome) events.push({ type: 'GameEnded', turn, ...outcome });

  return {
    state: { ...state, turn: turn + 1, tanks, projectiles: flying, powerUps, nextProjectileId, over: outcome !== null },
    events,
  };
}
