import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  DECOR,
  DOCTOR_AT,
  HOSPITAL_GEOMETRY,
  ITEM_AT,
  modelAt,
  SHELF_X,
  STATION_X,
  STATION_Z,
  STOOL_AT,
  WALL_Z,
  type HospitalKind,
  type ModelItem,
} from '../maps/hospitalProps';
import { hospitalFacadeGeometry } from '../HospitalFacade';
import {
  HOSPITAL_TARGETS,
  HOSPITAL_TOWN_BUILDING,
  HOSPITAL_TOWN_DOOR,
  HOSPITAL_TOWN_OBSTACLES,
  type HospitalSpot,
} from '../hospitalLayout';
import { merge } from '../toyKit';

type Id = keyof typeof HOSPITAL_TARGETS;
const models = ['thermometer', 'head', 'stethoscope', 'stomach', 'arm', 'water'] as const satisfies readonly ModelItem[];
const ids = Object.keys(HOSPITAL_TARGETS) as Id[];

const hitBox = ({ at, hit }: HospitalSpot) =>
  new THREE.Box3(
    new THREE.Vector3(at[0] - hit[0] / 2, at[1], at[2] - hit[2] / 2),
    new THREE.Vector3(at[0] + hit[0] / 2, at[1] + hit[1], at[2] + hit[2] / 2),
  );
const bounds = (kind: HospitalKind) => {
  const geometry = merge(HOSPITAL_GEOMETRY[kind]());
  geometry.computeBoundingBox();
  return geometry.boundingBox!.clone();
};
const world = (box: THREE.Box3, [x, y, z]: readonly number[]) => box.clone().translate(new THREE.Vector3(x, y, z));
const tolerant = (box: THREE.Box3) => box.clone().expandByScalar(1e-6);
/** Ids of the targets whose hit box a world-placed piece touches. */
const touching = (piece: THREE.Box3) => ids.filter((id) => piece.intersectsBox(hitBox(HOSPITAL_TARGETS[id])));

describe('hospital props', () => {
  it('keeps each model and its pedestal inside its own hit box', () => {
    for (const item of models) {
      const spot = HOSPITAL_TARGETS[item];
      const hit = tolerant(hitBox(spot));
      const pedestal = world(bounds('pedestal'), spot.at.map((v, i) => v + ITEM_AT[item][i]));
      const model = world(bounds(item), spot.at.map((v, i) => v + modelAt(item)[i]));
      expect(hit.containsBox(pedestal), `pedestal of ${item}`).toBe(true);
      expect(hit.containsBox(model), `${item} ${JSON.stringify(model)}`).toBe(true);
    }
  });

  it('stands the models on a table top (world y 0.75) or on the wall shelves (y 1.1), on the same line as their targets', () => {
    for (const item of ['thermometer', 'stethoscope', 'water'] as const) {
      expect(HOSPITAL_TARGETS[item].at[1] + ITEM_AT[item][1], item).toBeCloseTo(0.75);
      expect(HOSPITAL_TARGETS[item].at[2], item).toBeCloseTo(STATION_Z);
    }
    for (const item of ['head', 'stomach', 'arm'] as const) {
      expect(HOSPITAL_TARGETS[item].at[1] + ITEM_AT[item][1], item).toBeCloseTo(1.1);
      expect(HOSPITAL_TARGETS[item].at[2], item).toBeCloseTo(WALL_Z);
      expect(HOSPITAL_TARGETS[item].at[0], item).toBeCloseTo(SHELF_X[item]);
    }
    expect(Object.values(STATION_X)).toEqual([-3.6, -1.2, 1.2, 3.6]);
  });

  it('fits the couch, its pillow and the blanket in the bed hit box (x and z), the blanket fully', () => {
    const spot = HOSPITAL_TARGETS.bed;
    const hit = tolerant(hitBox(spot));
    const origin = [STATION_X.couch, 0, STATION_Z];
    const couch = world(bounds('couch'), origin);
    for (const axis of ['x', 'z'] as const) {
      expect(couch.min[axis]).toBeGreaterThanOrEqual(hit.min[axis]);
      expect(couch.max[axis]).toBeLessThanOrEqual(hit.max[axis]);
    }
    expect(hit.containsBox(world(bounds('blanket'), origin)), 'blanket').toBe(true);
    // the blanket lies on the padded top
    expect(bounds('blanket').min.y).toBeGreaterThanOrEqual(bounds('couch').max.y - 0.1);
  });

  it('fits the doctor, her gear and her desk in the doctor hit box', () => {
    const hit = tolerant(hitBox(HOSPITAL_TARGETS.doctor));
    const origin = HOSPITAL_TARGETS.doctor.at;
    expect(hit.containsBox(world(bounds('doctorDesk'), origin)), 'desk').toBe(true);
    // the humanoid is about 0.4 wide and 0.85 tall, scaled 1.5, turned to face west; the stethoscope sticks out 0.17 at that scale
    const doctor = new THREE.Box3(
      new THREE.Vector3(DOCTOR_AT[0] - 0.3, 0, -0.35),
      new THREE.Vector3(DOCTOR_AT[0] + 0.3, 1.5 * 0.95, 0.35),
    );
    expect(hit.containsBox(world(doctor, origin)), 'doctor').toBe(true);
    // she stands behind the desk, not through it
    expect(DOCTOR_AT[0] - 0.3).toBeGreaterThanOrEqual(bounds('doctorDesk').max.x - 0.05);
    const gear = bounds('doctorGear');
    expect(gear.max.z * 1.5, 'gear depth').toBeLessThanOrEqual(0.3);
    expect(Math.max(gear.max.x, -gear.min.x) * 1.5, 'gear width').toBeLessThanOrEqual(0.35);
  });

  it('keeps furniture, shelves and decoration out of every other target hit box', () => {
    const own = (id: Id) => [id];
    const pieces: [string, THREE.Box3, Id[]][] = [
      ['desk', world(bounds('desk'), [STATION_X.desk, 0, STATION_Z]), own('thermometer')],
      ['examCart', world(bounds('examCart'), [STATION_X.cart, 0, STATION_Z]), own('stethoscope')],
      ['waterTable', world(bounds('waterTable'), [STATION_X.water, 0, STATION_Z]), own('water')],
      ['couch', world(bounds('couch'), [STATION_X.couch, 0, STATION_Z]), own('bed')],
      ['stool', world(bounds('stool'), STOOL_AT), []],
      ...(Object.entries(SHELF_X) as [ModelItem, number][]).map(([id, x]): [string, THREE.Box3, Id[]] => [`shelf ${id}`, world(bounds('shelf'), [x, 0, WALL_Z]), own(id)]),
      ...DECOR.map(({ kind, at }, i): [string, THREE.Box3, Id[]] => [`${kind} ${i}`, world(bounds(kind), at), []]),
    ];
    for (const [name, box, allowed] of pieces) {
      expect(touching(box).filter((id) => !allowed.includes(id)), name).toEqual([]);
    }
  });

  it('keeps the decoration inside the clinic walls, away from the lane, the spawn and the way out', () => {
    for (const { kind, at } of DECOR) {
      const b = world(bounds(kind), at);
      expect(b.min.x, kind).toBeGreaterThanOrEqual(-5.65);
      expect(b.max.x, kind).toBeLessThanOrEqual(5.65);
      expect(b.min.z, kind).toBeGreaterThanOrEqual(-3.5);
      // the walking lane (stands at z -0.6) and everything in front of it stay free, except the chairs against the west wall
      if (kind === 'chair') {
        expect(b.min.z, kind).toBeGreaterThanOrEqual(0.6);
        expect(b.max.x, kind).toBeLessThanOrEqual(-4.5);
      } else {
        expect(b.max.z, kind).toBeLessThanOrEqual(-2.2);
      }
    }
  });

  it('builds finite geometry with the same attributes everywhere', () => {
    for (const kind of Object.keys(HOSPITAL_GEOMETRY) as HospitalKind[]) {
      const g = merge(HOSPITAL_GEOMETRY[kind]());
      for (const name of ['position', 'normal', 'color']) {
        const values = g.getAttribute(name).array;
        expect(values.every(Number.isFinite), `${kind}.${name}`).toBe(true);
      }
      g.computeBoundingBox();
      expect(g.boundingBox!.isEmpty(), kind).toBe(false);
    }
  });
});

describe('hospital facade', () => {
  const { solid, glow, front } = hospitalFacadeGeometry();
  const [clinic] = HOSPITAL_TOWN_OBSTACLES;
  const [bx, bz] = HOSPITAL_TOWN_BUILDING;
  const boundsOf = (g: THREE.BufferGeometry) => (g.computeBoundingBox(), g.boundingBox!);

  it('stays inside the half-boxes of its obstacle', () => {
    for (const g of [solid, glow]) {
      const b = boundsOf(g);
      expect(bx + b.min.x).toBeGreaterThanOrEqual(clinic.minX - 1e-6);
      expect(bx + b.max.x).toBeLessThanOrEqual(clinic.maxX + 1e-6);
      expect(bz + b.min.z).toBeGreaterThanOrEqual(clinic.minZ - 1e-6);
      expect(bz + b.max.z).toBeLessThanOrEqual(clinic.maxZ + 1e-6);
    }
  });

  it('keeps the bench, ambulance and mat clear of the door ring and the lane in front of it, inside the building width', () => {
    const b = boundsOf(front);
    expect(bz + b.max.z).toBeLessThan(HOSPITAL_TOWN_DOOR.position[2] - 0.4);
    expect(bx + b.max.x).toBeLessThanOrEqual(clinic.maxX);
    expect(bx + b.min.x).toBeGreaterThanOrEqual(clinic.minX);
  });

  it('puts the door outside every obstacle and builds finite geometry', () => {
    const [x, , z] = HOSPITAL_TOWN_DOOR.position;
    expect(HOSPITAL_TOWN_OBSTACLES.some((o) => x > o.minX && x < o.maxX && z > o.minZ && z < o.maxZ)).toBe(false);
    for (const g of [solid, glow, front]) {
      expect(g.getAttribute('position').array.every(Number.isFinite)).toBe(true);
    }
  });
});
