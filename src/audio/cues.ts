import type { GameEvent, Position, Tank } from '../contract';
import { audioConfig } from './config';

/** Which sound to play and how loud (0..1). Pure data, so it can be tested without a speaker. */
export type CueSound = 'fire' | 'hit' | 'explosion' | 'win' | 'lose' | 'powerup-spawn' | 'powerup-collect' | 'shield';

export interface Cue {
  sound: CueSound;
  volume: number;
}

function volumeAt(listener: Position | undefined, source: Position): number {
  if (!listener) return 1;
  const distance = Math.hypot(listener.x - source.x, listener.y - source.y);
  const { hearingRange, minVolume } = audioConfig;
  return Math.max(minVolume, 1 - distance / hearingRange);
}

/**
 * Turns one tick's events into sounds, heard from `listenerId`'s tank.
 * `tanks` are the tanks after the tick.
 */
export function cuesFor(events: GameEvent[], tanks: Tank[], listenerId: string): Cue[] {
  const listener = tanks.find((tank) => tank.id === listenerId)?.position;
  const positionOf = (tankId: string): Position | undefined => tanks.find((tank) => tank.id === tankId)?.position;
  const cues: Cue[] = [];

  for (const event of events) {
    switch (event.type) {
      case 'ProjectileFired':
        cues.push({ sound: 'fire', volume: volumeAt(listener, event.position) });
        break;
      case 'TankHit': {
        const at = positionOf(event.tankId);
        cues.push({ sound: 'hit', volume: at ? volumeAt(listener, at) : 1 });
        break;
      }
      case 'TankDestroyed': {
        const at = positionOf(event.tankId);
        cues.push({ sound: 'explosion', volume: at ? volumeAt(listener, at) : 1 });
        if (event.tankId === listenerId) cues.push({ sound: 'lose', volume: 1 });
        break;
      }
      case 'PowerUpSpawned':
        cues.push({ sound: 'powerup-spawn', volume: volumeAt(listener, event.position) });
        break;
      case 'PowerUpCollected':
        cues.push({ sound: 'powerup-collect', volume: volumeAt(listener, event.position) });
        break;
      case 'ShieldAbsorbed': {
        // Replaces the hit sound: the engine emits no TankHit for a shielded tank.
        const at = positionOf(event.tankId);
        cues.push({ sound: 'shield', volume: at ? volumeAt(listener, at) : 1 });
        break;
      }
      case 'GameEnded':
        if (event.winnerId === listenerId) cues.push({ sound: 'win', volume: 1 });
        break;
      default:
        break;
    }
  }
  return cues;
}
