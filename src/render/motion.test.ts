import { describe, expect, it } from 'vitest';
import type { Projectile, Tank } from '../contract';
import type { Frame } from './frame';
import { absorbedTankIds, diffIds, lerpAngle, projectilePoint, tankPose, wave } from './motion';

const tank = (x: number, y: number, facing: Tank['facing']): Tank => ({
  id: 't',
  botName: 't',
  position: { x, y },
  facing,
  hp: 3,
  shield: false,
});

describe('tankPose', () => {
  it('slides between cells', () => {
    expect(tankPose(tank(3, 0, 'E'), tank(2, 0, 'E'), 0.5)).toMatchObject({ x: 2.5, y: 0 });
  });

  it('is exactly the new pose at t = 1 and the old one at t = 0', () => {
    expect(tankPose(tank(3, 0, 'E'), tank(2, 0, 'E'), 1).x).toBe(3);
    expect(tankPose(tank(3, 0, 'E'), tank(2, 0, 'E'), 0).x).toBe(2);
  });

  it('stays put without a previous frame', () => {
    expect(tankPose(tank(3, 4, 'S'), undefined, 0.2)).toMatchObject({ x: 3, y: 4 });
  });
});

describe('lerpAngle', () => {
  it('turns the short way around, from north to west', () => {
    const north = -Math.PI / 2;
    const west = Math.PI;
    expect(lerpAngle(north, west, 1)).toBeCloseTo(north - Math.PI / 2);
    expect(lerpAngle(north, west, 0.5)).toBeCloseTo(north - Math.PI / 4);
  });
});

describe('projectilePoint', () => {
  const projectile: Projectile = { id: 'p', ownerId: 't', position: { x: 5, y: 0 }, facing: 'E' };
  const previous = (projectiles: Projectile[]): Frame => ({
    turn: 0,
    tanks: [tank(2, 0, 'E')],
    projectiles,
    powerUps: [],
    events: [],
    result: null,
  });

  it('slides a projectile that was already flying', () => {
    expect(projectilePoint(projectile, previous([{ ...projectile, position: { x: 3, y: 0 } }]), 0.5).x).toBe(4);
  });

  it('starts a new projectile at its shooter', () => {
    expect(projectilePoint(projectile, previous([]), 0).x).toBe(2);
    expect(projectilePoint(projectile, previous([]), 1).x).toBe(5);
  });
});

describe('power-up and shield helpers', () => {
  const frame = (events: Frame['events'], powerUps: Frame['powerUps'] = []): Frame => ({
    turn: 1,
    tanks: [],
    projectiles: [],
    powerUps,
    events,
    result: null,
  });

  it('wave swings 0..1..0 over one period', () => {
    expect(wave(0, 1000)).toBeCloseTo(0);
    expect(wave(500, 1000)).toBeCloseTo(1);
    expect(wave(1000, 1000)).toBeCloseTo(0);
  });

  it('absorbedTankIds lists only tanks with a ShieldAbsorbed event', () => {
    const ids = absorbedTankIds(
      frame([
        { type: 'ShieldAbsorbed', turn: 1, tankId: 'a', shooterId: 'b', projectileId: 'proj-0' },
        { type: 'TankHit', turn: 1, tankId: 'c', shooterId: 'b', projectileId: 'proj-1', hp: 2 },
      ]),
    );
    expect([...ids]).toEqual(['a']);
  });

  it('diffIds draws one mesh per power-up: creates new ids, drops collected ones', () => {
    const powerUps = [{ id: 'pu-1', kind: 'shield' as const, position: { x: 1, y: 1 } }];
    expect(diffIds([], frame([], powerUps).powerUps.map((p) => p.id))).toEqual({ add: ['pu-1'], remove: [] });
    expect(diffIds(['pu-1'], [])).toEqual({ add: [], remove: ['pu-1'] });
    expect(diffIds(['pu-1'], ['pu-1'])).toEqual({ add: [], remove: [] });
  });
});
