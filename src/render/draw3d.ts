import * as THREE from 'three';
import type { GameMap } from '../contract';
import type { Frame } from './frame';
import { absorbedTankIds, diffIds, projectilePoint, tankPose, wave } from './motion';
import { tankColor, theme } from './theme';
import { cameraRig, cellCenter, type GridPose } from './world';

/**
 * Three.js view of the game. Pure drawing: it receives frames and never decides
 * anything about the rules. The camera follows one tank from behind and above.
 */

export interface Arena3D {
  /** Draws `frame`, `t` (0..1) of the way from `previous` to it. */
  render(frame: Frame, previous: Frame | undefined, t: number): void;
  /** Call when the canvas size may have changed. */
  resize(): void;
}

interface TankView {
  group: THREE.Group;
  materials: THREE.MeshStandardMaterial[];
  shield: THREE.Mesh;
}

interface Effect {
  mesh: THREE.Mesh;
  startedAt: number;
  durationMs: number;
  size: number;
}

export function createArena3D(canvas: HTMLCanvasElement, map: GameMap, followIndex: number): Arena3D {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.shadowMap.enabled = true;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(theme.colors.background);
  scene.fog = new THREE.Fog(theme.colors.background, 18, 46);

  const camera = new THREE.PerspectiveCamera(theme.camera.fov, 1, 0.1, 120);

  buildLights(scene, map);
  buildFloor(scene, map);
  buildWalls(scene, map);

  const tankViews = new Map<string, TankView>();
  const projectileMeshes = new Map<string, THREE.Mesh>();
  const powerUpViews = new Map<string, THREE.Group>();
  const powerUpGeometry = new THREE.OctahedronGeometry(theme.powerUp.size / 2);
  const powerUpDisc = new THREE.CircleGeometry(theme.powerUp.discRadius, 24);
  // Shared by every power-up mesh, so removing one disposes nothing.
  const powerUpGemMaterial = new THREE.MeshBasicMaterial({ color: theme.colors.powerUp });
  const powerUpDiscMaterial = new THREE.MeshBasicMaterial({
    color: theme.colors.powerUp,
    transparent: true,
    opacity: theme.powerUp.discOpacity,
  });
  const effects: Effect[] = [];
  const projectileGeometry = new THREE.SphereGeometry(theme.projectile.radius, 12, 12);
  const effectGeometry = new THREE.SphereGeometry(0.5, 16, 16);

  let lastTurn = -1;
  let turnStartedAt = performance.now();
  let lastRenderAt = performance.now();
  let cameraReady = false;
  const cameraTarget = new THREE.Vector3();

  function resize(): void {
    const width = canvas.clientWidth || window.innerWidth;
    const height = canvas.clientHeight || window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  function addEffect(x: number, y: number, color: string, size: number, durationMs: number): void {
    const material = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 });
    const mesh = new THREE.Mesh(effectGeometry, material);
    const center = cellCenter(x, y);
    mesh.position.set(center.x, 0.5, center.z);
    scene.add(mesh);
    effects.push({ mesh, startedAt: performance.now(), durationMs, size });
  }

  function spawnEffects(frame: Frame): void {
    for (const event of frame.events) {
      if (event.type !== 'TankHit' && event.type !== 'TankDestroyed') continue;
      const tank = frame.tanks.find((candidate) => candidate.id === event.tankId);
      if (!tank) continue;
      if (event.type === 'TankDestroyed') {
        addEffect(tank.position.x, tank.position.y, theme.colors.explosion, theme.effects.explosionSize, theme.effects.explosionMs);
      } else {
        addEffect(tank.position.x, tank.position.y, theme.colors.hit, 1, theme.effects.hitFlashMs);
      }
    }
  }

  function updateTanks(frame: Frame, previous: Frame | undefined, t: number, now: number): GridPose | null {
    let followed: GridPose | null = null;
    const hitIds = new Set(frame.events.flatMap((e) => (e.type === 'TankHit' ? [e.tankId] : [])));
    const flash = Math.max(0, 1 - (now - turnStartedAt) / theme.effects.hitFlashMs);
    const absorbed = absorbedTankIds(frame);
    const absorbFlash = Math.max(0, 1 - (now - turnStartedAt) / theme.shield.absorbMs);

    frame.tanks.forEach((tank, index) => {
      let view = tankViews.get(tank.id);
      if (!view) {
        view = buildTank(tankColor(index));
        tankViews.set(tank.id, view);
        scene.add(view.group);
      }
      view.group.visible = tank.hp > 0;

      const pose = tankPose(tank, previous?.tanks[index], t);
      const center = cellCenter(pose.x, pose.y);
      view.group.position.set(center.x, 0, center.z);
      view.group.rotation.y = -pose.angle;

      const glow = hitIds.has(tank.id) ? flash : 0;
      for (const material of view.materials) material.emissive.setScalar(glow);

      // Shield bubble: steady pulse while held; flares on the tick it absorbs a shot
      // (the tank has already lost the shield in that frame, so it fades out).
      const flare = absorbed.has(tank.id) ? absorbFlash : 0;
      const pulse = theme.shield.pulseAmplitude * wave(now, theme.shield.pulseMs);
      view.shield.visible = tank.hp > 0 && (tank.shield || flare > 0);
      view.shield.scale.setScalar(1 + pulse + flare * theme.shield.absorbScale);
      (view.shield.material as THREE.MeshBasicMaterial).opacity =
        theme.shield.opacity + (theme.shield.absorbOpacity - theme.shield.opacity) * flare;

      if (index === followIndex && tank.hp > 0) followed = pose;
    });
    return followed;
  }

  function updateProjectiles(frame: Frame, previous: Frame | undefined, t: number): void {
    const seen = new Set<string>();
    frame.projectiles.forEach((projectile) => {
      seen.add(projectile.id);
      let mesh = projectileMeshes.get(projectile.id);
      if (!mesh) {
        const owner = frame.tanks.findIndex((tank) => tank.id === projectile.ownerId);
        const color = new THREE.Color(tankColor(owner));
        mesh = new THREE.Mesh(projectileGeometry, new THREE.MeshBasicMaterial({ color }));
        projectileMeshes.set(projectile.id, mesh);
        scene.add(mesh);
      }
      const point = projectilePoint(projectile, previous, t);
      const center = cellCenter(point.x, point.y);
      mesh.position.set(center.x, theme.projectile.height, center.z);
    });
    for (const [id, mesh] of projectileMeshes) {
      if (seen.has(id)) continue;
      scene.remove(mesh);
      (mesh.material as THREE.Material).dispose();
      projectileMeshes.delete(id);
    }
  }

  function updatePowerUps(frame: Frame, now: number): void {
    const { add, remove } = diffIds(powerUpViews.keys(), frame.powerUps.map((p) => p.id));
    for (const id of remove) {
      const group = powerUpViews.get(id);
      if (group) scene.remove(group);
      powerUpViews.delete(id);
    }
    for (const id of add) {
      const group = buildPowerUp();
      powerUpViews.set(id, group);
      scene.add(group);
    }
    const { powerUp } = theme;
    for (const item of frame.powerUps) {
      const group = powerUpViews.get(item.id);
      if (!group) continue;
      const center = cellCenter(item.position.x, item.position.y);
      group.position.set(center.x, 0, center.z);
      const gem = group.children[0];
      if (gem) {
        gem.position.y = powerUp.hover + powerUp.bobAmplitude * wave(now, powerUp.bobMs);
        gem.rotation.y = (now / powerUp.spinMs) * Math.PI * 2;
      }
    }
  }

  function buildPowerUp(): THREE.Group {
    const group = new THREE.Group();
    group.add(new THREE.Mesh(powerUpGeometry, powerUpGemMaterial));
    const disc = new THREE.Mesh(powerUpDisc, powerUpDiscMaterial);
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = theme.powerUp.discLift;
    group.add(disc);
    return group;
  }

  function updateEffects(now: number): void {
    for (let i = effects.length - 1; i >= 0; i--) {
      const effect = effects[i];
      if (!effect) continue;
      const progress = (now - effect.startedAt) / effect.durationMs;
      if (progress >= 1) {
        scene.remove(effect.mesh);
        (effect.mesh.material as THREE.Material).dispose();
        effects.splice(i, 1);
        continue;
      }
      effect.mesh.scale.setScalar(0.3 + effect.size * progress);
      (effect.mesh.material as THREE.MeshBasicMaterial).opacity = 0.9 * (1 - progress);
    }
  }

  function updateCamera(followed: GridPose | null, dt: number): void {
    const cam = theme.camera;
    let position: THREE.Vector3;
    let target: THREE.Vector3;
    if (followed) {
      const rig = cameraRig(followed, cam.distance, cam.height, cam.lookAhead);
      position = new THREE.Vector3(rig.position.x, rig.position.y, rig.position.z);
      target = new THREE.Vector3(rig.target.x, rig.target.y, rig.target.z);
    } else {
      // The player's tank is gone: pull back and look over the whole arena.
      position = new THREE.Vector3(map.width / 2, cam.overviewHeight, map.height / 2 + 12);
      target = new THREE.Vector3(map.width / 2, 0, map.height / 2);
    }

    if (!cameraReady) {
      camera.position.copy(position);
      cameraTarget.copy(target);
      cameraReady = true;
    } else {
      const blend = 1 - Math.exp(-cam.smoothing * dt);
      camera.position.lerp(position, blend);
      cameraTarget.lerp(target, blend);
    }
    camera.lookAt(cameraTarget);
  }

  resize();
  window.addEventListener('resize', resize);

  return {
    resize,
    render(frame, previous, t) {
      const now = performance.now();
      const dt = Math.min((now - lastRenderAt) / 1000, 0.1);
      lastRenderAt = now;

      if (frame.turn !== lastTurn) {
        lastTurn = frame.turn;
        turnStartedAt = now;
        spawnEffects(frame);
      }

      const followed = updateTanks(frame, previous, t, now);
      updateProjectiles(frame, previous, t);
      updatePowerUps(frame, now);
      updateEffects(now);
      updateCamera(followed, dt);
      renderer.render(scene, camera);
    },
  };
}

function buildLights(scene: THREE.Scene, map: GameMap): void {
  scene.add(new THREE.HemisphereLight(0xffffff, 0x334455, 1.1));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(map.width * 0.3, 30, map.height * 0.2);
  sun.target.position.set(map.width / 2, 0, map.height / 2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const extent = Math.max(map.width, map.height) * 0.75;
  Object.assign(sun.shadow.camera, { left: -extent, right: extent, top: extent, bottom: -extent, near: 1, far: 80 });
  scene.add(sun, sun.target);
}

function buildFloor(scene: THREE.Scene, map: GameMap): void {
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(map.width, map.height),
    new THREE.MeshStandardMaterial({ color: theme.colors.floor }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(map.width / 2, 0, map.height / 2);
  floor.receiveShadow = true;
  scene.add(floor);

  const size = Math.max(map.width, map.height);
  const grid = new THREE.GridHelper(size, size, theme.colors.grid, theme.colors.grid);
  grid.position.set(map.width / 2, 0.01, map.height / 2);
  scene.add(grid);
}

function buildWalls(scene: THREE.Scene, map: GameMap): void {
  const walls = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, theme.wallHeight, 1),
    new THREE.MeshStandardMaterial({ color: theme.colors.wall }),
    map.walls.length,
  );
  const matrix = new THREE.Matrix4();
  map.walls.forEach((wall, index) => {
    const center = cellCenter(wall.x, wall.y);
    walls.setMatrixAt(index, matrix.makeTranslation(center.x, theme.wallHeight / 2, center.z));
  });
  walls.castShadow = true;
  walls.receiveShadow = true;
  scene.add(walls);

  // A low rim so the edge of the arena is visible.
  const rimMaterial = new THREE.MeshStandardMaterial({ color: theme.colors.wall });
  const rim = (width: number, depth: number, x: number, z: number) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, 0.4, depth), rimMaterial);
    mesh.position.set(x, 0.2, z);
    scene.add(mesh);
  };
  const thickness = 0.3;
  rim(map.width + thickness * 2, thickness, map.width / 2, -thickness / 2);
  rim(map.width + thickness * 2, thickness, map.width / 2, map.height + thickness / 2);
  rim(thickness, map.height, -thickness / 2, map.height / 2);
  rim(thickness, map.height, map.width + thickness / 2, map.height / 2);
}

/** A tank is built facing +x (east); the caller rotates the group. */
function buildTank(color: string): TankView {
  const { tank } = theme;
  const group = new THREE.Group();
  const bodyMaterial = new THREE.MeshStandardMaterial({ color });
  const turretMaterial = new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(0.75) });

  const body = new THREE.Mesh(new THREE.BoxGeometry(tank.bodySize, tank.bodyHeight, tank.bodySize), bodyMaterial);
  body.position.y = tank.bodyHeight / 2 + 0.05;

  const turret = new THREE.Mesh(
    new THREE.BoxGeometry(tank.turretSize, tank.turretHeight, tank.turretSize),
    turretMaterial,
  );
  turret.position.y = tank.bodyHeight + tank.turretHeight / 2 + 0.05;

  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(tank.barrelRadius, tank.barrelRadius, tank.barrelLength, 10),
    turretMaterial,
  );
  barrel.rotation.z = Math.PI / 2;
  barrel.position.set(tank.turretSize / 2 + tank.barrelLength / 2 - 0.08, turret.position.y, 0);

  for (const part of [body, turret, barrel]) {
    part.castShadow = true;
    group.add(part);
  }

  const shield = new THREE.Mesh(
    new THREE.SphereGeometry(theme.shield.radius, 20, 16),
    new THREE.MeshBasicMaterial({ color: theme.colors.shield, transparent: true, opacity: theme.shield.opacity, depthWrite: false }),
  );
  shield.position.y = tank.bodyHeight / 2 + theme.shield.lift;
  shield.visible = false;
  group.add(shield);
  return { group, materials: [bodyMaterial, turretMaterial], shield };
}
