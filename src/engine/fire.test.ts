import { describe, expect, it } from 'vitest';
import type { Action, GameEvent, GameState, Projectile } from '../contract';
import { step } from './step';
import { makeMap, makeState, makeTank } from './test-utils';

const fire: Action = { type: 'fire' };
const shot = (id: string, ownerId: string, x: number, y: number, facing: Projectile['facing']): Projectile => ({
  id,
  ownerId,
  position: { x, y },
  facing,
});
const withShots = (state: GameState, ...projectiles: Projectile[]): GameState => ({
  ...state,
  projectiles,
  nextProjectileId: projectiles.length,
});

describe('firing', () => {
  it('launches a projectile one cell in front of the tank', () => {
    const state = makeState([makeTank('a', 2, 5, 'E'), makeTank('b', 9, 9)]);
    const { state: next, events } = step(state, { a: fire });
    expect(next.projectiles).toEqual([shot('proj-0', 'a', 3, 5, 'E')]);
    expect(events.map((e) => e.type)).toEqual(['ProjectileFired', 'ProjectileMoved', 'TurnEnded']);
  });

  it('allows only one projectile in flight per tank', () => {
    const state = withShots(makeState([makeTank('a', 2, 5, 'E'), makeTank('b', 9, 9)]), shot('proj-0', 'a', 5, 5, 'E'));
    const { state: next, events } = step(state, { a: fire });
    expect(next.projectiles).toHaveLength(1);
    expect(events.some((e) => e.type === 'ProjectileFired')).toBe(false);
  });

  it('hits a tank right in front of the shooter at once', () => {
    const state = makeState([makeTank('a', 2, 5, 'E'), makeTank('b', 3, 5)]);
    const { state: next, events } = step(state, { a: fire });
    expect(next.tanks[1]?.hp).toBe(2);
    expect(next.projectiles).toEqual([]);
    expect(events).toContainEqual(expect.objectContaining({ type: 'TankHit', tankId: 'b', shooterId: 'a', hp: 2 }));
  });
});

describe('projectile flight', () => {
  it('advances 2 cells per tick', () => {
    const state = withShots(makeState([makeTank('a', 0, 0), makeTank('b', 9, 9)]), shot('proj-0', 'a', 3, 5, 'E'));
    expect(step(state, {}).state.projectiles[0]?.position).toEqual({ x: 5, y: 5 });
  });

  it('flies north by decreasing y', () => {
    const state = withShots(makeState([makeTank('a', 0, 0), makeTank('b', 9, 9)]), shot('proj-0', 'a', 5, 5, 'N'));
    expect(step(state, {}).state.projectiles[0]?.position).toEqual({ x: 5, y: 3 });
  });

  it('is stopped by a wall', () => {
    const map = makeMap({ walls: [{ x: 6, y: 5 }] });
    const state = withShots(makeState([makeTank('a', 0, 0), makeTank('b', 9, 9)], map), shot('proj-0', 'a', 5, 5, 'E'));
    const { state: next, events } = step(state, {});
    expect(next.projectiles).toEqual([]);
    expect(events).toContainEqual(expect.objectContaining({ type: 'ProjectileExpired', reason: 'wall' }));
  });

  it('leaves the grid at the edge', () => {
    const state = withShots(makeState([makeTank('a', 3, 3), makeTank('b', 9, 9)]), shot('proj-0', 'a', 9, 5, 'E'));
    const { state: next, events } = step(state, {});
    expect(next.projectiles).toEqual([]);
    expect(events).toContainEqual(expect.objectContaining({ type: 'ProjectileExpired', reason: 'bounds' }));
  });

  it('damages the first tank it reaches, even when jumping 2 cells', () => {
    const state = withShots(makeState([makeTank('a', 0, 0), makeTank('b', 6, 5)]), shot('proj-0', 'a', 5, 5, 'E'));
    const { state: next } = step(state, {});
    expect(next.tanks[1]?.hp).toBe(2);
    expect(next.projectiles).toEqual([]);
  });

  it('hits tanks by their position after this tick\'s movement', () => {
    const state = withShots(
      makeState([makeTank('a', 0, 0), makeTank('b', 6, 4, 'S')]),
      shot('proj-0', 'a', 4, 5, 'E'),
    );
    expect(step(state, { b: { type: 'move' } }).state.tanks[1]?.hp).toBe(2);
  });
});

describe('destruction', () => {
  const dying = (): GameState => {
    const state = makeState([makeTank('a', 0, 0), { ...makeTank('b', 6, 5), hp: 1 }]);
    return withShots(state, shot('proj-0', 'a', 5, 5, 'E'));
  };

  it('destroys a tank at 0 HP and ends the game with the last tank standing', () => {
    const { state, events } = step(dying(), {});
    expect(state.tanks[1]?.hp).toBe(0);
    expect(events).toContainEqual({ type: 'TankDestroyed', turn: 0, tankId: 'b' });
    expect(events.at(-1)).toEqual({ type: 'GameEnded', turn: 0, winnerId: 'a', reason: 'last-standing' });
    expect(state.over).toBe(true);
  });

  it('ignores destroyed tanks: they do not act, block or get hit again', () => {
    const three = makeState([makeTank('a', 0, 0), { ...makeTank('b', 3, 3), hp: 0 }, makeTank('c', 9, 9)]);
    const { state, events } = step(three, { b: { type: 'move' }, a: { type: 'turn', dir: 'right' } });
    expect(state.tanks[1]?.position).toEqual({ x: 3, y: 3 });
    expect(events.some((e) => 'tankId' in e && e.tankId === 'b')).toBe(false);

    const stray = withShots(three, shot('proj-0', 'a', 1, 3, 'E'));
    expect(step(stray, {}).state.projectiles[0]?.position).toEqual({ x: 3, y: 3 });
  });

  it('does not depend on the order of the tanks', () => {
    const tanks = [makeTank('a', 2, 5, 'E'), makeTank('b', 6, 5, 'W'), makeTank('c', 9, 9)];
    const actions = { a: fire, b: fire };
    const forward = step(makeState(tanks), actions);
    const reversed = step(makeState([...tanks].reverse()), actions);
    expect(reversed.events).toEqual(forward.events);
    expect(reversed.state.projectiles).toEqual(forward.state.projectiles);
  });
});

// specs/powerups.md, criterion 3 and the tie-break decision.
describe('shield', () => {
  const shielded = (id: string, x: number, y: number) => ({ ...makeTank(id, x, y), shield: true });
  const hits = (events: GameEvent[]) => events.filter((e) => e.type === 'ShieldAbsorbed' || e.type === 'TankHit');

  it('absorbs a hit: no HP lost, shield gone, only ShieldAbsorbed', () => {
    const state = withShots(makeState([makeTank('a', 0, 0), shielded('b', 6, 5)]), shot('proj-0', 'a', 5, 5, 'E'));
    const { state: next, events } = step(state, {});
    expect(next.tanks[1]).toMatchObject({ hp: 3, shield: false });
    expect(next.projectiles).toEqual([]);
    expect(hits(events)).toEqual([{ type: 'ShieldAbsorbed', turn: 0, tankId: 'b', shooterId: 'a', projectileId: 'proj-0' }]);
  });

  it('two hits in one tick: the first by creation order is absorbed, the second does damage', () => {
    // proj-0 is already in flight from the west; c fires proj-1 point-blank from the east.
    const state = withShots(
      makeState([makeTank('a', 0, 0), shielded('b', 6, 5), makeTank('c', 7, 5, 'W')]),
      shot('proj-0', 'a', 4, 5, 'E'),
    );
    const { state: next, events } = step(state, { c: fire });
    expect(next.tanks[1]).toMatchObject({ hp: 2, shield: false });
    expect(hits(events)).toEqual([
      { type: 'ShieldAbsorbed', turn: 0, tankId: 'b', shooterId: 'a', projectileId: 'proj-0' },
      { type: 'TankHit', turn: 0, tankId: 'b', shooterId: 'c', projectileId: 'proj-1', hp: 2 },
    ]);
  });

  it('a shield picked up this tick already protects', () => {
    const state: GameState = {
      ...withShots(makeState([makeTank('a', 0, 0), makeTank('b', 6, 6, 'N')]), shot('proj-0', 'a', 4, 5, 'E')),
      powerUps: [{ id: 'pu-0', kind: 'shield', position: { x: 6, y: 5 } }],
    };
    const { state: next, events } = step(state, { b: { type: 'move' } });
    expect(next.tanks[1]).toMatchObject({ hp: 3, shield: false });
    expect(hits(events).map((e) => e.type)).toEqual(['ShieldAbsorbed']);
  });
});
