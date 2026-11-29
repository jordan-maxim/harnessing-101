import type { GameMap, GameState } from '../contract';

export const STARTING_HP = 3;
export const MIN_TANKS = 2;
export const MAX_TANKS = 4;

export function tankIdFor(index: number): string {
  return `tank-${index}`;
}

/** Tank `i` takes `map.spawns[i]`. */
export function createState(map: GameMap, botNames: string[]): GameState {
  if (botNames.length < MIN_TANKS || botNames.length > MAX_TANKS) {
    throw new Error(`A match needs ${MIN_TANKS} to ${MAX_TANKS} bots, got ${botNames.length}`);
  }
  if (botNames.length > map.spawns.length) {
    throw new Error(`Map has ${map.spawns.length} spawns, got ${botNames.length} bots`);
  }
  return {
    turn: 0,
    map,
    over: false,
    projectiles: [],
    powerUps: [],
    nextProjectileId: 0,
    tanks: botNames.map((botName, index) => {
      const spawn = map.spawns[index];
      if (!spawn) throw new Error(`Missing spawn ${index}`);
      return {
        id: tankIdFor(index),
        botName,
        position: { ...spawn.position },
        facing: spawn.facing,
        hp: STARTING_HP,
        shield: false,
      };
    }),
  };
}
