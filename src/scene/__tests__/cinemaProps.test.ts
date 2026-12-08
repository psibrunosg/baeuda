import { describe, expect, it } from 'vitest';
import { cinemaFacadeGeometry } from '../CinemaFacade';
import { CINEMA_TARGETS, CINEMA_TOWN_BUILDING, CINEMA_TOWN_DOOR, CINEMA_TOWN_OBSTACLES } from '../cinemaLayout';
import { BUCKET_AT, CINEMA_GEOMETRY, SCREEN_FACE, SEAT_BUCKET_AT, type CinemaKind } from '../maps/cinemaProps';
import { merge, type Vec3 } from '../toyKit';

type Target = keyof typeof CINEMA_TARGETS;

/** The piece, placed like its mesh in the scene, stays within its target's box. */
function expectInside(target: Target, kind: CinemaKind, at: Vec3 = [0, 0, 0]) {
  const geometry = merge(CINEMA_GEOMETRY[kind]());
  geometry.translate(...(at as [number, number, number]));
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox!;
  const [w, h, d] = CINEMA_TARGETS[target].hit;
  const what = `${kind} ${JSON.stringify(geometry.boundingBox)}`;
  expect(Math.max(-min.x, max.x), what).toBeLessThanOrEqual(w / 2);
  expect(Math.max(-min.z, max.z), what).toBeLessThanOrEqual(d / 2);
  expect(min.y, what).toBeGreaterThanOrEqual(-0.001);
  expect(max.y, what).toBeLessThanOrEqual(h);
}

describe('cinema props', () => {
  it('keeps every piece, the ones that appear later included, inside its own hit box', () => {
    for (const kind of ['posterStand', 'chosen'] as const) expectInside('posters', kind);
    for (const kind of ['booth', 'boughtTicket'] as const) expectInside('ticket', kind);
    expectInside('popcorn', 'cart');
    for (const kind of ['bucket', 'bucketFull'] as const) {
      expectInside('popcorn', kind, BUCKET_AT);
      expectInside('seat', kind, SEAT_BUCKET_AT);
    }
    for (const kind of ['seat', 'seatPlate', 'seatGlow'] as const) expectInside('seat', kind);
    expectInside('screen', 'screen');
  });

  it('fits the picture inside the screen frame', () => {
    const [w, h] = CINEMA_TARGETS.screen.hit;
    expect(SCREEN_FACE.w).toBeLessThan(w);
    expect(SCREEN_FACE.y - SCREEN_FACE.h / 2).toBeGreaterThan(0);
    expect(SCREEN_FACE.y + SCREEN_FACE.h / 2).toBeLessThan(h);
  });

  it('keeps the town facade on its footprint, with only the carpet in front, short of the door', () => {
    const { solid, glow, bulbs, front } = cinemaFacadeGeometry();
    const [bx, bz] = CINEMA_TOWN_BUILDING;
    const [lot] = CINEMA_TOWN_OBSTACLES;
    for (const geometry of [solid, glow, bulbs]) {
      geometry.computeBoundingBox();
      const { min, max } = geometry.boundingBox!;
      expect(bx + min.x).toBeGreaterThanOrEqual(lot.minX);
      expect(bx + max.x).toBeLessThanOrEqual(lot.maxX);
      expect(bz + min.z).toBeGreaterThanOrEqual(lot.minZ);
      expect(bz + max.z).toBeLessThanOrEqual(lot.maxZ);
    }
    front.computeBoundingBox();
    expect(bz + front.boundingBox!.max.z).toBeLessThan(CINEMA_TOWN_DOOR.position[2]);
  });
});
