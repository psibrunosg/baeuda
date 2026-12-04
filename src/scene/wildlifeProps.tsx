import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { useMapFrame } from './mapVisibility';
import { Sign, signTexture, write } from './maps/stationSigns';
import { ball, box, cyl, merge, once, paint, pill, ring, toyMaterial } from './toyKit';
import {
  WILD_ACACIAS,
  WILD_BAMBOO,
  WILD_FENCES,
  WILD_GRASS,
  WILD_RAILS,
  WILD_SHORE_Z,
  WILDLIFE_TOWN_DOOR,
} from './wildlifeLayout';

const noRaycast = () => null;
const HALF = Math.PI / 2;
const WOOD = '#8a5a35';
const DARK_WOOD = '#5b3a24';
const INK = '#1f2937';
const WHITE = '#f8fafc';
const TAWNY = '#e7b24a';
const SPOT = '#8a4b1f';
const GREY = '#94a3b8';
const PINK = '#f472b6';
const LEAF = '#3f6212';

// ------------------------------------------------------------------ animals (local coordinates, facing +x)

/** Four legs at the corners of a `2dx` by `2dz` rectangle. */
const legs = (dx: number, dz: number, h: number, r: number, color: string) =>
  [-dx, dx].flatMap((x) => [-dz, dz].map((z) => paint(cyl(r, r, h, 8), color, { at: [x, h / 2, z] })));

const eyes = (x: number, y: number, z: number, r = 0.03) =>
  [-z, z].map((dz) => paint(ball(r, 8, 6), INK, { at: [x, y, dz], shade: 0 }));

const giraffeParts = () => [
  ...legs(0.27, 0.14, 0.7, 0.055, TAWNY),
  paint(pill(0.23, 0.4), TAWNY, { rot: [0, 0, HALF], at: [0, 0.85, 0] }),
  paint(cyl(0.085, 0.14, 1.0, 10), TAWNY, { rot: [0, 0, -0.28], at: [0.39, 1.38, 0] }),
  paint(pill(0.12, 0.16), TAWNY, { rot: [0, 0, HALF], at: [0.6, 1.88, 0] }),
  ...[-0.06, 0.06].map((z) => paint(cyl(0.022, 0.022, 0.16, 6), SPOT, { at: [0.52, 2.03, z] })),
  ...eyes(0.64, 1.93, 0.11),
  // patches on both flanks and up the neck
  ...[-0.22, 0.22].flatMap((z) =>
    [-0.24, -0.02, 0.2].map((x, i) => paint(ball(0.085, 8, 6), SPOT, { scale: [1, 1, 0.3], at: [x, i === 1 ? 0.78 : 0.91, z] })),
  ),
  ...[1.15, 1.4, 1.62].map((y) => paint(ball(0.06, 8, 6), SPOT, { at: [0.3 + (y - 1.15) * 0.3, y, 0.1] })),
];

const elephantParts = () => [
  ...legs(0.3, 0.2, 0.5, 0.12, GREY),
  paint(ball(0.45, 18, 12), GREY, { scale: [1.2, 0.95, 0.85], at: [-0.05, 0.78, 0] }),
  paint(ball(0.28, 16, 12), GREY, { at: [0.52, 1.0, 0] }),
  ...[-0.3, 0.3].map((z) => paint(ball(0.24, 14, 10), '#a8b4c4', { scale: [0.35, 1.1, 0.9], at: [0.42, 1.0, z] })),
  // the long nose, in two bends
  paint(cyl(0.075, 0.11, 0.45, 10), GREY, { rot: [0, 0, 0.35], at: [0.82, 0.8, 0] }),
  paint(cyl(0.055, 0.075, 0.35, 10), GREY, { rot: [0, 0, -0.1], at: [0.89, 0.46, 0] }),
  ...[-0.13, 0.13].map((z) => paint(cyl(0.01, 0.04, 0.3, 8), WHITE, { rot: [0, 0, -2.2], at: [0.82, 0.74, z] })),
  ...eyes(0.74, 1.1, 0.16),
];

const zebraParts = () => [
  ...legs(0.26, 0.11, 0.5, 0.05, WHITE),
  paint(pill(0.2, 0.4), WHITE, { rot: [0, 0, HALF], at: [0, 0.66, 0] }),
  // the black stripes, around the body and the legs
  ...[-0.24, -0.08, 0.08, 0.24].map((x) =>
    paint(ring(0.202, 0.028, Math.PI * 2, 24), INK, { rot: [0, HALF, 0], at: [x, 0.66, 0], shade: 0 }),
  ),
  ...[-0.26, 0.26].flatMap((x) =>
    [-0.11, 0.11].flatMap((z) => [0.16, 0.34].map((y) => paint(cyl(0.056, 0.056, 0.06, 8), INK, { at: [x, y, z], shade: 0 }))),
  ),
  paint(cyl(0.09, 0.13, 0.4, 10), WHITE, { rot: [0, 0, -0.6], at: [0.42, 0.88, 0] }),
  paint(pill(0.11, 0.17), WHITE, { rot: [0, 0, HALF - 0.3], at: [0.6, 1.0, 0] }),
  paint(ball(0.085, 10, 8), INK, { at: [0.73, 0.95, 0], shade: 0 }),
  paint(box(0.07, 0.42, 0.05), INK, { rot: [0, 0, -0.6], at: [0.35, 0.99, 0], shade: 0 }),
  ...[-0.06, 0.06].map((z) => paint(cyl(0, 0.035, 0.12, 6), INK, { at: [0.55, 1.15, z] })),
  ...eyes(0.64, 1.05, 0.1),
];

/** Sits facing +z. */
const pandaParts = () => [
  paint(ball(0.27, 16, 12), WHITE, { scale: [1, 1.05, 0.9], at: [0, 0.29, 0] }),
  paint(ball(0.21, 16, 12), WHITE, { at: [0, 0.68, 0.02] }),
  ...[-0.16, 0.16].map((x) => paint(ball(0.075, 10, 8), INK, { at: [x, 0.86, 0] })),
  ...[-0.08, 0.08].map((x) => paint(ball(0.055, 10, 8), INK, { scale: [1, 1.25, 0.5], at: [x, 0.7, 0.2], shade: 0 })),
  ...[-0.08, 0.08].map((x) => paint(ball(0.016, 6, 5), WHITE, { at: [x, 0.71, 0.232], shade: 0 })),
  paint(ball(0.035, 8, 6), INK, { at: [0, 0.62, 0.22], shade: 0 }),
  ...[-0.22, 0.22].map((x) => paint(pill(0.075, 0.18), INK, { rot: [0.9, 0, 0], at: [x, 0.4, 0.14] })),
  ...[-0.18, 0.18].map((x) => paint(pill(0.1, 0.12), INK, { rot: [HALF, 0, 0], at: [x, 0.1, 0.22] })),
  // a bamboo snack
  paint(cyl(0.025, 0.025, 0.55, 8), '#65a30d', { rot: [0, 0, 1.1], at: [0, 0.42, 0.3] }),
];

const turtleParts = () => [
  paint(ball(0.3, 18, 12), LEAF, { scale: [1.15, 0.65, 0.95], at: [0, 0.2, 0] }),
  paint(cyl(0.33, 0.33, 0.07, 18), '#a3a635', { scale: [1.1, 1, 0.9], at: [0, 0.14, 0] }),
  ...[-0.16, 0, 0.16].map((x) =>
    paint(ball(0.075, 8, 6), '#65a30d', { scale: [1, 0.35, 1], at: [x, 0.39 - Math.abs(x) * 0.18, 0] }),
  ),
  paint(ball(0.12, 12, 10), '#84cc16', { scale: [1.15, 1, 1], at: [0.42, 0.22, 0] }),
  ...eyes(0.5, 0.27, 0.075, 0.022),
  ...[-0.22, 0.22].flatMap((x) => [-0.24, 0.24].map((z) => paint(pill(0.07, 0.06), '#84cc16', { at: [x, 0.09, z] }))),
];

const flamingo = (x: number, z: number, s: number) =>
  [
    ...[-0.04, 0.04].map((dz) => paint(cyl(0.014, 0.014, 0.45, 6), '#fb7185', { at: [0, 0.22, dz] })),
    paint(ball(0.16, 14, 10), PINK, { scale: [1.35, 0.9, 0.85], at: [0, 0.52, 0] }),
    // the pink wings, lifted off the body
    ...[-0.17, 0.17].map((dz) =>
      paint(ball(0.14, 12, 8), '#ec4899', { scale: [1.3, 0.55, 0.22], rot: [0, 0, 0.35], at: [-0.07, 0.58, dz] }),
    ),
    paint(cyl(0.03, 0.04, 0.34, 8), PINK, { rot: [0, 0, -0.25], at: [0.19, 0.73, 0] }),
    paint(ball(0.07, 10, 8), PINK, { at: [0.24, 0.92, 0] }),
    paint(cyl(0.005, 0.035, 0.13, 8), INK, { rot: [0, 0, -2.0], at: [0.33, 0.89, 0] }),
    ...eyes(0.28, 0.94, 0.055, 0.014),
  ].map((part) => part.scale(s, s, s).translate(x, 0, z));

const flamingoParts = () => [...flamingo(-0.48, 0.05, 0.95), ...flamingo(0.05, -0.18, 1.1), ...flamingo(0.5, 0.12, 0.85)];

const stalk = (x: number, z: number, h: number) => [
  paint(cyl(0.045, 0.05, h, 8), '#65a30d', { at: [x, h / 2, z] }),
  ...[0.35, 0.68].map((k) => paint(cyl(0.058, 0.058, 0.035, 8), LEAF, { at: [x, h * k, z], shade: 0 })),
  ...[-1, 1].map((d) =>
    paint(ball(0.14, 8, 6), '#84cc16', { scale: [1, 0.18, 0.4], rot: [0, 0, d * 0.4], at: [x + d * 0.12, h * 0.95, z] }),
  ),
];

const groveParts = () => [...stalk(-0.28, 0, 1.25), ...stalk(0, -0.14, 1.5), ...stalk(0.26, 0.05, 1.1), ...stalk(0.08, 0.17, 0.85)];

/** Four posts and two rails a side: the safe nest that closes around the turtle. */
const nestParts = () => [
  ...[-0.5, 0.5].flatMap((x) => [-0.38, 0.38].map((z) => paint(box(0.07, 0.3, 0.07), WOOD, { at: [x, 0.15, z] }))),
  ...[-0.38, 0.38].map((z) => paint(box(1.0, 0.05, 0.04), '#d9a066', { at: [0, 0.22, z] })),
  ...[-0.5, 0.5].map((x) => paint(box(0.04, 0.05, 0.76), '#d9a066', { at: [x, 0.22, 0] })),
];

export const WILD_GEOMETRY = {
  giraffe: giraffeParts,
  elephant: elephantParts,
  zebra: zebraParts,
  panda: pandaParts,
  turtle: turtleParts,
  flamingo: flamingoParts,
  bamboo: groveParts,
  nest: nestParts,
} as const;

const geometryOf = (kind: keyof typeof WILD_GEOMETRY) => once(`wild:${kind}`, () => merge(WILD_GEOMETRY[kind]()));

export function WildProp({ kind }: { kind: keyof typeof WILD_GEOMETRY }) {
  return <mesh geometry={geometryOf(kind)} material={toyMaterial()} castShadow receiveShadow />;
}

/** A slow breath and sway, so the animals read as alive. */
export function Alive({ phase, children }: { phase: number; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useMapFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime * 1.6 + phase;
    ref.current.scale.y = 1 + Math.sin(t) * 0.018;
    ref.current.rotation.y = Math.sin(t * 0.5) * 0.06;
  });
  return <group ref={ref}>{children}</group>;
}

/** A post with the animal's picture: no words, so the listening stays the task. */
export function AnimalSign({ icon, position }: { icon: string; position: [number, number, number] }) {
  const texture = signTexture(`wild:${icon}`, 96, 96, (c) => {
    c.fillStyle = '#fef3c7';
    c.fillRect(0, 0, 96, 96);
    write(c, icon, 48, 52, 64, INK);
  });
  return (
    <group position={position}>
      <mesh
        geometry={once('wild:signPost', () => paint(box(0.05, 0.34, 0.05), DARK_WOOD, { at: [0, 0.17, 0] }))}
        material={toyMaterial()}
      />
      <Sign texture={texture} size={[0.26, 0.26]} fallback="#fef3c7" position={[0, 0.42, 0.03]} />
    </group>
  );
}

// ------------------------------------------------------------------ ground, boardwalk, lake, fences and savanna

const acaciaGeometry = () =>
  once('wild:acacia', () =>
    merge([
      paint(cyl(0.09, 0.15, 1.2, 7), DARK_WOOD, { at: [0, 0.6, 0] }),
      paint(ball(0.8, 12, 8), '#6b7f2a', { scale: [1.2, 0.32, 1], at: [0, 1.35, 0], shade: 0.3 }),
      paint(ball(0.5, 12, 8), '#7f9433', { scale: [1.2, 0.35, 1], at: [0.25, 1.55, 0], shade: 0.3 }),
    ]),
  );

const grassGeometry = () =>
  once('wild:grass', () =>
    merge(
      Array.from({ length: 7 }, (_, i) =>
        paint(cyl(0, 0.045, 0.4, 5), '#d4a948', { rot: [(i % 3) * 0.2 - 0.2, 0, (i - 3) * 0.17], at: [(i - 3) * 0.07, 0.19, (i % 2) * 0.1] }),
      ),
    ),
  );

const bambooGeometry = () => once('wild:stalk', () => merge(stalk(0, 0, 1.7)));

const fenceGeometry = () =>
  once('wild:fence', () =>
    merge([
      ...[-0.55, 0.55].map((x) => paint(cyl(0.055, 0.07, 0.6, 7), DARK_WOOD, { at: [x, 0.3, 0] })),
      ...[0.26, 0.48].map((y) => paint(box(1.25, 0.07, 0.05), WOOD, { rot: [0, 0, y > 0.3 ? 0.03 : -0.03], at: [0, y, 0] })),
    ]),
  );

/** [x, z, scale]; with `turn` the third number is the yaw instead. */
export function Scatter({ geometry, spots, turn = false }: { geometry: THREE.BufferGeometry; spots: typeof WILD_GRASS; turn?: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    spots.forEach(([x, z, v], i) => {
      dummy.position.set(x, 0, z);
      dummy.rotation.y = turn ? v : i * 2.4;
      dummy.scale.setScalar(turn ? 1 : v);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [spots, turn]);
  return <instancedMesh ref={ref} args={[geometry, toyMaterial(), spots.length]} castShadow receiveShadow raycast={noRaycast} />;
}

/** Planks flush with the ground (the maps have no floor height), from the way in up to the lake. */
const boardwalkGeometry = () =>
  once('wild:boardwalk', () =>
    merge(
      Array.from({ length: 21 }, (_, i) => {
        const z = 6.7 - i * 0.41;
        // bends from the exit (west) into the middle
        const x = -1.7 * THREE.MathUtils.clamp((z - 3.2) / 2.2, 0, 1);
        return paint(box(1.3, 0.04, 0.37), i % 2 ? '#a9744a' : '#96653f', { at: [x, 0.02, z], shade: 0.15 });
      }),
    ),
  );

export function WildlifeGround({ onGroundClick }: { onGroundClick: (e: ThreeEvent<MouseEvent>) => void }) {
  return (
    <>
      <mesh position={[0, -0.25, 0]} receiveShadow onClick={onGroundClick}>
        <boxGeometry args={[40, 0.5, 40]} />
        <meshStandardMaterial color="#b4a35a" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.008, WILD_SHORE_Z]} raycast={noRaycast} receiveShadow>
        <boxGeometry args={[11.4, 0.016, 0.4]} />
        <meshStandardMaterial color="#d6cab6" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.012, WILD_SHORE_Z - 1.75]} raycast={noRaycast}>
        <boxGeometry args={[11, 0.024, 3.3]} />
        <meshPhysicalMaterial color="#2b7a8c" roughness={0.12} clearcoat={0.9} />
      </mesh>
      <mesh geometry={boardwalkGeometry()} material={toyMaterial()} receiveShadow onClick={onGroundClick} />
      <Scatter geometry={fenceGeometry()} spots={WILD_FENCES} turn />
      <Scatter geometry={fenceGeometry()} spots={WILD_RAILS} turn />
      <Scatter geometry={acaciaGeometry()} spots={WILD_ACACIAS} />
      <Scatter geometry={grassGeometry()} spots={WILD_GRASS} />
      <Scatter geometry={bambooGeometry()} spots={WILD_BAMBOO} />
    </>
  );
}

// ------------------------------------------------------------------ the sanctuary gate, in town

const gateParts = () => [
  ...[-0.72, 0.72].map((x) => paint(box(0.14, 1.2, 0.14), DARK_WOOD, { at: [x, 0.6, 0] })),
  paint(box(1.72, 0.36, 0.1), LEAF, { at: [0, 1.28, 0] }),
  // a little bamboo clump beside the arch
  ...stalk(-1.25, 0, 0.9),
  ...stalk(-1.05, 0.1, 0.65),
];

/** Arch and bamboo behind the town portal. Decoration only: no collider. */
export function WildlifeTownGate() {
  const [x, , z] = WILDLIFE_TOWN_DOOR.position;
  const texture = signTexture('wild:town', 512, 96, (c) => {
    c.fillStyle = LEAF;
    c.fillRect(0, 0, 512, 96);
    write(c, 'WILDLIFE 🦒', 256, 50, 60, '#fff7e6');
  });
  return (
    <group position={[x, 0.04, z - 0.55]}>
      <mesh geometry={once('wild:townGate', () => merge(gateParts()))} material={toyMaterial()} castShadow />
      <Sign texture={texture} size={[1.6, 0.3]} fallback={LEAF} position={[0, 1.28, 0.056]} />
    </group>
  );
}
