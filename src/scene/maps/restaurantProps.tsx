import { useMemo, useRef, type MutableRefObject } from 'react';
import { type ThreeElements } from '@react-three/fiber';
import * as THREE from 'three';
import { createFlameGeometry } from '../cafeGeometries';
import { useMapFrame } from '../mapVisibility';
import { StylizedHumanoid } from '../StylizedCharacters';
import { ball, box, cyl, lathe, merge, once, paint, pill, rbox, ring, toyMaterial, type Vec3 } from '../toyKit';
import { chairGeometry, pottedPlantGeometry } from '../toyProps';

const noRaycast = () => null;
const HALF = Math.PI / 2;
const DARK_WOOD = '#4a2c1d';
const LINEN = '#f6f1e4';
const PORCELAIN = '#fbfaf5';
const SILVER = '#cbd5e1';
const BRASS = '#d4a017';
const COPPER = '#c4713f';
const BURGUNDY = '#7f1d1d';
const STEEL = '#9ca3af';
const at = (v: Vec3) => v as [number, number, number];

/** Where the pieces sit, in their target's coordinates; the tests keep each inside its target's hit box. */
export const CLOTH_Y = 0.72;
export const PLATE_AT: readonly Vec3[] = [
  [-0.3, CLOTH_Y, 0.15],
  [0.3, CLOTH_Y, 0.15],
];
export const GLASS_AT: readonly Vec3[] = [
  [-0.56, CLOTH_Y, 0.28],
  [0.56, CLOTH_Y, 0.28],
];
export const CANDLE_AT: Vec3 = [0.12, CLOTH_Y, -0.22];
export const MENU_AT: Vec3 = [-0.3, -0.09, 0];
export const NO_SIGN_AT: Vec3 = [0, 0.42, 0.22];

// ------------------------------------------------------------------ pieces in their target's coordinates

/** Bistro table under a linen cloth, two place settings with metal cutlery. */
const tableParts = () => [
  ...[-0.5, 0.5].flatMap((x) => [-0.26, 0.26].map((z) => paint(box(0.06, 0.62, 0.06), DARK_WOOD, { at: [x, 0.31, z] }))),
  paint(box(1.2, 0.04, 0.72), LINEN, { at: [0, CLOTH_Y - 0.02, 0], shade: 0.15 }),
  // the cloth hangs down the sides
  paint(box(1.22, 0.2, 0.012), LINEN, { at: [0, CLOTH_Y - 0.12, 0.366] }),
  paint(box(1.22, 0.2, 0.012), LINEN, { at: [0, CLOTH_Y - 0.12, -0.366] }),
  ...[-0.606, 0.606].map((x) => paint(box(0.012, 0.2, 0.74), LINEN, { at: [x, CLOTH_Y - 0.12, 0] })),
  ...PLATE_AT.map((p) =>
    paint(lathe([[0, 0], [0.1, 0], [0.13, 0.014], [0.135, 0.02], [0.1, 0.012], [0, 0.01]], 22), PORCELAIN, { at: p }),
  ),
];
const cutleryParts = () =>
  PLATE_AT.flatMap(([x, y, z]) => [
    // fork: handle and four tines
    paint(box(0.016, 0.006, 0.13), SILVER, { at: [x - 0.17, y + 0.003, z + 0.02] }),
    ...[-0.012, -0.004, 0.004, 0.012].map((d) => paint(box(0.004, 0.006, 0.05), SILVER, { at: [x - 0.17 + d, y + 0.003, z - 0.07] })),
    // knife
    paint(box(0.016, 0.006, 0.13), SILVER, { at: [x + 0.17, y + 0.003, z + 0.02] }),
    paint(box(0.022, 0.004, 0.08), SILVER, { at: [x + 0.172, y + 0.003, z - 0.08] }),
    // spoon
    paint(box(0.012, 0.006, 0.12), SILVER, { at: [x + 0.21, y + 0.003, z + 0.02] }),
    paint(ball(0.022, 10, 6), SILVER, { scale: [1, 0.25, 1.4], at: [x + 0.21, y + 0.004, z - 0.06] }),
  ]);
/** Crystal wine glass, foot to rim. */
export const wineGlassGeometry = () =>
  once('restaurant:wineGlass', () =>
    lathe([[0, 0], [0.045, 0], [0.046, 0.006], [0.006, 0.012], [0.005, 0.08], [0.03, 0.095], [0.045, 0.13], [0.04, 0.17], [0.037, 0.17], [0.042, 0.13], [0.028, 0.1], [0, 0.092]], 24),
  );
/** Brass holder and an ivory candle; the flame is drawn on its own. */
const candleParts = () => [
  paint(cyl(0.05, 0.06, 0.02, 16), BRASS, { at: [0, 0.01, 0] }),
  paint(cyl(0.014, 0.02, 0.06, 10), BRASS, { at: [0, 0.05, 0] }),
  paint(cyl(0.022, 0.022, 0.12, 12), '#fff7e6', { at: [0, 0.14, 0] }),
];
/** "Reserved" tent card. */
const reservedParts = () => [
  paint(box(0.16, 0.07, 0.006), '#fefce8', { rot: [-0.4, 0, 0], at: [0, 0.032, 0.012] }),
  paint(box(0.16, 0.07, 0.006), '#fefce8', { rot: [0.4, 0, 0], at: [0, 0.032, -0.012] }),
  paint(box(0.1, 0.012, 0.002), BURGUNDY, { rot: [-0.4, 0, 0], at: [0, 0.036, 0.017], shade: 0 }),
];

/** The three courses as served, origin on the plate. */
const soupParts = () => [
  paint(lathe([[0, 0], [0.05, 0], [0.075, 0.03], [0.08, 0.055], [0.072, 0.055], [0.066, 0.032], [0, 0.03]], 20), PORCELAIN),
  paint(cyl(0.068, 0.068, 0.008, 20), '#dc2626', { at: [0, 0.046, 0], shade: 0 }),
  paint(ball(0.016, 8, 6), '#fef3c7', { scale: [1.4, 0.4, 1], at: [0.02, 0.052, 0.01] }),
  paint(ball(0.014, 8, 6), '#16a34a', { scale: [1.6, 0.3, 0.9], at: [-0.02, 0.053, -0.015] }),
];
const pastaParts = () => [
  ...Array.from({ length: 7 }, (_, i) => {
    const a = (i / 7) * Math.PI * 2;
    return paint(ring(0.035, 0.009, Math.PI * 2, 12), '#fcd34d', { rot: [HALF + 0.4 * Math.cos(a), a, 0], at: [Math.cos(a) * 0.035, 0.02, Math.sin(a) * 0.035] });
  }),
  paint(ring(0.03, 0.009, Math.PI * 2, 12), '#fcd34d', { rot: [HALF, 0, 0], at: [0, 0.042, 0] }),
  ...[[0.05, 0.02], [-0.04, 0.045], [0.01, -0.05]].map(([x, z]) => paint(ball(0.022, 10, 8), '#7c2d12', { at: [x, 0.04, z] })),
  paint(ball(0.06, 12, 8), '#b91c1c', { scale: [1, 0.2, 1], at: [0, 0.018, 0], shade: 0.2 }),
  paint(ball(0.016, 8, 6), '#16a34a', { scale: [1.6, 0.3, 0.9], at: [0, 0.056, 0] }),
];
const tartParts = () => [
  paint(lathe([[0, 0], [0.075, 0], [0.085, 0.01], [0.085, 0.04], [0.075, 0.04], [0.074, 0.03], [0, 0.03]], 22), '#d6a35c'),
  paint(cyl(0.072, 0.072, 0.01, 20), '#fef3c7', { at: [0, 0.033, 0], shade: 0 }),
  ...Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * Math.PI * 2;
    return paint(new THREE.ConeGeometry(0.018, 0.034, 10), '#e11d48', { at: [Math.cos(a) * 0.045, 0.054, Math.sin(a) * 0.045] });
  }),
  paint(new THREE.ConeGeometry(0.02, 0.04, 10), '#e11d48', { at: [0, 0.054, 0] }),
  paint(ball(0.01, 8, 6), '#16a34a', { scale: [1.6, 0.4, 1], at: [0.012, 0.07, 0] }),
];

/** Bound menu standing on the table: closed, then open like a book (origin on the cloth, 0.09 under the target). */
const menuClosedParts = () => [
  paint(rbox(0.32, 0.44, 0.03, 0.01), BURGUNDY, { rot: [-0.12, 0, 0], at: [0, 0.22, 0] }),
  paint(box(0.2, 0.03, 0.004), BRASS, { rot: [-0.12, 0, 0], at: [0, 0.32, 0.018], shade: 0 }),
  paint(box(0.12, 0.012, 0.004), BRASS, { rot: [-0.12, 0, 0], at: [0, 0.27, 0.02], shade: 0 }),
];
const menuOpenParts = () =>
  [-1, 1].flatMap((s) => {
    const rot: Vec3 = [-0.12, s * -0.45, 0];
    const centre: Vec3 = [s * 0.15, 0.22, 0.07];
    return [
      paint(rbox(0.31, 0.44, 0.02, 0.008), BURGUNDY, { rot, at: centre }),
      paint(box(0.27, 0.4, 0.006), '#fffbeb', { rot, at: [centre[0] - s * 0.006, 0.22, 0.083] }),
      ...[0.34, 0.29, 0.24, 0.19, 0.14, 0.09].map((y, i) =>
        paint(box(i % 2 ? 0.14 : 0.2, 0.012, 0.004), i % 2 ? '#a8a29e' : '#57534e', { rot, at: [centre[0] - s * 0.012, y, 0.09], shade: 0 }),
      ),
    ];
  });

/** Maître's lectern with the open reservation book, a pen and a little brass lamp. */
const podiumParts = () => [
  paint(box(0.42, 0.74, 0.32), DARK_WOOD, { at: [0, -0.03, -0.02] }),
  paint(box(0.5, 0.06, 0.4), DARK_WOOD, { at: [0, -0.37, -0.02] }),
  paint(box(0.54, 0.04, 0.42), '#6b3f27', { rot: [0.3, 0, 0], at: [0, 0.37, -0.02] }),
  // the book, open
  ...[-1, 1].map((s) => paint(box(0.2, 0.02, 0.28), '#fffbeb', { rot: [0.3, 0, s * -0.08], at: [s * 0.105, 0.405, -0.01] })),
  paint(box(0.012, 0.025, 0.28), BURGUNDY, { rot: [0.3, 0, 0], at: [0, 0.4, -0.01] }),
  ...[0.08, 0.02, -0.04].map((z) => paint(box(0.14, 0.004, 0.012), '#78716c', { rot: [0.3, 0, 0], at: [-0.11, 0.42 - z * 0.3, z], shade: 0 })),
  paint(cyl(0.008, 0.008, 0.2, 8), '#1f2937', { rot: [0, 0.5, HALF], at: [0.12, 0.43, 0.02] }),
  // brass desk lamp
  paint(cyl(0.05, 0.06, 0.02, 14), BRASS, { at: [0.2, 0.36, -0.14] }),
  paint(cyl(0.01, 0.01, 0.22, 8), BRASS, { at: [0.2, 0.47, -0.14] }),
  paint(cyl(0.04, 0.08, 0.08, 14), '#166534', { at: [0.2, 0.6, -0.14] }),
];
/** The guest's name in the book, lit once the reservation is found. */
const bookedParts = () => [paint(box(0.16, 0.006, 0.03), '#22c55e', { rot: [0.3, 0, 0], at: [0.11, 0.425, 0.02], shade: 0 })];

/** One stretch of the kitchen pass, with a copper heat lamp; origin at the shelf top. */
const passParts = () => [
  paint(box(1.4, 0.03, 0.5), STEEL, { at: [0, -0.015, -0.06] }),
  ...[-0.6, 0.6].map((x) => paint(box(0.04, 0.14, 0.4), '#4b5563', { at: [x, -0.09, -0.13] })),
  paint(cyl(0.008, 0.008, 0.4, 6), '#374151', { at: [0, 0.6, -0.15] }),
  paint(lathe([[0.02, 0.12], [0.05, 0.1], [0.12, 0.04], [0.15, 0], [0.14, 0], [0.11, 0.035], [0.02, 0.1]], 18), COPPER, { at: [0, 0.68, -0.15] }),
  // the ticket rail
  paint(box(1.3, 0.03, 0.02), STEEL, { at: [0, 0.4, -0.3] }),
];
const passPlateParts = () => [
  paint(lathe([[0, 0], [0.14, 0], [0.19, 0.02], [0.2, 0.028], [0.15, 0.016], [0, 0.014]], 24), PORCELAIN),
];
/** A white order ticket hanging on the rail. */
const ticketParts = () => [paint(box(0.08, 0.12, 0.004), '#fefce8', { at: [0, 0.33, -0.285], shade: 0 })];

/** Wooden bowl of walnuts with a little card; the allergy sign is its own piece. */
const nutsParts = () => [
  paint(lathe([[0, 0], [0.12, 0], [0.17, 0.05], [0.19, 0.11], [0.17, 0.11], [0.15, 0.06], [0, 0.03]], 20), '#92400e'),
  ...Array.from({ length: 9 }, (_, i) => {
    const a = (i / 9) * Math.PI * 2 * 2;
    const r = i < 6 ? 0.09 : 0.03;
    return paint(ball(0.035, 10, 8), i % 2 ? '#a16207' : '#854d0e', { scale: [1, 0.8, 1.1], at: [Math.cos(a) * r, i < 6 ? 0.09 : 0.12, Math.sin(a) * r] });
  }),
  paint(box(0.16, 0.1, 0.006), '#fefce8', { rot: [-0.3, 0, 0], at: [0.32, 0.06, 0.1] }),
  paint(ball(0.022, 10, 8), '#854d0e', { scale: [1, 1, 0.3], at: [0.32, 0.065, 0.106], shade: 0 }),
];
/** Red "no" sign: ring and slash, upright in front of the bowl. */
const noSignParts = () => [
  paint(ring(0.16, 0.02, Math.PI * 2, 28), '#dc2626', { shade: 0 }),
  paint(box(0.3, 0.035, 0.02), '#dc2626', { rot: [0, 0, -Math.PI / 4], shade: 0 }),
];

/** Brass tray with the bill folder, closed or open. */
const trayParts = () => [
  paint(cyl(0.26, 0.24, 0.02, 28), BRASS, { at: [0, 0.01, 0] }),
  paint(ring(0.255, 0.012, Math.PI * 2, 32), BRASS, { rot: [HALF, 0, 0], at: [0, 0.022, 0] }),
];
const billClosedParts = () => [
  paint(rbox(0.2, 0.024, 0.3, 0.008), '#3f1d1d', { at: [0, 0.034, 0] }),
  paint(box(0.08, 0.004, 0.02), BRASS, { at: [0, 0.047, -0.1], shade: 0 }),
];
const billOpenParts = () => [
  paint(rbox(0.2, 0.014, 0.3, 0.006), '#3f1d1d', { at: [-0.1, 0.03, 0] }),
  paint(rbox(0.2, 0.014, 0.3, 0.006), '#3f1d1d', { at: [0.1, 0.03, 0] }),
  paint(box(0.15, 0.004, 0.26), '#ffffff', { at: [0.1, 0.039, 0] }),
  ...[-0.09, -0.05, -0.01, 0.03].map((z) => paint(box(0.11, 0.003, 0.01), '#78716c', { at: [0.1, 0.042, z], shade: 0 })),
  paint(box(0.11, 0.003, 0.016), '#111827', { at: [0.1, 0.042, 0.08], shade: 0 }),
];

/** Glass tip jar with coins, on a brass coaster. */
const tipJarParts = () => [
  paint(cyl(0.15, 0.15, 0.015, 20), BRASS, { at: [0, 0.008, 0] }),
  paint(lathe([[0, 0.015], [0.11, 0.015], [0.12, 0.04], [0.12, 0.3], [0.1, 0.33], [0.1, 0.36], [0.085, 0.36], [0.085, 0.33], [0, 0.33]], 22), '#cfe8f0', { shade: 0.1 }),
  paint(box(0.2, 0.06, 0.004), '#fefce8', { at: [0, 0.2, 0.121] }),
  paint(box(0.12, 0.016, 0.004), '#166534', { at: [0, 0.2, 0.124], shade: 0 }),
  ...Array.from({ length: 5 }, (_, i) => paint(cyl(0.035, 0.035, 0.01, 14), '#eab308', { rot: [0.2 * i, 0, 0.3], at: [-0.05 + i * 0.025, 0.035 + i * 0.012, (i % 2) * 0.03 - 0.015], shade: 0 })),
];
/** The guest's coin, up on the jar's rim. */
const tipCoinParts = () => [paint(cyl(0.04, 0.04, 0.012, 16), '#facc15', { rot: [HALF, 0, 0], at: [0, 0.41, 0], shade: 0 })];

/** The cooking range by the east wall, with a pot and a pan (origin on the floor). */
const rangeParts = () => [
  paint(box(0.38, 0.78, 1.4), '#e5e7eb', { at: [0, 0.39, 0] }),
  paint(box(0.39, 0.04, 1.42), '#374151', { at: [0, 0.8, 0] }),
  ...[-0.4, 0, 0.4].map((z) => paint(box(0.02, 0.18, 0.28), '#1f2937', { at: [-0.195, 0.42, z] })),
  ...[-0.45, -0.25, 0.25, 0.45].map((z) => paint(cyl(0.025, 0.025, 0.03, 10), '#111827', { rot: [0, 0, HALF], at: [-0.2, 0.66, z] })),
  // stock pot
  paint(cyl(0.15, 0.14, 0.24, 20), STEEL, { at: [0, 0.94, -0.32] }),
  paint(cyl(0.155, 0.155, 0.02, 20), '#6b7280', { at: [0, 1.06, -0.32] }),
  paint(ball(0.025, 10, 8), '#111827', { at: [0, 1.085, -0.32] }),
  // copper frying pan
  paint(lathe([[0, 0], [0.13, 0], [0.16, 0.05], [0.15, 0.05], [0.12, 0.012], [0, 0.012]], 20), COPPER, { at: [0, 0.82, 0.3] }),
  paint(box(0.03, 0.02, 0.26), '#3f2a1d', { at: [-0.1, 0.86, 0.5], rot: [0, -0.35, 0] }),
  // copper hood
  paint(box(0.4, 0.08, 1.2), COPPER, { at: [0, 1.5, 0] }),
  paint(box(0.3, 0.16, 0.9), COPPER, { at: [0.03, 1.62, 0] }),
  paint(box(0.18, 0.5, 0.3), COPPER, { at: [0.08, 1.95, 0] }),
];
/** Flames under the pot and the pan. */
const burnerParts = () => [-0.32, 0.3].map((z) => paint(ring(0.09, 0.018, Math.PI * 2, 18), '#3b82f6', { rot: [HALF, 0, 0], at: [0, 0.83, z], shade: 0 }));

/** Tall brass candle stand by the door. */
const candleStandParts = () => [
  paint(cyl(0.18, 0.22, 0.05, 18), BRASS, { at: [0, 0.025, 0] }),
  paint(cyl(0.025, 0.035, 0.9, 10), BRASS, { at: [0, 0.5, 0] }),
  paint(ring(0.16, 0.018, Math.PI, 16), BRASS, { at: [0, 0.95, 0] }),
  ...[-0.16, 0, 0.16].flatMap((x) => [
    paint(cyl(0.035, 0.03, 0.03, 12), BRASS, { at: [x, x === 0 ? 1.12 : 0.96, 0] }),
    paint(cyl(0.022, 0.022, 0.14, 12), '#fff7e6', { at: [x, x === 0 ? 1.2 : 1.04, 0] }),
  ]),
];
export const STAND_FLAMES: readonly Vec3[] = [[-0.16, 1.13, 0], [0, 1.29, 0], [0.16, 1.13, 0]];

/** Every merged, vertex-painted geometry of the restaurant, by name. */
export const RESTAURANT_GEOMETRY = {
  table: tableParts,
  cutlery: cutleryParts,
  candle: candleParts,
  reserved: reservedParts,
  soup: soupParts,
  pasta: pastaParts,
  tart: tartParts,
  menuClosed: menuClosedParts,
  menuOpen: menuOpenParts,
  podium: podiumParts,
  booked: bookedParts,
  pass: passParts,
  passPlate: passPlateParts,
  ticket: ticketParts,
  nuts: nutsParts,
  noSign: noSignParts,
  tray: trayParts,
  billClosed: billClosedParts,
  billOpen: billOpenParts,
  tipJar: tipJarParts,
  tipCoin: tipCoinParts,
  range: rangeParts,
  burners: burnerParts,
  candleStand: candleStandParts,
};
export type RestaurantKind = keyof typeof RESTAURANT_GEOMETRY;

const geometryOf = (kind: RestaurantKind) => once(`restaurant:${kind}`, () => merge(RESTAURANT_GEOMETRY[kind]()));

/** One merged mesh, built once. Props never take taps: their Target's hit box does. */
export function RestaurantProp({ kind, finish, ...props }: { kind: RestaurantKind; finish?: 'matte' | 'gloss' | 'glow' } & ThreeElements['mesh']) {
  return <mesh geometry={geometryOf(kind)} material={toyMaterial(finish)} castShadow receiveShadow raycast={noRaycast} {...props} />;
}

const crystal = () =>
  once('restaurant:crystal', () => new THREE.MeshPhysicalMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.38, roughness: 0.04, metalness: 0.1, depthWrite: false }));

/** Candle flame that flickers; `scale` shrinks the café flame to a wick's size. */
export function Flame({ position, size = 0.22 }: { position: Vec3; size?: number }) {
  const ref = useRef<THREE.Mesh>(null);
  const seed = useMemo(() => position[0] * 7.1 + position[2] * 3.3, [position]);
  useMapFrame(({ clock }) => {
    const m = ref.current;
    if (!m) return;
    const t = clock.elapsedTime * 9 + seed;
    m.scale.set(size * (1 + Math.sin(t * 1.3) * 0.08), size * (1 + Math.sin(t) * 0.15), size);
  });
  return (
    <mesh ref={ref} geometry={once('restaurant:flame', createFlameGeometry)} position={at(position)} scale={size} raycast={noRaycast}>
      <meshBasicMaterial color="#fbbf24" toneMapped={false} />
    </mesh>
  );
}

// ------------------------------------------------------------------ the pieces that change

/** The table, its place settings and whatever has been served so far. */
export function DinnerTable({ booked, starter, main, dessert }: { booked: boolean; starter: boolean; main: boolean; dessert: boolean }) {
  return (
    <>
      <RestaurantProp kind="table" />
      <RestaurantProp kind="cutlery" finish="gloss" />
      {GLASS_AT.map((p) => (
        <mesh key={p[0]} geometry={wineGlassGeometry()} material={crystal()} position={at(p)} raycast={noRaycast} />
      ))}
      <RestaurantProp kind="candle" position={at(CANDLE_AT)} />
      <Flame position={[CANDLE_AT[0], CLOTH_Y + 0.225, CANDLE_AT[2]]} size={0.2} />
      <RestaurantProp kind="reserved" position={[0.42, CLOTH_Y, -0.2]} visible={booked} />
      <RestaurantProp kind="soup" position={[PLATE_AT[0][0], CLOTH_Y + 0.012, PLATE_AT[0][2]]} visible={starter} />
      <RestaurantProp kind="pasta" position={[PLATE_AT[1][0], CLOTH_Y + 0.012, PLATE_AT[1][2]]} visible={main} />
      <RestaurantProp kind="tart" position={[0, CLOTH_Y, 0.24]} visible={dessert} />
    </>
  );
}

export function MenuBook({ open }: { open: boolean }) {
  return (
    <group position={at(MENU_AT)}>
      <RestaurantProp kind="menuClosed" visible={!open} />
      <RestaurantProp kind="menuOpen" visible={open} />
    </group>
  );
}

export function Podium({ booked }: { booked: boolean }) {
  return (
    <>
      <RestaurantProp kind="podium" />
      <RestaurantProp kind="booked" finish="glow" visible={booked} />
    </>
  );
}

/** A dish on the pass; once ordered, its ticket hangs on the rail and steam rises. */
export function PassDish({ dish, ordered }: { dish: 'soup' | 'pasta' | 'tart'; ordered: boolean }) {
  const steam = useRef<THREE.Group>(null);
  useMapFrame(({ clock }) => {
    const g = steam.current;
    if (!g) return;
    g.children.forEach((puff, i) => {
      const t = (clock.elapsedTime * 0.5 + i / 3) % 1;
      puff.position.y = 0.12 + t * 0.3;
      puff.scale.setScalar(0.6 + t * 0.8);
    });
  });
  return (
    <>
      <RestaurantProp kind="pass" />
      <RestaurantProp kind="passPlate" />
      <RestaurantProp kind={dish} position={[0, 0.014, 0]} scale={1.9} />
      <RestaurantProp kind="ticket" visible={ordered} />
      {dish !== 'tart' && (
        <group ref={steam}>
          {[-0.05, 0.03, 0.08].map((x) => (
            <mesh key={x} position={[x, 0.2, 0.02]} raycast={noRaycast}>
              <sphereGeometry args={[0.04, 10, 8]} />
              <meshBasicMaterial color="#ffffff" transparent opacity={0.35} depthWrite={false} />
            </mesh>
          ))}
        </group>
      )}
    </>
  );
}

export function NutsBowl({ marked }: { marked: boolean }) {
  return (
    <>
      <RestaurantProp kind="nuts" />
      <RestaurantProp kind="noSign" finish="glow" position={at(NO_SIGN_AT)} visible={marked} />
    </>
  );
}

export function BillTray({ open }: { open: boolean }) {
  return (
    <>
      <RestaurantProp kind="tray" finish="gloss" />
      <RestaurantProp kind="billClosed" visible={!open} />
      <RestaurantProp kind="billOpen" visible={open} />
    </>
  );
}

export function TipJar({ tipped }: { tipped: boolean }) {
  return (
    <>
      <RestaurantProp kind="tipJar" finish="gloss" />
      <RestaurantProp kind="tipCoin" finish="gloss" visible={tipped} />
    </>
  );
}

/** Marco the waiter: white shirt, dark tie and a long black apron. */
export function Waiter({ waveRef }: { waveRef: MutableRefObject<number> }) {
  const extras = once('restaurant:waiterExtras', () =>
    merge([
      // long waist apron, down to the shins
      paint(rbox(0.3, 0.26, 0.05, 0.015), '#111827', { at: [0, 0.16, 0.13] }),
      paint(box(0.32, 0.025, 0.06), '#111827', { at: [0, 0.29, 0.125] }),
      // tie
      paint(box(0.035, 0.03, 0.02), BURGUNDY, { at: [0, 0.535, 0.13] }),
      paint(box(0.04, 0.1, 0.012), BURGUNDY, { rot: [-0.15, 0, 0], at: [0, 0.47, 0.152] }),
    ]),
  );
  return (
    <group position={[0, 0.05, 0]} scale={1.6}>
      <StylizedHumanoid
        shirtColor="#f8fafc"
        apronColor="#111827"
        collarColor="#f8fafc"
        skinColor="#c68863"
        hairColor="#3f2a1d"
        mustacheColor="#3f2a1d"
        waveTimerRef={waveRef}
        blinkOffset={1.7}
        leftHandProp={<mesh geometry={once('restaurant:napkin', () => paint(pill(0.03, 0.1), LINEN))} material={toyMaterial()} raycast={noRaycast} />}
      />
      <mesh geometry={extras} material={toyMaterial()} raycast={noRaycast} />
    </group>
  );
}

// ------------------------------------------------------------------ the room

/** Back wall: dark wainscot and two windows with warm curtains (dining room), tiles and copper pans (kitchen). */
export function RestaurantWalls({ tileMap }: { tileMap: THREE.Texture | null }) {
  const trim = once('restaurant:walls', () =>
    merge([
      paint(box(5.86, 0.7, 0.1), DARK_WOOD, { at: [-2.92, 0.35, -3.36] }),
      paint(box(5.86, 0.05, 0.14), '#6b3f27', { at: [-2.92, 0.72, -3.34] }),
      ...[-4.6, -2.75].flatMap((x) => [
        paint(box(1.0, 0.06, 0.12), DARK_WOOD, { at: [x, 0.98, -3.33] }),
        paint(box(1.0, 0.06, 0.12), DARK_WOOD, { at: [x, 2.0, -3.33] }),
        ...[-0.5, 0, 0.5].map((d) => paint(box(0.05, 1.02, 0.1), DARK_WOOD, { at: [x + d, 1.49, -3.33] })),
        // warm curtains, tied back
        ...[-1, 1].map((s) => paint(pill(0.09, 0.95, 10), '#b45309', { scale: [1, 1, 0.45], at: [x + s * 0.58, 1.5, -3.27] })),
        paint(box(1.36, 0.1, 0.1), '#92400e', { at: [x, 2.08, -3.27] }),
      ]),
      // copper pans hanging on a rail over the kitchen tiles
      paint(box(4.6, 0.03, 0.03), '#374151', { at: [3.0, 2.15, -3.3] }),
      ...[0.9, 1.9, 2.9, 3.9, 4.9].map((x, i) =>
        paint(lathe([[0, 0], [0.1 + (i % 2) * 0.03, 0], [0.13 + (i % 2) * 0.03, 0.05], [0, 0.05]], 16), COPPER, { rot: [HALF, 0, 0], at: [x, 1.9, -3.3] }),
      ),
    ]),
  );
  return (
    <>
      <mesh position={[-2.92, 1.2, -3.43]} receiveShadow raycast={noRaycast}>
        <boxGeometry args={[5.86, 2.4, 0.06]} />
        <meshStandardMaterial color="#e9d8bd" roughness={0.9} />
      </mesh>
      {[-4.6, -2.75].map((x) => (
        <mesh key={x} position={[x, 1.49, -3.385]} raycast={noRaycast}>
          <planeGeometry args={[0.96, 0.98]} />
          <meshStandardMaterial color="#1e2a4a" emissive="#f59e0b" emissiveIntensity={0.12} roughness={0.2} />
        </mesh>
      ))}
      <mesh position={[2.92, 1.2, -3.43]} receiveShadow raycast={noRaycast}>
        <boxGeometry args={[5.86, 2.4, 0.06]} />
        <meshStandardMaterial color="#f1f5f9" map={tileMap} roughness={0.5} />
      </mesh>
      <mesh geometry={trim} material={toyMaterial()} castShadow raycast={noRaycast} />
    </>
  );
}

/** The long kitchen counter under the low targets, with a marble top. */
export function KitchenCounter() {
  const counter = once('restaurant:counter', () =>
    merge([
      paint(box(4.9, 0.37, 0.76), DARK_WOOD, { at: [3.0, 0.185, -1.8] }),
      paint(box(4.96, 0.03, 0.82), '#f5f5f4', { at: [3.0, 0.385, -1.8], shade: 0.1 }),
      ...[1.35, 3.0, 4.65].map((x) => paint(box(1.3, 0.25, 0.01), '#6b3f27', { at: [x, 0.19, -1.415] })),
    ]),
  );
  return <mesh geometry={counter} material={toyMaterial()} castShadow receiveShadow raycast={noRaycast} />;
}

/** Range and hood by the east wall, with blue flames under the pot and the pan. */
export function Range({ position }: { position: Vec3 }) {
  return (
    <group position={at(position)}>
      <RestaurantProp kind="range" />
      <RestaurantProp kind="burners" finish="glow" />
    </group>
  );
}

export function CandleStand({ position }: { position: Vec3 }) {
  return (
    <group position={at(position)}>
      <RestaurantProp kind="candleStand" finish="gloss" />
      {STAND_FLAMES.map((p) => (
        <Flame key={p[0]} position={p} size={0.18} />
      ))}
    </group>
  );
}

/** Low wooden screen with a planter on top; taps pass through it. */
export function Screen({ x, minZ, maxZ }: { x: number; minZ: number; maxZ: number }) {
  const geometry = once('restaurant:screen', () =>
    merge([
      paint(box(0.14, 0.9, maxZ - minZ), DARK_WOOD, { at: [x, 0.45, (minZ + maxZ) / 2] }),
      paint(box(0.2, 0.12, maxZ - minZ - 0.1), '#78350f', { at: [x, 0.96, (minZ + maxZ) / 2] }),
      ...Array.from({ length: 7 }, (_, i) =>
        paint(ball(0.12, 10, 8), i % 2 ? '#3f9b4f' : '#2f7d3e', { scale: [0.9, 0.7, 1.1], at: [x, 1.08, minZ + 0.2 + i * ((maxZ - minZ - 0.4) / 6)] }),
      ),
    ]),
  );
  return <mesh geometry={geometry} material={toyMaterial()} castShadow raycast={noRaycast} />;
}

export function Chairs() {
  return (
    <>
      {[-1, 1].map((s) => (
        <mesh
          key={s}
          geometry={chairGeometry(DARK_WOOD, BURGUNDY)}
          material={toyMaterial()}
          position={[-4.6 + s * 0.85, 0, -2.75]}
          rotation={[0, -s * HALF, 0]}
          castShadow
          raycast={noRaycast}
        />
      ))}
    </>
  );
}

export const Plant = ({ position }: { position: Vec3 }) => (
  <mesh geometry={pottedPlantGeometry()} material={toyMaterial()} position={at(position)} castShadow raycast={noRaycast} />
);
