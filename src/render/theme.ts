/** Everything visual lives here: palette, sizes, camera and effects. Tuned for projectors. */

export const theme = {
  colors: {
    background: '#0b0f14',
    floor: '#161d27',
    grid: '#2a3544',
    wall: '#9aa5b4',
    text: '#f5f7fa',
    /** One distinct, high-contrast color per tank, by spawn order. */
    tanks: ['#ff4d4d', '#4da6ff', '#ffd93d', '#5cff7a'],
    explosion: '#ff9a3d',
    hit: '#ffffff',
    powerUp: '#3dffe0',
    shield: '#3dffe0',
  },

  /** Sizes in world units; one grid cell is 1 x 1. */
  wallHeight: 0.8,
  tank: { bodySize: 0.8, bodyHeight: 0.35, turretSize: 0.42, turretHeight: 0.25, barrelLength: 0.55, barrelRadius: 0.07 },
  projectile: { radius: 0.15, height: 0.55 },

  /** Third-person camera that follows the player's tank. */
  camera: {
    fov: 55,
    /** How far behind the tank, how high above the floor, and how far ahead it looks. */
    distance: 4.6,
    height: 4.4,
    lookAhead: 3,
    /** Higher is snappier. */
    smoothing: 7,
    /** Where the camera goes once the player's tank is destroyed. */
    overviewHeight: 30,
  },

  /** Floor pickup: a tall, bobbing, spinning gem on a glowing disc, readable from far away. */
  powerUp: { size: 0.55, hover: 0.7, bobAmplitude: 0.15, bobMs: 1400, spinMs: 2400, discRadius: 0.45, discOpacity: 0.45, discLift: 0.03 },
  /** Bubble around a tank that holds a shield; it flares when it absorbs a shot. */
  shield: { radius: 0.85, opacity: 0.32, pulseAmplitude: 0.06, pulseMs: 900, absorbOpacity: 0.9, absorbMs: 450, absorbScale: 0.4, lift: 0.1 },

  effects: {
    hitFlashMs: 260,
    explosionMs: 650,
    explosionSize: 2.2,
  },
} as const;

export type Theme = typeof theme;

export function tankColor(index: number): string {
  return theme.colors.tanks[index % theme.colors.tanks.length] ?? theme.colors.text;
}
