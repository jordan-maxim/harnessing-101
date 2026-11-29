import type { Action, Bot, BotView, GameEvent, GameMap, Replay, Rng } from '../contract';
import { parseAction } from '../engine/action';
import { createState } from '../engine/state';
import { step } from '../engine/step';
import { viewFor } from '../engine/view';
import { maps, DEFAULT_MAP } from '../maps';
import { createRng } from '../rng';

export interface Decision {
  action: Action;
  error?: string;
}

/** Asks a bot for its action. A throw or an invalid answer becomes an error, never a crash. */
export function decide(bot: Bot, view: BotView, rng: Rng): Decision {
  try {
    const action = parseAction(bot.act(view, rng));
    if (action === null) return { action: { type: 'wait' }, error: 'Invalid action' };
    return { action };
  } catch (error) {
    return { action: { type: 'wait' }, error: error instanceof Error ? error.message : String(error) };
  }
}

function defaultMap(): GameMap {
  const map = maps[DEFAULT_MAP];
  if (!map) throw new Error(`Missing default map ${DEFAULT_MAP}`);
  return map;
}

/**
 * Plays a full match. Same bots + same seed = same replay.
 * Each bot gets its own generator, forked from the seed by tank id, so one bot
 * drawing more numbers never changes what another bot sees.
 *
 * The game itself has no time limit (the last tank standing wins). `tickLimit` only
 * protects headless runs from bots that never finish: if it is reached, the replay
 * simply stops, with no `GameEnded` event.
 *
 * Power-ups are off unless `options.powerUps` is true (specs/powerups.md).
 */
export function runMatch(
  bots: Bot[],
  seed: number,
  tickLimit: number,
  map: GameMap = defaultMap(),
  options: { powerUps?: boolean } = {},
): Replay {
  let state = createState(
    map,
    bots.map((bot) => bot.name),
  );
  const rootRng = createRng(seed);
  const rngs = state.tanks.map((tank) => rootRng.fork(`bot:${tank.id}`));
  const powerUpRng = options.powerUps ? rootRng.fork('powerup') : undefined;
  const events: GameEvent[] = [];

  while (!state.over && state.turn < tickLimit) {
    const actions: Record<string, Action> = {};
    const errors: Record<string, string> = {};

    state.tanks.forEach((tank, index) => {
      if (tank.hp <= 0) return;
      const bot = bots[index];
      const rng = rngs[index];
      if (!bot || !rng) throw new Error(`No bot for ${tank.id}`);
      const decision = decide(bot, viewFor(state, tank.id), rng);
      actions[tank.id] = decision.action;
      if (decision.error !== undefined) errors[tank.id] = decision.error;
    });

    const result = step(state, actions, errors, powerUpRng);
    state = result.state;
    events.push(...result.events);
  }

  return { seed, map, bots: bots.map((bot) => bot.name), events };
}
