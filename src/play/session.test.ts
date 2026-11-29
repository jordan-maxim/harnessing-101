import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { hunter } from '../../bots/hunter';
import { createSession } from './session';

describe('createSession', () => {
  it('applies the human action to the human tank and lets bots act', () => {
    const session = createSession([hunter, hunter, hunter], 0, 7);
    const before = session.state.tanks.map((t) => t.position);
    session.play({ type: 'turn', dir: 'right' });

    expect(session.state.turn).toBe(1);
    expect(session.state.tanks[0]?.facing).toBe('S'); // spawned facing E
    expect(session.state.tanks[0]?.position).toEqual(before[0]);
    expect(session.events.some((e) => e.type === 'TankTurned' && e.tankId === 'tank-0')).toBe(true);
  });

  it('is deterministic for the same seed and same human inputs', () => {
    const run = () => {
      const s = createSession([hunter, hunter], 1, 3);
      for (let i = 0; i < 30; i++) s.play(i % 3 === 0 ? { type: 'turn', dir: 'left' } : { type: 'move' });
      return s.state;
    };
    expect(run()).toEqual(run());
  });

  it('lets the human shoot, and bots shoot back', () => {
    const s = createSession([hunter, hunter], 0, 5);
    for (let i = 0; i < 800 && !s.state.over; i++) s.play(i % 2 ? { type: 'fire' } : { type: 'wait' });
    expect(s.state.tanks.some((t) => t.hp < 3)).toBe(true);
  });

  it('ends when one tank is left, and then ignores input', () => {
    const s = createSession([hunter, hunter], 0, 1);
    for (let i = 0; i < 3000 && !s.state.over; i++) s.play({ type: 'wait' });
    expect(s.state.over).toBe(true);
    expect(s.state.tanks.filter((t) => t.hp > 0)).toHaveLength(1);
    const turn = s.state.turn;
    s.play({ type: 'move' });
    expect(s.state.turn).toBe(turn);
  });
});

describe('createSession power-ups option', () => {
  const spawned = (powerUps: boolean) => {
    const s = createSession([hunter, hunter], 0, 3, undefined, { powerUps });
    for (let i = 0; i < 60 && !s.state.over; i++) s.play({ type: 'wait' });
    return s.state.powerUps.length;
  };

  it('spawns power-ups only when the option is on', () => {
    expect(spawned(true)).toBeGreaterThan(0);
    expect(spawned(false)).toBe(0);
  });

  it('the browser turns power-ups on', () => {
    const main = readFileSync(new URL('./main.ts', import.meta.url), 'utf8');
    const calls = main.match(/createSession\([^)]*\)/g) ?? [];
    expect(calls.length).toBeGreaterThan(0);
    for (const call of calls) expect(call).toContain('{ powerUps: true }');
  });
});
