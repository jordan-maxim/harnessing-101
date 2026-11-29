import type { Facing, Position, Projectile, Tank } from '../contract';
import type { Frame } from './frame';

/**
 * Smooth motion between two frames. The game itself only knows whole cells; this is
 * purely visual: it slides what is drawn from where it was to where it is.
 */

export interface Pose {
  x: number;
  y: number;
  /** Radians, 0 = east, clockwise on screen (y grows downward). */
  angle: number;
}

const ANGLE: Record<Facing, number> = { E: 0, S: Math.PI / 2, W: Math.PI, N: -Math.PI / 2 };
const FULL_TURN = Math.PI * 2;

export function lerp(from: number, to: number, t: number): number {
  return from + (to - from) * t;
}

/** Interpolates angles along the shortest rotation. */
export function lerpAngle(from: number, to: number, t: number): number {
  let diff = (to - from) % FULL_TURN;
  if (diff > Math.PI) diff -= FULL_TURN;
  if (diff < -Math.PI) diff += FULL_TURN;
  return from + diff * t;
}

export function tankPose(tank: Tank, before: Tank | undefined, t: number): Pose {
  const from = before ?? tank;
  return {
    x: lerp(from.position.x, tank.position.x, t),
    y: lerp(from.position.y, tank.position.y, t),
    angle: lerpAngle(ANGLE[from.facing], ANGLE[tank.facing], t),
  };
}

/** A projectile that did not exist before this tick starts from its shooter's cell. */
export function projectilePoint(projectile: Projectile, previous: Frame | undefined, t: number): Position {
  const before =
    previous?.projectiles.find((p) => p.id === projectile.id)?.position ??
    previous?.tanks.find((tank) => tank.id === projectile.ownerId)?.position ??
    projectile.position;
  return { x: lerp(before.x, projectile.position.x, t), y: lerp(before.y, projectile.position.y, t) };
}

/** Smooth 0..1..0 wave with the given period; used for bobbing and pulsing. */
export function wave(nowMs: number, periodMs: number): number {
  return (1 - Math.cos((nowMs / periodMs) * FULL_TURN)) / 2;
}

/** Tanks whose shield took a shot in this frame's tick. */
export function absorbedTankIds(frame: Frame): Set<string> {
  return new Set(frame.events.flatMap((e) => (e.type === 'ShieldAbsorbed' ? [e.tankId] : [])));
}

/** Which ids to create and which to drop so the drawn set matches the wanted one. */
export function diffIds(drawn: Iterable<string>, wanted: Iterable<string>): { add: string[]; remove: string[] } {
  const have = new Set(drawn);
  const want = new Set(wanted);
  return { add: [...want].filter((id) => !have.has(id)), remove: [...have].filter((id) => !want.has(id)) };
}
