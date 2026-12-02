import { useLayoutEffect, useMemo, useRef, type MutableRefObject, type ReactNode } from 'react';
import { type ThreeElements } from '@react-three/fiber';
import * as THREE from 'three';
import type { basket, SupermarketItem } from '../../domain/supermarketVisit';
import { createWaterBottleGeometry } from '../cafeGeometries';
import { useMapFrame } from '../mapVisibility';
import { StylizedHumanoid } from '../StylizedCharacters';
import { ball, box, cyl, merge, once, paint, rbox, tile, toyMaterial, tone, type Vec3 } from '../toyKit';
import { fruitCrateGeometry } from '../toyProps';
import { Sign, signTexture, write } from './stationSigns';

const noRaycast = () => null;
const HALF = Math.PI / 2;
const WHITE = '#f8fafc';
const SILVER = '#cbd5e1';
const STEEL = '#94a3b8';
const INK = '#1f2937';
const RED = '#dc2626';
const GREEN = '#16a34a';
const BLUE = '#2563eb';

export type AisleId = 'produce' | 'bakery' | 'dairy' | 'grocery';
export const AISLES: readonly { id: AisleId; x: number; label: string; color: string; icon: SupermarketItem }[] = [
  { id: 'produce', x: -3.6, label: 'Fruit', color: GREEN, icon: 'apple' },
  { id: 'bakery', x: -1.2, label: 'Bread', color: '#d97706', icon: 'bread' },
  { id: 'dairy', x: 1.2, label: 'Dairy', color: BLUE, icon: 'milk' },
  { id: 'grocery', x: 3.6, label: 'Grocery', color: RED, icon: 'rice' },
];
/** The gondolas stand in a row at this z (the targets share it). */
export const AISLE_Z = -1.8;
/** Upper boards of a gondola, in world y: all the loose stock lives on them, above every target item. */
export const BOARDS = [1.0, 1.28];

// ------------------------------------------------------------------ target items (local coordinates of their target)

/** Where the big item and its pedestal stand in the target's coordinates. */
export const ITEM_AT: Record<SupermarketItem, Vec3> = {
  apple: [0.42, 0.03, 0.12],
  bread: [0.38, 0.03, 0.12],
  milk: [0, 0.03, 0.12],
  water: [0, 0.03, 0],
  cereal: [0, 0.03, 0.12],
  rice: [0, 0.03, 0],
};
export const APPLE_CRATE = { at: [-0.3, 0.17, 0.08] as Vec3, scale: 1.5 };
export const BREAD_BASKET_AT: Vec3 = [-0.32, 0, 0.05];

/** The big, readable product of each aisle, standing on y = 0, front towards +z. */
const ITEM_PARTS: Record<SupermarketItem, () => THREE.BufferGeometry[]> = {
  apple: () => [
    paint(ball(0.17, 16, 12), RED, { scale: [1, 0.95, 1], at: [0, 0.17, 0], shade: 0.3 }),
    paint(box(0.022, 0.07, 0.022), '#5b3a1e', { rot: [0, 0, 0.2], at: [0, 0.35, 0] }),
    paint(ball(0.05, 8, 6), '#4ade80', { scale: [1.5, 0.25, 0.7], rot: [0, 0, 0.35], at: [0.06, 0.37, 0], shade: 0 }),
  ],
  bread: () => [
    paint(ball(0.17, 16, 10), '#c98a45', { scale: [1.5, 0.75, 0.9], at: [0, 0.13, 0], shade: 0.3 }),
    ...[-0.11, 0, 0.11].map((x) => paint(box(0.035, 0.012, 0.16), '#f0c27f', { rot: [0, 0.5, 0], at: [x, 0.232, 0], shade: 0 })),
  ],
  milk: () => [
    paint(box(0.17, 0.34, 0.17), WHITE, { at: [0, 0.17, 0] }),
    paint(box(0.176, 0.11, 0.176), BLUE, { at: [0, 0.15, 0], shade: 0.1 }),
    paint(new THREE.ConeGeometry(0.12, 0.1, 4).rotateY(Math.PI / 4), WHITE, { at: [0, 0.39, 0], shade: 0.1 }),
    paint(ball(0.04, 8, 6), '#bfdbfe', { scale: [1, 1.3, 0.2], at: [0, 0.18, 0.09], shade: 0 }),
  ],
  water: () => [
    paint(createWaterBottleGeometry(), '#bfe6ff', { scale: [1.6, 1.6, 1.6], shade: 0.1 }),
    paint(cyl(0.136, 0.136, 0.13, 20), BLUE, { at: [0, 0.2, 0], shade: 0.1 }),
    paint(cyl(0.05, 0.05, 0.04, 12), BLUE, { at: [0, 0.495, 0] }),
  ],
  cereal: () => [
    paint(box(0.26, 0.38, 0.09), '#facc15', { at: [0, 0.19, 0] }),
    paint(box(0.262, 0.07, 0.092), RED, { at: [0, 0.34, 0], shade: 0 }),
    paint(cyl(0.075, 0.075, 0.01, 20), '#fb923c', { rot: [HALF, 0, 0], at: [0, 0.19, 0.047], shade: 0 }),
    paint(cyl(0.04, 0.04, 0.012, 16), WHITE, { rot: [HALF, 0, 0], at: [0, 0.19, 0.049], shade: 0 }),
  ],
  rice: () => [
    paint(rbox(0.3, 0.44, 0.13, 0.05, 2), '#f8f1dc', { at: [0, 0.22, 0], shade: 0.2 }),
    paint(box(0.304, 0.09, 0.134), RED, { at: [0, 0.38, 0], shade: 0.1 }),
    paint(ball(0.07, 10, 8), '#d4a017', { scale: [1, 1.3, 0.15], at: [0, 0.2, 0.064], shade: 0 }),
  ],
};

const breadBasketParts = () => [
  paint(rbox(0.66, 0.18, 0.4, 0.04, 2), '#b8803f', { at: [0, 0.09, 0] }),
  paint(box(0.68, 0.025, 0.42), '#8a5a2b', { at: [0, 0.19, 0], shade: 0 }),
  ...[-0.12, 0, 0.12].map((z, i) => paint(cyl(0.045, 0.045, 0.6, 10), i % 2 ? '#e0a45a' : '#d99a52', { rot: [0, i * 0.12 - 0.12, HALF], at: [0, 0.22, z] })),
];

// ------------------------------------------------------------------ shelves, loose stock

type StockKind = 'ball' | 'box' | 'can';
export interface StockItem {
  kind: StockKind;
  /** Centre of the base, in the coordinates of the furniture that holds it. */
  at: Vec3;
  size: Vec3;
  color: string;
}

/** `n` items spread along x on one shelf. */
function row(kind: StockKind, n: number, [x0, x1]: [number, number], y: number, z: number, size: Vec3, colors: string[]): StockItem[] {
  return Array.from({ length: n }, (_, i) => ({
    kind,
    at: [x0 + ((x1 - x0) * i) / (n - 1), y, z] as Vec3,
    size,
    color: colors[i % colors.length],
  }));
}
const SPAN: [number, number] = [-0.7, 0.7];
const BOARD_Z = -0.15;

/** Stock of each gondola, in the gondola's coordinates (x 0 = its centre, y = world). */
export const AISLE_STOCK: Record<AisleId, StockItem[]> = {
  produce: [
    ...row('ball', 8, SPAN, BOARDS[0] + 0.015, BOARD_Z, [0.2, 0.2, 0.2], ['#f97316', '#fb923c', '#84cc16']),
    ...row('ball', 7, SPAN, BOARDS[1] + 0.015, BOARD_Z, [0.17, 0.17, 0.17], ['#ef4444', '#dc2626', '#facc15', '#65a30d']),
  ],
  bakery: [
    ...row('ball', 5, [-0.6, 0.6], BOARDS[0] + 0.015, BOARD_Z, [0.3, 0.16, 0.18], ['#c98a45', '#b9773a', '#d99a52']),
    ...row('box', 4, [-0.55, 0.55], BOARDS[1] + 0.015, BOARD_Z, [0.2, 0.1, 0.2], ['#f9a8d4', '#fef3c7', '#a7f3d0', '#fef3c7']),
  ],
  dairy: [
    ...row('box', 8, SPAN, BOARDS[0] + 0.015, BOARD_Z, [0.1, 0.2, 0.1], [WHITE, '#bfdbfe', '#fbcfe8', WHITE]),
    ...row('can', 8, SPAN, BOARDS[1] + 0.015, BOARD_Z, [0.07, 0.2, 0.07], ['#e0f2fe', '#7dd3fc', '#e0f2fe', '#fde68a']),
  ],
  grocery: [
    ...row('can', 9, SPAN, BOARDS[0] + 0.015, BOARD_Z, [0.09, 0.12, 0.09], ['#ef4444', '#f59e0b', '#22c55e', '#e5e7eb']),
    ...row('box', 6, [-0.6, 0.6], BOARDS[1] + 0.015, BOARD_Z, [0.13, 0.2, 0.07], ['#facc15', '#fb923c', '#fde68a', '#f8f1dc']),
  ],
};

const UNIT: Record<StockKind, () => THREE.BufferGeometry> = {
  ball: () => ball(0.5, 10, 8),
  box: () => box(1, 1, 1),
  can: () => cyl(0.5, 0.5, 1, 10),
};
const KINDS: StockKind[] = ['ball', 'box', 'can'];

function StockMesh({ kind, items }: { kind: StockKind; items: readonly StockItem[] }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const m = new THREE.Matrix4();
    const color = new THREE.Color();
    items.forEach((it, i) => {
      m.compose(new THREE.Vector3(it.at[0], it.at[1] + it.size[1] / 2, it.at[2]), new THREE.Quaternion(), new THREE.Vector3(...it.size));
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, color.set(it.color));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [items]);
  const geometry = once(`supermarket:unit:${kind}`, () => paint(UNIT[kind](), '#ffffff'));
  // the base geometry sits at the origin: culling by it would drop shelves far from it
  return <instancedMesh ref={ref} args={[geometry, toyMaterial(), items.length]} castShadow receiveShadow frustumCulled={false} raycast={noRaycast} />;
}

/** Loose goods repeated on shelves: one InstancedMesh per shape. */
export function Stock({ items, position }: { items: readonly StockItem[]; position?: Vec3 }) {
  return (
    <group position={position as [number, number, number] | undefined}>
      {KINDS.map((kind) => {
        const list = items.filter((i) => i.kind === kind);
        return list.length ? <StockMesh key={kind} kind={kind} items={list} /> : null;
      })}
    </group>
  );
}

/** Low gondola: plinth with a front deck at y 0.4, two upper boards, pegboard back, end caps. */
const gondolaParts = (accent: string) => [
  paint(box(1.7, 0.37, 0.7), '#e5e7eb', { at: [0, 0.185, 0], shade: 0.25 }),
  paint(box(1.72, 0.03, 0.72), '#f1f5f9', { at: [0, 0.385, 0], shade: 0 }),
  paint(box(1.7, 0.08, 0.02), accent, { at: [0, 0.07, 0.355], shade: 0 }),
  paint(box(1.7, 1.15, 0.05), tone(accent, 0.72), { at: [0, 0.975, -0.325] }),
  ...[-0.875, 0.875].map((x) => paint(box(0.05, 0.9, 0.7), accent, { at: [x, 0.85, 0] })),
  ...BOARDS.flatMap((y) => [
    paint(box(1.7, 0.03, 0.34), '#d1d5db', { at: [0, y, -0.15] }),
    paint(box(1.7, 0.02, 0.02), accent, { at: [0, y - 0.005, 0.03], shade: 0 }),
  ]),
];

/** Fridge: shell, shelves, door frame and handles, up to y 1.83. Origin on the floor, front on +z, 1.6 x 0.6. */
export const FRIDGE = { width: 1.6, depth: 0.6, height: 1.75, shelves: [0.3, 0.72, 1.14] };
const fridgeParts = () => [
  paint(box(1.5, 1.55, 0.04), '#e5e7eb', { at: [0, 0.975, -0.28] }),
  ...[-0.775, 0.775].map((x) => paint(box(0.05, FRIDGE.height, FRIDGE.depth), '#e5e7eb', { at: [x, FRIDGE.height / 2, 0] })),
  paint(box(1.6, 0.2, FRIDGE.depth), '#475569', { at: [0, 0.1, 0] }),
  paint(box(1.6, 0.1, FRIDGE.depth), '#e5e7eb', { at: [0, FRIDGE.height + 0.05, 0] }),
  paint(box(1.64, 0.2, 0.64), BLUE, { at: [0, FRIDGE.height + 0.2, 0] }),
  ...FRIDGE.shelves.map((y) => paint(box(1.5, 0.02, 0.5), STEEL, { at: [0, y - 0.01, 0.02], shade: 0.1 })),
  // door frame
  ...[-0.76, 0, 0.76].map((x) => paint(box(0.04, 1.55, 0.04), WHITE, { at: [x, 0.975, 0.3] })),
  ...[0.2, 1.75].map((y) => paint(box(1.6, 0.05, 0.04), WHITE, { at: [0, y, 0.3] })),
  ...[-0.08, 0.08].map((x) => paint(cyl(0.015, 0.015, 0.5, 8), STEEL, { at: [x, 0.98, 0.35], shade: 0 })),
];
const fridgeGlowParts = () => [
  paint(box(1.46, 1.5, 0.01), '#e6f6ff', { at: [0, 0.975, -0.255], shade: 0 }),
  paint(box(1.46, 0.03, 0.05), '#ffffff', { at: [0, 1.72, 0.22], shade: 0 }),
];
/** Dairy shelves, in the fridge's coordinates. The top shelf keeps its middle free for the water bottle. */
export const FRIDGE_STOCK: StockItem[] = [
  ...row('box', 7, [-0.62, 0.62], FRIDGE.shelves[0], -0.12, [0.1, 0.2, 0.1], [WHITE, '#bfdbfe', '#fbcfe8']),
  ...row('can', 7, [-0.62, 0.62], FRIDGE.shelves[1], -0.12, [0.07, 0.22, 0.07], ['#e0f2fe', '#7dd3fc', '#fde68a']),
  ...row('box', 2, [-0.6, -0.4], FRIDGE.shelves[2], -0.12, [0.14, 0.12, 0.14], ['#fef3c7', '#fbcfe8']),
  ...row('box', 2, [0.4, 0.6], FRIDGE.shelves[2], -0.12, [0.14, 0.12, 0.14], ['#a7f3d0', '#fef3c7']),
];

/** Grocery rack against the back wall, same footprint and shelves as the fridge; the rice sits on the top one. */
const rackParts = () => [
  paint(box(1.5, 1.55, 0.04), '#d6c3a0', { at: [0, 0.975, -0.28] }),
  ...[-0.775, 0.775].map((x) => paint(box(0.05, FRIDGE.height, FRIDGE.depth), '#a16207', { at: [x, FRIDGE.height / 2, 0] })),
  paint(box(1.6, 0.2, FRIDGE.depth), '#78350f', { at: [0, 0.1, 0] }),
  paint(box(1.64, 0.2, 0.64), RED, { at: [0, FRIDGE.height + 0.1, 0] }),
  ...FRIDGE.shelves.map((y) => paint(box(1.5, 0.02, 0.5), '#b45309', { at: [0, y - 0.01, 0.02], shade: 0.1 })),
];
/** Grocery stock on the two lower shelves and beside the rice, in the rack's coordinates. */
export const RACK_STOCK: StockItem[] = [
  ...row('can', 7, [-0.62, 0.62], FRIDGE.shelves[0], -0.12, [0.09, 0.14, 0.09], ['#ef4444', '#f59e0b', '#22c55e', '#e5e7eb']),
  ...row('box', 6, [-0.55, 0.55], FRIDGE.shelves[1], -0.12, [0.13, 0.2, 0.07], ['#facc15', '#fb923c', '#fde68a', '#f8f1dc']),
  ...row('can', 2, [-0.6, -0.4], FRIDGE.shelves[2], -0.12, [0.09, 0.12, 0.09], ['#ef4444', '#22c55e']),
  ...row('can', 2, [0.4, 0.6], FRIDGE.shelves[2], -0.12, [0.09, 0.12, 0.09], ['#f59e0b', '#e5e7eb']),
];

// ------------------------------------------------------------------ checkout (local coordinates of the cashier target)

/** Local to the cashier target: the counter fills its west part, the operator stands behind it. */
export const COUNTER_TOP = 0.6;
export const SCANNER_AT: Vec3 = [-0.08, COUNTER_TOP + 0.05, 0.3];
export const CASHIER_AT: Vec3 = [0.33, 0, 0];
export const BAG_AT: Vec3 = [-0.4, COUNTER_TOP, 0.55];

const checkoutParts = () => [
  paint(box(0.7, COUNTER_TOP - 0.02, 1.7), '#e5e7eb', { at: [-0.25, (COUNTER_TOP - 0.02) / 2, 0], shade: 0.25 }),
  paint(box(0.01, 0.34, 1.5), GREEN, { at: [-0.595, 0.3, 0], shade: 0 }),
  paint(box(0.72, 0.04, 1.72), '#f8fafc', { at: [-0.24, COUNTER_TOP - 0.02, 0], shade: 0.1 }),
  // belt with side rails, end rollers and a divider
  paint(box(0.34, 0.03, 1.1), INK, { at: [-0.4, COUNTER_TOP + 0.015, -0.28], shade: 0 }),
  ...[-0.4 - 0.18, -0.4 + 0.18].map((x) => paint(box(0.025, 0.05, 1.1), SILVER, { at: [x, COUNTER_TOP + 0.025, -0.28] })),
  ...[-0.83, 0.27].map((z) => paint(cyl(0.02, 0.02, 0.34, 10), STEEL, { rot: [0, 0, HALF], at: [-0.4, COUNTER_TOP + 0.02, z], shade: 0 })),
  paint(box(0.3, 0.07, 0.02), '#f59e0b', { at: [-0.4, COUNTER_TOP + 0.065, 0.1], shade: 0 }),
  // scanner housing with its window; the red line is a separate glowing mesh
  paint(box(0.26, 0.05, 0.24), '#374151', { at: [SCANNER_AT[0], COUNTER_TOP + 0.045, SCANNER_AT[2]] }),
  paint(box(0.2, 0.006, 0.18), '#0f172a', { at: [SCANNER_AT[0], COUNTER_TOP + 0.073, SCANNER_AT[2]], shade: 0 }),
  // till: drawer, screen on a stalk, card reader
  paint(box(0.26, 0.12, 0.26), '#d1d5db', { at: [-0.02, COUNTER_TOP + 0.08, -0.45] }),
  paint(cyl(0.015, 0.015, 0.14, 8), STEEL, { at: [-0.02, COUNTER_TOP + 0.2, -0.5] }),
  paint(box(0.24, 0.16, 0.025), INK, { rot: [-0.3, 0, 0], at: [-0.02, COUNTER_TOP + 0.3, -0.5] }),
  paint(box(0.07, 0.12, 0.05), '#6b7280', { rot: [-0.4, 0, 0], at: [-0.02, COUNTER_TOP + 0.17, -0.2] }),
];
const checkoutGlowParts = () => [paint(box(0.21, 0.13, 0.005), '#7dd3fc', { rot: [-0.3, 0, 0], at: [-0.02, COUNTER_TOP + 0.3, -0.485], shade: 0 })];
/** The paid groceries in a paper bag: bread and a green top peeking out. */
const bagParts = () => [
  paint(rbox(0.2, 0.28, 0.12, 0.03, 2), '#d6b98c', { at: [0, 0.14, 0] }),
  paint(cyl(0.035, 0.035, 0.26, 8), '#d99a52', { rot: [0, 0, 0.35], at: [-0.04, 0.34, 0] }),
  paint(new THREE.ConeGeometry(0.05, 0.14, 8), '#4ade80', { at: [0.05, 0.34, 0], shade: 0 }),
];

// ------------------------------------------------------------------ cart and baskets

/** Basket of the cart, in the cart's coordinates (origin on the floor, handle towards +z). */
export const CART_BASKET = { x: 0.23, z: 0.37, floor: 0.36, top: 0.62 };
export const CART_ITEM_SCALE = 0.45;
export const CART_ITEMS: Record<SupermarketItem, Vec3> = {
  apple: [-0.12, 0.37, -0.27],
  bread: [0.1, 0.37, -0.27],
  milk: [-0.1, 0.37, 0],
  water: [0.1, 0.37, 0],
  cereal: [-0.1, 0.37, 0.27],
  rice: [0.1, 0.37, 0.27],
};

const cartParts = () => [
  paint(box(0.5, 0.02, 0.78), SILVER, { at: [0, 0.35, 0], shade: 0.1 }),
  ...[0.5, 0.62].flatMap((y) => [
    ...[-0.25, 0.25].map((x) => paint(box(0.02, 0.02, 0.78), SILVER, { at: [x, y, 0], shade: 0 })),
    ...[-0.39, 0.39].map((z) => paint(box(0.5, 0.02, 0.02), SILVER, { at: [0, y, z], shade: 0 })),
  ]),
  ...[-0.39, 0, 0.39].flatMap((z) => [-0.25, 0.25].map((x) => paint(box(0.02, 0.28, 0.02), SILVER, { at: [x, 0.48, z], shade: 0 }))),
  ...[-0.25, 0.25].map((x) => paint(box(0.02, 0.2, 0.02), RED, { at: [x, 0.72, 0.41], shade: 0 })),
  paint(cyl(0.02, 0.02, 0.52, 10), RED, { rot: [0, 0, HALF], at: [0, 0.82, 0.41], shade: 0 }),
  ...[-0.14, 0.14].map((x) => paint(box(0.04, 0.03, 0.7), '#64748b', { at: [x, 0.2, 0] })),
  ...[-0.17, 0.17].flatMap((x) => [-0.3, 0.3].map((z) => paint(cyl(0.05, 0.05, 0.035, 12), INK, { rot: [0, 0, HALF], at: [x, 0.05, z], shade: 0 }))),
];

const hand = (y: number) => [
  paint(box(0.4, 0.02, 0.28), RED, { at: [0, y + 0.01, 0] }),
  ...[-0.2, 0.2].map((x) => paint(box(0.02, 0.15, 0.28), RED, { at: [x, y + 0.085, 0], shade: 0.1 })),
  ...[-0.14, 0.14].map((z) => paint(box(0.4, 0.15, 0.02), RED, { at: [0, y + 0.085, z], shade: 0.1 })),
  paint(cyl(0.008, 0.008, 0.4, 6), '#7f1d1d', { rot: [0, 0, HALF], at: [0, y + 0.17, 0], shade: 0 }),
];
/** Three hand baskets nested in a stack. */
const basketStackParts = () => [0, 0.07, 0.14].flatMap(hand);

/** Every merged, vertex-painted geometry of the shop, by name. */
export const SUPERMARKET_GEOMETRY = {
  ...ITEM_PARTS,
  breadBasket: breadBasketParts,
  pedestal: () => [paint(cyl(0.24, 0.26, 0.03, 24), '#f1f5f9', { at: [0, 0.015, 0], shade: 0.1 })],
  gondolaProduce: () => gondolaParts(AISLES[0].color),
  gondolaBakery: () => gondolaParts(AISLES[1].color),
  gondolaDairy: () => gondolaParts(AISLES[2].color),
  gondolaGrocery: () => gondolaParts(AISLES[3].color),
  fridge: fridgeParts,
  fridgeGlow: fridgeGlowParts,
  rack: rackParts,
  checkout: checkoutParts,
  checkoutGlow: checkoutGlowParts,
  bag: bagParts,
  cart: cartParts,
  baskets: basketStackParts,
};
export type SupermarketKind = keyof typeof SUPERMARKET_GEOMETRY;
export const GONDOLA_KIND: Record<AisleId, SupermarketKind> = {
  produce: 'gondolaProduce',
  bakery: 'gondolaBakery',
  dairy: 'gondolaDairy',
  grocery: 'gondolaGrocery',
};

/** One merged mesh, built once. Props never take taps: their Target's hit box does. */
export function SupermarketProp({ kind, ...props }: { kind: SupermarketKind } & ThreeElements['mesh']) {
  const geometry = once(`supermarket:${kind}`, () => merge(SUPERMARKET_GEOMETRY[kind]()));
  const glow = kind.endsWith('Glow');
  return <mesh geometry={geometry} material={toyMaterial(glow ? 'glow' : 'matte')} castShadow={!glow} receiveShadow={!glow} raycast={noRaycast} {...props} />;
}

/** The big item of an aisle on its pedestal; `visible` goes false once it is in the basket. */
export function BigItem({ item, visible }: { item: SupermarketItem; visible: boolean }) {
  return (
    <>
      <SupermarketProp kind="pedestal" position={ITEM_AT[item]} />
      <SupermarketProp kind={item} visible={visible} position={ITEM_AT[item]} />
    </>
  );
}

/** Crate of apples beside the big apple. */
export function AppleCrate() {
  return (
    <mesh
      geometry={fruitCrateGeometry('apple', RED)}
      material={toyMaterial()}
      position={APPLE_CRATE.at as [number, number, number]}
      scale={APPLE_CRATE.scale}
      castShadow
      receiveShadow
      raycast={noRaycast}
    />
  );
}

// ------------------------------------------------------------------ composed scenery

const signPlate = (color: string) => [
  paint(box(1.06, 0.34, 0.04), color, { at: [0, 1.78, -0.3] }),
  ...[-0.4, 0.4].map((x) => paint(box(0.025, 0.25, 0.025), STEEL, { at: [x, 1.65, -0.3] })),
  paint(cyl(0.15, 0.15, 0.012, 20), WHITE, { rot: [HALF, 0, 0], at: [-0.38, 1.78, -0.275], shade: 0 }),
];

/** Icon sign over an aisle: coloured plate, the product on a white disc, and a short English word. */
function AisleSign({ aisle }: { aisle: (typeof AISLES)[number] }) {
  const plate = once(`supermarket:sign:${aisle.id}`, () => merge(signPlate(aisle.color)));
  const icon = once(`supermarket:${aisle.icon}`, () => merge(SUPERMARKET_GEOMETRY[aisle.icon]()));
  const texture = signTexture(`supermarket:${aisle.id}`, 256, 80, (c) => {
    c.fillStyle = aisle.color;
    c.fillRect(0, 0, 256, 80);
    write(c, aisle.label, 128, 44, 56, '#ffffff');
  });
  return (
    <>
      <mesh geometry={plate} material={toyMaterial()} castShadow raycast={noRaycast} />
      <mesh geometry={icon} material={toyMaterial()} position={[-0.38, 1.66, -0.27]} scale={0.5} raycast={noRaycast} />
      <Sign texture={texture} size={[0.66, 0.28]} fallback={aisle.color} position={[0.16, 1.78, -0.275]} />
    </>
  );
}

/** One gondola with its sign and loose stock; the fridge of the dairy aisle is a separate piece. */
export function Aisle({ id }: { id: AisleId }) {
  const aisle = AISLES.find((a) => a.id === id)!;
  return (
    <group position={[aisle.x, 0, AISLE_Z]}>
      <SupermarketProp kind={GONDOLA_KIND[id]} />
      <Stock items={AISLE_STOCK[id]} />
      <AisleSign aisle={aisle} />
    </group>
  );
}

/** Lit fridge with a glass door, against the back wall behind the dairy gondola. */
export function Fridge({ position }: { position: Vec3 }) {
  return (
    <group position={position as [number, number, number]}>
      <SupermarketProp kind="fridge" />
      <SupermarketProp kind="fridgeGlow" />
      <Stock items={FRIDGE_STOCK} />
      <mesh position={[0, 0.98, 0.315]} raycast={noRaycast}>
        <planeGeometry args={[1.5, 1.52]} />
        <meshPhysicalMaterial color="#dff6ff" transparent opacity={0.2} roughness={0.04} clearcoat={1} clearcoatRoughness={0.05} depthWrite={false} />
      </mesh>
    </group>
  );
}

/** Wooden grocery rack against the back wall behind the grocery gondola. */
export function Rack({ position }: { position: Vec3 }) {
  return (
    <group position={position as [number, number, number]}>
      <SupermarketProp kind="rack" />
      <Stock items={RACK_STOCK} />
    </group>
  );
}

/** Red scanner line that pulses; the only animated part of the till. */
function ScannerGlow() {
  const material = useRef<THREE.MeshBasicMaterial>(null);
  useMapFrame(({ clock }) => {
    if (material.current) material.current.opacity = 0.5 + 0.5 * (0.5 + 0.5 * Math.sin(clock.elapsedTime * 6));
  });
  return (
    <group position={SCANNER_AT}>
      <mesh position={[0, 0.03, 0]} rotation={[-HALF, 0, 0]} raycast={noRaycast}>
        <planeGeometry args={[0.17, 0.03]} />
        <meshBasicMaterial ref={material} color="#ff2a2a" transparent toneMapped={false} />
      </mesh>
      <mesh position={[0.1, 0.03, 0.1]} raycast={noRaycast}>
        <sphereGeometry args={[0.012, 8, 6]} />
        <meshBasicMaterial color="#ff2a2a" toneMapped={false} />
      </mesh>
    </group>
  );
}

/** Appears a little high and drops into place. */
function Drop({ children, position }: { children: ReactNode; position: Vec3 }) {
  const ref = useRef<THREE.Group>(null);
  useMapFrame((_, delta) => {
    if (ref.current) ref.current.position.y = THREE.MathUtils.damp(ref.current.position.y, position[1], 6, Math.min(delta, 0.05));
  });
  return (
    <group ref={ref} position={[position[0], position[1] + 0.25, position[2]]}>
      {children}
    </group>
  );
}

/** Counter with belt, scanner, till and the paid bag, in the cashier target's coordinates. */
export function Checkout({ paid }: { paid: boolean }) {
  return (
    <>
      <SupermarketProp kind="checkout" />
      <SupermarketProp kind="checkoutGlow" />
      <ScannerGlow />
      <SupermarketProp kind="bag" visible={paid} position={BAG_AT as [number, number, number]} />
    </>
  );
}

/** The checkout operator: green apron, cap and a name badge, facing the learner (west). */
export function Cashier({ waveRef }: { waveRef: MutableRefObject<number> }) {
  return (
    <group position={CASHIER_AT as [number, number, number]} rotation={[0, -HALF, 0]} scale={1.5}>
      <StylizedHumanoid shirtColor="#e2e8f0" apronColor={GREEN} collarColor={WHITE} hat="cap" hatColor={GREEN} skinColor="#e2ab83" waveTimerRef={waveRef} blinkOffset={1.7} />
      <mesh position={[0.075, 0.45, 0.142]} raycast={noRaycast}>
        <boxGeometry args={[0.07, 0.045, 0.012]} />
        <meshStandardMaterial color="#ffffff" roughness={0.5} />
      </mesh>
      <mesh position={[0.075, 0.468, 0.149]} raycast={noRaycast}>
        <boxGeometry args={[0.07, 0.012, 0.004]} />
        <meshBasicMaterial color={BLUE} />
      </mesh>
    </group>
  );
}

/** Cart that fills as the list is ticked off; `shown` comes from `basket(state)`. */
export function Cart({ shown }: { shown: ReturnType<typeof basket> }) {
  return (
    <>
      <SupermarketProp kind="cart" />
      {(Object.keys(CART_ITEMS) as SupermarketItem[]).map(
        (item) =>
          shown[item] &&
          !shown.paid && (
            <Drop key={item} position={CART_ITEMS[item]}>
              <SupermarketProp kind={item} scale={CART_ITEM_SCALE} />
            </Drop>
          ),
      )}
    </>
  );
}

/** Ceramic floor: grout underneath (takes the walking taps) and 14 x 10 instanced tiles in two tones. */
export function FloorTiles({ onClick }: { onClick?: ThreeElements['mesh']['onClick'] }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const tiles = useMemo(() => Array.from({ length: 140 }, (_, i) => ({ x: -5.2 + (i % 14) * 0.8, z: -3.2 + Math.floor(i / 14) * 0.8, odd: ((i % 14) + Math.floor(i / 14)) % 2 })), []);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const m = new THREE.Matrix4();
    const color = new THREE.Color();
    tiles.forEach((t, i) => {
      mesh.setMatrixAt(i, m.makeTranslation(t.x, 0.007, t.z));
      mesh.setColorAt(i, color.set(t.odd ? '#dde5e8' : '#f6f3ec'));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [tiles]);
  const geometry = once('supermarket:tile', () => paint(tile(0.78, 0.014, 0.78, 0.012), '#ffffff', { shade: 0 }));
  return (
    <>
      <mesh position={[0, 0, 0.4]} rotation={[-HALF, 0, 0]} receiveShadow onClick={onClick}>
        <planeGeometry args={[11.6, 8.4]} />
        <meshStandardMaterial color="#aab4b8" roughness={0.9} />
      </mesh>
      <instancedMesh ref={ref} args={[geometry, toyMaterial('gloss'), tiles.length]} receiveShadow frustumCulled={false} raycast={noRaycast} />
    </>
  );
}
