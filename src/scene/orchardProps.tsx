import { useRef } from 'react';
import { type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { useMapFrame } from './mapVisibility';
import { Sign, signTexture, write } from './maps/stationSigns';
import {
  ORCHARD_APPLE_ROWS,
  ORCHARD_FENCES,
  ORCHARD_HUB_Y,
  ORCHARD_LEAVES,
  ORCHARD_ORANGE_ROWS,
  ORCHARD_RAILS,
  ORCHARD_TABLE_AT,
  ORCHARD_TOWN_DOOR,
  ORCHARD_WINDMILL_AT,
} from './orchardLayout';
import { ball, box, cyl, merge, once, paint, ring, toyMaterial, type Vec3 } from './toyKit';
import { fruitCrateGeometry, tableGeometry, treeCanopyGeometry, treeTrunkGeometry } from './toyProps';
import { Scatter } from './wildlifeProps';

const noRaycast = () => null;
const HALF = Math.PI / 2;
const WOOD = '#8a5a35';
const DARK_WOOD = '#5b3a24';
const LIGHT_WOOD = '#d9a066';
const APPLE = '#dc2626';
const LEMON = '#fde047';
const ORANGE = '#f97316';
const LEAF = '#3f6212';
const JUICE = '#fb923c';

// ------------------------------------------------------------------ fruit trees

/** Points on the front and top of `treeCanopyGeometry`, so every fruit shows to the camera. */
const FRUIT_SPOTS: readonly Vec3[] = [
  [0, 1.06, 0.36], [-0.4, 0.82, 0.35], [-0.5, 0.76, 0.2], [0.5, 0.86, 0], [0.12, 1.36, 0.19],
  [-0.02, 1.45, 0.05], [0.2, 0.76, 0.45], [0.36, 0.8, 0.36], [-0.32, 1.18, 0.24],
];

const fruitTree = (color: string, stretch = 1) => [
  treeTrunkGeometry().clone(),
  treeCanopyGeometry().clone(),
  ...FRUIT_SPOTS.map((at) => paint(ball(0.075, 8, 6), color, { scale: [stretch, 1, 1], at, shade: 0.25 })),
];

/** A pink crown with white flowers: spring. */
const blossomParts = () => [
  treeTrunkGeometry().clone(),
  ...([[0, 0.95, 0, 0.36], [-0.25, 0.8, 0.12, 0.24], [0.26, 0.84, -0.08, 0.24], [0.03, 1.22, 0, 0.24]] as const).map(
    ([x, y, z, r]) => paint(ball(r, 12, 9), '#f9a8d4', { at: [x, y, z], shade: 0.25 }),
  ),
  ...FRUIT_SPOTS.map((at, i) => paint(ball(0.055, 6, 5), i % 3 ? '#ffffff' : '#fde047', { at, shade: 0 })),
];

// ------------------------------------------------------------------ juice press, windmill, pergola and juice

/** A slatted tub on a stand, with its screw and T handle, and a spout into a cup. */
const pressParts = () => [
  ...[-0.24, 0.24].map((x) => paint(box(0.08, 0.18, 0.4), DARK_WOOD, { at: [x, 0.09, 0] })),
  paint(cyl(0.34, 0.34, 0.08, 16), WOOD, { at: [0, 0.22, 0] }),
  ...Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2;
    return paint(box(0.1, 0.38, 0.04), LIGHT_WOOD, { rot: [0, a, 0], at: [Math.sin(a) * 0.23, 0.45, Math.cos(a) * 0.23] });
  }),
  ...[0.35, 0.56].map((y) => paint(ring(0.255, 0.018, Math.PI * 2, 24), '#4b5563', { rot: [HALF, 0, 0], at: [0, y, 0] })),
  paint(cyl(0.2, 0.2, 0.07, 16), WOOD, { at: [0, 0.66, 0] }),
  paint(cyl(0.045, 0.045, 0.34, 8), '#4b5563', { at: [0, 0.84, 0] }),
  paint(box(0.5, 0.05, 0.05), DARK_WOOD, { at: [0, 0.99, 0] }),
  paint(box(0.06, 0.04, 0.2), '#4b5563', { at: [0, 0.22, 0.38] }),
  paint(cyl(0.07, 0.055, 0.14, 10), JUICE, { at: [0, 0.07, 0.46] }),
];

/** Stone tower, wooden door and cap, and the axle the sails turn on. */
const windmillParts = () => [
  paint(cyl(0.4, 0.56, 1.2, 12), '#b9b2a4', { at: [0, 0.6, 0], shade: 0.3 }),
  // a few proud stones
  ...Array.from({ length: 14 }, (_, i) => {
    const a = ((i % 5) - 2) * 0.5;
    const y = 0.16 + i * 0.07;
    const r = 0.55 - y * 0.13;
    return paint(box(0.18, 0.09, 0.05), i % 2 ? '#9f988b' : '#cdc6b8', { rot: [0, a, 0], at: [Math.sin(a) * r, y, Math.cos(a) * r] });
  }),
  paint(box(0.24, 0.42, 0.08), DARK_WOOD, { at: [0, 0.21, 0.54] }),
  paint(cyl(0.46, 0.46, 0.09, 12), DARK_WOOD, { at: [0, 1.23, 0] }),
  paint(cyl(0, 0.52, 0.5, 12), '#a0522d', { at: [0, 1.52, 0] }),
  paint(cyl(0.05, 0.05, 0.3, 8), DARK_WOOD, { rot: [HALF, 0, 0], at: [0, ORCHARD_HUB_Y, 0.45] }),
];

/** Four lattice sails around the hub, turning in the xy plane. */
const sailParts = () => [
  paint(ball(0.09, 10, 8), DARK_WOOD),
  ...[0, 1, 2, 3].flatMap((i) =>
    [
      paint(box(0.05, 0.85, 0.04), WOOD, { at: [0, 0.45, 0] }),
      paint(box(0.24, 0.62, 0.015), '#fef3c7', { at: [0.13, 0.54, 0], shade: 0 }),
      ...[0.25, 0.45, 0.65, 0.84].map((y) => paint(box(0.27, 0.025, 0.03), WOOD, { at: [0.13, y, 0] })),
    ].map((part) => part.rotateZ(i * HALF + 0.4)),
  ),
];

/** Four posts and open rafters, so the table below stays in view from above. */
const pergolaParts = () => [
  ...[-0.6, 0.6].flatMap((x) => [-0.45, 0.45].map((z) => paint(box(0.09, 1.3, 0.09), WOOD, { at: [x, 0.65, z] }))),
  ...[-0.45, 0.45].map((z) => paint(box(1.45, 0.08, 0.07), DARK_WOOD, { at: [0, 1.33, z] })),
  ...[-0.6, 0.6].map((x) => paint(box(0.06, 0.05, 1.1), WOOD, { at: [x, 1.4, 0] })),
  // vine leaves and grapes along the beams
  ...[-0.55, -0.2, 0.25, 0.6].map((x, i) =>
    paint(ball(0.1, 8, 6), i % 2 ? '#d97706' : '#65a30d', { scale: [1.3, 0.6, 1], at: [x, 1.4, i % 2 ? 0.45 : -0.45] }),
  ),
  ...[-0.4, 0.4].map((x) => paint(ball(0.065, 8, 6), '#7c3aed', { scale: [1, 1.5, 1], at: [x, 1.22, 0.47] })),
];

/** A jug and three glasses; local to the table top. */
const juiceParts = () => [
  paint(cyl(0.085, 0.11, 0.26, 12), JUICE, { at: [0.12, 0.13, -0.1] }),
  paint(cyl(0.095, 0.085, 0.05, 12), '#e0f2fe', { at: [0.12, 0.28, -0.1] }),
  paint(ring(0.065, 0.016, Math.PI * 2, 14), '#e0f2fe', { at: [0.23, 0.16, -0.1] }),
  ...([[0.06, 0.2], [0.27, 0.1], [-0.16, 0.2]] as const).flatMap(([x, z]) => [
    paint(cyl(0.05, 0.04, 0.12, 10), JUICE, { at: [x, 0.06, z], shade: 0 }),
    paint(ring(0.05, 0.007, Math.PI * 2, 14), '#e0f2fe', { rot: [HALF, 0, 0], at: [x, 0.135, z], shade: 0 }),
  ]),
];

/** The arch and a few apples that turn the shop basket into a harvest basket. */
const harvestParts = () => [
  paint(ring(0.3, 0.025, Math.PI, 20), '#9a6534', { scale: [1, 1.7, 1], at: [0, 0.16, 0] }),
  ...[-0.13, 0.02, 0.15].map((x, i) => paint(ball(0.09, 10, 8), APPLE, { at: [x, 0.12, i % 2 ? -0.08 : 0.08] })),
];

export const ORCHARD_GEOMETRY = {
  harvest: harvestParts,
  apple: () => fruitTree(APPLE),
  lemon: () => fruitTree(LEMON, 1.35),
  orange: () => fruitTree(ORANGE),
  blossom: blossomParts,
  press: pressParts,
  windmill: windmillParts,
  sails: sailParts,
  pergola: pergolaParts,
  juice: juiceParts,
} as const;

const geometryOf = (kind: keyof typeof ORCHARD_GEOMETRY) => once(`orchard:${kind}`, () => merge(ORCHARD_GEOMETRY[kind]()));

export function OrchardProp({ kind }: { kind: keyof typeof ORCHARD_GEOMETRY }) {
  return <mesh geometry={geometryOf(kind)} material={toyMaterial()} castShadow receiveShadow />;
}

export function Windmill() {
  const sails = useRef<THREE.Mesh>(null);
  useMapFrame((_, delta) => {
    if (sails.current) sails.current.rotation.z -= Math.min(delta, 0.05) * 0.9;
  });
  return (
    <group position={ORCHARD_WINDMILL_AT}>
      <OrchardProp kind="windmill" />
      <mesh ref={sails} geometry={geometryOf('sails')} material={toyMaterial()} position={[0, ORCHARD_HUB_Y, 0.62]} castShadow />
    </group>
  );
}

/** Pergola, picnic table and two full crates; the juice appears once the visit is done. */
export function PicnicPergola({ juice }: { juice: boolean }) {
  return (
    <group position={ORCHARD_TABLE_AT}>
      <OrchardProp kind="pergola" />
      <mesh geometry={tableGeometry('#c8935a')} material={toyMaterial()} castShadow receiveShadow />
      <mesh geometry={fruitCrateGeometry('apple', APPLE)} material={toyMaterial()} position={[-0.4, 0.1, 0.34]} castShadow />
      <mesh geometry={fruitCrateGeometry('orange', ORANGE)} material={toyMaterial()} position={[0.42, 0.1, -0.3]} castShadow />
      {juice && (
        <group position={[0, 0.74, 0]}>
          <OrchardProp kind="juice" />
        </group>
      )}
    </group>
  );
}

// ------------------------------------------------------------------ ground, path, fences and orchard rows

const leafGeometry = () =>
  once('orchard:leaves', () =>
    merge(
      ([[0, 0, '#c2410c'], [0.17, 0.11, '#d97706'], [-0.09, 0.19, '#a16207']] as const).map(([x, z, color]) =>
        paint(ball(0.07, 6, 4), color, { scale: [1.4, 0.14, 0.9], at: [x, 0.014, z], shade: 0 }),
      ),
    ),
  );

const fenceGeometry = () =>
  once('orchard:fence', () =>
    merge([
      ...[-0.55, 0.55].map((x) => paint(box(0.09, 0.55, 0.09), DARK_WOOD, { at: [x, 0.275, 0] })),
      ...[0.23, 0.43].map((y) => paint(box(1.25, 0.07, 0.04), LIGHT_WOOD, { at: [0, y, 0] })),
    ]),
  );

/** A dirt path flush with the ground, from the way in up to the back fence. */
const pathGeometry = () =>
  once('orchard:path', () =>
    merge(
      Array.from({ length: 21 }, (_, i) => {
        const z = 6.7 - i * 0.41;
        // bends from the exit (west) into the middle
        const x = -1.7 * THREE.MathUtils.clamp((z - 3.2) / 2.2, 0, 1);
        // alternate heights so the overlapping pieces never z-fight
        return paint(box(1.2 + (i % 3) * 0.05, 0.03, 0.43), '#a88455', { at: [x, 0.015 + (i % 2) * 0.002, z], shade: 0 });
      }),
    ),
  );

export function OrchardGround({ onGroundClick }: { onGroundClick: (e: ThreeEvent<MouseEvent>) => void }) {
  return (
    <>
      <mesh position={[0, -0.25, 0]} receiveShadow onClick={onGroundClick}>
        <boxGeometry args={[40, 0.5, 40]} />
        <meshStandardMaterial color="#a39a4e" roughness={0.95} />
      </mesh>
      <mesh geometry={pathGeometry()} material={toyMaterial()} receiveShadow onClick={onGroundClick} />
      <Scatter geometry={leafGeometry()} spots={ORCHARD_LEAVES} />
      <Scatter geometry={fenceGeometry()} spots={ORCHARD_FENCES} turn />
      <Scatter geometry={fenceGeometry()} spots={ORCHARD_RAILS} turn />
      <Scatter geometry={geometryOf('apple')} spots={ORCHARD_APPLE_ROWS} />
      <Scatter geometry={geometryOf('orange')} spots={ORCHARD_ORANGE_ROWS} />
    </>
  );
}

// ------------------------------------------------------------------ the orchard gate, in town

const gateParts = () => [
  ...[-0.72, 0.72].map((x) => paint(box(0.14, 1.2, 0.14), DARK_WOOD, { at: [x, 0.6, 0] })),
  paint(box(1.72, 0.36, 0.1), LEAF, { at: [0, 1.28, 0] }),
  // a little apple tree beside the arch
  ...fruitTree(APPLE).map((part) => part.translate(-1.35, 0, 0)),
];

/** Arch and apple tree behind the town portal. Decoration only: no collider. */
export function OrchardTownGate() {
  const [x, , z] = ORCHARD_TOWN_DOOR.position;
  const texture = signTexture('orchard:town', 512, 96, (c) => {
    c.fillStyle = LEAF;
    c.fillRect(0, 0, 512, 96);
    write(c, 'ORCHARD 🍎', 256, 50, 60, '#fff7e6');
  });
  return (
    <group position={[x, 0.04, z - 0.55]}>
      <mesh geometry={once('orchard:townGate', () => merge(gateParts()))} material={toyMaterial()} castShadow raycast={noRaycast} />
      <Sign texture={texture} size={[1.6, 0.3]} fallback={LEAF} position={[0, 1.28, 0.056]} />
    </group>
  );
}
