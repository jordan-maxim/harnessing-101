import { describe, expect, it } from 'vitest';
import { hunter } from '../../bots/hunter';
import { wanderer } from '../../bots/wanderer';
import golden from './golden/seed-7.json';
import { runMatch } from './runMatch';

// specs/powerups.md, criterion 5: with power-ups off, seed 7 plays exactly as before the feature.
describe('golden log', () => {
  it('seed 7 (hunter x3 + wanderer, arena-30) emits the same events as the stored log', () => {
    const replay = runMatch([hunter, hunter, hunter, wanderer], 7, 5000);
    expect(replay.events).toEqual(golden.events);
  });
});
