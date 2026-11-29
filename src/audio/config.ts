/** Every number that shapes how the game sounds lives here. Tweak freely. */

export const audioConfig = {
  masterVolume: 0.5,
  musicVolume: 0.22,
  engineVolume: 0.05,
  /** Sounds fade with distance from the player's tank: full volume up close, `minVolume` at `hearingRange` cells or more. */
  hearingRange: 24,
  minVolume: 0.15,

  music: {
    bpm: 112,
    /** How far ahead (seconds) notes are scheduled, and how often (ms) the scheduler wakes up. */
    lookAhead: 0.35,
    intervalMs: 100,
  },

  /** Power-up sounds: oscillator type, start/end pitch (Hz), length (s) and loudness (0..1) of each note. */
  powerUp: {
    spawn: { type: 'sine', fromHz: 660, toHz: 990, length: 0.25, volume: 0.2 },
    collect: { type: 'triangle', notes: [523, 659, 784], noteGap: 0.07, length: 0.22, volume: 0.3 },
    shield: { type: 'square', fromHz: 1400, toHz: 500, length: 0.2, volume: 0.25, noiseHz: 6000, noiseVolume: 0.2 },
  },

  engine: { idleHz: 52, movingHz: 68 },
} as const;
