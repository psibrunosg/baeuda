import { useRef } from 'react';
import { type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { getCafeTextures } from './cafeTextures';
import {
  DESERT_ARCH_AT,
  DESERT_ARCH_SCALE,
  DESERT_CACTI,
  DESERT_LAGOON_AT,
  DESERT_LAGOON_RADII,
  DESERT_PALMS,
  DESERT_ROCKS,
  DESERT_TENT_AT,
  DESERT_TOWN_DOOR,
} from './desertLayout';
import { useMapFrame } from './mapVisibility';
import { Sign, signTexture, write } from './maps/stationSigns';
import { ball, box, cyl, merge, once, paint, ring, toyMaterial, type Vec3 } from './toyKit';
import { Scatter } from './wildlifeProps';

const noRaycast = () => null;
const HALF = Math.PI / 2;
const SAND = '#e8c88a';
const DARK_SAND = '#c9a46a';
const SANDSTONE = '#d6b98c';
const STONE = '#b7a184';
const WOOD = '#8a5a35';
const DARK_WOOD = '#5b3a24';
const FROND = '#4d7c0f';
const CACTUS = '#5b8a3a';
const BRASS = '#b8860b';

// ------------------------------------------------------------------ palms, cacti and rocks

/** A trunk of rings leaning a little, a crown of drooping fronds and three coconuts. */
const palmParts = () => {
  const top: Vec3 = [0.22, 1.85, 0];
  return [
    ...Array.from({ length: 8 }, (_, i) =>
      paint(cyl(0.085 - i * 0.004, 0.1 - i * 0.004, 0.25, 8), i % 2 ? '#8b6b47' : '#a07c52', {
        at: [(top[0] * (i / 8) ** 1.6), 0.125 + i * 0.23, 0],
        shade: 0.1,
      }),
    ),
    ...Array.from({ length: 7 }, (_, i) =>
      paint(ball(0.1, 8, 6), i % 2 ? FROND : '#65a30d', { scale: [5.5, 0.45, 1.6], rot: [0, 0, -0.42], at: [0.48, -0.12, 0], shade: 0.2 })
        .rotateY((i / 7) * Math.PI * 2 + 0.3)
        .translate(...top),
    ),
    ...[0, 2.1, 4.2].map((a) => paint(ball(0.07, 8, 6), '#6b4423', { at: [top[0] + Math.sin(a) * 0.1, top[1] - 0.1, Math.cos(a) * 0.1] })),
  ];
};

/** A saguaro: a ribbed column with two raised arms. */
const cactusParts = () => [
  paint(cyl(0.12, 0.13, 0.95, 10), CACTUS, { at: [0, 0.475, 0] }),
  paint(ball(0.12, 10, 6), CACTUS, { at: [0, 0.95, 0] }),
  ...([[-1, 0.45, 0.28], [1, 0.6, 0.22]] as const).flatMap(([side, y, h]) => [
    paint(cyl(0.065, 0.065, 0.2, 8), CACTUS, { rot: [0, 0, HALF], at: [side * 0.18, y, 0] }),
    paint(cyl(0.065, 0.065, h, 8), CACTUS, { at: [side * 0.27, y + h / 2, 0] }),
    paint(ball(0.065, 8, 5), CACTUS, { at: [side * 0.27, y + h, 0] }),
  ]),
  // a pink flower on the top
  paint(ball(0.045, 8, 5), '#f472b6', { at: [0, 1.07, 0], shade: 0 }),
];

/** A cluster of two round sandstone rocks. */
const rockParts = () => [
  paint(ball(0.3, 9, 6), '#b45f3c', { scale: [1.2, 0.7, 1], at: [0, 0.12, 0], shade: 0.3 }),
  paint(ball(0.18, 8, 5), '#c98552', { scale: [1.1, 0.8, 1], at: [0.3, 0.06, 0.12], shade: 0.3 }),
];

// ------------------------------------------------------------------ the five mission props

/** A folding crate table with an old map on it: a river, hills and a red cross. */
const mapParts = () => [
  ...[-0.26, 0.26].map((x) => paint(box(0.06, 0.55, 0.36), WOOD, { at: [x, 0.275, 0] })),
  paint(box(0.66, 0.05, 0.46), DARK_WOOD, { at: [0, 0.57, 0] }),
  paint(box(0.6, 0.015, 0.4), '#f5e6c4', { at: [0, 0.6, 0], shade: 0 }),
  ...[-0.18, -0.05, 0.08, 0.2].map((x, i) => paint(box(0.14, 0.004, 0.025), '#38bdf8', { rot: [0, i % 2 ? 0.5 : -0.5, 0], at: [x, 0.61, 0.02 + (i % 2) * 0.03] })),
  ...[[-0.15, -0.1], [-0.04, -0.13], [0.16, 0.1]].map(([x, z]) => paint(cyl(0, 0.05, 0.05, 4), '#a16207', { at: [x!, 0.632, z!] })),
  ...[0.6, -0.6].map((a) => paint(box(0.09, 0.006, 0.02), '#dc2626', { rot: [0, a, 0], at: [0.15, 0.612, -0.1], shade: 0 })),
  // rolled edges
  ...[-0.3, 0.3].map((x) => paint(cyl(0.02, 0.02, 0.42, 8), '#e9d5a8', { rot: [HALF, 0, 0], at: [x, 0.62, 0] })),
];

/** A stone pedestal with a brass compass; the needle is its own mesh. */
const compassParts = () => [
  paint(cyl(0.2, 0.27, 0.55, 10), SANDSTONE, { at: [0, 0.275, 0], shade: 0.3 }),
  paint(cyl(0.28, 0.28, 0.06, 16), STONE, { at: [0, 0.58, 0] }),
  paint(cyl(0.25, 0.25, 0.07, 24), BRASS, { at: [0, 0.645, 0] }),
  paint(cyl(0.215, 0.215, 0.02, 24), '#fffbeb', { at: [0, 0.685, 0], shade: 0 }),
  ...[0, 1, 2, 3].map((i) =>
    paint(box(0.025, 0.006, 0.05), i ? '#334155' : '#dc2626', { at: [Math.sin(i * HALF) * 0.17, 0.698, -Math.cos(i * HALF) * 0.17], shade: 0 }),
  ),
];

const needleParts = () => [
  paint(cyl(0, 0.035, 0.17, 4), '#dc2626', { rot: [-HALF, 0, 0], at: [0, 0, -0.085], shade: 0 }),
  paint(cyl(0, 0.035, 0.17, 4), '#e2e8f0', { rot: [HALF, 0, 0], at: [0, 0, 0.085], shade: 0 }),
  paint(ball(0.025, 8, 6), BRASS),
];

/** Broken columns on a platform, one lintel still standing and a drum fallen in the sand. */
const ruinsParts = () => [
  paint(box(1.0, 0.12, 0.56), STONE, { at: [0, 0.06, 0] }),
  ...([[-0.34, 0.95], [0.02, 0.95], [0.36, 0.55]] as const).flatMap(([x, h]) => [
    paint(cyl(0.09, 0.1, h, 10), SANDSTONE, { at: [x, 0.12 + h / 2, -0.08], shade: 0.25 }),
    paint(box(0.24, 0.06, 0.24), STONE, { at: [x, 0.15 + h, -0.08] }),
  ]),
  paint(box(0.56, 0.14, 0.24), SANDSTONE, { rot: [0, 0, 0.04], at: [-0.16, 1.17, -0.08] }),
  paint(cyl(0.1, 0.1, 0.3, 10), SANDSTONE, { rot: [0, 0.4, HALF], at: [0.3, 0.22, 0.17] }),
  paint(box(0.18, 0.12, 0.14), STONE, { rot: [0, 0.3, 0], at: [-0.35, 0.18, 0.18] }),
];

/** A ring of stones round a little spring, with reeds and a canteen left on the rim. */
const springParts = () => [
  ...Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2;
    return paint(ball(0.09, 8, 5), i % 2 ? STONE : '#cdbb9c', { scale: [1.3, 0.8, 1], at: [Math.sin(a) * 0.44, 0.06, Math.cos(a) * 0.38] });
  }),
  ...[[-0.42, -0.2], [-0.36, -0.3], [0.3, -0.34]].map(([x, z], i) => paint(cyl(0.012, 0.018, 0.42 + i * 0.06, 5), '#65a30d', { at: [x!, 0.22, z!] })),
  // the canteen: a flat round flask with a cap and a strap
  paint(cyl(0.11, 0.11, 0.07, 14), '#64748b', { rot: [HALF, 0, 0], at: [0.5, 0.13, 0.24] }),
  paint(cyl(0.025, 0.025, 0.05, 8), '#1f2937', { at: [0.5, 0.26, 0.24] }),
  paint(ring(0.12, 0.012, Math.PI, 12), '#92400e', { at: [0.5, 0.15, 0.24] }),
];

/** A tall palm, its shade on the sand and a rug to rest in it. */
const shadeParts = () => [
  ...palmParts(),
  paint(cyl(0.6, 0.6, 0.01, 20), '#b89058', { scale: [1, 1, 0.6], at: [-0.1, 0.006, 0.05], shade: 0 }),
  paint(box(0.5, 0.02, 0.34), '#b91c1c', { at: [-0.18, 0.016, 0.1], shade: 0 }),
  ...[-0.12, 0.12].map((z) => paint(box(0.5, 0.022, 0.03), '#fbbf24', { at: [-0.18, 0.017, 0.1 + z], shade: 0 })),
];

// ------------------------------------------------------------------ tent poles and town gate

const tentPoleParts = () => [
  ...[-0.75, 0.75].flatMap((x) => [-0.6, 0.6].map((z) => paint(cyl(0.035, 0.04, 1.05, 6), DARK_WOOD, { at: [x, 0.525, z] }))),
  paint(cyl(0.04, 0.04, 1.55, 6), DARK_WOOD, { at: [0, 0.775, 0] }),
  paint(box(1.3, 0.02, 0.9), '#9a3412', { at: [0, 0.01, 0.15], shade: 0 }),
  ...[0.3, 0.55].map((z) => paint(box(0.34, 0.16, 0.22), '#7c5a3a', { at: [0.4, 0.08, z] })),
];

const canopyGeometry = () =>
  once('desert:canopy', () =>
    merge([
      paint(cyl(0, 1.12, 0.6, 4), '#d97757', { rot: [0, Math.PI / 4, 0], scale: [1, 1, 0.82], at: [0, 1.32, 0], shade: 0.25 }),
      paint(cyl(1.12, 1.12, 0.12, 4), '#f5e6c4', { rot: [0, Math.PI / 4, 0], scale: [1, 1, 0.82], at: [0, 0.96, 0], shade: 0 }),
    ]),
  );

/** Two leaning rock pillars and a lintel, all terracotta. */
const archParts = () => [
  ...([-1, 1] as const).flatMap((side) =>
    [0, 1, 2].map((i) =>
      paint(box(0.9 - i * 0.08, 0.85, 0.95 - i * 0.05), i % 2 ? '#c2703f' : '#b45f3c', {
        rot: [0, 0.08 * side * (i - 1), -0.04 * side],
        at: [side * (1.15 - i * 0.04), 0.425 + i * 0.85, 0],
        shade: 0.3,
      }),
    ),
  ),
  paint(box(3.3, 0.7, 0.9), '#c2703f', { rot: [0, 0, 0.03], at: [0, 2.85, 0], shade: 0.2 }),
  paint(box(2.6, 0.3, 0.75), '#b45f3c', { at: [0, 3.3, 0.02] }),
];

/** Big soft dunes around the yard. */
const duneParts = () =>
  (
    [
      [-7.5, -4.5, 3.6, 0.9], [-1.5, -6.5, 4.2, 1.1], [5.5, -6, 3.8, 1], [-7.8, 3.5, 3.2, 0.8], [9.5, 6, 3, 0.7], [-6, -2.6, 1.8, 0.45], [4.2, -3.2, 1.6, 0.4],
    ] as const
  ).map(([x, z, r, h]) => paint(ball(1, 18, 9), SAND, { scale: [r, h, r * 0.75], at: [x, -0.05, z], shade: 0.18 }));

const gateParts = () => [
  ...[-0.72, 0.72].map((x) => paint(box(0.2, 1.2, 0.2), SANDSTONE, { at: [x, 0.6, 0], shade: 0.3 })),
  paint(box(1.8, 0.38, 0.14), '#c2703f', { at: [0, 1.28, 0] }),
  // a cactus beside the arch
  ...cactusParts().map((part) => part.translate(-1.15, 0, 0)),
];

export const DESERT_GEOMETRY = {
  palm: palmParts,
  cactus: cactusParts,
  rock: rockParts,
  map: mapParts,
  compass: compassParts,
  needle: needleParts,
  ruins: ruinsParts,
  spring: springParts,
  shade: shadeParts,
  tentPoles: tentPoleParts,
  arch: archParts,
  dunes: duneParts,
  gate: gateParts,
} as const;

const geometryOf = (kind: keyof typeof DESERT_GEOMETRY) => once(`desert:${kind}`, () => merge(DESERT_GEOMETRY[kind]()));

export function DesertProp({ kind }: { kind: keyof typeof DESERT_GEOMETRY }) {
  return <mesh geometry={geometryOf(kind)} material={toyMaterial()} castShadow receiveShadow />;
}

// ------------------------------------------------------------------ materials

const waterMaterial = () =>
  once(
    'desert:water',
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#2dd4bf',
        roughness: 0.06,
        metalness: 0.05,
        clearcoat: 1,
        clearcoatRoughness: 0.04,
        transparent: true,
        opacity: 0.86,
      }),
  );

const terracottaMaterial = () =>
  once('desert:terracotta', () => {
    const t = getCafeTextures();
    return new THREE.MeshStandardMaterial({ vertexColors: true, map: t.terracottaColor, bumpMap: t.terracottaBump, bumpScale: 0.03, roughness: 0.9 });
  });

const awningMaterial = () =>
  once(
    'desert:awning',
    () =>
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        side: THREE.DoubleSide,
        roughness: 0.88,
        bumpMap: getCafeTextures().awningBump,
        bumpScale: 0.02,
      }),
  );

// ------------------------------------------------------------------ scene pieces

/** The compass, whose needle settles and wobbles towards north. */
export function DesertCompass() {
  const needle = useRef<THREE.Mesh>(null);
  useMapFrame(({ clock }) => {
    if (needle.current) needle.current.rotation.y = Math.sin(clock.elapsedTime * 1.7) * 0.18;
  });
  return (
    <>
      <DesertProp kind="compass" />
      <mesh ref={needle} geometry={geometryOf('needle')} material={toyMaterial()} position={[0, 0.71, 0]} />
    </>
  );
}

/** The spring: the stone ring, the canteen and a disc of clear water. */
export function DesertSpring() {
  return (
    <>
      <DesertProp kind="spring" />
      <mesh material={waterMaterial()} position={[0, 0.05, 0]} scale={[1, 1, 0.86]} receiveShadow>
        <cylinderGeometry args={[0.4, 0.4, 0.04, 24]} />
      </mesh>
    </>
  );
}

export function CanyonArch() {
  return <mesh geometry={geometryOf('arch')} material={terracottaMaterial()} position={DESERT_ARCH_AT} scale={DESERT_ARCH_SCALE} castShadow receiveShadow />;
}

export function ExpeditionTent() {
  return (
    <group position={DESERT_TENT_AT} rotation={[0, 0.35, 0]}>
      <DesertProp kind="tentPoles" />
      <mesh geometry={canopyGeometry()} material={awningMaterial()} castShadow receiveShadow />
    </group>
  );
}

export function DesertGround({ onGroundClick }: { onGroundClick: (e: ThreeEvent<MouseEvent>) => void }) {
  const [lx, , lz] = DESERT_LAGOON_AT;
  const [rx, rz] = DESERT_LAGOON_RADII;
  return (
    <>
      <mesh position={[0, -0.25, 0]} receiveShadow onClick={onGroundClick}>
        <boxGeometry args={[40, 0.5, 40]} />
        <meshStandardMaterial color={SAND} roughness={0.96} bumpMap={getCafeTextures().plasterBump} bumpScale={0.02} />
      </mesh>
      <mesh geometry={trailGeometry()} material={toyMaterial()} receiveShadow onClick={onGroundClick} />
      <mesh geometry={geometryOf('dunes')} material={toyMaterial()} receiveShadow raycast={noRaycast} />
      {/* the lagoon: a wet sand rim and the turquoise water */}
      <mesh position={[lx, 0.005, lz]} scale={[rx / rz, 1, 1]} receiveShadow raycast={noRaycast}>
        <cylinderGeometry args={[rz * 1.1, rz * 1.1, 0.01, 40]} />
        <meshStandardMaterial color={DARK_SAND} roughness={0.9} />
      </mesh>
      <mesh material={waterMaterial()} position={[lx, 0.02, lz]} scale={[rx / rz, 1, 1]} receiveShadow raycast={noRaycast}>
        <cylinderGeometry args={[rz, rz, 0.02, 40]} />
      </mesh>
      <Scatter geometry={geometryOf('palm')} spots={DESERT_PALMS} />
      <Scatter geometry={geometryOf('cactus')} spots={DESERT_CACTI} />
      <Scatter geometry={geometryOf('rock')} spots={DESERT_ROCKS} />
    </>
  );
}

/** Flat pale stones of the caravan trail, from the way in up to the dune line. */
const trailGeometry = () =>
  once('desert:trail', () =>
    merge(
      Array.from({ length: 21 }, (_, i) => {
        const z = 6.7 - i * 0.41;
        const x = -1.7 * THREE.MathUtils.clamp((z - 3.2) / 2.2, 0, 1);
        return paint(box(1.1 + (i % 3) * 0.06, 0.03, 0.43), '#d8b57c', { at: [x, 0.015 + (i % 2) * 0.002, z], shade: 0 });
      }),
    ),
  );

// ------------------------------------------------------------------ the desert gate, in town

/** Sandstone arch and a cactus behind the town portal. Decoration only: no collider. */
export function DesertTownGate() {
  const [x, , z] = DESERT_TOWN_DOOR.position;
  const texture = signTexture('desert:town', 512, 96, (c) => {
    c.fillStyle = '#c2703f';
    c.fillRect(0, 0, 512, 96);
    write(c, 'DESERT 🌵', 256, 50, 60, '#fff7e6');
  });
  return (
    <group position={[x, 0.04, z - 0.55]}>
      <mesh geometry={geometryOf('gate')} material={toyMaterial()} castShadow raycast={noRaycast} />
      <Sign texture={texture} size={[1.6, 0.3]} fallback="#c2703f" position={[0, 1.28, 0.076]} />
    </group>
  );
}
