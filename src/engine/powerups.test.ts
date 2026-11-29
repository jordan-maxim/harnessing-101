import { describe, expect, it } from 'vitest';
import { hunter } from '../../bots/hunter';
import { wanderer } from '../../bots/wanderer';
import type { GameEvent } from '../contract';
import { maps } from '../maps';
import { createRng } from '../rng';
import { runMatch } from '../runner/runMatch';
import { SPAWN_INTERVAL, spawnPowerUp } from './powerups';
import { makeMap, makeTank } from './test-utils';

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
