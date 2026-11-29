import { describe, expect, it } from 'vitest';
import type { BotView } from '../src/contract';
import { createRng } from '../src/rng';
import { runMatch } from '../src/runner/runMatch';
import { hunter } from './hunter';

const view = (facing: BotView['self']['facing'], enemyX: number, walls: BotView['walls'] = []): BotView => ({
  turn: 0,
  width: 10,
  height: 10,
  walls,
  projectiles: [],
  self: { id: 'a', botName: 'hunter', position: { x: 2, y: 5 }, facing, hp: 3, shield: false },
  others: [{ id: 'b', botName: 'x', position: { x: enemyX, y: 5 }, facing: 'N', hp: 3, shield: false }],
});

const actions = (v: BotView) => Array.from({ length: 60 }, (_, i) => hunter.act(v, createRng(i)).type);

describe('hunter', () => {
  it('fires when an enemy is straight ahead', () => {
    expect(actions(view('E', 8))).toContain('fire');
  });

  it('does not fire at a wall', () => {
    expect(actions(view('E', 8, [{ x: 5, y: 5 }]))).not.toContain('fire');
  });

  it('turns toward an enemy that is not ahead', () => {
    expect(actions(view('N', 8))).toContain('turn');
    expect(actions(view('N', 8))).not.toContain('fire');
  });

  it('walks around a wall instead of getting stuck against it', () => {
    const stuck: BotView = {
      ...view('S', 2),
      walls: [{ x: 2, y: 6 }, { x: 3, y: 6 }, { x: 1, y: 6 }],
      self: { id: 'a', botName: 'hunter', position: { x: 2, y: 5 }, facing: 'S', hp: 3, shield: false },
      others: [{ id: 'b', botName: 'x', position: { x: 2, y: 9 }, facing: 'N', hp: 3, shield: false }],
    };
    const picked = actions(stuck);
    expect(picked).toContain('turn'); // it has to leave the column
    expect(picked).not.toContain('fire'); // the wall is in the way
  });

  it('kills things in a 4-bot match', () => {
    const replay = runMatch([hunter, hunter, hunter, hunter], 42, 600);
    expect(replay.events.some((e) => e.type === 'TankHit')).toBe(true);
    expect(replay.events.some((e) => e.type === 'TankDestroyed')).toBe(true);
  });
});
