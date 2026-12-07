import { useLayoutEffect, useRef } from 'react';
import { type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { getCafeTextures } from './cafeTextures';
import { createMugGeometry } from './cafeGeometries';
import { useMapFrame } from './mapVisibility';
import { Sign, signTexture, write } from './maps/stationSigns';
import {
  BRIDGE_WIDTH,
  bridgeSpan,
  RAINFOREST_BRIDGES,
  RAINFOREST_CANOPY,
  RAINFOREST_CROWNS,
  RAINFOREST_DECKS,
  RAINFOREST_FAR_TREES,
  RAINFOREST_FERNS,
  RAINFOREST_FLOOR_Y,
  RAINFOREST_TABLE_AT,
  RAINFOREST_TOWN_DOOR,
  RAINFOREST_WATERFALL_AT,
  type Deck,
} from './rainforestLayout';
import { ball, box, cyl, merge, once, paint, pill, ring, toyMaterial, type Vec3 } from './toyKit';
import { tableGeometry } from './toyProps';
import { Alive, Scatter } from './wildlifeProps';

const noRaycast = () => null;
const HALF = Math.PI / 2;
const PLANK = '#a8743f';
const WOOD = '#8a5a35';
const DARK_WOOD = '#4a2f1d';
const ROPE = '#c8a26a';
const LEAVES = ['#166534', '#15803d', '#22c55e', '#4d7c0f'] as const;
const FLOOR = RAINFOREST_FLOOR_Y;
const DECKS: readonly Deck[] = Object.values(RAINFOREST_DECKS);

const UP = new THREE.Vector3(0, 1, 0);

/** A round bar from a to b: ropes, rails and braces. */
function beam(a: Vec3, b: Vec3, r: number, color: string) {
  const from = new THREE.Vector3(...a);
  const dir = new THREE.Vector3(...b).sub(from);
  const g = cyl(r, r, dir.length(), 6);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, dir.clone().normalize()));
  g.translate(...from.addScaledVector(dir, 0.5).toArray());
  return paint(g, color, { shade: 0 });
}

/** A leafy clump: a flattened ball with a few smaller ones around it. */
const clump = (x: number, y: number, z: number, r: number, i = 0) => [
  paint(ball(r, 12, 8), LEAVES[i % 4]!, { scale: [1, 0.55, 1], at: [x, y, z], shade: 0.35 }),
  ...[0, 1, 2, 3].map((k) => {
    const a = k * HALF + i;
    return paint(ball(r * 0.55, 10, 7), LEAVES[(i + k + 1) % 4]!, {
      scale: [1, 0.6, 1],
      at: [x + Math.sin(a) * r * 0.75, y + 0.1 * r, z + Math.cos(a) * r * 0.75],
      shade: 0.3,
    });
  }),
];

// ------------------------------------------------------------------ decks and rope bridges

/** Angles (0 = +z) where the bridges meet a deck's rim: the railing opens there. */
function openings(d: Deck): number[] {
  return RAINFOREST_BRIDGES.flatMap((b) => bridgeSpan(b))
    .filter(([x, z]) => Math.abs(Math.hypot(x - d.x, z - d.z) - d.r) < 0.05)
    .map(([x, z]) => Math.atan2(x - d.x, z - d.z))
    // the rope ladder hangs from the landing's south rim
    .concat(d === RAINFOREST_DECKS.ladder ? [0] : []);
}

const angleGap = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

function deckParts(d: Deck) {
  const parts = [
    paint(cyl(d.r, d.r * 0.96, 0.14, 36), PLANK, { at: [d.x, -0.07, d.z], shade: 0.4 }),
    // plank rings and the rim beam
    ...[0.45, 0.72].map((k) => paint(ring(d.r * k, 0.012, Math.PI * 2, 40), WOOD, { rot: [HALF, 0, 0], at: [d.x, 0.001, d.z], shade: 0 })),
    paint(ring(d.r - 0.03, 0.05, Math.PI * 2, 40), DARK_WOOD, { rot: [HALF, 0, 0], at: [d.x, -0.02, d.z] }),
  ];
  if (d.trunk > 0) {
    // braces from under the deck into the trunk
    for (let k = 0; k < 4; k++) {
      const a = k * HALF + 0.4;
      parts.push(
        beam([d.x + Math.sin(a) * d.r * 0.85, -0.12, d.z + Math.cos(a) * d.r * 0.85], [d.x + Math.sin(a) * d.trunk, -1.6, d.z + Math.cos(a) * d.trunk], 0.05, DARK_WOOD),
      );
    }
  } else {
    // stilts down to the forest floor
    for (let k = 0; k < 4; k++) {
      const a = k * HALF + Math.PI / 4;
      parts.push(beam([d.x + Math.sin(a) * d.r * 0.6, -0.1, d.z + Math.cos(a) * d.r * 0.6], [d.x + Math.sin(a) * d.r * 0.7, FLOOR, d.z + Math.cos(a) * d.r * 0.7], 0.08, DARK_WOOD));
    }
  }
  // the railing: posts round the rim with two ropes, open where a bridge comes in
  const open = openings(d);
  const count = Math.max(8, Math.round((Math.PI * 2 * d.r) / 0.6));
  const posts = Array.from({ length: count }, (_, k) => (k / count) * Math.PI * 2).filter(
    (a) => !open.some((o) => angleGap(a, o) < Math.asin(Math.min(1, (BRIDGE_WIDTH * 0.62) / d.r))),
  );
  const rimAt = (a: number, y: number): Vec3 => [d.x + Math.sin(a) * (d.r - 0.05), y, d.z + Math.cos(a) * (d.r - 0.05)];
  for (const [k, a] of posts.entries()) {
    parts.push(beam(rimAt(a, -0.02), rimAt(a, 0.82), 0.03, DARK_WOOD));
    const next = posts[(k + 1) % posts.length]!;
    if (angleGap(a, next) < (Math.PI * 2 * 1.5) / count) {
      for (const y of [0.42, 0.78]) parts.push(beam(rimAt(a, y), rimAt(next, y), 0.016, ROPE));
    }
  }
  return parts;
}

function bridgeParts(bridge: (typeof RAINFOREST_BRIDGES)[number]) {
  const [[x0, z0], [x1, z1]] = bridgeSpan(bridge);
  const length = Math.hypot(x1 - x0, z1 - z0);
  const [ux, uz] = [(x1 - x0) / length, (z1 - z0) / length];
  const [nx, nz] = [-uz * (BRIDGE_WIDTH / 2), ux * (BRIDGE_WIDTH / 2)];
  const sag = (t: number) => Math.sin(Math.PI * t);
  const point = (t: number, side: number, y: number): Vec3 => [x0 + (x1 - x0) * t + nx * side, y, z0 + (z1 - z0) * t + nz * side];
  const parts: THREE.BufferGeometry[] = [];
  const planks = Math.max(2, Math.ceil(length / 0.2));
  for (let k = 0; k < planks; k++) {
    const t = (k + 0.5) / planks;
    parts.push(
      paint(box((length / planks) * 0.82, 0.05, BRIDGE_WIDTH * 0.94), k % 2 ? PLANK : '#9a6634', {
        rot: [0, Math.atan2(-uz, ux), 0],
        at: point(t, 0, -0.03 - 0.04 * sag(t)),
        shade: 0,
      }),
    );
  }
  const segments = Math.max(3, Math.ceil(length / 0.35));
  for (const side of [-1, 1]) {
    for (let k = 0; k < segments; k++) {
      const [ta, tb] = [k / segments, (k + 1) / segments];
      parts.push(beam(point(ta, side, 0.8 - 0.08 * sag(ta)), point(tb, side, 0.8 - 0.08 * sag(tb)), 0.02, ROPE));
      parts.push(beam(point(ta, side, -0.04 - 0.04 * sag(ta)), point(tb, side, -0.04 - 0.04 * sag(tb)), 0.02, ROPE));
      if (k > 0) parts.push(beam(point(ta, side, -0.04 - 0.04 * sag(ta)), point(ta, side, 0.8 - 0.08 * sag(ta)), 0.008, ROPE));
    }
    for (const t of [0, 1]) parts.push(beam(point(t, side, -0.1), point(t, side, 0.92), 0.045, DARK_WOOD));
  }
  return parts;
}

/** The trees the decks ring, from the floor up to their crowns. */
function trunkParts() {
  return DECKS.filter((d) => d.trunk > 0).flatMap((d, i) => {
    const top = d.trunk > 0.6 ? 3.0 : 2.4;
    return [
      paint(cyl(d.trunk * 0.92, d.trunk * 1.2, top - FLOOR, 16), DARK_WOOD, { at: [d.x, (top + FLOOR) / 2, d.z], shade: 0.5 }),
      // buttress roots on the floor
      ...[0, 1, 2, 3, 4].map((k) => {
        const a = (k / 5) * Math.PI * 2 + i;
        return paint(box(0.16, 1.4, d.trunk * 1.6), DARK_WOOD, { rot: [0, a, 0], at: [d.x + Math.sin(a) * d.trunk, FLOOR + 0.7, d.z + Math.cos(a) * d.trunk] });
      }),
      // hanging vines
      ...[0.6, 2.2, 4.1].map((a) => beam([d.x + Math.sin(a) * d.trunk * 1.05, top - 0.2, d.z + Math.cos(a) * d.trunk * 1.05], [d.x + Math.sin(a) * d.trunk * 1.1, -3.5 - a, d.z + Math.cos(a) * d.trunk * 1.1], 0.025, '#3f6212')),
    ];
  });
}

function crownParts() {
  return RAINFOREST_CROWNS.flatMap(([x, y, z, r], i) => {
    const deck = DECKS.filter((d) => d.trunk > 0).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0]!;
    return [beam([deck.x, 2.2, deck.z], [x, y - 0.2, z], deck.trunk * 0.45, DARK_WOOD), ...clump(x, y, z, r * 0.85, i)];
  });
}

// ------------------------------------------------------------------ the forest around: far trees, ferns, canopy, waterfall

const farTreeParts = () => [
  paint(cyl(0.3, 0.45, 10.6, 10), DARK_WOOD, { at: [0, 5.3, 0], shade: 0.5 }),
  ...clump(0, 10.9, 0, 1.3, 1),
];

const fernParts = () =>
  Array.from({ length: 7 }, (_, k) => {
    const a = (k / 7) * Math.PI * 2;
    return paint(ball(0.16, 8, 5), LEAVES[k % 4]!, { scale: [0.9, 0.25, 3], rot: [0.5, a, 0], at: [Math.sin(a) * 0.32, 0.2, Math.cos(a) * 0.32], shade: 0.3 });
  });

const canopyParts = () => clump(0, 0, 0, 0.7, 2);

/** Mossy cliff behind the falls, its top hidden in leaves. */
const cliffParts = () => {
  const [x, , z] = RAINFOREST_WATERFALL_AT;
  return [
    paint(box(4.4, 2.8 - FLOOR, 1.6), '#57534e', { at: [x, (2.8 + FLOOR) / 2, z - 0.95], shade: 0.5 }),
    ...[-1.6, 1.6].map((dx) => paint(box(1.4, 2.4 - FLOOR, 1.3), '#4b5a44', { at: [x + dx, (2.4 + FLOOR) / 2, z - 0.4], shade: 0.5 })),
    ...[-1.7, -0.6, 0.6, 1.7].flatMap((dx, i) => clump(x + dx, 2.9, z - 0.6, 0.75, i)),
    // pool and rocks at the foot of the falls
    paint(cyl(1.6, 1.7, 0.2, 20), '#0e7490', { at: [x, FLOOR + 0.1, z + 0.8], shade: 0 }),
    ...[-1.2, 1.1].map((dx) => paint(ball(0.5, 8, 6), '#78716c', { scale: [1, 0.6, 1], at: [x + dx, FLOOR + 0.2, z + 0.9] })),
  ];
};

const waterParts = () => {
  const [x, , z] = RAINFOREST_WATERFALL_AT;
  return [paint(box(1.5, 2.6 - FLOOR, 0.12), '#7dd3fc', { at: [x, (2.6 + FLOOR) / 2, z], shade: 0 })];
};

// ------------------------------------------------------------------ targets: toucan, monkey, cut tree, climate sign; the station

/** A branch on a post at the deck's rim, for an animal to sit on. */
const perchParts = (y: number) => [
  paint(cyl(0.05, 0.07, y, 8), DARK_WOOD, { at: [0, y / 2, 0] }),
  paint(cyl(0.04, 0.04, 0.6, 8), WOOD, { rot: [0, 0, HALF], at: [0, y, 0] }),
  ...clump(0.3, y + 0.05, -0.05, 0.14, 3),
];

/** Black, with a white throat and the big orange beak, in profile facing east. */
const toucanParts = () => [
  ...perchParts(0.55),
  paint(ball(0.16, 12, 9), '#111827', { scale: [0.9, 1.3, 0.85], at: [-0.03, 0.82, 0] }),
  paint(box(0.12, 0.3, 0.08), '#111827', { rot: [0, 0, 0.35], at: [-0.13, 0.55, 0] }),
  paint(ball(0.12, 12, 9), '#111827', { at: [0.04, 1.06, 0] }),
  paint(ball(0.09, 10, 8), '#fef9c3', { scale: [0.7, 1.1, 1], at: [0.1, 0.96, 0] }),
  paint(ball(0.1, 12, 8), '#f97316', { scale: [2.2, 0.7, 0.65], at: [0.3, 1.06, 0], shade: 0 }),
  paint(ball(0.04, 8, 6), '#111827', { at: [0.5, 1.04, 0], shade: 0 }),
  ...[-1, 1].flatMap((s) => [
    paint(ball(0.035, 8, 6), '#38bdf8', { at: [0.1, 1.1, s * 0.085], shade: 0 }),
    paint(ball(0.017, 6, 5), '#111827', { at: [0.11, 1.1, s * 0.11], shade: 0 }),
  ]),
  paint(ball(0.05, 8, 6), '#dc2626', { at: [-0.05, 0.6, 0.05] }),
];

/** Golden lion tamarin: a gold mane round a dark face, a long tail hanging down. */
const monkeyParts = () => [
  ...perchParts(0.5),
  paint(ball(0.14, 12, 9), '#f59e0b', { scale: [1, 1.2, 0.9], at: [0, 0.68, 0] }),
  paint(ball(0.15, 12, 9), '#d97706', { at: [0, 0.93, 0] }),
  paint(ball(0.08, 10, 8), '#4a2c1a', { scale: [1, 1.1, 0.8], at: [0, 0.92, 0.1] }),
  ...[-1, 1].flatMap((s) => [
    paint(ball(0.018, 6, 5), '#fefce8', { at: [s * 0.03, 0.95, 0.165], shade: 0 }),
    beam([s * 0.1, 0.75, 0.05], [s * 0.16, 0.52, 0.12], 0.03, '#f59e0b'),
  ]),
  beam([-0.05, 0.58, -0.1], [-0.12, 0.2, -0.12], 0.025, '#f59e0b'),
  beam([-0.12, 0.2, -0.12], [-0.05, -0.15, -0.08], 0.022, '#d97706'),
];

/** A tall tree cut down: the sawn top just reaches the walkway; logs lie on the floor. */
const stumpParts = () => [
  paint(cyl(0.42, 0.62, 0.25 - FLOOR, 14), DARK_WOOD, { at: [0, (0.25 + FLOOR) / 2, 0], shade: 0.5 }),
  paint(cyl(0.41, 0.41, 0.04, 20), '#e2b883', { at: [0, 0.27, 0], shade: 0 }),
  ...[0.12, 0.22, 0.32].map((r) => paint(ring(r, 0.008, Math.PI * 2, 24), '#a8743f', { rot: [HALF, 0, 0], at: [0, 0.295, 0], shade: 0 })),
  ...[-1, 1].map((s) => paint(cyl(0.3, 0.3, 2.2, 12), '#6b4a2f', { rot: [0, s * 0.6, HALF], at: [s * 1.1, FLOOR + 0.3, 0.8] })),
];

/** Two posts, a board for the picture and a thermometer at its side. */
const climateParts = () => [
  ...[-0.38, 0.38].map((x) => paint(box(0.07, 1.3, 0.07), DARK_WOOD, { at: [x, 0.65, 0] })),
  paint(box(0.86, 0.62, 0.05), WOOD, { at: [0, 1.0, -0.03] }),
  paint(cyl(0.035, 0.035, 0.5, 8), '#f1f5f9', { at: [0.5, 0.95, 0.02], shade: 0 }),
  paint(cyl(0.02, 0.02, 0.36, 8), '#dc2626', { at: [0.5, 0.92, 0.04], shade: 0 }),
  paint(ball(0.055, 8, 6), '#dc2626', { at: [0.5, 0.7, 0.03], shade: 0 }),
];

/** Rope ladder down from the landing, into the mist. */
const ladderParts = () => {
  const { x, z, r } = RAINFOREST_DECKS.ladder;
  return [
    paint(box(0.5, 0.02, 0.5), '#3f2a1a', { at: [x, 0.004, z], shade: 0 }),
    ...[-0.2, 0.2].map((dx) => beam([x + dx, 0, z + r - 0.05], [x + dx, -6, z + r + 0.1], 0.02, ROPE)),
    ...Array.from({ length: 16 }, (_, k) => paint(box(0.42, 0.04, 0.05), WOOD, { at: [x, -0.3 - k * 0.36, z + r - 0.04 + (k * 0.15) / 16] })),
  ];
};

const notebookParts = () => [
  paint(box(0.24, 0.025, 0.17), '#0f766e', { at: [0.12, 0.755, 0.08] }),
  paint(box(0.2, 0.004, 0.14), '#f8fafc', { at: [0.12, 0.77, 0.08], shade: 0 }),
  paint(createMugGeometry().scale(0.7, 0.7, 0.7), '#e2e8f0', { at: [-0.15, 0.78, 0.12] }),
];

// ------------------------------------------------------------------ butterflies and falling leaves

const butterflyParts = () => [
  ...[-1, 1].flatMap((s) => [
    paint(ball(0.07, 8, 5), '#ffffff', { scale: [1, 0.12, 0.8], at: [s * 0.065, 0, 0.02], shade: 0 }),
    paint(ball(0.05, 8, 5), '#ffffff', { scale: [1, 0.12, 0.8], at: [s * 0.05, 0, -0.06], shade: 0 }),
  ]),
  paint(pill(0.012, 0.09, 6), '#1f2937', { rot: [HALF, 0, 0], shade: 0 }),
];

const leafParts = () => [paint(ball(0.08, 8, 5), '#ffffff', { scale: [1, 0.08, 1.8], shade: 0 })];

// ------------------------------------------------------------------ the gate in town

const gateParts = () => [
  ...[-0.72, 0.72].map((x) => paint(cyl(0.09, 0.12, 1.3, 8), DARK_WOOD, { at: [x, 0.65, 0] })),
  paint(box(1.7, 0.12, 0.12), DARK_WOOD, { at: [0, 1.32, -0.05] }),
  ...[-0.75, 0, 0.75].flatMap((x, i) => clump(x, 1.5, -0.05, 0.32, i)),
  ...[-0.5, 0.45].map((x) => beam([x, 1.3, 0.04], [x + 0.05, 0.55, 0.06], 0.02, '#3f6212')),
];

export const RAINFOREST_GEOMETRY = {
  decks: () => DECKS.flatMap(deckParts),
  bridges: () => RAINFOREST_BRIDGES.flatMap(bridgeParts),
  trunks: trunkParts,
  crowns: crownParts,
  farTree: farTreeParts,
  fern: fernParts,
  canopy: canopyParts,
  cliff: cliffParts,
  water: waterParts,
  toucan: toucanParts,
  monkey: monkeyParts,
  stump: stumpParts,
  climate: climateParts,
  ladder: ladderParts,
  notebook: notebookParts,
  butterfly: butterflyParts,
  leaf: leafParts,
  gate: gateParts,
} as const;

const geometryOf = (kind: keyof typeof RAINFOREST_GEOMETRY) => once(`rainforest:${kind}`, () => merge(RAINFOREST_GEOMETRY[kind]()));

export function RainforestProp({ kind }: { kind: keyof typeof RAINFOREST_GEOMETRY }) {
  return <mesh geometry={geometryOf(kind)} material={toyMaterial()} castShadow receiveShadow />;
}

const barkMaterial = () =>
  once('rainforest:bark', () => {
    const { darkWoodColor, darkWoodBump } = getCafeTextures();
    return new THREE.MeshStandardMaterial({ vertexColors: true, map: darkWoodColor, bumpMap: darkWoodBump, bumpScale: 0.02, roughness: 0.9 });
  });

const mistMaterial = () =>
  once('rainforest:mist', () => new THREE.MeshBasicMaterial({ color: '#dcfce7', transparent: true, opacity: 0.3, depthWrite: false }));

// ------------------------------------------------------------------ animated: waterfall, butterflies, leaves

/** Bright streaks sliding down the falls, and the spray breathing at its foot. */
function Waterfall() {
  const streaks = useRef<THREE.Group>(null);
  const spray = useRef<THREE.Mesh>(null);
  const [x, , z] = RAINFOREST_WATERFALL_AT;
  const height = 2.6 - FLOOR;
  useMapFrame(({ clock }) => {
    const t = clock.elapsedTime;
    streaks.current?.children.forEach((child, i) => {
      child.position.y = 2.6 - ((t * 3.2 + i * 1.37) % height);
    });
    spray.current?.scale.setScalar(1 + Math.sin(t * 3) * 0.08);
  });
  return (
    <group>
      <mesh geometry={geometryOf('cliff')} material={toyMaterial()} receiveShadow raycast={noRaycast} />
      <mesh geometry={geometryOf('water')} material={toyMaterial('glow')} raycast={noRaycast} />
      <group ref={streaks}>
        {Array.from({ length: 12 }, (_, i) => (
          <mesh key={i} position={[x - 0.6 + (i % 6) * 0.24, 0, z + 0.08]} raycast={noRaycast}>
            <boxGeometry args={[0.07, 1.1, 0.02]} />
            <meshBasicMaterial color="#f0f9ff" transparent opacity={0.8} />
          </mesh>
        ))}
      </group>
      <mesh ref={spray} position={[x, FLOOR + 0.5, z + 0.6]} raycast={noRaycast}>
        <sphereGeometry args={[1.1, 14, 10]} />
        <meshBasicMaterial color="#f0f9ff" transparent opacity={0.45} depthWrite={false} />
      </mesh>
    </group>
  );
}

const BUTTERFLY_COLORS = ['#f97316', '#3b82f6', '#facc15', '#ec4899', '#22d3ee', '#a855f7'];
const BUTTERFLY_HOMES: readonly Vec3[] = DECKS.flatMap((d) => [
  [d.x + d.r * 0.9, 1.1, d.z - d.r * 0.4],
  [d.x - d.r * 0.7, 1.4, d.z + d.r * 0.6],
  [d.x, 1.8, d.z - d.r],
]);
const LEAF_COLORS = ['#65a30d', '#15803d', '#ca8a04', '#4d7c0f'];
const LEAF_COUNT = 26;

/** One draw call each: butterflies flutter round the decks, leaves drift down into the mist. */
function Flutter() {
  const butterflies = useRef<THREE.InstancedMesh>(null);
  const leaves = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const color = new THREE.Color();
    BUTTERFLY_HOMES.forEach((_, i) => butterflies.current?.setColorAt(i, color.set(BUTTERFLY_COLORS[i % BUTTERFLY_COLORS.length]!)));
    for (let i = 0; i < LEAF_COUNT; i++) leaves.current?.setColorAt(i, color.set(LEAF_COLORS[i % LEAF_COLORS.length]!));
  }, []);
  const dummy = once('rainforest:dummy', () => new THREE.Object3D());
  useMapFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const fly = butterflies.current;
    if (fly) {
      BUTTERFLY_HOMES.forEach(([x, y, z], i) => {
        const a = t * (0.5 + (i % 3) * 0.12) + i * 1.9;
        dummy.position.set(x + Math.sin(a) * 0.9, y + Math.sin(a * 2.3) * 0.25, z + Math.cos(a * 0.8) * 0.7);
        dummy.rotation.set(0, a + HALF, 0);
        dummy.scale.set(0.25 + 0.75 * Math.abs(Math.sin(t * 11 + i)), 1, 1);
        dummy.updateMatrix();
        fly.setMatrixAt(i, dummy.matrix);
      });
      fly.instanceMatrix.needsUpdate = true;
    }
    const fall = leaves.current;
    if (fall) {
      for (let i = 0; i < LEAF_COUNT; i++) {
        const drop = (t * (0.35 + (i % 4) * 0.08) + i * 0.83) % 9;
        const x = (((i * 0.618) % 1) * 2 - 1) * 5.5;
        const z = (((i * 0.414) % 1) * 2 - 1) * 4.5 + 1.2;
        dummy.position.set(x + Math.sin(t * 0.9 + i) * 0.5, 3 - drop, z + Math.cos(t * 0.7 + i) * 0.4);
        dummy.rotation.set(Math.sin(t * 1.3 + i) * 0.9, t * 0.6 + i, Math.cos(t * 1.1 + i) * 0.6);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        fall.setMatrixAt(i, dummy.matrix);
      }
      fall.instanceMatrix.needsUpdate = true;
    }
  });
  return (
    <>
      {/* they fly far from the origin their bounds are computed at */}
      <instancedMesh ref={butterflies} args={[geometryOf('butterfly'), toyMaterial(), BUTTERFLY_HOMES.length]} frustumCulled={false} raycast={noRaycast} />
      <instancedMesh ref={leaves} args={[geometryOf('leaf'), toyMaterial(), LEAF_COUNT]} frustumCulled={false} raycast={noRaycast} />
    </>
  );
}

// ------------------------------------------------------------------ the whole canopy

/** Decks and bridges take the walk clicks; the floor far below does not. */
export function RainforestWorld({ onGroundClick }: { onGroundClick: (e: ThreeEvent<MouseEvent>) => void }) {
  return (
    <>
      <mesh geometry={geometryOf('decks')} material={toyMaterial()} castShadow receiveShadow onClick={onGroundClick} />
      <mesh geometry={geometryOf('bridges')} material={toyMaterial()} castShadow receiveShadow onClick={onGroundClick} />
      <mesh geometry={geometryOf('trunks')} material={barkMaterial()} castShadow receiveShadow raycast={noRaycast} />
      <mesh geometry={geometryOf('crowns')} material={toyMaterial()} castShadow raycast={noRaycast} />
      <mesh geometry={geometryOf('ladder')} material={toyMaterial()} raycast={noRaycast} />
      <group position={RAINFOREST_TABLE_AT}>
        <mesh geometry={tableGeometry('#c8935a')} material={toyMaterial()} castShadow receiveShadow raycast={noRaycast} />
        <mesh geometry={geometryOf('notebook')} material={toyMaterial()} castShadow raycast={noRaycast} />
      </group>
      <group position={[0, -0.3, 0]}>
        <Scatter geometry={geometryOf('canopy')} spots={RAINFOREST_CANOPY} />
      </group>

      {/* far below: the floor, ferns, the tall trees and two layers of mist */}
      <group position={[0, FLOOR, 0]}>
        <mesh position={[0, -0.25, 0]} receiveShadow raycast={noRaycast}>
          <boxGeometry args={[60, 0.5, 60]} />
          <meshStandardMaterial color="#1f3b24" roughness={0.95} />
        </mesh>
        <Scatter geometry={geometryOf('fern')} spots={RAINFOREST_FERNS} />
        <Scatter geometry={geometryOf('farTree')} spots={RAINFOREST_FAR_TREES} />
      </group>
      {[-2.6, -5.4].map((y) => (
        <mesh key={y} position={[0, y, 0]} rotation={[-HALF, 0, 0]} material={mistMaterial()} raycast={noRaycast}>
          <planeGeometry args={[60, 60]} />
        </mesh>
      ))}
      <Waterfall />
      <Flutter />
    </>
  );
}

export function Toucan() {
  return (
    <Alive phase={0.7}>
      <RainforestProp kind="toucan" />
    </Alive>
  );
}

export function Monkey() {
  return (
    <Alive phase={2.1}>
      <RainforestProp kind="monkey" />
    </Alive>
  );
}

export function Stump() {
  return <mesh geometry={geometryOf('stump')} material={barkMaterial()} castShadow receiveShadow />;
}

/** Sun, 30 °C and rain: the climate of the rainforest, in pictures and a few words. */
export function ClimateSign() {
  const texture = signTexture('rainforest:climate', 256, 184, (c) => {
    c.fillStyle = '#fef3c7';
    c.fillRect(0, 0, 256, 184);
    write(c, 'CLIMATE', 128, 40, 36, '#7c2d12');
    write(c, '☀️ 30°C', 128, 104, 44, '#1f2937');
    write(c, '🌧️ 🌧️ 🌧️', 128, 160, 40, '#1f2937');
  });
  return (
    <>
      <RainforestProp kind="climate" />
      <Sign texture={texture} size={[0.78, 0.56]} fallback="#fef3c7" position={[0, 1.0, 0]} />
    </>
  );
}

/** Arch of leaves behind the town portal. Decoration only: no collider. */
export function RainforestTownGate() {
  const [x, , z] = RAINFOREST_TOWN_DOOR.position;
  const texture = signTexture('rainforest:town', 512, 96, (c) => {
    c.fillStyle = '#166534';
    c.fillRect(0, 0, 512, 96);
    write(c, 'RAINFOREST 🦜', 256, 50, 56, '#fff7e6');
  });
  return (
    <group position={[x, 0.04, z - 0.55]}>
      <mesh geometry={geometryOf('gate')} material={toyMaterial()} castShadow raycast={noRaycast} />
      <Sign texture={texture} size={[1.6, 0.3]} fallback="#166534" position={[0, 1.2, 0.08]} />
    </group>
  );
}
