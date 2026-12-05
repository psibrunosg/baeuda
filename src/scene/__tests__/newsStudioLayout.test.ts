import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { NewsTarget } from '../../domain/newsStudioVisit';
import { CITY_QUESTS } from '../../domain/inventoryAndQuests';
import { CAMPSITE_TOWN_DOOR } from '../campsiteLayout';
import { NEWS_GEOMETRY } from '../newsStudioProps';
import { newsStudioFacadeGeometry } from '../NewsStudioGate';
import {
  NEWS_EXIT,
  NEWS_OBSTACLES,
  NEWS_SPARE_MIC_AT,
  NEWS_TARGETS,
  NEWS_TOWN_BUILDING,
  NEWS_TOWN_DOOR,
  NEWS_TOWN_OBSTACLES,
  NEWS_TOWN_RETURN,
} from '../newsStudioLayout';
import { STATION_TOWN_DOOR } from '../stationLayout';
import { SUPERMARKET_TOWN_DOOR } from '../supermarketLayout';
import { merge } from '../toyKit';
import { isWaterBlocked, TOWN_OBSTACLES } from '../townObstacles';
import { ACTIVE_WORLD_MAPS, resolveObstacleCollision, WORLD_MAP_REGISTRY, type Aabb } from '../worldNavigation';

const config = WORLD_MAP_REGISTRY.news_studio;
const town = WORLD_MAP_REGISTRY.town;
type Pt = readonly [number, number];
const spawn: Pt = [config.defaultSpawn.x, config.defaultSpawn.z];
const exit: Pt = [NEWS_EXIT.position[0], NEWS_EXIT.position[2]];
const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const distToBox = (x: number, z: number, o: Aabb) => Math.hypot(Math.max(o.minX - x, 0, x - o.maxX), Math.max(o.minZ - z, 0, z - o.maxZ));
const clearance = (path: readonly Pt[], obstacles: readonly Aabb[]) =>
  Math.min(...path.flatMap(([x, z]) => obstacles.map((o) => distToBox(x, z, o))));

const targets = Object.keys(NEWS_TARGETS) as NewsTarget[];
const hitBox = (id: NewsTarget) => {
  const { at, hit } = NEWS_TARGETS[id];
  return new THREE.Box3(
    new THREE.Vector3(at[0] - hit[0] / 2, at[1], at[2] - hit[2] / 2),
    new THREE.Vector3(at[0] + hit[0] / 2, at[1] + hit[1], at[2] + hit[2] / 2),
  );
};

/** Walks as the maps do (3.2 m/s, 60 fps, slide along obstacles). */
function walk(from: Pt, to: Pt, obstacles = NEWS_OBSTACLES, bounds = config.bounds, blocker?: (x: number, z: number) => boolean) {
  let [x, z] = from;
  const step = 3.2 / 60;
  const path: Pt[] = [[x, z]];
  for (let i = 0; i < 60 * 40; i++) {
    const d = Math.hypot(to[0] - x, to[1] - z);
    if (d < 0.08) break;
    const s = Math.min(d, step);
    const [nx, nz] = resolveObstacleCollision(
      THREE.MathUtils.clamp(x + ((to[0] - x) / d) * s, bounds.minX, bounds.maxX),
      THREE.MathUtils.clamp(z + ((to[1] - z) / d) * s, bounds.minZ, bounds.maxZ),
      x,
      z,
      obstacles,
      blocker,
    );
    if (Math.hypot(nx - x, nz - z) < s * 0.15) break;
    [x, z] = [nx, nz];
    path.push([x, z]);
  }
  return { end: [x, z] as Pt, path };
}

/**
 * Mirrors CameraRig (ExperienceCanvas) with the avatar at the spawn, including the view offset
 * that frames interiors inside the HUD (INTERIOR_ZOOM_OUT 1.2, INTERIOR_VIEW_TOP -0.02).
 */
function spawnCamera(width: number, height: number) {
  const aspect = width / height;
  const fov = aspect < 1 ? Math.min(42, Math.round(27 / Math.pow(aspect, 0.45))) : 27;
  const k = aspect < 1 ? 1 + (1 - aspect) * (config.portraitPullback ?? 0) : 1;
  const camera = new THREE.PerspectiveCamera(fov, aspect, 0.1, 200);
  camera.setViewOffset(width, height, (width - width * 1.2) / 2, height * -0.02, width * 1.2, height * 1.2);
  const { defaultSpawn: p, cameraOffset: o, cameraTargetOffset: t } = config;
  camera.position.set(p.x + o[0] * k, o[1] * k, p.z + o[2] * k);
  camera.lookAt(p.x + t[0], t[1], p.z + t[2]);
  camera.updateMatrixWorld();
  return camera;
}

describe('radio studio interior', () => {
  it('is an active interior with the way out out of reach of the spawn', () => {
    expect(ACTIVE_WORLD_MAPS).toContain('news_studio');
    expect(config.kind).toBe('interior');
    expect(dist(spawn, exit)).toBeGreaterThan(NEWS_EXIT.proximityRadius);
  });

  it('builds every merged geometry', () => {
    for (const [kind, parts] of Object.entries(NEWS_GEOMETRY)) {
      expect(merge(parts()).getAttribute('position').count, kind).toBeGreaterThan(0);
    }
  });

  it('keeps obstacles apart so none can trap the avatar', () => {
    for (const [i, a] of NEWS_OBSTACLES.entries()) {
      for (const b of NEWS_OBSTACLES.slice(i + 1)) {
        const apart = a.maxX < b.minX || b.maxX < a.minX || a.maxZ < b.minZ || b.maxZ < a.minZ;
        expect(apart, `${JSON.stringify(a)} ${JSON.stringify(b)}`).toBe(true);
      }
    }
  });

  it('walks from the spawn to the way out, 0.6 m clear', () => {
    for (const [x, z] of [spawn, exit]) {
      for (const o of NEWS_OBSTACLES) expect(distToBox(x, z, o), `${x} ${z}`).toBeGreaterThanOrEqual(0.6);
    }
    const { end, path } = walk(spawn, exit);
    expect(dist(end, exit)).toBeLessThan(0.1);
    expect(clearance(path, NEWS_OBSTACLES)).toBeGreaterThanOrEqual(0.6);
  });

  it.each([
    [375, 812],
    [1366, 768],
  ])('keeps the spare microphone out of every target at %ix%i', (width, height) => {
    const geometry = merge(NEWS_GEOMETRY.spareMic());
    geometry.computeBoundingBox();
    const mic = geometry.boundingBox!.clone().translate(new THREE.Vector3(...NEWS_SPARE_MIC_AT));
    const camera = spawnCamera(width, height);
    for (const id of targets) {
      const box = hitBox(id);
      expect(mic.intersectsBox(box), id).toBe(false);
      const centre = box.getCenter(new THREE.Vector3());
      const ray = new THREE.Ray(camera.position, centre.clone().sub(camera.position).normalize());
      const point = ray.intersectBox(mic, new THREE.Vector3());
      expect(point !== null && camera.position.distanceTo(point) < camera.position.distanceTo(centre), id).toBe(false);
    }
  });

  it('gives each target its own space', () => {
    for (const [i, a] of targets.entries()) {
      for (const b of targets.slice(i + 1)) expect(hitBox(a).intersectsBox(hitBox(b)), `${a}/${b}`).toBe(false);
    }
  });

  it.each([
    // width, height, top bars, bottom guidance pill and buttons
    [375, 812, 200, 190],
    [1366, 768, 100, 130],
  ])('keeps every tap target big, on screen and unobstructed at %ix%i', (width, height, top, bottom) => {
    const camera = spawnCamera(width, height);
    const toScreen = (v: THREE.Vector3) => {
      const n = v.clone().project(camera);
      return { x: ((n.x + 1) / 2) * width, y: ((1 - n.y) / 2) * height };
    };
    const onScreen = (p: { x: number; y: number }, what: string) => {
      expect(p.x, what).toBeGreaterThan(0);
      expect(p.x, what).toBeLessThan(width);
      expect(p.y, what).toBeGreaterThan(top);
      expect(p.y, what).toBeLessThan(height - bottom);
    };

    for (const id of targets) {
      const box = hitBox(id);
      const corners = [box.min.x, box.max.x].flatMap((x) =>
        [box.min.y, box.max.y].flatMap((y) => [box.min.z, box.max.z].map((z) => toScreen(new THREE.Vector3(x, y, z)))),
      );
      for (const corner of corners) onScreen(corner, id);
      const xs = corners.map((c) => c.x);
      const ys = corners.map((c) => c.y);
      expect(Math.max(...xs) - Math.min(...xs), id).toBeGreaterThanOrEqual(44);
      expect(Math.max(...ys) - Math.min(...ys), id).toBeGreaterThanOrEqual(30);

      // A tap on the middle of the target reaches it before any other hit box.
      const centre = box.getCenter(new THREE.Vector3());
      const ray = new THREE.Ray(camera.position, centre.clone().sub(camera.position).normalize());
      const first = targets
        .map((other) => ({ other, point: ray.intersectBox(hitBox(other), new THREE.Vector3()) }))
        .filter((hit) => hit.point)
        .sort((a, b) => camera.position.distanceTo(a.point!) - camera.position.distanceTo(b.point!))[0]!;
      expect(first.other).toBe(id);

      // The hint arrow stays below the top bars (HintMarker: base at hit + 0.22, bob 0.06, half height 0.12).
      const { at, hit } = NEWS_TARGETS[id];
      expect(toScreen(new THREE.Vector3(at[0], at[1] + hit[1] + 0.4, at[2])).y, id).toBeGreaterThan(top);
    }

    const [x, y, z] = NEWS_EXIT.position;
    const r = NEWS_EXIT.radius;
    for (const [dx, dz] of [[-r, 0], [r, 0], [0, -r], [0, r]]) onScreen(toScreen(new THREE.Vector3(x + dx!, y, z + dz!)), 'exit');
    onScreen(toScreen(new THREE.Vector3(spawn[0], config.defaultSpawn.y, spawn[1])), 'spawn');
  });
});

describe('radio studio in the town', () => {
  const door: Pt = [NEWS_TOWN_DOOR.position[0], NEWS_TOWN_DOOR.position[2]];
  const back: Pt = [NEWS_TOWN_RETURN.x, NEWS_TOWN_RETURN.z];
  const start: Pt = [town.defaultSpawn.x, town.defaultSpawn.z];
  const others = [SUPERMARKET_TOWN_DOOR, CAMPSITE_TOWN_DOOR, STATION_TOWN_DOOR];
  const reach = NEWS_TOWN_DOOR.proximityRadius;
  const run = (a: Pt, b: Pt) => walk(a, b, TOWN_OBSTACLES, town.bounds, isWaterBlocked);

  it('builds a facade that fits its footprint', () => {
    const [lot] = NEWS_TOWN_OBSTACLES;
    const [bx, bz] = NEWS_TOWN_BUILDING;
    for (const geometry of Object.values(newsStudioFacadeGeometry())) {
      geometry.computeBoundingBox();
      const { min, max } = geometry.boundingBox!;
      expect(bx + min.x).toBeGreaterThanOrEqual(lot!.minX - 1e-6);
      expect(bx + max.x).toBeLessThanOrEqual(lot!.maxX + 1e-6);
      expect(bz + min.z).toBeGreaterThanOrEqual(lot!.minZ - 1e-6);
      expect(bz + max.z).toBeLessThanOrEqual(lot!.maxZ + 1e-6);
    }
  });

  it('has the door and the return on open ground, out of reach of the portals and quest givers around', () => {
    for (const [x, z] of [door, back]) {
      expect(isWaterBlocked(x, z)).toBe(false);
      for (const o of TOWN_OBSTACLES) expect(distToBox(x, z, o), `${x} ${z}`).toBeGreaterThan(0);
    }
    for (const o of TOWN_OBSTACLES) expect(distToBox(back[0], back[1], o)).toBeGreaterThanOrEqual(0.6);
    expect(dist(back, door)).toBeGreaterThan(reach);
    for (const other of others) {
      expect(dist(back, [other.position[0], other.position[2]])).toBeGreaterThan(other.proximityRadius);
      expect(dist(door, [other.position[0], other.position[2]])).toBeGreaterThan(other.proximityRadius + reach);
    }
    for (const { npcPosition: npc } of CITY_QUESTS) {
      if (npc) expect(dist(back, [npc.x, npc.z])).toBeGreaterThan(1);
    }
  });

  it('keeps the area that opens the door north of the pavement', () => {
    expect(door[1] + reach).toBeLessThanOrEqual(-10.0);
  });

  it('is reached on foot from the town spawn, round the east of the lake and along the supermarket lane', () => {
    let at = start;
    for (const stop of [[8.3, start[1]], [8.3, -9.3], [back[0], -9.3], back] as const) {
      const { end, path } = run(at, stop);
      expect(dist(end, stop), `to ${stop}`).toBeLessThan(0.1);
      expect(clearance(path, TOWN_OBSTACLES), `to ${stop}`).toBeGreaterThanOrEqual(0.6);
      for (const p of path) expect(dist(p, door), `to ${stop}`).toBeGreaterThan(reach);
      at = end;
    }
    expect(dist(run(at, door).end, door)).toBeLessThan(reach);
  });

  it('leaves open the way along the north shore of the lake to the camp', () => {
    for (const o of NEWS_TOWN_OBSTACLES) expect(distToBox(8.3, CAMPSITE_TOWN_DOOR.position[2], o)).toBeGreaterThanOrEqual(0.6);
  });

  it('does not open for whoever walks the lane to the supermarket', () => {
    const lane: Pt[] = [start, [8.3, start[1]], [8.3, -9.3], [12.6, -9.3]];
    let at = start;
    for (const stop of lane.slice(1)) {
      const { end, path } = run(at, stop);
      expect(dist(end, stop), `to ${stop}`).toBeLessThan(0.1);
      for (const p of path) expect(dist(p, door), `to ${stop}`).toBeGreaterThan(reach);
      at = end;
    }
  });
});
