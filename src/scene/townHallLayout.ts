import type { HallTarget } from '../domain/townHallDebate';
import type { TapSpot } from './familyHomeLayout';
import { lotBox, type Aabb, type AvatarPose } from './worldNavigation';

export interface HallSpot extends TapSpot {
  /** Where a tap walks the avatar to, as [x, z]. */
  stand: [number, number];
}

/** Every mission stand sits on one east-west aisle, so no walk between two of them is blocked. */
export const HALL_AISLE_Z = 1.65;
const stand = (x: number): [number, number] => [x, HALL_AISLE_Z];

/** Back row: the mural. Middle row: urn, mayor, pulpit and the speech cards. Front: the neighbours. */
export const HALL_TARGETS: Record<HallTarget, HallSpot> = {
  trees: { at: [-1.5, 0, -1.2], hit: [1.1, 1.45, 0.3], stand: stand(-0.9) },
  market: { at: [0, 0, -1.2], hit: [1.1, 1.45, 0.3], stand: stand(0) },
  stage: { at: [1.5, 0, -1.2], hit: [1.1, 1.45, 0.3], stand: stand(0.9) },
  urn: { at: [-2.2, 0, 0.6], hit: [0.8, 1.1, 0.5], stand: stand(-1.3) },
  mayor: { at: [-0.7, 0, 0.6], hit: [0.8, 1.25, 0.45], stand: stand(-0.5) },
  polite: { at: [1.15, 0, 0.6], hit: [1.05, 1.3, 0.35], stand: stand(0.6) },
  blunt: { at: [2.3, 0, 0.6], hit: [1.05, 1.3, 0.35], stand: stand(1.25) },
  sam: { at: [-2.2, 0, 2.8], hit: [0.8, 1.25, 0.45], stand: stand(-1.6) },
  nina: { at: [-1.1, 0, 3.15], hit: [0.8, 1.25, 0.45], stand: stand(-0.95) },
  omar: { at: [1.8, 0, 2.8], hit: [0.8, 1.25, 0.45], stand: stand(1.4) },
};

/** The walnut lectern between the mayor and the cards. Decoration with a collider. */
export const HALL_PULPIT_AT: [number, number, number] = [0.2, 0, 0.6];

/** The two plots where the chosen ideas appear: the first of them west, the second east. */
export const HALL_IDEA_SPOTS: readonly (readonly [number, number, number])[] = [
  [-3.2, 0, -0.45],
  [3.2, 0, -0.45],
];

/** The yard ends at the foot of the stairs; the facade stands behind. */
export const HALL_BACK_Z = -1.65;
export const HALL_FACADE_Z = -2.75;
export const HALL_CLOCK_AT: [number, number, number] = [0, 1.85, HALL_FACADE_Z + 0.36];
/** Outer radius of the clock's brass rim. */
export const HALL_CLOCK_R = 0.315;

/** Centre of the council half circle. */
export const HALL_CIRCLE: readonly [number, number] = [0, 0.6];

/** [x, z, yaw] of each chair: a half circle round the lectern, open in the middle, facing it. */
export const HALL_CHAIRS: readonly (readonly [number, number, number])[] = [18, 28, 38, 48]
  .flatMap((deg) => [deg, 180 - deg])
  .map((deg) => {
    const a = (deg * Math.PI) / 180;
    const x = HALL_CIRCLE[0] + 4.5 * Math.cos(a);
    const z = HALL_CIRCLE[1] + 4.5 * Math.sin(a);
    return [x, z, Math.atan2(HALL_CIRCLE[0] - x, HALL_CIRCLE[1] - z)] as const;
  });

/** [x, z, scale]. Trees round the square, out of the walking bounds. */
export const HALL_TREES: readonly (readonly [number, number, number])[] = [-5.7, 5.7].flatMap((x) =>
  [-3.4, -1.4, 0.6, 2.6, 4.6, 6.6].map((z, i) => [x, z, 1 + (i % 3) * 0.12] as const),
);

const at = (id: HallTarget, halfW: number, halfD: number): Aabb =>
  lotBox(HALL_TARGETS[id].at[0], HALL_TARGETS[id].at[2], halfW, halfD);

export const HALL_OBSTACLES: readonly Aabb[] = [
  { minX: -8, maxX: 8, minZ: -8, maxZ: HALL_BACK_Z }, // stairs and facade
  lotBox(0, -1.25, 2.1, 0.2), // proposal mural
  at('urn', 0.35, 0.25),
  at('mayor', 0.3, 0.22),
  lotBox(HALL_PULPIT_AT[0], HALL_PULPIT_AT[2], 0.25, 0.22),
  at('polite', 0.4, 0.2),
  at('blunt', 0.4, 0.2),
  at('sam', 0.3, 0.22),
  at('nina', 0.3, 0.22),
  at('omar', 0.3, 0.22),
  ...HALL_IDEA_SPOTS.map(([x, , z]) => lotBox(x, z, 0.55, 0.45)),
  // the two wings of chairs
  { minX: -4.7, maxX: -2.75, minZ: 1.65, maxZ: 4.3 },
  { minX: 2.75, maxX: 4.7, minZ: 1.65, maxZ: 4.3 },
];

export const hallBlocked = (x: number, z: number): boolean =>
  HALL_OBSTACLES.some((o) => x > o.minX && x < o.maxX && z > o.minZ && z < o.maxZ);

/** South-west corner, back to town. The spawn stays out of its reach. */
export const HALL_EXIT = {
  position: [-1.7, 0.08, 5.3] as [number, number, number],
  radius: 0.42,
  proximityRadius: 0.42,
};

/**
 * The small facade in town: in the north-east corner, east of the supermarket's line, so its roof
 * never hides the door. The way up is the strip at x 17 (0.75 m from the supermarket).
 */
export const HALL_TOWN_BUILDING: [number, number] = [16.6, -11.15];
export const HALL_TOWN_OBSTACLES: readonly Aabb[] = [lotBox(HALL_TOWN_BUILDING[0], HALL_TOWN_BUILDING[1], 1.2, 0.5)];

export const HALL_TOWN_DOOR = {
  position: [16.6, 0.04, -10.0] as [number, number, number],
  radius: 0.3,
  proximityRadius: 0.4,
};

/** East of the door, on the strip, out of its reach. */
export const HALL_TOWN_RETURN: AvatarPose = { x: 17.4, y: 0.06, z: -9.85, yaw: 0 };
