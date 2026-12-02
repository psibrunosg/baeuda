import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { SupermarketItem } from '../../domain/supermarketVisit';
import {
  AISLE_STOCK,
  AISLE_Z,
  AISLES,
  APPLE_CRATE,
  BAG_AT,
  BOARDS,
  BREAD_BASKET_AT,
  CART_BASKET,
  CART_ITEM_SCALE,
  CART_ITEMS,
  CASHIER_AT,
  FRIDGE,
  FRIDGE_STOCK,
  ITEM_AT,
  SUPERMARKET_GEOMETRY,
  type StockItem,
} from '../maps/supermarketProps';
import { supermarketFacadeGeometry } from '../SupermarketFacade';
import { SUPERMARKET_TARGETS, SUPERMARKET_TOWN_OBSTACLES, SUPERMARKET_TOWN_BUILDING, SUPERMARKET_TOWN_DOOR } from '../supermarketLayout';
import { merge } from '../toyKit';

type Spot = (typeof SUPERMARKET_TARGETS)[SupermarketItem];
const items = ['apple', 'bread', 'milk', 'water', 'cereal', 'rice'] as const;

const hitBox = ({ at, hit }: Spot) =>
  new THREE.Box3(
    new THREE.Vector3(at[0] - hit[0] / 2, at[1], at[2] - hit[2] / 2),
    new THREE.Vector3(at[0] + hit[0] / 2, at[1] + hit[1], at[2] + hit[2] / 2),
  );
const bounds = (kind: keyof typeof SUPERMARKET_GEOMETRY) => {
  const geometry = merge(SUPERMARKET_GEOMETRY[kind]());
  geometry.computeBoundingBox();
  return geometry.boundingBox!.clone();
};
const at = (box: THREE.Box3, [x, y, z]: readonly number[], scale = 1) =>
  box.clone().applyMatrix4(new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeScale(scale, scale, scale)));
const stockBox = ({ at: [x, y, z], size: [w, h, d] }: StockItem, [ox, oy, oz] = [0, 0, 0]) =>
  new THREE.Box3(new THREE.Vector3(ox + x - w / 2, oy + y, oz + z - d / 2), new THREE.Vector3(ox + x + w / 2, oy + y + h, oz + z + d / 2));
const world = (box: THREE.Box3, [x, y, z]: readonly number[]) => box.clone().translate(new THREE.Vector3(x, y, z));
const tolerant = (box: THREE.Box3) => box.clone().expandByScalar(1e-6);

describe('supermarket props', () => {
  it('keeps each big item, its pedestal and the crate or basket beside it inside its own hit box', () => {
    for (const item of items) {
      const spot = SUPERMARKET_TARGETS[item];
      const hit = tolerant(hitBox(spot));
      for (const kind of [item, 'pedestal'] as const) {
        const placed = world(at(bounds(kind), ITEM_AT[item]), spot.at);
        expect(hit.containsBox(placed), `${kind} of ${item} ${JSON.stringify(placed)}`).toBe(true);
      }
    }
    const basketBox = world(at(bounds('breadBasket'), BREAD_BASKET_AT), SUPERMARKET_TARGETS.bread.at);
    expect(tolerant(hitBox(SUPERMARKET_TARGETS.bread)).containsBox(basketBox)).toBe(true);
  });

  it('keeps the apple crate inside the apple hit box and clear of the big apple', async () => {
    const { fruitCrateGeometry } = await import('../toyProps');
    const geometry = fruitCrateGeometry('apple', '#dc2626');
    geometry.computeBoundingBox();
    const crate = world(at(geometry.boundingBox!, APPLE_CRATE.at, APPLE_CRATE.scale), SUPERMARKET_TARGETS.apple.at);
    expect(tolerant(hitBox(SUPERMARKET_TARGETS.apple)).containsBox(crate), JSON.stringify([crate, hitBox(SUPERMARKET_TARGETS.apple)])).toBe(true);
    const apple = world(at(bounds('apple'), ITEM_AT.apple), SUPERMARKET_TARGETS.apple.at);
    expect(crate.intersectsBox(apple)).toBe(false);
    // and under the first board of the gondola
    expect(crate.max.y).toBeLessThan(BOARDS[0]);
  });

  it('fits the checkout counter and the operator in the cashier hit box, bag included', () => {
    const spot = SUPERMARKET_TARGETS.cashier;
    const hit = tolerant(hitBox(spot));
    for (const kind of ['checkout', 'checkoutGlow'] as const) {
      expect(hit.containsBox(world(bounds(kind), spot.at)), kind).toBe(true);
    }
    expect(hit.containsBox(world(at(bounds('bag'), BAG_AT), spot.at)), 'bag').toBe(true);
    // the humanoid is about 0.4 wide and 0.85 tall, scaled 1.5, turned to face west: 0.25 deep
    const operator = new THREE.Box3(
      new THREE.Vector3(CASHIER_AT[0] - 0.25, 0, -0.3),
      new THREE.Vector3(CASHIER_AT[0] + 0.25, 1.5 * 0.95, 0.3),
    );
    expect(hit.containsBox(world(operator, spot.at)), 'operator').toBe(true);
  });

  it('keeps all loose stock above every target prop, so no target is hidden behind it', () => {
    const topOfTargets = Math.max(...items.filter((i) => i !== 'water' && i !== 'rice').map((i) => world(at(bounds(i), ITEM_AT[i]), SUPERMARKET_TARGETS[i].at).max.y));
    expect(topOfTargets).toBeLessThan(BOARDS[0]);
    // water and rice stand on the wall units, behind the stock of the gondola
    for (const i of ['water', 'rice'] as const) expect(SUPERMARKET_TARGETS[i].at[1]).toBeGreaterThan(BOARDS[0]);
    for (const aisle of AISLES) {
      for (const stock of AISLE_STOCK[aisle.id]) {
        expect(stock.at[1], `${aisle.id} ${JSON.stringify(stock.at)}`).toBeGreaterThanOrEqual(BOARDS[0]);
        const placed = stockBox(stock, [aisle.x, 0, AISLE_Z]);
        // on the board: inside the gondola (1.7 wide, 0.34 deep boards at z -0.32..0.02 of its centre)
        expect(placed.min.x).toBeGreaterThanOrEqual(aisle.x - 0.85);
        expect(placed.max.x).toBeLessThanOrEqual(aisle.x + 0.85);
        expect(placed.min.z).toBeGreaterThanOrEqual(AISLE_Z - 0.33);
        expect(placed.max.z).toBeLessThanOrEqual(AISLE_Z + 0.03);
      }
    }
  });

  it('puts the aisles where the obstacles and targets are, west to east', () => {
    expect(AISLES.map((a) => a.x)).toEqual([-3.6, -1.2, 1.2, 3.6]);
    for (const item of items) {
      const x = SUPERMARKET_TARGETS[item].at[0];
      expect(AISLES.some((a) => Math.abs(x - a.x) < 0.85), item).toBe(true);
      // milk and cereal stand on the gondola; water and rice on the wall units behind it
      const onWall = item === 'water' || item === 'rice';
      expect(SUPERMARKET_TARGETS[item].at[2]).toBeCloseTo(onWall ? -2.84 : AISLE_Z);
      expect(SUPERMARKET_TARGETS[item].at[1]).toBeGreaterThan(onWall ? BOARDS[0] : 0);
    }
  });

  it('keeps the dairy fridge behind its gondola and its stock on its shelves', () => {
    // the gondola ends at z -2.15 (centre -1.8, depth 0.7); the fridge sits against the back wall (z -3.3)
    const frontZ = -2.95 + FRIDGE.depth / 2;
    expect(frontZ).toBeLessThan(AISLE_Z - 0.35);
    expect(-2.95 - FRIDGE.depth / 2).toBeGreaterThanOrEqual(-3.3);
    for (const stock of FRIDGE_STOCK) {
      const b = stockBox(stock);
      expect(b.min.x).toBeGreaterThan(-FRIDGE.width / 2);
      expect(b.max.x).toBeLessThan(FRIDGE.width / 2);
      expect(b.max.z).toBeLessThan(FRIDGE.depth / 2);
      expect(FRIDGE.shelves).toContain(stock.at[1]);
      expect(b.max.y).toBeLessThan(FRIDGE.height);
    }
  });

  it('keeps every collected item inside the cart basket, clear of the others', () => {
    const boxes = items.map((i) => at(bounds(i), CART_ITEMS[i], CART_ITEM_SCALE));
    for (const [i, b] of boxes.entries()) {
      expect(b.min.x, items[i]).toBeGreaterThanOrEqual(-CART_BASKET.x);
      expect(b.max.x, items[i]).toBeLessThanOrEqual(CART_BASKET.x);
      expect(b.min.z, items[i]).toBeGreaterThanOrEqual(-CART_BASKET.z);
      expect(b.max.z, items[i]).toBeLessThanOrEqual(CART_BASKET.z);
      expect(b.min.y, items[i]).toBeGreaterThanOrEqual(CART_BASKET.floor);
      expect(b.max.y, items[i]).toBeLessThanOrEqual(CART_BASKET.top + 0.2);
      for (const [j, other] of boxes.entries()) if (j > i) expect(b.intersectsBox(other), `${items[i]}/${items[j]}`).toBe(false);
    }
  });
});

describe('supermarket facade', () => {
  const { solid, glow, front } = supermarketFacadeGeometry();
  const [shop] = SUPERMARKET_TOWN_OBSTACLES;
  const [bx, bz] = SUPERMARKET_TOWN_BUILDING;
  const bounds2 = (g: THREE.BufferGeometry) => (g.computeBoundingBox(), g.boundingBox!);

  it('stays inside the half-boxes of its obstacle', () => {
    for (const g of [solid, glow]) {
      const b = bounds2(g);
      expect(bx + b.min.x).toBeGreaterThanOrEqual(shop.minX - 1e-6);
      expect(bx + b.max.x).toBeLessThanOrEqual(shop.maxX + 1e-6);
      expect(bz + b.min.z).toBeGreaterThanOrEqual(shop.minZ - 1e-6);
      expect(bz + b.max.z).toBeLessThanOrEqual(shop.maxZ + 1e-6);
    }
  });

  it('keeps the cart, baskets and mat clear of the door ring and the lane in front of it', () => {
    const b = bounds2(front);
    const door = SUPERMARKET_TOWN_DOOR;
    // the lane runs along the door's z (the way from the west); leave 0.4 m to it
    expect(bz + b.max.z).toBeLessThan(door.position[2] - 0.4);
    // and stay inside the building's width
    expect(bx + b.max.x).toBeLessThanOrEqual(shop.maxX);
    expect(bx + b.min.x).toBeGreaterThanOrEqual(shop.minX);
  });
});
