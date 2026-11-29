import { describe, expect, it } from 'vitest';
import type { GameEvent, Tank } from '../contract';
import { audioConfig } from './config';
import { cuesFor } from './cues';

const tank = (id: string, x: number, y: number): Tank => ({
  id,
  botName: id,
  position: { x, y },
  facing: 'E',
  hp: 3,
  shield: false,
});
const tanks = [tank('me', 0, 0), tank('near', 2, 0), tank('far', 29, 29)];

describe('cuesFor', () => {
  it('plays nothing for quiet events', () => {
    const events: GameEvent[] = [
      { type: 'TankMoved', turn: 0, tankId: 'near', from: { x: 1, y: 0 }, to: { x: 2, y: 0 } },
      { type: 'TurnEnded', turn: 0 },
    ];
    expect(cuesFor(events, tanks, 'me')).toEqual([]);
  });

  it('plays a shot, louder when it is close', () => {
    const shot = (tankId: string, x: number, y: number): GameEvent => ({
      type: 'ProjectileFired',
      turn: 0,
      projectileId: 'p',
      tankId,
      position: { x, y },
      facing: 'E',
    });
    const [near] = cuesFor([shot('near', 2, 0)], tanks, 'me');
    const [far] = cuesFor([shot('far', 29, 29)], tanks, 'me');
    expect(near?.sound).toBe('fire');
    expect(near?.volume).toBeGreaterThan(far?.volume ?? 1);
    expect(far?.volume).toBe(audioConfig.minVolume);
  });

  it('plays hit and explosion at the victim', () => {
    const events: GameEvent[] = [
      { type: 'TankHit', turn: 0, tankId: 'near', shooterId: 'me', projectileId: 'p', hp: 0 },
      { type: 'TankDestroyed', turn: 0, tankId: 'near' },
    ];
    expect(cuesFor(events, tanks, 'me').map((c) => c.sound)).toEqual(['hit', 'explosion']);
  });

  it('plays "lose" when the listener is destroyed, and "win" when the listener wins', () => {
    const died: GameEvent[] = [{ type: 'TankDestroyed', turn: 0, tankId: 'me' }];
    expect(cuesFor(died, tanks, 'me').map((c) => c.sound)).toEqual(['explosion', 'lose']);

    const won: GameEvent[] = [{ type: 'GameEnded', turn: 0, winnerId: 'me', reason: 'last-standing' }];
    expect(cuesFor(won, tanks, 'me').map((c) => c.sound)).toEqual(['win']);
  });

  it('does not play "win" for someone else\'s victory or a draw', () => {
    const other: GameEvent[] = [{ type: 'GameEnded', turn: 0, winnerId: 'near', reason: 'last-standing' }];
    const draw: GameEvent[] = [{ type: 'GameEnded', turn: 0, winnerId: null, reason: 'last-standing' }];
    expect(cuesFor(other, tanks, 'me')).toEqual([]);
    expect(cuesFor(draw, tanks, 'me')).toEqual([]);
  });
});
