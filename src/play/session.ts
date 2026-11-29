import type { Action, Bot, GameEvent, GameMap, GameState, Rng } from '../contract';
import { createState } from '../engine/state';
import { step } from '../engine/step';
import { viewFor } from '../engine/view';
import { DEFAULT_MAP, maps } from '../maps';
import { createRng } from '../rng';
import { decide } from '../runner/runMatch';

/**
 * A match where one tank is driven by a human. The game waits for the human's action,
 * then every bot (including the human's tank) resolves at once, like in `runMatch`.
 */
export interface Session {
  state: GameState;
  humanId: string;
  /** Events of the last turn played. */
  events: GameEvent[];
  /** Plays one turn using `humanAction` for the human's tank. */
  play(humanAction: Action): void;
}

export function createSession(
  bots: Bot[],
  humanIndex: number,
  seed: number,
  map: GameMap = maps[DEFAULT_MAP] as GameMap,
  options: { powerUps?: boolean } = {},
): Session {
  const human = bots[humanIndex];
  if (!human) throw new Error(`No bot at index ${humanIndex}`);

  const rootRng = createRng(seed);
  const powerUpRng = options.powerUps ? rootRng.fork('powerup') : undefined;
  const session: Session = {
    state: createState(map, bots.map((bot) => bot.name)),
    humanId: `tank-${humanIndex}`,
    events: [],
    play(humanAction) {
      if (session.state.over) return;
      const actions: Record<string, Action> = {};
      const errors: Record<string, string> = {};

      session.state.tanks.forEach((tank, index) => {
        if (tank.hp <= 0) return;
        if (tank.id === session.humanId) {
          actions[tank.id] = humanAction;
          return;
        }
        const bot = bots[index];
        const rng = rngs[index];
        if (!bot || !rng) throw new Error(`No bot for ${tank.id}`);
        const decision = decide(bot, viewFor(session.state, tank.id), rng);
        actions[tank.id] = decision.action;
        if (decision.error !== undefined) errors[tank.id] = decision.error;
      });

      const result = step(session.state, actions, errors, powerUpRng);
      session.state = result.state;
      session.events = result.events;
    },
  };
  const rngs: Rng[] = session.state.tanks.map((tank) => rootRng.fork(`bot:${tank.id}`));
  return session;
}
