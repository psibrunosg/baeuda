import type { NightMarketTarget } from '../domain/nightMarketVisit';
import type { TapSpot } from './familyHomeLayout';
import { lotBox, type Aabb, type AvatarPose } from './worldNavigation';

// The map config lives only in WORLD_MAP_REGISTRY.night_market (worldNavigation.ts imports no layout, to avoid a cycle).

export interface NightSpot extends TapSpot {
  /** Where a tap walks the avatar to, as [x, z]. */
  stand: [number, number];
}

/** Every stand sits on one east-west walk in front of the cards, so no walk between two of them is blocked. */
export const NIGHT_WALK_Z = 1.5;
const stand = (x: number): [number, number] => [x, NIGHT_WALK_Z];

/**
 * Back row: the three food trucks (tacos, noodles, waffles). Middle row: Mia, the two sauce cards, the bag, Sam's
 * question and the strawberry waffle. The communal tables are in the south-west corner.
 */
export const NIGHT_TARGETS: Record<NightMarketTarget, NightSpot> = {
  taco: { at: [-3.0, 0, -1.9], hit: [2.4, 2.4, 1.7], stand: stand(-3.0) },
  noodles: { at: [0, 0, -1.9], hit: [2.4, 2.4, 1.7], stand: stand(0) },
  waffle: { at: [3.0, 0, -1.9], hit: [2.4, 2.4, 1.7], stand: stand(3.0) },
  mild: { at: [-3.6, 0, 0.4], hit: [1.05, 1.3, 0.35], stand: stand(-3.6) },
  spicy: { at: [-2.5, 0, 0.4], hit: [1.05, 1.3, 0.35], stand: stand(-2.5) },
  mia: { at: [-0.4, 0, 0.4], hit: [0.8, 1.25, 0.45], stand: stand(-0.4) },
  bag: { at: [0.7, 0, 0.4], hit: [0.9, 1.3, 0.5], stand: stand(0.7) },
  ask: { at: [1.9, 0, 0.4], hit: [1.05, 1.3, 0.35], stand: stand(1.9) },
  berry: { at: [3.0, 0, 0.4], hit: [0.9, 1.3, 0.5], stand: stand(3.0) },
};

/** The ground, as the plaza under the lanterns: [x, z] centre and size. Larger than the walkable bounds. */
export const NIGHT_DECK = { at: [0, 1.2] as [number, number], size: [11.2, 10.4] as [number, number] };
/** Paver size. */
export const NIGHT_PAVER = 0.8;
/** Lamp posts along both sides, as [x, z]. Strings of lanterns hang along the sides and across between them. */
export const NIGHT_POSTS: readonly (readonly [number, number])[] = [-3.6, -0.6, 2.4, 5.4].flatMap((z) => [[-5.2, z], [5.2, z]] as const);
/** The communal tables, as [x, z] centre of each; benches stand either side of them. */
export const NIGHT_TABLES: readonly (readonly [number, number])[] = [[-3.85, 3.5], [-2.35, 3.5]];

const at = (id: NightMarketTarget, halfW: number, halfD: number): Aabb => lotBox(NIGHT_TARGETS[id].at[0], NIGHT_TARGETS[id].at[2], halfW, halfD);

export const NIGHT_OBSTACLES: readonly Aabb[] = [
  at('taco', 1.2, 0.85),
  at('noodles', 1.2, 0.85),
  at('waffle', 1.2, 0.85),
  at('mia', 0.3, 0.22),
  at('mild', 0.4, 0.2),
  at('spicy', 0.4, 0.2),
  at('bag', 0.35, 0.22),
  at('ask', 0.4, 0.2),
  at('berry', 0.4, 0.25),
  // both tables and their benches in one box
  lotBox(-3.1, 3.5, 1.5, 0.95),
];

/** Beside the spawn, east of it, back to town. No walk of the evening comes near. */
export const NIGHT_EXIT = {
  position: [3.0, 0.08, 4.8] as [number, number, number],
  radius: 0.42,
  proximityRadius: 0.42,
};

/**
 * In town: on the lawn just east of the river, between the main avenue (to z 0.7) and the barber, tech and tyre
 * shops (from z 2.35), reached over the first bridge. An arch of lanterns south of the door is only decoration.
 */
export const NIGHT_TOWN_DOOR = {
  position: [12.5, 0.04, 1.55] as [number, number, number],
  radius: 0.45,
  proximityRadius: 0.5,
};

/** East of the door, out of its reach. */
export const NIGHT_TOWN_RETURN: AvatarPose = { x: 13.7, y: 0.06, z: 1.55, yaw: 0 };
