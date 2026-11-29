import { describe, expect, it } from 'vitest';
import { hunter } from '../../bots/hunter';
import { wanderer } from '../../bots/wanderer';
import type { Action, GameEvent, PowerUp } from '../contract';
import { maps } from '../maps';
import { createRng } from '../rng';
import { runMatch } from '../runner/runMatch';
import { SPAWN_INTERVAL, spawnPowerUp } from './powerups';
import { step } from './step';
import { makeMap, makeState, makeTank } from './test-utils';

const lineup = [hunter, hunter, hunter, wanderer];
const spawns = (events: GameEvent[]) => events.filter((e) => e.type === 'PowerUpSpawned');

// specs/powerups.md, criterion 1.
describe('power-up spawn', () => {
  it('same seed => same cells and ticks', () => {
    const play = () => spawns(runMatch(lineup, 11, 2000, maps['arena-30'], { powerUps: true }).events);
    expect(play().length).toBeGreaterThan(0);
    expect(play()).toEqual(play());
  });

  it('is off by default', () => {
    expect(spawns(runMatch(lineup, 11, 2000).events)).toEqual([]);
  });

  it('spawns only every SPAWN_INTERVAL ticks and only when the map has none', () => {
    const map = makeMap();
    const rng = createRng(1).fork('powerup');
    expect(spawnPowerUp(map, SPAWN_INTERVAL - 2, [], [], rng).event).toBeNull();
    const due = spawnPowerUp(map, SPAWN_INTERVAL - 1, [], [], rng);
    expect(due.event).toMatchObject({ type: 'PowerUpSpawned', turn: SPAWN_INTERVAL - 1, kind: 'shield' });
    expect(spawnPowerUp(map, 2 * SPAWN_INTERVAL - 1, [], due.powerUps, rng).event).toBeNull();
  });

  it('always picks a free cell: never a wall or a living tank, but a destroyed tank does not block', () => {
    // 2x2 grid: one wall, one living tank, one destroyed tank, one empty cell.
    const map = makeMap({ width: 2, height: 2, walls: [{ x: 0, y: 0 }] });
    const dead = { ...makeTank('dead', 0, 1), hp: 0 };
    const tanks = [makeTank('alive', 1, 0), dead];
    const seen = new Set<string>();
    for (let seed = 0; seed < 50; seed++) {
      const { powerUps } = spawnPowerUp(map, SPAWN_INTERVAL - 1, tanks, [], createRng(seed));
      const p = powerUps[0]?.position;
      expect(p).toBeDefined();
      seen.add(`${p?.x},${p?.y}`);
    }
    expect([...seen].sort()).toEqual(['0,1', '1,1']);
  });

  it('spawns nothing when no cell is free', () => {
    const map = makeMap({ width: 1, height: 1 });
    expect(spawnPowerUp(map, SPAWN_INTERVAL - 1, [makeTank('a', 0, 0)], [], createRng(1)).event).toBeNull();
  });
});

const move: Action = { type: 'move' };
const shield = (x: number, y: number): PowerUp => ({ id: 'pu-0', kind: 'shield', position: { x, y } });
const collected = (events: GameEvent[]) => events.filter((e) => e.type === 'PowerUpCollected');

describe('power-up pickup', () => {
  // Criterion 2.
  it('a tank without a shield that enters the cell collects it', () => {
    const state = { ...makeState([makeTank('a', 5, 5, 'N'), makeTank('b', 0, 0)]), powerUps: [shield(5, 4)] };
    const { state: next, events } = step(state, { a: move });
    expect(next.tanks[0]?.shield).toBe(true);
    expect(next.powerUps).toEqual([]);
    expect(collected(events)).toEqual([
      { type: 'PowerUpCollected', turn: 0, powerUpId: 'pu-0', kind: 'shield', tankId: 'a', position: { x: 5, y: 4 } },
    ]);
  });

  it('a shielded tank rolls over it with no event', () => {
    const state = {
      ...makeState([{ ...makeTank('a', 5, 5, 'N'), shield: true }, makeTank('b', 0, 0)]),
      powerUps: [shield(5, 4)],
    };
    const { state: next, events } = step(state, { a: move });
    expect(next.tanks[0]?.position).toEqual({ x: 5, y: 4 });
    expect(next.powerUps).toEqual([shield(5, 4)]);
    expect(collected(events)).toEqual([]);
  });

  // Criterion 4.
  it('a destroyed tank never collects, even sitting on the cell or told to move', () => {
    const dead = { ...makeTank('a', 5, 5, 'N'), hp: 0 };
    const state = { ...makeState([dead, makeTank('b', 0, 0)]), powerUps: [shield(5, 5), { ...shield(5, 4), id: 'pu-1' }] };
    const { state: next, events } = step(state, { a: move });
    expect(next.tanks[0]?.shield).toBe(false);
    expect(next.powerUps).toHaveLength(2);
    expect(collected(events)).toEqual([]);
  });

  // Criterion 6.
  it('two tanks entering the cell in the same tick: neither enters, nobody collects', () => {
    const state = { ...makeState([makeTank('a', 4, 5, 'E'), makeTank('b', 6, 5, 'W')]), powerUps: [shield(5, 5)] };
    const { state: next, events } = step(state, { a: move, b: move });
    expect(next.tanks.map((t) => t.position)).toEqual([{ x: 4, y: 5 }, { x: 6, y: 5 }]);
    expect(next.tanks.every((t) => !t.shield)).toBe(true);
    expect(next.powerUps).toEqual([shield(5, 5)]);
    expect(collected(events)).toEqual([]);
  });
});
