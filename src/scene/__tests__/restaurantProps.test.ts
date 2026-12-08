import { describe, expect, it } from 'vitest';
import { restaurantFacadeGeometry } from '../RestaurantFacade';
import { RESTAURANT_TARGETS, RESTAURANT_TOWN_BUILDING, RESTAURANT_TOWN_DOOR, RESTAURANT_TOWN_OBSTACLES } from '../restaurantLayout';
import {
  CANDLE_AT,
  CLOTH_Y,
  MENU_AT,
  NO_SIGN_AT,
  PLATE_AT,
  RESTAURANT_GEOMETRY,
  type RestaurantKind,
} from '../maps/restaurantProps';
import { merge, type Vec3 } from '../toyKit';

type Target = keyof typeof RESTAURANT_TARGETS;

/** The piece, placed like its mesh in the scene, stays within its target's box (supports may go below it). */
function expectInside(target: Target, kind: RestaurantKind, at: Vec3 = [0, 0, 0], scale = 1) {
  const geometry = merge(RESTAURANT_GEOMETRY[kind]());
  geometry.scale(scale, scale, scale);
  geometry.translate(...(at as [number, number, number]));
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox!;
  const [w, h, d] = RESTAURANT_TARGETS[target].hit;
  const what = `${kind} ${JSON.stringify(geometry.boundingBox)}`;
  expect(Math.max(-min.x, max.x), what).toBeLessThanOrEqual(w / 2);
  expect(Math.max(-min.z, max.z), what).toBeLessThanOrEqual(d / 2);
  expect(max.y, what).toBeLessThanOrEqual(h);
}

describe('restaurant props', () => {
  it('keeps every piece, the ones that appear later included, inside its own hit box', () => {
    for (const kind of ['table', 'cutlery'] as const) expectInside('table', kind);
    expectInside('table', 'soup', [PLATE_AT[0][0], CLOTH_Y + 0.012, PLATE_AT[0][2]]);
    expectInside('table', 'pasta', [PLATE_AT[1][0], CLOTH_Y + 0.012, PLATE_AT[1][2]]);
    expectInside('table', 'tart', [0, CLOTH_Y, 0.24]);
    expectInside('table', 'reserved', [0.42, CLOTH_Y, -0.2]);
    expect(CANDLE_AT[1]).toBe(CLOTH_Y);
    for (const kind of ['menuClosed', 'menuOpen'] as const) expectInside('menu', kind, MENU_AT);
    for (const kind of ['podium', 'booked'] as const) expectInside('book', kind);
    for (const target of ['starter', 'main', 'dessert'] as const) {
      for (const kind of ['pass', 'passPlate', 'ticket'] as const) expectInside(target, kind);
    }
    expectInside('starter', 'soup', [0, 0.014, 0], 1.9);
    expectInside('main', 'pasta', [0, 0.014, 0], 1.9);
    expectInside('dessert', 'tart', [0, 0.014, 0], 1.9);
    expectInside('nuts', 'nuts');
    expectInside('nuts', 'noSign', NO_SIGN_AT);
    for (const kind of ['tray', 'billClosed', 'billOpen'] as const) expectInside('bill', kind);
    for (const kind of ['tipJar', 'tipCoin'] as const) expectInside('tip', kind);
  });

  it('keeps the town facade on its footprint, with only the step in front, short of the door', () => {
    const { solid, glow, front } = restaurantFacadeGeometry();
    const [bx, bz] = RESTAURANT_TOWN_BUILDING;
    const [lot] = RESTAURANT_TOWN_OBSTACLES;
    for (const geometry of [solid, glow]) {
      geometry.computeBoundingBox();
      const { min, max } = geometry.boundingBox!;
      expect(bx + min.x).toBeGreaterThanOrEqual(lot.minX);
      expect(bx + max.x).toBeLessThanOrEqual(lot.maxX);
      expect(bz + min.z).toBeGreaterThanOrEqual(lot.minZ);
      expect(bz + max.z).toBeLessThanOrEqual(lot.maxZ);
    }
    front.computeBoundingBox();
    expect(bz + front.boundingBox!.max.z).toBeLessThan(RESTAURANT_TOWN_DOOR.position[2]);
  });
});
