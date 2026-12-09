import { useRef } from 'react';
import { type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import {
  HARBOR_BUOYS,
  HARBOR_CRANE,
  HARBOR_PILINGS,
  HARBOR_SAIL_TO_Z,
  HARBOR_SEA_Z,
  HARBOR_SHED,
  HARBOR_TARGETS,
  HARBOR_TOWN_BUILDING,
  HARBOR_TOWN_DOOR,
} from './harborLayout';
import { useMapFrame } from './mapVisibility';
import { Sign, signTexture, write } from './maps/stationSigns';
import { ball, box, cyl, merge, once, paint, ring, toyMaterial } from './toyKit';
import { Scatter } from './wildlifeProps';

const noRaycast = () => null;
const HALF = Math.PI / 2;
const WOOD = '#a9744a';
const DARK_WOOD = '#6b4423';
const IRON = '#374151';
const NAVY = '#1e3a8a';
const SEA = '#1d6fa5';
const FISH_SILVER = '#cbd5e1';

// ------------------------------------------------------------------ boats

const boatParts = (hull: string) => [
  paint(ball(0.5, 16, 10), hull, { scale: [0.66, 0.55, 1.45], at: [0, 0.1, 0], shade: 0.25 }),
  paint(box(0.5, 0.04, 1.2), '#d6b98c', { at: [0, 0.37, 0.02], shade: 0 }),
  paint(box(0.4, 0.28, 0.44), '#f1f5f9', { at: [0, 0.52, 0.32] }),
  paint(box(0.44, 0.05, 0.48), hull, { at: [0, 0.68, 0.32], shade: 0 }),
  paint(cyl(0.025, 0.03, 1.5, 8), DARK_WOOD, { at: [0, 1.1, -0.2] }),
  paint(box(0.02, 0.9, 0.5), '#fff7e6', { at: [0, 1.15, -0.5], shade: 0.05 }),
  paint(box(0.2, 0.1, 0.02), '#facc15', { at: [0.1, 1.8, -0.2], shade: 0 }),
];

/** Pointed at the sea (-z). */
const hullParts = (hull: string) => () => boatParts(hull);

// ------------------------------------------------------------------ the anchor

const anchorParts = () => [
  paint(cyl(0.05, 0.05, 0.9, 8), IRON, { at: [0, 0.55, 0] }),
  paint(ring(0.1, 0.025, Math.PI * 2, 12), IRON, { at: [0, 1.05, 0] }),
  paint(box(0.55, 0.06, 0.06), IRON, { at: [0, 0.88, 0] }),
  paint(ring(0.3, 0.05, Math.PI, 16), IRON, { rot: [0, 0, Math.PI], at: [0, 0.42, 0] }),
  ...[-1, 1].map((s) => paint(box(0.14, 0.05, 0.16), IRON, { rot: [0, 0, s * -0.7], at: [s * 0.3, 0.2, 0] })),
  paint(cyl(0.012, 0.012, 0.6, 5), '#d6b98c', { rot: [HALF, 0, 0], at: [0, 1.05, 0.3] }),
];

// ------------------------------------------------------------------ fish stall

const crateParts = (x: number, y: number) => {
  const planks = [0.12, 0.28, 0.44].map((h) => paint(box(0.5, 0.1, 0.4), h > 0.2 ? DARK_WOOD : WOOD, { at: [x, y + h, 0] }));
  const posts = [-1, 1].flatMap((sx) => [-1, 1].map((sz) => paint(box(0.05, 0.5, 0.05), DARK_WOOD, { at: [x + sx * 0.23, y + 0.25, sz * 0.18], shade: 0 })));
  return [...planks, ...posts];
};

const fishParts = (x: number, y: number, tilt = 0) => [
  paint(ball(0.1, 10, 7), FISH_SILVER, { scale: [1.9, 0.7, 0.8], rot: [0, tilt, 0], at: [x, y, 0] }),
  paint(box(0.08, 0.1, 0.02), '#94a3b8', { rot: [0, tilt, 0], at: [x + 0.2 * Math.cos(tilt), y, -0.2 * Math.sin(tilt)], shade: 0 }),
  paint(ball(0.012, 5, 4), '#111827', { at: [x - 0.14 * Math.cos(tilt), y + 0.03, 0.06 + 0.14 * Math.sin(tilt)], shade: 0 }),
];

const stallParts = () => [
  ...crateParts(-0.5, 0),
  ...crateParts(0.05, 0),
  ...crateParts(0.6, 0),
  // an ice slab over the table
  paint(box(1.6, 0.04, 0.6), '#dbeafe', { at: [0, 0.74, 0], shade: 0 }),
  // an awning on two poles
  ...[-0.8, 0.8].map((x) => paint(cyl(0.03, 0.03, 1.6, 6), DARK_WOOD, { at: [x, 0.8, -0.4] })),
  ...Array.from({ length: 8 }, (_, i) => paint(box(0.2, 0.04, 0.9), i % 2 ? '#f8fafc' : '#0ea5e9', { rot: [0.16, 0, 0], at: [-0.8 + 0.1 + i * 0.2, 1.62, -0.15], shade: 0.05 })),
];

/** The fish on the slab: what the learner takes in the fish step. */
const stallFishParts = () => [
  ...[-0.55, -0.2, 0.15, 0.5].flatMap((x, i) => fishParts(x, 0.8, i * 0.2 - 0.3).map((g) => g.translate(0, 0, i % 2 ? 0.12 : -0.1))),
];

// ------------------------------------------------------------------ the net

const netParts = () => [
  ...[-0.6, 0.6].map((x) => paint(cyl(0.04, 0.045, 1.4, 8), DARK_WOOD, { at: [x, 0.7, 0] })),
  paint(cyl(0.02, 0.02, 1.3, 6), DARK_WOOD, { rot: [0, 0, HALF], at: [0, 1.3, 0] }),
  // a lattice of cord hanging from the top rail
  ...Array.from({ length: 9 }, (_, i) => paint(box(0.012, 0.9, 0.012), '#d6b98c', { at: [-0.55 + i * 0.1375, 0.8, 0.02], shade: 0 })),
  ...Array.from({ length: 6 }, (_, j) => paint(box(1.1, 0.012, 0.012), '#d6b98c', { at: [0, 0.45 + j * 0.16, 0.02], shade: 0 })),
  ...[-0.4, 0, 0.4].map((x) => paint(ball(0.05, 7, 5), '#f97316', { at: [x, 0.33, 0.04], shade: 0 })),
];

// ------------------------------------------------------------------ the weather board

const boardParts = () => [
  ...[-0.5, 0.5].map((x) => paint(box(0.08, 1.3, 0.08), DARK_WOOD, { at: [x, 0.65, 0] })),
  paint(box(1.1, 0.78, 0.06), '#f8fafc', { at: [0, 1.0, 0], shade: 0.05 }),
  paint(box(1.18, 0.06, 0.09), DARK_WOOD, { at: [0, 1.42, 0] }),
  paint(box(1.18, 0.06, 0.09), DARK_WOOD, { at: [0, 0.58, 0] }),
];

// ------------------------------------------------------------------ quay, crane and shed

const quayParts = () =>
  Array.from({ length: 16 }, (_, i) =>
    paint(box(9.6, 0.02, 0.46), i % 2 ? '#b98a5a' : '#a9744a', { at: [0, 0.01, HARBOR_SEA_Z + 0.25 + i * 0.5], shade: 0 }),
  );

const pilingParts = () => [paint(cyl(0.09, 0.1, 0.9, 8), DARK_WOOD, { at: [0, 0.2, 0] }), paint(ring(0.09, 0.018, Math.PI * 2, 10), '#d6b98c', { rot: [HALF, 0, 0], at: [0, 0.5, 0], shade: 0 })];

const craneBaseParts = () => [
  paint(box(0.7, 0.35, 0.7), IRON, { at: [0, 0.175, 0] }),
  paint(cyl(0.12, 0.16, 2.6, 10), '#f59e0b', { at: [0, 1.65, 0] }),
];

/** The boom swings on top of the mast (local to its pivot at the mast's top). */
const craneBoomParts = () => [
  paint(box(0.14, 0.14, 2.6), '#f59e0b', { at: [0, 0, -0.8] }),
  paint(box(0.3, 0.3, 0.3), IRON, { at: [0, 0, 0.4] }),
  paint(cyl(0.012, 0.012, 1.1, 5), IRON, { at: [0, -0.55, -1.9] }),
  paint(ring(0.07, 0.02, Math.PI * 1.4, 8), IRON, { at: [0, -1.15, -1.9], shade: 0 }),
];

const shedParts = () => {
  const [w, d] = HARBOR_SHED.size;
  return [
    paint(box(w, 1.5, d), '#8b5e3c', { at: [0, 0.75, 0] }),
    ...Array.from({ length: Math.round(w / 0.4) }, (_, i) => paint(box(0.04, 1.5, d + 0.02), DARK_WOOD, { at: [-w / 2 + 0.2 + i * 0.4, 0.75, 0], shade: 0 })),
    paint(box(w + 0.3, 0.08, d + 0.3), '#64748b', { rot: [0, 0, 0.12], at: [0, 1.72, 0] }),
    paint(box(1.0, 1.2, 0.06), '#475569', { at: [0, 0.6, -d / 2 - 0.02] }),
  ];
};

const buoyParts = () => [
  paint(cyl(0.17, 0.17, 0.3, 14), '#ef4444', { at: [0, 0.2, 0] }),
  paint(cyl(0.175, 0.175, 0.1, 14), '#f8fafc', { at: [0, 0.2, 0], shade: 0 }),
  paint(ring(0.07, 0.018, Math.PI * 2, 10), IRON, { rot: [HALF, 0, 0], at: [0, 0.4, 0] }),
];

// ------------------------------------------------------------------ the town gate

const gateParts = () => [
  ...[-0.62, 0.62].map((x) => paint(box(0.12, 1.2, 0.12), DARK_WOOD, { at: [x, 0.6, 0] })),
  paint(box(1.5, 0.36, 0.1), NAVY, { at: [0, 1.28, 0] }),
];

/** A mooring post with a life ring, local to HARBOR_TOWN_BUILDING; its collider is ±0.4 by ±0.2. */
const mooringParts = () => [
  paint(cyl(0.12, 0.16, 0.7, 10), IRON, { at: [0, 0.35, 0] }),
  paint(ring(0.28, 0.07, Math.PI * 2, 16), '#ef4444', { rot: [HALF, 0, 0], at: [0, 0.14, 0] }),
  ...[0, 1, 2, 3].map((i) => paint(box(0.13, 0.08, 0.13), '#f8fafc', { rot: [0, (i * Math.PI) / 2, 0], at: [Math.sin((i * Math.PI) / 2) * 0.28, 0.14, Math.cos((i * Math.PI) / 2) * 0.28], shade: 0 })),
];

export const HARBOR_GEOMETRY = {
  boatBlue: hullParts('#2563eb'),
  boatRed: hullParts('#dc2626'),
  anchor: anchorParts,
  stall: stallParts,
  stallFish: stallFishParts,
  net: netParts,
  board: boardParts,
  quay: quayParts,
  piling: pilingParts,
  craneBase: craneBaseParts,
  craneBoom: craneBoomParts,
  shed: shedParts,
  buoy: buoyParts,
  gate: gateParts,
  mooring: mooringParts,
} as const;

const geometryOf = (kind: keyof typeof HARBOR_GEOMETRY) => once(`harbor:${kind}`, () => merge(HARBOR_GEOMETRY[kind]()));

export function HarborProp({ kind }: { kind: keyof typeof HARBOR_GEOMETRY }) {
  return <mesh geometry={geometryOf(kind)} material={toyMaterial()} castShadow receiveShadow />;
}

/** The anchor, local to its target (on the quay) or to a boat's bow. */
export const anchorGeometry = () => geometryOf('anchor');

// ------------------------------------------------------------------ things that move

/** A boat rocking gently on the water; once `sails`, it slips away to sea. `anchorAboard` hangs the anchor at its bow. */
export function Boat({ color, sails = false, anchorAboard = false, phase = 0 }: { color: 'boatBlue' | 'boatRed'; sails?: boolean; anchorAboard?: boolean; phase?: number }) {
  const ref = useRef<THREE.Group>(null);
  const away = useRef(0);
  useMapFrame(({ clock }, delta) => {
    const g = ref.current;
    if (!g) return;
    const t = clock.elapsedTime + phase;
    away.current = sails ? Math.min(1, away.current + Math.min(delta, 0.05) * 0.18) : away.current;
    const out = away.current * away.current;
    g.position.z = out * (HARBOR_SAIL_TO_Z - HARBOR_TARGETS.boatEast.at[2]);
    g.position.y = Math.sin(t * 1.6) * 0.025;
    g.rotation.z = Math.sin(t * 1.2) * 0.04;
    g.rotation.x = Math.sin(t * 0.9) * 0.02;
  });
  return (
    <group ref={ref}>
      <group scale={1.5}>
        <HarborProp kind={color} />
        {anchorAboard && (
          <group position={[0, 0.43, 0.1]} scale={0.45} rotation={[-HALF, 0, 0]}>
            <mesh geometry={anchorGeometry()} material={toyMaterial()} castShadow raycast={noRaycast} />
          </group>
        )}
      </group>
    </group>
  );
}

/** The crane's boom swings slowly over the quay. */
function Crane() {
  const boom = useRef<THREE.Group>(null);
  useMapFrame(({ clock }) => {
    if (boom.current) boom.current.rotation.y = 0.7 + Math.sin(clock.elapsedTime * 0.3) * 0.35;
  });
  return (
    <group position={[HARBOR_CRANE.at[0], 0, HARBOR_CRANE.at[1]]}>
      <HarborProp kind="craneBase" />
      <group ref={boom} position={[0, 2.9, 0]}>
        <mesh geometry={geometryOf('craneBoom')} material={toyMaterial()} castShadow raycast={noRaycast} />
      </group>
    </group>
  );
}

/** The fish stall; the fish on the slab are gone once the learner has asked for them. */
export function FishStall({ taken }: { taken: boolean }) {
  return (
    <>
      <HarborProp kind="stall" />
      {!taken && <mesh geometry={geometryOf('stallFish')} material={toyMaterial()} castShadow raycast={noRaycast} />}
    </>
  );
}

/** The forecast on its board: a sun, once the learner has read it, otherwise the question marks. */
export function WeatherBoard() {
  const texture = signTexture('harbor:board', 256, 190, (c) => {
    c.fillStyle = '#f8fafc';
    c.fillRect(0, 0, 256, 190);
    write(c, 'FORECAST', 128, 34, 40, NAVY);
    write(c, '☀️', 128, 100, 70, '#f59e0b');
    write(c, 'Sunny · 24°', 128, 160, 34, '#1f2937');
  });
  return (
    <>
      <HarborProp kind="board" />
      <Sign texture={texture} size={[1.04, 0.72]} fallback="#f8fafc" position={[0, 1.0, 0.035]} />
    </>
  );
}

/** The compass rose painted on the planks: N up, E right, S down, W left, as the captain says. */
export function CompassRose() {
  const texture = signTexture('harbor:compass', 256, 256, (c) => {
    c.clearRect(0, 0, 256, 256);
    c.fillStyle = '#f1e7d0';
    c.beginPath();
    c.arc(128, 128, 120, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = NAVY;
    c.lineWidth = 8;
    c.stroke();
    // the four points
    [0, 1, 2, 3].forEach((i) => {
      c.save();
      c.translate(128, 128);
      c.rotate((i * Math.PI) / 2);
      c.fillStyle = i === 0 ? '#dc2626' : NAVY;
      c.beginPath();
      c.moveTo(0, -92);
      c.lineTo(18, 0);
      c.lineTo(-18, 0);
      c.closePath();
      c.fill();
      c.restore();
    });
    write(c, 'N', 128, 26, 40, '#dc2626');
    write(c, 'S', 128, 232, 40, NAVY);
    write(c, 'E', 232, 128, 40, NAVY);
    write(c, 'W', 24, 128, 40, NAVY);
  });
  return <Sign texture={texture} size={[1.3, 1.3]} fallback="#f1e7d0" rotation={[-HALF, 0, 0]} position={[0, 0.04, 0]} />;
}

/** Everything that does not change: sand, sea, quay, pilings, crane, shed and buoys. */
export function HarborGround({ onGroundClick }: { onGroundClick: (e: ThreeEvent<MouseEvent>) => void }) {
  const [sx, sz] = HARBOR_SHED.at;
  return (
    <>
      <mesh position={[0, -0.25, 0]} receiveShadow onClick={onGroundClick}>
        <boxGeometry args={[40, 0.5, 40]} />
        <meshStandardMaterial color="#e4d3a8" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.012, HARBOR_SEA_Z - 4.5]} raycast={noRaycast}>
        <boxGeometry args={[22, 0.024, 9]} />
        <meshPhysicalMaterial color={SEA} roughness={0.12} clearcoat={0.9} />
      </mesh>
      <mesh geometry={geometryOf('quay')} material={toyMaterial()} receiveShadow onClick={onGroundClick} />
      <Scatter geometry={geometryOf('piling')} spots={HARBOR_PILINGS} />
      <Crane />
      <group position={[sx, 0, sz]}>
        <HarborProp kind="shed" />
      </group>
      <Scatter geometry={geometryOf('buoy')} spots={HARBOR_BUOYS} />
    </>
  );
}

/** Arch south of the town portal and a mooring post beside it (that one has a collider). */
export function HarborTownGate() {
  const [x, , z] = HARBOR_TOWN_DOOR.position;
  const texture = signTexture('harbor:town', 512, 112, (c) => {
    c.fillStyle = NAVY;
    c.fillRect(0, 0, 512, 112);
    write(c, 'HARBOR ⚓ MARINA', 256, 58, 52, '#fff7e6');
  });
  return (
    <>
      <group position={[x, 0.04, z + 0.2]}>
        <mesh geometry={geometryOf('gate')} material={toyMaterial()} castShadow raycast={noRaycast} />
        <Sign texture={texture} size={[1.4, 0.3]} fallback={NAVY} position={[0, 1.28, 0.056]} />
      </group>
      <group position={[HARBOR_TOWN_BUILDING[0], 0.04, HARBOR_TOWN_BUILDING[1]]}>
        <mesh geometry={geometryOf('mooring')} material={toyMaterial()} castShadow raycast={noRaycast} />
      </group>
    </>
  );
}
