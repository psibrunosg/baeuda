import type { FestivalTarget } from '../domain/festivalNight';
import type { TapSpot } from './familyHomeLayout';
import { lotBox, type Aabb, type AvatarPose, type WorldMapConfig } from './worldNavigation';

/** Goes into WORLD_MAP_REGISTRY. */
export const FESTIVAL_MAP_CONFIG: Omit<WorldMapConfig, 'id'> & { id: 'festival' } = {
  id: 'festival',
  icon: '🎪',
  label: 'Festival Grounds',
  kind: 'exterior',
  defaultSpawn: { x: 0, y: 0.06, z: 6.5, yaw: Math.PI },
  bounds: { minX: -10, maxX: 10, minZ: -8, maxZ: 8 },
  cameraOffset: [0, 11.4, 9.4],
  cameraTargetOffset: [0, 0.35, -0.35],
  shadowFrustum: { left: -15, right: 15, top: 13, bottom: -13, far: 38 },
  contactShadowScale: 26,
  portraitPullback: 0.7,
};

export interface FestivalSpot extends TapSpot {
  /** Where a tap walks the avatar to, as [x, z]. */
  stand: [number, number];
}

/** Every stand sits on one east-west path through the fair, so no walk between two of them is blocked. */
export const FESTIVAL_PATH_Z = 2.1;
const stand = (x: number): [number, number] => [x, FESTIVAL_PATH_Z];
/** The stall row: the counter fronts, north of the path. */
const STALLS_Z = 0.95;

/** Two easels south of the path, west (A) and east (B). Nina's first question shows `built` / `build` on them, her second `danced` / `going`. */
export const FESTIVAL_CARD_SLOTS = { a: [-0.4, 3.6] as [number, number], b: [0.7, 3.6] as [number, number] };
const card = ([x, z]: [number, number]): FestivalSpot => ({ at: [x, 0, z], hit: [1.05, 1.3, 0.35], stand: stand(x) });

/** The wooden stage: deck centre [x, z], size [w, d] and deck height. */
export const FESTIVAL_STAGE = { at: [0, -1.6] as [number, number], size: [3.6, 2.0] as [number, number], height: 0.5 };

/**
 * Back: the stage, Sam playing on its west end and the band's corner (mic, keyboard, amp) east of him, which is the
 * stage target. Stall row north of the path. Front, south of it: Nina and her two answer easels.
 */
export const FESTIVAL_TARGETS: Record<FestivalTarget, FestivalSpot> = {
  stage: { at: [0.6, 0, FESTIVAL_STAGE.at[1]], hit: [2.4, 1.3, 1.6], stand: stand(0.6) },
  musician: { at: [-1.2, FESTIVAL_STAGE.height, FESTIVAL_STAGE.at[1] + 0.6], hit: [0.8, 1.25, 0.45], stand: stand(-1.2) },
  popcorn: { at: [-2.9, 0, STALLS_Z], hit: [0.9, 1.5, 0.6], stand: stand(-2.9) },
  lantern: { at: [-1.3, 0, STALLS_Z], hit: [0.9, 1.5, 0.6], stand: stand(-1.3) },
  wheel: { at: [1.3, 0, STALLS_Z], hit: [1.0, 1.9, 0.6], stand: stand(1.3) },
  host: { at: [-2.6, 0, 3.6], hit: [0.8, 1.25, 0.45], stand: stand(-2.3) },
  built: card(FESTIVAL_CARD_SLOTS.a),
  build: card(FESTIVAL_CARD_SLOTS.b),
  danced: card(FESTIVAL_CARD_SLOTS.a),
  going: card(FESTIVAL_CARD_SLOTS.b),
};

/** The fourth stall, lemonade, is only scenery: [x, z]. */
export const FESTIVAL_LEMONADE: [number, number] = [2.9, STALLS_Z];
/** Stalls are [x, z] of their counter front; each has this footprint behind it. */
export const FESTIVAL_STALL_SIZE: [number, number] = [1.2, 0.7];
/** [x, z, yaw]. Picnic tables beside the way in. */
export const FESTIVAL_TABLES: readonly (readonly [number, number, number])[] = [
  [-4.3, 5.2, 0],
  [4.3, 5.2, 0],
];
export const FESTIVAL_TABLE_SIZE: [number, number] = [1.5, 1.4];

/** Poles that carry the strings of lights and bunting: [x, z]. Corners of the fair. */
export const FESTIVAL_POLES: readonly (readonly [number, number])[] = [
  [-4.6, -0.1],
  [4.6, -0.1],
  [4.6, 6.4],
  [-4.6, 6.4],
];
export const FESTIVAL_POLE_HEIGHT = 3;

/** [x, z, scale]. Trees past the fair, on the sides and behind the stage. */
export const FESTIVAL_TREES: readonly (readonly [number, number, number])[] = [
  ...[-6.6, 6.6].flatMap((x) => [-2.5, 0.5, 3.5, 6.5].map((z, i) => [x, z, 1 + (i % 3) * 0.12] as const)),
  ...[-4.8, -2.6, 0, 2.6, 4.8].map((x, i) => [x, -4.2, 1.1 + (i % 2) * 0.12] as const),
];

/** [x, z, scale]. Bushes on the grass, out of the walks. */
export const FESTIVAL_BUSHES: readonly (readonly [number, number, number])[] = [
  [-5.6, 2.4, 1],
  [5.6, 2.4, 1.1],
  [5.6, 7.4, 0.9],
  [-5.4, 7.6, 1],
];

const lot = (x: number, z: number, w: number, d: number): Aabb => lotBox(x, z, w / 2, d / 2);
const at = (id: FestivalTarget, halfW: number, halfD: number): Aabb =>
  lotBox(FESTIVAL_TARGETS[id].at[0], FESTIVAL_TARGETS[id].at[2], halfW, halfD);
/** A stall's footprint: its counter front at `z`, the rest behind (north). */
const stall = (x: number, z: number): Aabb => lot(x, z - FESTIVAL_STALL_SIZE[1] / 2 + 0.2, ...FESTIVAL_STALL_SIZE);

export const FESTIVAL_OBSTACLES: readonly Aabb[] = [
  // Sam plays on the deck: the stage holds him
  lot(FESTIVAL_STAGE.at[0], FESTIVAL_STAGE.at[1], ...FESTIVAL_STAGE.size),
  ...(['popcorn', 'lantern', 'wheel'] as const).map((id) => stall(FESTIVAL_TARGETS[id].at[0], FESTIVAL_TARGETS[id].at[2])),
  stall(...FESTIVAL_LEMONADE),
  at('host', 0.3, 0.22),
  ...Object.values(FESTIVAL_CARD_SLOTS).map(([x, z]) => lotBox(x, z, 0.4, 0.2)),
  ...FESTIVAL_TABLES.map(([x, z]) => lot(x, z, ...FESTIVAL_TABLE_SIZE)),
  ...FESTIVAL_POLES.map(([x, z]) => lotBox(x, z, 0.12, 0.12)),
];

export const festivalBlocked = (x: number, z: number): boolean =>
  FESTIVAL_OBSTACLES.some((o) => x > o.minX && x < o.maxX && z > o.minZ && z < o.maxZ);

/** Beside the spawn, west of it, back to town. No walk of the night comes near. */
export const FESTIVAL_EXIT = {
  position: [-1.9, 0.08, 6.9] as [number, number, number],
  radius: 0.42,
  proximityRadius: 0.42,
};

/**
 * In town: north park, south of the clinic's front corner (lot x <= -3.05, z <= -7.2), north of the market block
 * (z >= -4.5) and west of the lane up from the avenue (x -2.3..-1.5) and the fountain plaza (-1.6, -7.8).
 * The small gate just north of the door frames it from the camera; decoration only, no collider.
 */
export const FESTIVAL_TOWN_DOOR = {
  position: [-2.75, 0.04, -5.65] as [number, number, number],
  radius: 0.4,
  proximityRadius: 0.45,
};

/** South-east of the door, at the top of the lane back to the avenue, out of the door's reach. */
export const FESTIVAL_TOWN_RETURN: AvatarPose = { x: -2.1, y: 0.06, z: -5.2, yaw: 0 };
/** The gate stands this far north of the door. */
export const FESTIVAL_TOWN_GATE_DZ = -0.35;
