import { useLayoutEffect, useRef } from 'react';
import { type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import {
  CASTLE_FLAGS,
  CASTLE_GATE_X,
  CASTLE_MERLONS,
  CASTLE_MOAT_Z,
  CASTLE_ROCKS,
  CASTLE_TARGETS,
  CASTLE_TORCHES,
  CASTLE_TOWN_BUILDING,
  CASTLE_TOWN_DOOR,
  CASTLE_WALL_Z,
} from './castleLayout';
import { useMapFrame } from './mapVisibility';
import { Sign, signTexture, write } from './maps/stationSigns';
import { ball, box, cyl, merge, once, paint, tile, toyMaterial } from './toyKit';

const noRaycast = () => null;
const HALF = Math.PI / 2;
const STONE = '#a8a29e';
const LIGHT_STONE = '#c9c3b8';
const DARK_STONE = '#78716c';
const WOOD = '#8b5e3c';
const DARK_WOOD = '#5b3a1e';
const GOLD = '#facc15';
const RED = '#b91c1c';
const NAVY = '#1e3a8a';
const WALL_H = 1.6;
const GATE_HALF = 0.95;
const TOWER_AT = CASTLE_TARGETS.tower.at;
const TOWER_H = 3.0;

// ------------------------------------------------------------------ the curtain wall and the gatehouse

const wallParts = () => {
  const left = CASTLE_GATE_X - GATE_HALF;
  const right = CASTLE_GATE_X + GATE_HALF;
  const run = (from: number, to: number) => [
    paint(box(to - from, WALL_H, 0.8), STONE, { at: [(from + to) / 2, WALL_H / 2, CASTLE_WALL_Z] }),
    // courses of stone on the face
    ...[0.4, 0.8, 1.2].map((y) => paint(box(to - from, 0.025, 0.02), DARK_STONE, { at: [(from + to) / 2, y, CASTLE_WALL_Z + 0.41], shade: 0 })),
    paint(box(to - from, 0.1, 0.9), LIGHT_STONE, { at: [(from + to) / 2, WALL_H + 0.05, CASTLE_WALL_Z], shade: 0.05 }),
  ];
  const side = (x: number) => [
    paint(box(0.7, 2.3, 1.0), LIGHT_STONE, { at: [x, 1.15, CASTLE_WALL_Z] }),
    paint(box(0.82, 0.14, 1.12), DARK_STONE, { at: [x, 2.37, CASTLE_WALL_Z], shade: 0 }),
    ...[-0.26, 0, 0.26].map((dx) => paint(box(0.2, 0.2, 0.2), LIGHT_STONE, { at: [x + dx, 2.54, CASTLE_WALL_Z + 0.4], shade: 0 })),
  ];
  return [
    ...run(-8.4, left - 0.35),
    ...run(right + 0.35, 8.4),
    ...side(left - 0.0),
    ...side(right + 0.0),
    // lintel, the dark doorway behind the bridge and the portcullis bars
    paint(box(GATE_HALF * 2 + 0.3, 0.5, 0.9), STONE, { at: [CASTLE_GATE_X, 1.65, CASTLE_WALL_Z] }),
    paint(box(GATE_HALF * 2 - 0.3, 1.4, 0.6), '#1f2937', { at: [CASTLE_GATE_X, 0.7, CASTLE_WALL_Z - 0.1], shade: 0 }),
    ...[-0.5, -0.25, 0, 0.25, 0.5].map((dx) => paint(box(0.04, 1.3, 0.04), '#374151', { at: [CASTLE_GATE_X + dx, 0.75, CASTLE_WALL_Z + 0.2], shade: 0 })),
  ];
};

const merlonParts = () => [paint(box(0.5, 0.3, 0.7), LIGHT_STONE, { at: [0, WALL_H + 0.25, 0], shade: 0.05 })];

// ------------------------------------------------------------------ the tower

const towerParts = () => [
  paint(cyl(0.8, 0.88, TOWER_H, 14), STONE, { at: [0, TOWER_H / 2, 0] }),
  ...[0.6, 1.2, 1.8, 2.4].map((y) => paint(cyl(0.835, 0.835, 0.025, 14), DARK_STONE, { at: [0, y, 0], shade: 0 })),
  paint(cyl(0.98, 0.9, 0.3, 14), LIGHT_STONE, { at: [0, TOWER_H + 0.1, 0] }),
  // pointed roof on top
  paint(cyl(0, 0.95, 0.95, 14), '#9a3412', { at: [0, TOWER_H + 0.7, 0] }),
  // arrow slits and a lookout window facing the courtyard (+z)
  ...[0.9, 1.7].map((y) => paint(box(0.08, 0.34, 0.06), '#1f2937', { at: [0, y, 0.82], shade: 0 })),
  paint(box(0.34, 0.4, 0.06), '#1f2937', { at: [0, 2.55, 0.8], shade: 0 }),
  paint(box(0.44, 0.06, 0.1), DARK_STONE, { at: [0, 2.32, 0.82], shade: 0 }),
  // the pole for the flag
  paint(cyl(0.02, 0.02, 0.9, 6), DARK_WOOD, { at: [0, TOWER_H + 1.65, 0] }),
];

// ------------------------------------------------------------------ the drawbridge

/** Local to its hinge at the foot of the gate, lying toward +z; the deck is 1.3 long. */
const bridgeParts = () => [
  paint(box(1.35, 0.09, 1.3), '#a9744a', { at: [0, 0.045, 0.65], shade: 0.05 }),
  ...Array.from({ length: 7 }, (_, i) => paint(box(1.35, 0.025, 0.04), DARK_WOOD, { at: [0, 0.1, 0.1 + i * 0.18], shade: 0 })),
  ...[-0.66, 0.66].map((x) => paint(box(0.06, 0.1, 1.3), DARK_WOOD, { at: [x, 0.12, 0.65], shade: 0 })),
];

// ------------------------------------------------------------------ the king and the queen

const pedestalParts = () => [
  paint(box(0.62, 0.3, 0.52), DARK_STONE, { at: [0, 0.15, 0] }),
  paint(box(0.5, 0.1, 0.42), LIGHT_STONE, { at: [0, 0.35, 0], shade: 0 }),
];

const kingParts = () => [
  ...pedestalParts(),
  // a broad robe, a belt, a big beard and a plain crown
  paint(cyl(0.2, 0.3, 0.7, 12), '#cbd5e1', { at: [0, 0.75, 0] }),
  paint(box(0.34, 0.05, 0.3), GOLD, { at: [0, 0.78, 0], shade: 0 }),
  paint(ball(0.15, 12, 9), '#d6d3d1', { at: [0, 1.28, 0] }),
  paint(ball(0.13, 10, 8), '#f1f5f9', { scale: [1, 1.3, 0.8], at: [0, 1.08, 0.08] }),
  paint(cyl(0.14, 0.12, 0.1, 10), GOLD, { at: [0, 1.46, 0], shade: 0 }),
  ...[0, 1, 2, 3, 4].map((i) => paint(cyl(0, 0.03, 0.1, 5), GOLD, { at: [Math.sin((i / 5) * Math.PI * 2) * 0.12, 1.56, Math.cos((i / 5) * Math.PI * 2) * 0.12], shade: 0 })),
  // a sword held in front, point down
  paint(box(0.05, 0.7, 0.02), '#e5e7eb', { at: [0.22, 0.75, 0.2], shade: 0 }),
  paint(box(0.2, 0.05, 0.04), GOLD, { at: [0.22, 1.12, 0.2], shade: 0 }),
];

const queenParts = () => [
  ...pedestalParts(),
  // a long flowing gown, a slim waist and a tall crown
  paint(cyl(0.12, 0.34, 0.75, 14), '#fbcfe8', { at: [0, 0.78, 0] }),
  paint(cyl(0.11, 0.12, 0.05, 10), GOLD, { at: [0, 1.06, 0], shade: 0 }),
  paint(ball(0.13, 12, 9), '#f5d7c3', { at: [0, 1.28, 0] }),
  paint(ball(0.15, 10, 8), '#92400e', { scale: [1, 1.1, 0.9], at: [0, 1.25, -0.05] }),
  paint(cyl(0.1, 0.13, 0.22, 10), GOLD, { at: [0, 1.5, 0], shade: 0 }),
  ...[0, 1, 2].map((i) => paint(ball(0.025, 6, 5), '#ef4444', { at: [Math.sin((i / 3) * Math.PI * 2) * 0.1, 1.55, Math.cos((i / 3) * Math.PI * 2) * 0.1], shade: 0 })),
];

// ------------------------------------------------------------------ the wishing well

const wellParts = () => [
  paint(cyl(0.46, 0.5, 0.5, 16), STONE, { at: [0, 0.25, 0] }),
  paint(cyl(0.36, 0.36, 0.04, 16), '#1d6fa5', { at: [0, 0.45, 0], shade: 0 }),
  paint(cyl(0.5, 0.5, 0.07, 16), LIGHT_STONE, { at: [0, 0.52, 0], shade: 0 }),
  ...[-0.42, 0.42].map((x) => paint(box(0.06, 1.0, 0.06), DARK_WOOD, { at: [x, 1.0, 0] })),
  paint(cyl(0.025, 0.025, 0.94, 6), DARK_WOOD, { rot: [0, 0, HALF], at: [0, 1.38, 0] }),
  ...[-1, 1].map((s) => paint(box(0.62, 0.05, 0.9), '#9a3412', { rot: [0, 0, s * 0.5], at: [s * 0.27, 1.55, 0], shade: 0.05 })),
  paint(cyl(0.1, 0.08, 0.14, 8), WOOD, { at: [0.0, 1.0, 0.0] }),
  paint(cyl(0.008, 0.008, 0.4, 4), '#d6b98c', { at: [0, 1.2, 0], shade: 0 }),
];

// ------------------------------------------------------------------ stones

/** A pile of cut stone blocks, with the biggest one on top: what the learner taps for "stone". */
const stoneParts = () => [
  paint(tile(0.8, 0.28, 0.55, 0.04), STONE, { at: [-0.08, 0.14, 0] }),
  paint(tile(0.5, 0.26, 0.45, 0.04), DARK_STONE, { rot: [0, 0.4, 0], at: [0.32, 0.13, 0.1] }),
  paint(tile(0.55, 0.3, 0.4, 0.04), LIGHT_STONE, { rot: [0, -0.2, 0], at: [-0.12, 0.43, 0] }),
];

const rockParts = () => [paint(ball(0.2, 7, 5), STONE, { scale: [1.3, 0.7, 1], at: [0, 0.1, 0] })];

// ------------------------------------------------------------------ plaque

const plaqueParts = () => [
  ...[-0.5, 0.5].map((x) => paint(box(0.08, 0.9, 0.08), DARK_WOOD, { at: [x, 0.45, 0] })),
  paint(box(1.18, 0.7, 0.07), '#d6cdbd', { at: [0, 0.95, 0], shade: 0.05 }),
  paint(box(1.26, 0.06, 0.1), DARK_STONE, { at: [0, 1.32, 0] }),
  paint(box(1.26, 0.06, 0.1), DARK_STONE, { at: [0, 0.58, 0] }),
];

// ------------------------------------------------------------------ torches and flags

const torchPostParts = () => [
  paint(cyl(0.035, 0.05, 0.95, 6), DARK_WOOD, { at: [0, 0.48, 0] }),
  paint(cyl(0.1, 0.05, 0.12, 8), '#374151', { at: [0, 1.0, 0] }),
];

const flameParts = () => [paint(cyl(0, 0.11, 0.36, 7), '#fb923c', { at: [0, 1.17, 0], shade: 0 }), paint(cyl(0, 0.06, 0.24, 6), '#fde047', { at: [0, 1.15, 0], shade: 0 })];

const poleParts = () => [paint(cyl(0.02, 0.02, 1.1, 6), DARK_WOOD, { at: [0, 0.55, 0] })];

/** Hinged at its left edge (x = 0) so turning it about y reads as waving. */
const bannerParts = () => [
  paint(box(0.5, 0.34, 0.02), RED, { at: [0.25, 0, 0], shade: 0 }),
  paint(box(0.5, 0.07, 0.025), GOLD, { at: [0.25, 0, 0], shade: 0 }),
];

// ------------------------------------------------------------------ the town gate

const gateParts = () => [
  ...[-0.62, 0.62].map((x) => paint(box(0.2, 1.3, 0.2), STONE, { at: [x, 0.65, 0] })),
  ...[-0.62, 0.62].map((x) => paint(box(0.26, 0.1, 0.26), LIGHT_STONE, { at: [x, 1.35, 0], shade: 0 })),
  paint(box(1.5, 0.36, 0.14), NAVY, { at: [0, 1.28, 0] }),
];

/** A stone pillar with a banner, local to CASTLE_TOWN_BUILDING; its collider is ±0.25 by ±0.25. */
const pillarParts = () => [
  paint(box(0.4, 0.8, 0.4), STONE, { at: [0, 0.4, 0] }),
  paint(box(0.48, 0.08, 0.48), LIGHT_STONE, { at: [0, 0.84, 0], shade: 0 }),
  paint(cyl(0.018, 0.018, 0.8, 6), DARK_WOOD, { at: [0, 1.28, 0] }),
  paint(box(0.3, 0.2, 0.02), RED, { at: [0.17, 1.55, 0], shade: 0 }),
];

export const CASTLE_GEOMETRY = {
  wall: wallParts,
  merlon: merlonParts,
  tower: towerParts,
  bridge: bridgeParts,
  king: kingParts,
  queen: queenParts,
  well: wellParts,
  stone: stoneParts,
  rock: rockParts,
  plaque: plaqueParts,
  torchPost: torchPostParts,
  flame: flameParts,
  pole: poleParts,
  banner: bannerParts,
  gate: gateParts,
  pillar: pillarParts,
} as const;

const geometryOf = (kind: keyof typeof CASTLE_GEOMETRY) => once(`castle:${kind}`, () => merge(CASTLE_GEOMETRY[kind]()));

export function CastleProp({ kind }: { kind: keyof typeof CASTLE_GEOMETRY }) {
  return <mesh geometry={geometryOf(kind)} material={toyMaterial()} castShadow receiveShadow />;
}

// ------------------------------------------------------------------ instanced decoration

/** Writes one matrix per spot: x, y, z, then turn about y and scale. */
function writeMatrices(mesh: THREE.InstancedMesh, spots: readonly (readonly [number, number, number, number?, number?])[]) {
  const dummy = new THREE.Object3D();
  spots.forEach(([x, y, z, turn = 0, scale = 1], i) => {
    dummy.position.set(x, y, z);
    dummy.rotation.y = turn;
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
}

type Spots = readonly (readonly [number, number, number, number?, number?])[];

function Instances({ kind, spots, glow = false, shadow = true }: { kind: keyof typeof CASTLE_GEOMETRY; spots: Spots; glow?: boolean; shadow?: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    if (ref.current) writeMatrices(ref.current, spots);
  }, [spots]);
  return <instancedMesh ref={ref} args={[geometryOf(kind), toyMaterial(glow ? 'glow' : 'matte'), spots.length]} castShadow={shadow} receiveShadow={shadow} raycast={noRaycast} />;
}

const MERLON_SPOTS: Spots = CASTLE_MERLONS.map(([x, z]) => [x, 0, z, 0, 1] as const);
const ROCK_SPOTS: Spots = CASTLE_ROCKS.map(([x, z, s], i) => [x, 0, z, i * 2.1, s] as const);
const TORCH_SPOTS: Spots = CASTLE_TORCHES.map(([x, z, s]) => [x, 0, z, 0, s] as const);
const POLE_SPOTS: Spots = CASTLE_FLAGS.map(([x, y, z]) => [x, y, z + 0.1, 0, 1] as const);

/** The flames of the torches, flickering (each a little out of step). */
function Flames() {
  const ref = useRef<THREE.InstancedMesh>(null);
  useMapFrame(({ clock }) => {
    const mesh = ref.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    CASTLE_TORCHES.forEach(([x, z, s], i) => {
      const t = clock.elapsedTime * 9 + i * 1.7;
      dummy.position.set(x, 0, z);
      dummy.scale.set(s * (1 + Math.sin(t * 1.3) * 0.08), s * (1 + Math.sin(t) * 0.18), s * (1 + Math.sin(t * 1.3) * 0.08));
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[geometryOf('flame'), toyMaterial('glow'), CASTLE_TORCHES.length]} frustumCulled={false} raycast={noRaycast} />;
}

/** Banners waving on the wall: the wind turns each one a little about its pole. */
function Banners() {
  const ref = useRef<THREE.InstancedMesh>(null);
  useMapFrame(({ clock }) => {
    const mesh = ref.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    CASTLE_FLAGS.forEach(([x, y, z], i) => {
      const t = clock.elapsedTime * 2.2 + i * 1.3;
      dummy.position.set(x + 0.02, y + 0.88, z + 0.1);
      dummy.rotation.set(0, Math.sin(t) * 0.35 + 0.2, Math.sin(t * 1.4) * 0.04);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[geometryOf('banner'), toyMaterial(), CASTLE_FLAGS.length]} frustumCulled={false} castShadow raycast={noRaycast} />;
}

// ------------------------------------------------------------------ things that change with the visit

/** The tower's own banner: it rises up the pole once the learner has found the tower. */
export function TowerBanner({ raised }: { raised: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const lift = useRef(raised ? 1 : 0);
  useMapFrame(({ clock }, delta) => {
    const g = ref.current;
    if (!g) return;
    lift.current = THREE.MathUtils.clamp(lift.current + (raised ? 1 : -1) * Math.min(delta, 0.05) * 0.8, 0, 1);
    g.position.y = TOWER_H + 1.3 + lift.current * 0.55;
    g.scale.setScalar(Math.max(0.001, lift.current));
    g.rotation.y = 0.2 + Math.sin(clock.elapsedTime * 2.4) * 0.3;
  });
  return (
    <group ref={ref} position={[TOWER_AT[0], TOWER_H + 1.3, TOWER_AT[2]]}>
      <mesh geometry={geometryOf('banner')} material={toyMaterial()} position={[0.02, 0, 0]} scale={1.1} castShadow raycast={noRaycast} />
    </group>
  );
}

/** The drawbridge leans against the gate until the learner taps it, then it comes down over the moat. */
export function Drawbridge({ down }: { down: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const angle = useRef(down ? 0 : -1.42);
  useMapFrame((_, delta) => {
    const g = ref.current;
    if (!g) return;
    const goal = down ? 0 : -1.42;
    const step = Math.min(delta, 0.05) * 1.3;
    angle.current += Math.sign(goal - angle.current) * Math.min(step, Math.abs(goal - angle.current));
    g.rotation.x = angle.current;
  });
  return (
    <group ref={ref} position={[CASTLE_GATE_X, 0.1, CASTLE_WALL_Z + 0.4]}>
      <mesh geometry={geometryOf('bridge')} material={toyMaterial()} castShadow receiveShadow raycast={noRaycast} />
    </group>
  );
}

/** The plaque: its engraving reads the same, but the border glows brass once the learner has read it. */
export function Plaque({ lit }: { lit: boolean }) {
  const texture = signTexture(`castle:plaque:${lit}`, 256, 170, (c) => {
    c.fillStyle = lit ? '#fef3c7' : '#d6cdbd';
    c.fillRect(0, 0, 256, 170);
    c.strokeStyle = lit ? '#b45309' : '#78716c';
    c.lineWidth = 8;
    c.strokeRect(6, 6, 244, 158);
    write(c, 'OLD CASTLE', 128, 40, 34, '#44403c');
    write(c, 'built in the', 128, 84, 28, '#57534e');
    write(c, '12th century', 128, 126, 34, lit ? '#b91c1c' : '#44403c');
  });
  return (
    <>
      <CastleProp kind="plaque" />
      <Sign texture={texture} size={[1.1, 0.66]} fallback="#d6cdbd" position={[0, 0.95, 0.04]} />
    </>
  );
}

// ------------------------------------------------------------------ ground

const flagstoneSpots: Spots = Array.from({ length: 11 * 7 }, (_, i) => {
  const col = i % 11;
  const row = Math.floor(i / 11);
  return [-4.4 + col * 0.88 + (row % 2) * 0.3, 0.012, -1.0 + row * 0.9, 0, 1] as const;
}).filter(([x]) => x < 4.8);

const flagstoneGeometry = () => once('castle:flagstone', () => merge([paint(tile(0.78, 0.02, 0.78, 0.03), '#bdb7aa', { shade: 0 })]));

/** Everything that does not change: ground, flagstones, moat, wall, gatehouse, tower, merlons, rocks and torches. */
export function CastleGround({ onGroundClick }: { onGroundClick: (e: ThreeEvent<MouseEvent>) => void }) {
  const stones = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    if (stones.current) writeMatrices(stones.current, flagstoneSpots);
  }, []);
  return (
    <>
      <mesh position={[0, -0.25, 0]} receiveShadow onClick={onGroundClick}>
        <boxGeometry args={[40, 0.5, 40]} />
        <meshStandardMaterial color="#8f9b73" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.006, 1.6]} receiveShadow onClick={onGroundClick}>
        <boxGeometry args={[11, 0.012, 7.4]} />
        <meshStandardMaterial color="#a39d90" roughness={0.95} />
      </mesh>
      <instancedMesh ref={stones} args={[flagstoneGeometry(), toyMaterial(), flagstoneSpots.length]} receiveShadow onClick={onGroundClick} />
      {/* the moat, with a stone edge on the courtyard side */}
      <mesh position={[0, 0.014, (CASTLE_MOAT_Z + CASTLE_WALL_Z) / 2 + 0.1]} raycast={noRaycast}>
        <boxGeometry args={[22, 0.028, Math.abs(CASTLE_MOAT_Z - CASTLE_WALL_Z) - 0.2]} />
        <meshPhysicalMaterial color="#2b7ea1" roughness={0.12} clearcoat={0.9} />
      </mesh>
      <mesh position={[0, 0.05, CASTLE_MOAT_Z + 0.04]} raycast={noRaycast} castShadow>
        <boxGeometry args={[22, 0.1, 0.16]} />
        <meshStandardMaterial color={DARK_STONE} roughness={0.9} />
      </mesh>
      <mesh geometry={geometryOf('wall')} material={toyMaterial()} castShadow receiveShadow raycast={noRaycast} />
      <Instances kind="merlon" spots={MERLON_SPOTS} />
      <group position={TOWER_AT}>
        <CastleProp kind="tower" />
      </group>
      <Instances kind="rock" spots={ROCK_SPOTS} />
      <Instances kind="torchPost" spots={TORCH_SPOTS} />
      <Flames />
      <Instances kind="pole" spots={POLE_SPOTS} />
      <Banners />
    </>
  );
}

/** Arch at the town portal and a stone pillar beside it (that one has a collider). */
export function CastleTownGate() {
  const [x, , z] = CASTLE_TOWN_DOOR.position;
  const texture = signTexture('castle:town', 512, 112, (c) => {
    c.fillStyle = NAVY;
    c.fillRect(0, 0, 512, 112);
    write(c, 'OLD CASTLE', 256, 58, 56, '#fff7e6');
  });
  return (
    <>
      <group position={[x, 0.04, z + 0.2]}>
        <mesh geometry={geometryOf('gate')} material={toyMaterial()} castShadow raycast={noRaycast} />
        <Sign texture={texture} size={[1.4, 0.3]} fallback={NAVY} position={[0, 1.28, 0.076]} />
      </group>
      <group position={[CASTLE_TOWN_BUILDING[0], 0.04, CASTLE_TOWN_BUILDING[1]]}>
        <mesh geometry={geometryOf('pillar')} material={toyMaterial()} castShadow raycast={noRaycast} />
      </group>
    </>
  );
}
