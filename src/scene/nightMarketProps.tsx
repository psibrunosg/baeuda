import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { NIGHT_DECK, NIGHT_PAVER, NIGHT_POSTS, NIGHT_TABLES, NIGHT_TOWN_DOOR } from './nightMarketLayout';
import { useMapFrame } from './mapVisibility';
import { Sign, signTexture, write } from './maps/stationSigns';
import { ball, box, cyl, merge, once, paint, ring, toyMaterial } from './toyKit';

export { AnswerCard } from './lakesideProps';

const noRaycast = () => null;
const HALF = Math.PI / 2;
const WOOD = '#b9854f';
const DARK_WOOD = '#6b4423';
const STEEL = '#cbd5e1';
const CREAM = '#fff7ed';
const BRASS = '#d4a017';
const LANTERN_COLORS = ['#ef4444', '#f59e0b', '#fde047', '#fb7185', '#f97316'] as const;
const WINDOW_COLORS = ['#fde68a', '#fdba74', '#7dd3fc'] as const;

// ------------------------------------------------------------------ the instanced decor

interface Spot {
  p: readonly [number, number, number];
  ry?: number;
  color: string;
}

/** One draw call for many copies of one geometry, each with its own position, turn and colour. */
function Instances({ geometry, material, spots, shadow = false }: { geometry: THREE.BufferGeometry; material: THREE.Material; spots: readonly Spot[]; shadow?: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    spots.forEach(({ p, ry = 0, color: c }, i) => {
      dummy.position.set(...p);
      dummy.rotation.set(0, ry, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, color.set(c));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [spots]);
  return <instancedMesh ref={ref} args={[geometry, material, spots.length]} castShadow={shadow} receiveShadow={shadow} raycast={noRaycast} />;
}

const PAVER_COLORS = ['#2f3552', '#3a3f61', '#2a2f4a', '#353b5c'] as const;
/** Square pavers over the plaza, in a chequer of four shades. */
export const PAVERS: readonly Spot[] = (() => {
  const [w, d] = NIGHT_DECK.size;
  const cols = Math.round(w / NIGHT_PAVER);
  const rows = Math.round(d / NIGHT_PAVER);
  return Array.from({ length: cols * rows }, (_, i) => {
    const c = i % cols;
    const r = Math.floor(i / cols);
    return {
      p: [NIGHT_DECK.at[0] - w / 2 + NIGHT_PAVER / 2 + c * NIGHT_PAVER, 0.025, NIGHT_DECK.at[1] - d / 2 + NIGHT_PAVER / 2 + r * NIGHT_PAVER] as const,
      color: PAVER_COLORS[(c + r * 2) % 4]!,
    };
  });
})();
const paverGeometry = () => once('night:paver', () => paint(box(NIGHT_PAVER - 0.04, 0.05, NIGHT_PAVER - 0.04), '#ffffff', { shade: 0 }));

const POST_H = 3.0;
/** Height of a string of lanterns between two posts, sagging 0.4 in the middle. */
const sag = (t: number) => POST_H - 0.15 - 0.4 * Math.sin(t * Math.PI);

type Pt = readonly [number, number];
/** Strings run along each side between neighbouring posts, and across the back. */
export const LANTERN_SPANS: readonly (readonly [Pt, Pt])[] = (() => {
  const out: (readonly [Pt, Pt])[] = [];
  for (const side of [-5.2, 5.2]) {
    const zs = NIGHT_POSTS.filter(([x]) => x === side).map(([, z]) => z);
    zs.slice(1).forEach((z, i) => out.push([[side, zs[i]!], [side, z]]));
  }
  // one string across the back, above the wall; across the trucks or the walk they would hide the signs
  out.push([[-5.2, -3.6], [5.2, -3.6]]);
  return out;
})();

/** Lanterns hang along every span; the longer the span, the more of them. */
export const LANTERNS: readonly Spot[] = LANTERN_SPANS.flatMap(([a, b], s) => {
  const count = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2.2);
  return Array.from({ length: count }, (_, i) => {
    const t = (i + 0.5) / count;
    return {
      p: [a[0] + (b[0] - a[0]) * t, sag(t) - 0.14, a[1] + (b[1] - a[1]) * t] as const,
      color: LANTERN_COLORS[(s + i) % LANTERN_COLORS.length]!,
    };
  });
});
const lanternGeometry = () =>
  once('night:lantern', () =>
    merge([
      paint(ball(0.13, 10, 8), '#ffffff', { scale: [1, 1.25, 1], shade: 0 }),
      paint(cyl(0.05, 0.05, 0.04, 8), '#7c2d12', { at: [0, 0.17, 0] }),
      paint(cyl(0.04, 0.04, 0.03, 8), '#7c2d12', { at: [0, -0.17, 0] }),
    ]),
  );

const lightPostParts = () => [
  ...NIGHT_POSTS.map(([x, z]) => paint(cyl(0.05, 0.07, POST_H, 8), DARK_WOOD, { at: [x, POST_H / 2, z] })),
  ...NIGHT_POSTS.map(([x, z]) => paint(ball(0.1, 8, 6), BRASS, { at: [x, POST_H + 0.02, z] })),
];

// ------------------------------------------------------------------ the back wall of the market

const WALL_Z = -4.0;
const WALL_W = NIGHT_DECK.size[0];
const wallParts = () => [
  paint(box(WALL_W, 3.4, 0.3), '#1e2a4a', { at: [0, 1.7, WALL_Z] }),
  paint(box(WALL_W, 0.14, 0.4), '#312e81', { at: [0, 3.45, WALL_Z] }),
  ...Array.from({ length: 6 }, (_, i) => paint(box(0.3, 3.4, 0.4), '#273766', { at: [-4.6 + i * 1.84, 1.7, WALL_Z] })),
];
/** Lit windows of the buildings behind the market, two rows. */
export const WINDOWS: readonly Spot[] = [1.5, 2.55].flatMap((y, row) =>
  Array.from({ length: 9 }, (_, i) => ({ p: [-4.8 + i * 1.2 + (row ? 0.3 : 0), y, WALL_Z + 0.17] as const, color: WINDOW_COLORS[(i + row) % 3]! })),
);
const windowGeometry = () => once('night:window', () => paint(box(0.4, 0.55, 0.04), '#ffffff', { shade: 0 }));

// ------------------------------------------------------------------ the food trucks

const TRUCK_W = 2.3;
const COUNTER_Y = 0.95;

/** A striped awning over a counter: `w` wide, hanging out `d` from `z`, its top edge at `y`, with scalloped bumps along the edge. */
const awning = (w: number, d: number, y: number, z: number, a: string, b: string) => [
  ...Array.from({ length: 8 }, (_, i) => paint(box(w / 8, 0.05, d), i % 2 ? b : a, { rot: [0.3, 0, 0], at: [-w / 2 + (i + 0.5) * (w / 8), y - 0.07, z + d / 2] })),
  ...Array.from({ length: 8 }, (_, i) => paint(ball(0.1, 8, 6), i % 2 ? b : a, { scale: [1.1, 0.7, 0.8], at: [-w / 2 + (i + 0.5) * (w / 8), y - 0.17, z + d] })),
];

/** A truck facing +z with an open front: floor, back and side walls, a roof over the back half and a counter. */
const truckParts = (body: string, trim: string, a: string, b: string) => [
  paint(box(TRUCK_W, 0.2, 1.6), '#1f2937', { at: [0, 0.25, 0] }),
  ...[-1, 1].flatMap((sx) => [-0.45, 0.45].map((z) => paint(cyl(0.3, 0.3, 0.12, 14), '#111827', { rot: [0, 0, HALF], at: [sx * 1.17, 0.3, z] }))),
  ...[-1, 1].flatMap((sx) => [-0.45, 0.45].map((z) => paint(cyl(0.13, 0.13, 0.13, 10), STEEL, { rot: [0, 0, HALF], at: [sx * 1.18, 0.3, z] }))),
  paint(box(TRUCK_W, 1.7, 0.1), body, { at: [0, 1.2, -0.75] }),
  ...[-1, 1].map((sx) => paint(box(0.1, 1.7, 1.6), body, { at: [sx * (TRUCK_W / 2), 1.2, 0] })),
  paint(box(TRUCK_W + 0.1, 0.1, 1.1), trim, { at: [0, 2.1, -0.25] }),
  // the counter, the top of it and the posts that hold the awning
  paint(box(TRUCK_W, COUNTER_Y - 0.35, 0.2), body, { at: [0, (COUNTER_Y + 0.35) / 2, 0.8] }),
  paint(box(TRUCK_W + 0.1, 0.05, 0.45), WOOD, { at: [0, COUNTER_Y + 0.025, 0.85] }),
  ...[-1, 1].map((sx) => paint(box(0.1, 1.15, 0.1), trim, { at: [sx * (TRUCK_W / 2), COUNTER_Y + 0.57, 0.85] })),
  paint(box(TRUCK_W + 0.1, 0.1, 0.1), trim, { at: [0, 2.1, 0.85] }),
  // a griddle on the counter, hot in its middle, and a lamp over the window
  paint(box(0.7, 0.05, 0.4), '#374151', { at: [-0.5, COUNTER_Y + 0.075, 0.85] }),
  ...awning(TRUCK_W + 0.1, 0.3, 2.12, 0.85, a, b),
];

const tacoExtras = () => [
  // a giant taco on the roof: a yellow shell with greens and tomato
  paint(new THREE.CylinderGeometry(0.32, 0.32, 0.7, 14, 1, false, 0, Math.PI), '#facc15', { rot: [HALF, 0, 0], at: [0.7, 2.4, -0.3] }),
  ...[-0.2, 0, 0.2].map((x) => paint(ball(0.09, 8, 6), '#4ade80', { at: [0.7 + x * 0.3, 2.5, -0.3 + x] })),
  paint(ball(0.08, 8, 6), '#ef4444', { at: [0.7, 2.48, -0.28] }),
  // the tray: three tacos and a jar of red sauce
  ...[0.15, 0.45, 0.75].map((x) => paint(new THREE.CylinderGeometry(0.1, 0.1, 0.22, 10, 1, false, 0, Math.PI), '#facc15', { rot: [HALF, 0, 0], at: [x, COUNTER_Y + 0.13, 0.9] })),
  paint(cyl(0.07, 0.07, 0.16, 8), '#dc2626', { at: [-0.95, COUNTER_Y + 0.13, 0.95] }),
  paint(cyl(0.07, 0.07, 0.16, 8), '#65a30d', { at: [-0.8, COUNTER_Y + 0.13, 0.95] }),
];

const noodleExtras = () => [
  // a giant bowl on the roof, noodles piled in it, chopsticks across
  paint(new THREE.SphereGeometry(0.36, 14, 8, 0, Math.PI * 2, HALF, HALF), '#f8fafc', { at: [0.7, 2.5, -0.3] }),
  paint(ring(0.3, 0.05, Math.PI * 2, 14), '#fde68a', { rot: [HALF, 0, 0], at: [0.7, 2.5, -0.3] }),
  paint(ring(0.18, 0.05, Math.PI * 2, 12), '#fcd34d', { rot: [HALF, 0, 0], at: [0.7, 2.56, -0.3] }),
  ...[-0.05, 0.05].map((z) => paint(cyl(0.012, 0.012, 0.7, 5), '#7c2d12', { rot: [0.2, 0, 0.9], at: [0.8, 2.68, -0.3 + z] })),
  // pots on the counter
  ...[0.3, 0.8].map((x) => paint(cyl(0.17, 0.2, 0.22, 12), STEEL, { at: [x, COUNTER_Y + 0.16, 0.85] })),
  ...[0.3, 0.8].map((x) => paint(cyl(0.16, 0.16, 0.02, 12), '#d97706', { at: [x, COUNTER_Y + 0.275, 0.85], shade: 0 })),
  // paper lanterns on the awning posts are the instanced ones; a red one on the roof corner
  paint(ball(0.1, 8, 6), '#ef4444', { scale: [1, 1.25, 1], at: [-0.95, 2.28, 0.6], shade: 0 }),
];

const waffleExtras = () => [
  // a giant waffle on the roof, grid lines and a scoop of ice cream
  paint(box(0.75, 0.1, 0.75), '#d97706', { at: [0.7, 2.2, -0.3] }),
  ...[-0.25, 0, 0.25].flatMap((o) => [
    paint(box(0.77, 0.04, 0.05), '#92400e', { at: [0.7, 2.27, -0.3 + o], shade: 0 }),
    paint(box(0.05, 0.04, 0.77), '#92400e', { at: [0.7 + o, 2.27, -0.3], shade: 0 }),
  ]),
  paint(ball(0.2, 10, 8), '#fbcfe8', { at: [0.7, 2.5, -0.3] }),
  paint(ball(0.07, 8, 6), '#dc2626', { at: [0.7, 2.72, -0.3] }),
  // waffle irons and a stack of waffles on the counter
  ...[0.3, 0.8].map((x) => paint(box(0.3, 0.1, 0.3), '#374151', { at: [x, COUNTER_Y + 0.1, 0.85] })),
  ...[0, 1, 2].map((i) => paint(cyl(0.16, 0.16, 0.035, 12), '#f59e0b', { at: [-0.95, COUNTER_Y + 0.045 + i * 0.04, 0.95] })),
];

// ------------------------------------------------------------------ small stands: the bag, the strawberry waffle

const standParts = (top: string) => [
  ...[-0.28, 0.28].flatMap((x) => [-0.15, 0.15].map((z) => paint(box(0.05, 0.6, 0.05), DARK_WOOD, { at: [x, 0.3, z] }))),
  paint(box(0.8, 0.05, 0.46), top, { at: [0, 0.62, 0] }),
];

/** A paper bag with folded top and a handle: 0.5 tall, on the stand. */
const bagParts = () => [
  ...standParts(WOOD),
  paint(box(0.3, 0.42, 0.2), '#d6a56b', { at: [0, 0.87, 0] }),
  paint(box(0.3, 0.06, 0.2), '#b8844a', { at: [0, 1.1, 0] }),
  paint(ring(0.1, 0.012, Math.PI, 10), '#7c2d12', { at: [0, 1.12, 0] }),
  paint(box(0.2, 0.12, 0.01), '#dc2626', { at: [0, 0.9, 0.105], shade: 0 }),
];

/** The box of noodles that goes into the bag once the learner picks it. */
const noodleBoxParts = () => [
  paint(box(0.24, 0.2, 0.2), '#fef3c7', { at: [0, 0.1, 0] }),
  paint(ring(0.07, 0.025, Math.PI * 2, 10), '#fcd34d', { rot: [HALF, 0, 0], at: [0, 0.22, 0] }),
  paint(cyl(0.012, 0.012, 0.3, 5), '#7c2d12', { rot: [0, 0, 1.0], at: [0.05, 0.3, 0] }),
];

/** A plate with a strawberry waffle: grid, cream and strawberries. */
const berryParts = () => [
  ...standParts('#fbcfe8'),
  paint(cyl(0.3, 0.26, 0.04, 16), '#ffffff', { at: [0, 0.67, 0] }),
  paint(box(0.4, 0.07, 0.4), '#d97706', { at: [0, 0.73, 0] }),
  ...[-0.1, 0.1].flatMap((o) => [
    paint(box(0.42, 0.03, 0.03), '#92400e', { at: [0, 0.77, o], shade: 0 }),
    paint(box(0.03, 0.03, 0.42), '#92400e', { at: [o, 0.77, 0], shade: 0 }),
  ]),
  paint(ball(0.1, 8, 6), CREAM, { scale: [1.2, 0.7, 1.2], at: [0, 0.82, 0] }),
  ...[[-0.12, 0.08], [0.1, -0.1], [0.13, 0.12], [-0.08, -0.12]].map(([x, z]) =>
    paint(new THREE.ConeGeometry(0.055, 0.1, 8), '#dc2626', { rot: [Math.PI, 0, 0], at: [x!, 0.84, z!] }),
  ),
  paint(ball(0.07, 8, 6), '#dc2626', { at: [0, 0.9, 0] }),
];

/** A cooked taco on a paper plate, for the counter once it is served. */
const servedTacoParts = () => [
  paint(cyl(0.18, 0.16, 0.025, 12), '#ffffff', { at: [0, 0.013, 0] }),
  paint(new THREE.CylinderGeometry(0.11, 0.11, 0.24, 10, 1, false, 0, Math.PI), '#facc15', { rot: [HALF, 0, 0], at: [0, 0.12, 0] }),
  paint(ball(0.06, 8, 6), '#4ade80', { at: [0, 0.19, 0] }),
];

// ------------------------------------------------------------------ the communal tables, in town and here

const tableParts = () => [
  paint(box(1.3, 0.07, 0.7), '#c8935a', { at: [0, 0.78, 0] }),
  ...[-0.55, 0.55].flatMap((x) => [-0.25, 0.25].map((z) => paint(box(0.07, 0.78, 0.07), DARK_WOOD, { at: [x, 0.39, z] }))),
  paint(box(1.3, 0.05, 0.12), '#dc2626', { at: [0, 0.82, 0], shade: 0 }),
];
const benchGeometry = () => once('night:bench', () => merge([
  paint(box(1.3, 0.07, 0.28), '#a9774a', { at: [0, 0.45, 0] }),
  ...[-0.5, 0.5].map((x) => paint(box(0.07, 0.45, 0.22), DARK_WOOD, { at: [x, 0.22, 0] })),
]));
export const BENCHES: readonly Spot[] = NIGHT_TABLES.flatMap(([x, z]) => [-0.65, 0.65].map((o) => ({ p: [x, 0, z + o] as const, color: '#ffffff' })));
const bowlGeometry = () => once('night:bowl', () => merge([
  paint(new THREE.SphereGeometry(0.1, 10, 6, 0, Math.PI * 2, HALF, HALF), '#ffffff', { shade: 0.1 }),
  paint(ring(0.06, 0.02, Math.PI * 2, 10), '#fcd34d', { rot: [HALF, 0, 0], at: [0, -0.005, 0], shade: 0 }),
]));
export const BOWLS: readonly Spot[] = NIGHT_TABLES.flatMap(([x, z], i) =>
  [-0.4, -0.13, 0.14, 0.41].map((o, j) => ({ p: [x + o, 0.9, z + (j % 2 ? 0.1 : -0.1)] as const, color: ['#f8fafc', '#fecaca', '#bbf7d0', '#fde68a'][(i + j) % 4]! })),
);

const gateParts = () => [
  ...[-0.62, 0.62].map((x) => paint(box(0.12, 1.5, 0.12), DARK_WOOD, { at: [x, 0.75, 0] })),
  paint(box(1.5, 0.4, 0.1), '#312e81', { at: [0, 1.55, 0] }),
  paint(box(1.6, 0.06, 0.14), '#dc2626', { at: [0, 1.78, 0] }),
  ...[-0.5, -0.25, 0, 0.25, 0.5].map((x, i) => paint(ball(0.09, 8, 6), LANTERN_COLORS[i]!, { scale: [1, 1.25, 1], at: [x, 1.25, 0.04], shade: 0 })),
];

export const NIGHT_GEOMETRY = {
  truckTaco: () => [...truckParts('#f97316', '#9a3412', '#16a34a', CREAM), ...tacoExtras()],
  truckNoodles: () => [...truckParts('#dc2626', '#7f1d1d', '#fde047', '#1f2937'), ...noodleExtras()],
  truckWaffle: () => [...truckParts('#ec4899', '#9d174d', '#fbcfe8', CREAM), ...waffleExtras()],
  bag: bagParts,
  noodleBox: noodleBoxParts,
  berry: berryParts,
  servedTaco: servedTacoParts,
  table: tableParts,
  lightPosts: lightPostParts,
  wall: wallParts,
  gate: gateParts,
} as const;

type GeometryKey = keyof typeof NIGHT_GEOMETRY;
const geometryOf = (kind: GeometryKey) => once(`night:${kind}`, () => merge(NIGHT_GEOMETRY[kind]()));

export function NightProp({ kind }: { kind: GeometryKey }) {
  return <mesh geometry={geometryOf(kind)} material={toyMaterial()} castShadow receiveShadow />;
}

/** A sign over a stall: coloured plate, bold words. */
export function StallSign({ text, color, width = 1.5, position, size = 40 }: { text: string; color: string; width?: number; position: [number, number, number]; size?: number }) {
  const texture = signTexture(`night:sign:${text}`, 256, 72, (c) => {
    c.fillStyle = color;
    c.fillRect(0, 0, 256, 72);
    write(c, text, 128, 38, size, '#ffffff');
  });
  return <Sign texture={texture} size={[width, width * (72 / 256)]} fallback={color} position={position} />;
}

// ------------------------------------------------------------------ the three trucks, with chef, steam and sign

const TRUCKS = {
  taco: { kind: 'truckTaco', sign: "LUIS' TACOS", color: '#9a3412' },
  noodles: { kind: 'truckNoodles', sign: "MEI'S NOODLES", color: '#7f1d1d' },
  waffle: { kind: 'truckWaffle', sign: "SAM'S WAFFLES", color: '#9d174d' },
} as const;

const PUFFS = 6;
const dummy = new THREE.Object3D();
/** Steam over the griddle: a few soft puffs that rise, widen and fade out, quicker once the food is served. */
function Steam({ position, fast }: { position: [number, number, number]; fast: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const clock = useRef(0);
  useMapFrame((_, delta) => {
    const mesh = ref.current;
    if (!mesh) return;
    clock.current += Math.min(delta, 0.05) * (fast ? 0.7 : 0.4);
    for (let i = 0; i < PUFFS; i++) {
      const phase = (clock.current + i / PUFFS) % 1;
      dummy.position.set(Math.sin(phase * 5 + i) * 0.08, phase * 0.95, Math.cos(phase * 4 + i) * 0.05);
      dummy.scale.setScalar(0.03 + Math.sin(phase * Math.PI) * 0.09);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, PUFFS]} position={position} raycast={noRaycast} frustumCulled={false}>
      <sphereGeometry args={[1, 8, 6]} />
      <meshBasicMaterial color="#f1f5f9" transparent opacity={0.3} depthWrite={false} />
    </instancedMesh>
  );
}

/** One food truck: its body, steam, name sign, and whoever stands behind the counter (passed as children). */
export function FoodTruck({ id, fast, served, children }: { id: keyof typeof TRUCKS; fast: boolean; served?: boolean; children?: ReactNode }) {
  const { kind, sign, color } = TRUCKS[id];
  return (
    <group>
      <NightProp kind={kind} />
      <StallSign text={sign} color={color} width={1.7} size={34} position={[0, 2.45, 0.915]} />
      {children}
      <Steam position={[-0.5, COUNTER_Y + 0.12, 0.85]} fast={fast} />
      {served && (
        <group position={[-0.5, COUNTER_Y + 0.05, 1.0]}>
          <NightProp kind="servedTaco" />
        </group>
      )}
    </group>
  );
}

/** The paper bag on its stand, with the noodles in it once they are packed. */
export function BagStand({ packed }: { packed: boolean }) {
  return (
    <group>
      <NightProp kind="bag" />
      <StallSign text="TAKE AWAY" color="#b45309" width={0.8} size={34} position={[0, 0.34, 0.235]} />
      {packed && (
        <group position={[0.22, 0.65, 0.05]}>
          <NightProp kind="noodleBox" />
        </group>
      )}
    </group>
  );
}

export function BerryStand() {
  return (
    <group>
      <NightProp kind="berry" />
      <StallSign text="STRAWBERRY" color="#be185d" width={0.8} size={30} position={[0, 0.34, 0.235]} />
    </group>
  );
}

// ------------------------------------------------------------------ the market

/** Everything that does not change: the dark ground, pavers, posts, lanterns, the wall with its windows, the tables. */
export function NightGround({ onGroundClick }: { onGroundClick: (e: ThreeEvent<MouseEvent>) => void }) {
  const [w, d] = NIGHT_DECK.size;
  const tableSpots: readonly Spot[] = NIGHT_TABLES.map(([x, z]) => ({ p: [x, 0, z] as const, color: '#ffffff' }));
  return (
    <>
      <mesh position={[0, -0.25, 0]} receiveShadow onClick={onGroundClick}>
        <boxGeometry args={[40, 0.5, 40]} />
        <meshStandardMaterial color="#171d36" roughness={0.95} />
      </mesh>
      <mesh position={[NIGHT_DECK.at[0], -0.01, NIGHT_DECK.at[1]]} receiveShadow onClick={onGroundClick}>
        <boxGeometry args={[w, 0.06, d]} />
        <meshStandardMaterial color="#262b47" roughness={0.9} />
      </mesh>
      <Instances geometry={paverGeometry()} material={toyMaterial()} spots={PAVERS} shadow />
      <mesh geometry={geometryOf('wall')} material={toyMaterial()} castShadow raycast={noRaycast} />
      <Instances geometry={windowGeometry()} material={toyMaterial('glow')} spots={WINDOWS} />
      <mesh geometry={geometryOf('lightPosts')} material={toyMaterial()} castShadow raycast={noRaycast} />
      <Instances geometry={lanternGeometry()} material={toyMaterial('glow')} spots={LANTERNS} />
      {tableSpots.map(({ p }) => (
        <group key={p.join()} position={[...p]}>
          <NightProp kind="table" />
        </group>
      ))}
      <Instances geometry={benchGeometry()} material={toyMaterial()} spots={BENCHES} shadow />
      <Instances geometry={bowlGeometry()} material={toyMaterial()} spots={BOWLS} />
      {/* the warm light of the three trucks on the plaza */}
      {[-3, 0, 3].map((x) => (
        <pointLight key={x} position={[x, 1.7, 1.7]} color="#ffb45e" intensity={2.2} distance={3.6} decay={2} />
      ))}
    </>
  );
}

/** Arch of lanterns south of the town portal. */
export function NightTownGate() {
  const [x, , z] = NIGHT_TOWN_DOOR.position;
  const texture = signTexture('night:town', 512, 112, (c) => {
    c.fillStyle = '#312e81';
    c.fillRect(0, 0, 512, 112);
    write(c, 'NIGHT MARKET 🏮', 256, 58, 52, '#fde68a');
  });
  return (
    <group position={[x, 0.04, z + 0.5]}>
      <mesh geometry={geometryOf('gate')} material={toyMaterial()} castShadow raycast={noRaycast} />
      <Sign texture={texture} size={[1.4, 0.3]} fallback="#312e81" position={[0, 1.55, 0.056]} />
    </group>
  );
}
