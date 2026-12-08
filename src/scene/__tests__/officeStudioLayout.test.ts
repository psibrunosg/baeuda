import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { OfficeTarget } from '../../domain/officeStudioVisit';
import { CITY_QUESTS } from '../../domain/inventoryAndQuests';
import { officeStudioFacadeGeometry } from '../officeStudioFacade';
import { OFFICE_GEOMETRY } from '../officeStudioProps';
import {
  OFFICE_EXIT,
  OFFICE_OBSTACLES,
  OFFICE_TARGETS,
  OFFICE_TOWN_BUILDING,
  OFFICE_TOWN_DOOR,
  OFFICE_TOWN_OBSTACLES,
  OFFICE_TOWN_RETURN,
} from '../officeStudioLayout';
import { merge } from '../toyKit';
import { isWaterBlocked, TOWN_OBSTACLES } from '../townObstacles';
import { ACTIVE_WORLD_MAPS, resolveObstacleCollision, WORLD_MAP_REGISTRY, type Aabb } from '../worldNavigation';

const config = WORLD_MAP_REGISTRY.office_studio;
type Pt = readonly [number, number];
const spawn: Pt = [config.defaultSpawn.x, config.defaultSpawn.z];
const exit: Pt = [OFFICE_EXIT.position[0], OFFICE_EXIT.position[2]];
const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const distToBox = (x: number, z: number, o: Aabb) => Math.hypot(Math.max(o.minX - x, 0, x - o.maxX), Math.max(o.minZ - z, 0, z - o.maxZ));
const clearance = (path: readonly Pt[], obstacles: readonly Aabb[]) =>
  Math.min(...path.flatMap(([x, z]) => obstacles.map((o) => distToBox(x, z, o))));

/** Walks as the maps do (3.2 m/s, 60 fps, slide along obstacles). */
function walk(from: Pt, to: Pt, obstacles = OFFICE_OBSTACLES, bounds = config.bounds) {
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
    );
    if (Math.hypot(nx - x, nz - z) < s * 0.15) break;
    [x, z] = [nx, nz];
    path.push([x, z]);
  }
  return { end: [x, z] as Pt, path };
}

describe('co-working studio interior', () => {
  it('is an active interior with the way out out of reach of the spawn', () => {
    expect(ACTIVE_WORLD_MAPS).toContain('office_studio');
    expect(config.kind).toBe('interior');
    expect(dist(spawn, exit)).toBeGreaterThan(OFFICE_EXIT.proximityRadius);
  });

  it('builds every merged geometry', () => {
    for (const [kind, parts] of Object.entries(OFFICE_GEOMETRY)) {
      expect(merge(parts()).getAttribute('position').count, kind).toBeGreaterThan(0);
    }
  });

  it('keeps obstacles apart so none can trap the avatar', () => {
    for (const [i, a] of OFFICE_OBSTACLES.entries()) {
      for (const b of OFFICE_OBSTACLES.slice(i + 1)) {
        const apart = a.maxX < b.minX || b.maxX < a.minX || a.maxZ < b.minZ || b.maxZ < a.minZ;
        expect(apart, `${JSON.stringify(a)} ${JSON.stringify(b)}`).toBe(true);
      }
    }
  });

  it('walks from the spawn to the way out, 0.6 m clear', () => {
    for (const [x, z] of [spawn, exit]) {
      for (const o of OFFICE_OBSTACLES) expect(distToBox(x, z, o), `${x} ${z}`).toBeGreaterThanOrEqual(0.6 - 1e-9);
    }
    const { end, path } = walk(spawn, exit);
    expect(dist(end, exit)).toBeLessThan(0.1);
    expect(clearance(path, OFFICE_OBSTACLES)).toBeGreaterThanOrEqual(0.6 - 1e-9);
  });

  it.each(Object.keys(OFFICE_TARGETS) as OfficeTarget[])('walks from the spawn up to the %s', (id) => {
    const { at, hit } = OFFICE_TARGETS[id];
    const footprint = lotBoxOf(at, hit);
    // round the meeting table by the side aisle nearest the target
    const aisle: Pt = [at[0] < 0.3 ? -1.6 : 2.0, 0.25];
    let from = walk(spawn, [aisle[0], spawn[1]]).end;
    from = walk(from, aisle).end;
    const { end } = walk(from, [at[0], at[2]]);
    expect(distToBox(end[0], end[1], footprint)).toBeLessThan(0.8);
  });
});

function lotBoxOf(at: readonly number[], hit: readonly number[]): Aabb {
  return { minX: at[0]! - hit[0]! / 2, maxX: at[0]! + hit[0]! / 2, minZ: at[2]! - hit[2]! / 2, maxZ: at[2]! + hit[2]! / 2 };
}

describe('co-working studio in the town', () => {
  const door: Pt = [OFFICE_TOWN_DOOR.position[0], OFFICE_TOWN_DOOR.position[2]];
  const back: Pt = [OFFICE_TOWN_RETURN.x, OFFICE_TOWN_RETURN.z];
  const reach = OFFICE_TOWN_DOOR.proximityRadius;
  const others = Object.entries(import.meta.glob<Record<string, unknown>>('../*Layout.ts', { eager: true }))
    .filter(([file]) => !file.includes('officeStudio'))
    .flatMap(([, mod]) => Object.entries(mod).filter(([name]) => name.endsWith('_TOWN_DOOR')))
    .map(([, door]) => door as { position: [number, number, number]; proximityRadius: number });

  it('builds a facade that fits its footprint', () => {
    const [lot] = OFFICE_TOWN_OBSTACLES;
    const [bx, bz] = OFFICE_TOWN_BUILDING;
    const e = 3e-3; // the door glass stands 2.5 mm proud of the lot front
    for (const geometry of Object.values(officeStudioFacadeGeometry())) {
      geometry.computeBoundingBox();
      const { min, max } = geometry.boundingBox!;
      expect(bx + min.x).toBeGreaterThanOrEqual(lot!.minX - e);
      expect(bx + max.x).toBeLessThanOrEqual(lot!.maxX + e);
      expect(bz + min.z).toBeGreaterThanOrEqual(lot!.minZ - e);
      expect(bz + max.z).toBeLessThanOrEqual(lot!.maxZ + e);
    }
  });

  it('has the door and the return on open ground, out of reach of the portals and quest givers around', () => {
    expect(others.length).toBeGreaterThan(10);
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
});
