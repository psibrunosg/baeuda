import type { RainforestTarget } from '../domain/rainforestWalk';
import type { TapSpot } from './familyHomeLayout';
import { lotBox, WORLD_MAP_REGISTRY, type Aabb, type AvatarPose } from './worldNavigation';

export interface RainforestSpot extends TapSpot {
  /** Where a tap walks the avatar to, as [x, z]. */
  stand: [number, number];
}

/** A round wooden deck at canopy height (y 0); `trunk` is the radius of the tree it rings (0: on stilts). */
export interface Deck {
  x: number;
  z: number;
  r: number;
  trunk: number;
}

export const RAINFOREST_DECKS = {
  entry: { x: 0.4, z: 4.6, r: 1.7, trunk: 0 },
  ladder: { x: -1.4, z: 6.4, r: 0.7, trunk: 0 },
  west: { x: -2.8, z: 1.4, r: 1.6, trunk: 0.42 },
  giant: { x: 0.4, z: -1.3, r: 2.3, trunk: 0.75 },
  east: { x: 3.5, z: 2.1, r: 1.85, trunk: 0.4 },
} as const satisfies Record<string, Deck>;

/** The forest floor, far below the walkway. */
export const RAINFOREST_FLOOR_Y = -8;
/** The avatar keeps this far inside a deck's rim and this close to a bridge's middle line. */
export const DECK_EDGE = 0.25;
export const BRIDGE_WALK = 0.38;
export const BRIDGE_WIDTH = 1.0;

/**
 * Each target's stand is reached in a straight line from the one before (a tap walks straight),
 * so every bridge runs from one stand to the next, clear of the trunks.
 */
export const RAINFOREST_TARGETS: Record<RainforestTarget, RainforestSpot> = {
  guide: { at: [1.75, 0, 5.2], hit: [0.9, 1.6, 0.6], stand: [0.75, 5.1] },
  binoculars: { at: [0.6, 0, 2.95], hit: [0.8, 1.35, 0.6], stand: [0.4, 3.85] },
  toucan: { at: [-3.0, 0, 2.95], hit: [0.7, 1.4, 0.6], stand: [-2.2, 2.45] },
  tree: { at: [0.4, 0, -1.3], hit: [1.6, 2.4, 1.6], stand: [-0.6, 0.15] },
  climate: { at: [1.9, 0, -0.2], hit: [0.9, 1.5, 0.5], stand: [1.2, 0.55] },
  monkey: { at: [4.5, 0, 0.9], hit: [0.7, 1.2, 0.6], stand: [2.9, 0.8] },
  stump: { at: [3.2, 0, -0.6], hit: [0.9, 0.9, 0.9], stand: [3.15, 0.7] },
};

/** Start of the rope ladder down, back to town. The spawn stays out of its reach. */
export const RAINFOREST_EXIT = {
  position: [RAINFOREST_DECKS.ladder.x, 0.08, RAINFOREST_DECKS.ladder.z] as [number, number, number],
  radius: 0.42,
  proximityRadius: 0.42,
};

const RAINFOREST_SPAWN = WORLD_MAP_REGISTRY.rainforest_canopy.defaultSpawn;

const stand = (id: RainforestTarget) => RAINFOREST_TARGETS[id].stand;

/** [x0, z0, x1, z1] middle lines of the rope bridges. */
export const RAINFOREST_BRIDGES: readonly (readonly [number, number, number, number])[] = [
  [RAINFOREST_SPAWN.x, RAINFOREST_SPAWN.z, RAINFOREST_EXIT.position[0], RAINFOREST_EXIT.position[2]],
  [...stand('binoculars'), ...stand('toucan')],
  [...stand('toucan'), ...stand('tree')],
  [...stand('climate'), ...stand('monkey')],
  // the way home, from the cut tree back to the research deck
  [...stand('stump'), 1.2, 4.0],
];

/** The researcher's table, on the west side of the entry deck. */
export const RAINFOREST_TABLE_AT: [number, number, number] = [-0.75, 0, 4.75];

const at = (id: RainforestTarget, halfW: number, halfD: number): Aabb =>
  lotBox(RAINFOREST_TARGETS[id].at[0], RAINFOREST_TARGETS[id].at[2], halfW, halfD);

export const RAINFOREST_OBSTACLES: readonly Aabb[] = [
  ...Object.values(RAINFOREST_DECKS)
    .filter((d) => d.trunk > 0)
    .map((d) => lotBox(d.x, d.z, d.trunk, d.trunk)),
  at('guide', 0.35, 0.25),
  at('binoculars', 0.3, 0.25),
  at('climate', 0.35, 0.2),
  // the monkey's perch stands on the east deck
  at('monkey', 0.3, 0.3),
  lotBox(RAINFOREST_TABLE_AT[0], RAINFOREST_TABLE_AT[2], 0.5, 0.5),
];

/** Distance from (x, z) to the segment [x0, z0]-[x1, z1]. */
export function segmentDistance(x: number, z: number, [x0, z0, x1, z1]: readonly [number, number, number, number]): number {
  const dx = x1 - x0;
  const dz = z1 - z0;
  const t = Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - x0 - t * dx, z - z0 - t * dz);
}

/** On a deck or a bridge, `margin` metres further in. */
export function onWalkway(x: number, z: number, margin = 0): boolean {
  return (
    Object.values(RAINFOREST_DECKS).some((d) => Math.hypot(x - d.x, z - d.z) < d.r - DECK_EDGE - margin) ||
    RAINFOREST_BRIDGES.some((b) => segmentDistance(x, z, b) < BRIDGE_WALK - margin)
  );
}

/** Off the walkway is a long drop: the void blocks like a wall. */
export const rainforestBlocked = (x: number, z: number): boolean =>
  !onWalkway(x, z) || RAINFOREST_OBSTACLES.some((o) => x > o.minX && x < o.maxX && z > o.minZ && z < o.maxZ);

/** Where a bridge's planks run: between the rims of the decks its ends stand on. */
export function bridgeSpan(bridge: readonly [number, number, number, number]): [[number, number], [number, number]] {
  const [x0, z0, x1, z1] = bridge;
  const dx = x1 - x0;
  const dz = z1 - z0;
  const decks = Object.values(RAINFOREST_DECKS);
  const inside = (x: number, z: number) => decks.find((d) => Math.hypot(x - d.x, z - d.z) < d.r);
  // the roots of |p0 + t d - c| = r
  const roots = (d: Deck) => {
    const fx = x0 - d.x;
    const fz = z0 - d.z;
    const a = dx * dx + dz * dz;
    const b = 2 * (fx * dx + fz * dz);
    const c = fx * fx + fz * fz - d.r * d.r;
    const s = Math.sqrt(Math.max(0, b * b - 4 * a * c));
    return [(-b - s) / (2 * a), (-b + s) / (2 * a)] as const;
  };
  const from = inside(x0, z0);
  const to = inside(x1, z1);
  const t0 = from ? Math.max(0, roots(from)[1]) : 0;
  const t1 = to ? Math.min(1, roots(to)[0]) : 1;
  return [
    [x0 + dx * t0, z0 + dz * t0],
    [x0 + dx * t1, z0 + dz * t1],
  ];
}

/** [x, y, z, radius] of the leafy crowns over the walkway, so the tests can check none hides a target. */
export const RAINFOREST_CROWNS: readonly (readonly [number, number, number, number])[] = [
  [RAINFOREST_DECKS.west.x - 0.2, 2.9, RAINFOREST_DECKS.west.z - 0.5, 1.1],
  [RAINFOREST_DECKS.east.x, 4.4, RAINFOREST_DECKS.east.z - 1.2, 1.15],
  [RAINFOREST_DECKS.giant.x, 3.6, RAINFOREST_DECKS.giant.z - 0.9, 1.6],
];

/** Back of the scene, below the walkway: the waterfall pours from y 2.6 into the mist. */
export const RAINFOREST_WATERFALL_AT: [number, number, number] = [-2.6, 0, -6.2];

/** Deterministic spread in [-1, 1). */
const spread = (i: number, k: number) => (((i * k) % 1) * 2 - 1);

/** [x, z, scale]. Tall trees rising from the floor around the walkway. */
export const RAINFOREST_FAR_TREES: readonly (readonly [number, number, number])[] = Array.from({ length: 40 }, (_, i) => {
  const x = spread(i, 0.6180339) * 13;
  const z = spread(i, 0.4142135) * 11 - 2;
  return [x, z, 0.8 + (i % 5) * 0.12] as const;
}).filter(
  ([x, z]) =>
    (Math.abs(x) > 5.6 || z < -4.6) &&
    !(z > 6.5 && Math.abs(x) < 6) &&
    Math.hypot(x - RAINFOREST_WATERFALL_AT[0], z - RAINFOREST_WATERFALL_AT[2]) > 3.2,
);

/** [x, z, scale]. Ferns on the forest floor. */
export const RAINFOREST_FERNS: readonly (readonly [number, number, number])[] = Array.from(
  { length: 120 },
  (_, i) => [spread(i, 0.7548776) * 14, spread(i, 0.5698403) * 12 - 1, 0.8 + (i % 4) * 0.25] as const,
);

/** [x, z, scale]. Leafy clusters at canopy height, in the gaps between decks and bridges. */
export const RAINFOREST_CANOPY: readonly (readonly [number, number, number])[] = Array.from({ length: 160 }, (_, i) => {
  const x = spread(i, 0.3819660) * 7;
  const z = spread(i, 0.2360679) * 6 + 1.5;
  return [x, z, 0.7 + (i % 3) * 0.2] as const;
}).filter(([x, z]) => !onWalkway(x, z, -0.9 - DECK_EDGE));

/** On the sand of the south promenade, west of the pier, below the gap beside the post office, short of the sea (z 12.2). */
export const RAINFOREST_TOWN_DOOR = {
  position: [-2.2, 0.04, 11.2] as [number, number, number],
  radius: 0.5,
  proximityRadius: 0.7,
};

/** North of the door, out of its reach, in the gap beside the post office: facing back into town. */
export const RAINFOREST_TOWN_RETURN: AvatarPose = { x: -2.2, y: 0.06, z: 10.1, yaw: Math.PI };
