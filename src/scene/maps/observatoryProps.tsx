import { useLayoutEffect, useRef, type MutableRefObject } from 'react';
import { type ThreeElements } from '@react-three/fiber';
import * as THREE from 'three';
import { mulberry32 } from '../cityLifeLogic';
import { useMapFrame } from '../mapVisibility';
import { StylizedHumanoid } from '../StylizedCharacters';
import { ball, box, cyl, lathe, merge, once, paint, pill, rbox, ring, toyMaterial, type Vec3 } from '../toyKit';
import { pottedPlantGeometry } from '../toyProps';

const noRaycast = () => null;
const HALF = Math.PI / 2;
const IRON = '#2f6b4f';
const WOOD = '#8a5a36';
const SOIL = '#4a2f1f';
const COPPER = '#c4713f';
const BRASS = '#d4a017';
const TERRACOTTA = '#c2603d';
const LEAF = '#3f9b4f';
const METAL = '#94a3b8';
const at = (v: Vec3) => v as [number, number, number];

/** Motion of the pieces that change with the visit; the tests keep each inside its target's hit box. */
export const TUBE_PIVOT: Vec3 = [0, 0.82, 0];
export const TUBE_REST: Vec3 = [0, 0, -1.35];
export const TUBE_AIMED: Vec3 = [-0.55, 0, -0.5];
export const SPROUT_AT: Vec3 = [0, 0.18, 0];
export const SPROUT_SMALL = 0.45;
export const SKY_AT: Vec3 = [0, 0.43, 0];
const BOARD_TILT = -0.5;

// ------------------------------------------------------------------ pieces in their target's coordinates

const seedShelfParts = () => [
  paint(box(1.4, 0.03, 0.5), WOOD, { at: [0, -0.015, -0.06] }),
  ...[-0.6, 0.6].map((x) => paint(box(0.04, 0.14, 0.4), IRON, { at: [x, -0.09, -0.13] })),
  ...(
    [
      ['#f59e0b', -0.45],
      ['#ec4899', -0.15],
      ['#22c55e', 0.15],
    ] as const
  ).flatMap(([c, x]) => [
    paint(rbox(0.24, 0.34, 0.07, 0.02), '#fdf6e3', { rot: [-0.12, 0, 0], at: [x, 0.19, -0.1] }),
    paint(ball(0.065, 10, 8), c, { scale: [1, 1, 0.35], at: [x, 0.22, -0.055], shade: 0 }),
  ]),
  // seed jar
  paint(cyl(0.12, 0.12, 0.24, 16), '#a8cfd8', { at: [0.48, 0.12, -0.04] }),
  paint(cyl(0.13, 0.13, 0.05, 16), COPPER, { at: [0.48, 0.265, -0.04] }),
];
const seedParts = () => [paint(ball(0.07, 10, 8), '#b8864b', { scale: [0.75, 1.1, 0.75] })];

const pottingTableParts = () => [
  paint(rbox(1.2, 0.06, 0.66, 0.02), WOOD, { at: [0, -0.03, 0] }),
  ...[-0.52, 0.52].flatMap((x) => [-0.26, 0.26].map((z) => paint(box(0.06, 0.36, 0.06), WOOD, { at: [x, -0.22, z] }))),
];
/** Copper watering can: lathe body, spout with its rose, and two handles. */
const canParts = () => [
  paint(lathe([[0, 0], [0.22, 0], [0.24, 0.05], [0.2, 0.34], [0.17, 0.37], [0, 0.37]], 20), COPPER),
  paint(cyl(0.028, 0.045, 0.44, 10), COPPER, { rot: [0, 0, -0.95], at: [0.33, 0.28, 0] }),
  paint(cyl(0.09, 0.04, 0.07, 14), BRASS, { rot: [0, 0, -0.95], at: [0.52, 0.41, 0] }),
  paint(ring(0.15, 0.022, Math.PI, 16), BRASS, { at: [0, 0.37, 0] }),
  paint(ring(0.12, 0.022, Math.PI, 14), BRASS, { rot: [0, 0, HALF], at: [-0.2, 0.2, 0] }),
];

/** Raised bed of planks, full of soil. */
const bedParts = () => [
  ...[0.09, 0.27, 0.43].flatMap((y) => [-0.34, 0.34].map((z) => paint(box(1.44, 0.15, 0.07), WOOD, { at: [0, y, z] }))),
  ...[-0.69, 0.69].map((x) => paint(box(0.07, 0.5, 0.72), WOOD, { at: [x, 0.26, 0] })),
  paint(box(1.34, 0.46, 0.62), SOIL, { at: [0, 0.25, 0], shade: 0.35 }),
  ...[-0.5, 0.48].flatMap((x) => [-0.05, 0.05].map((d) => paint(ball(0.055, 8, 6), LEAF, { scale: [1, 0.55, 1], at: [x + d, 0.52, 0.18 - d] }))),
];
/** The pot stands on the bed's soil, a little under its own hit box. */
const potParts = () => [
  paint(lathe([[0, -0.16], [0.18, -0.16], [0.26, 0.2], [0.29, 0.2], [0.29, 0.27], [0.24, 0.27], [0.23, 0.2], [0, 0.2]], 20), TERRACOTTA),
  paint(cyl(0.23, 0.23, 0.02, 20), SOIL, { at: [0, 0.19, 0], shade: 0 }),
];
/** Where the seed went in: the same spot the sprout comes out of. */
const moundParts = () => [paint(ball(0.1, 12, 8), '#6b4329', { scale: [1.2, 0.55, 1.2], at: [0, 0.2, 0] })];
const wetParts = () => [paint(cyl(0.19, 0.19, 0.012, 20), '#2a1a10', { at: [0, 0.205, 0], shade: 0 })];
/** Stem and leaves, from the soil (origin). */
const sproutParts = () => [
  paint(cyl(0.022, 0.03, 0.7, 8), '#4d7c4a', { at: [0, 0.35, 0] }),
  ...(
    [
      [0.3, 1],
      [0.5, -1],
      [0.72, 1],
      [0.72, -1],
    ] as const
  ).map(([y, s]) => paint(ball(0.15, 12, 8), LEAF, { scale: [1.35, 0.28, 0.8], rot: [0, 0, s * 0.45], at: [s * 0.18, y, 0] })),
];

const tripodParts = () => [
  ...[0, 1, 2].map((i) => {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    return paint(cyl(0.025, 0.035, 0.86, 8), WOOD, { rot: [-Math.cos(a) * 0.36, 0, Math.sin(a) * 0.36], at: [Math.sin(a) * 0.15, 0.4, Math.cos(a) * 0.15] });
  }),
  paint(ball(0.09, 14, 10), BRASS, { at: [0, 0.8, 0] }),
];
/** Brass tube along y, centred on its pivot. */
const tubeParts = () => [
  paint(lathe([[0, -0.5], [0.07, -0.5], [0.075, -0.4], [0.1, -0.38], [0.11, 0.3], [0.14, 0.34], [0.14, 0.52], [0.11, 0.52], [0, 0.5]], 22), BRASS),
  ...[-0.2, 0.28].map((y) => paint(ring(0.112, 0.016, Math.PI * 2, 22), COPPER, { rot: [HALF, 0, 0], at: [0, y, 0] })),
  paint(cyl(0.04, 0.04, 0.12, 10), '#1f2937', { at: [0, -0.54, 0] }),
];

const planetParts = () => [
  paint(ball(0.24, 22, 16), '#f97316', { shade: 0.35 }),
  paint(ring(0.235, 0.022, Math.PI * 2, 28), '#fdba74', { rot: [HALF, 0, 0], at: [0, 0.05, 0], shade: 0 }),
  paint(ring(0.35, 0.025, Math.PI * 2, 32), '#fde68a', { rot: [HALF - 0.45, 0.25, 0], shade: 0 }),
];
/** Four long rays and four short ones. */
const starParts = () => [
  paint(ball(0.1, 14, 10), '#fff3a3', { shade: 0 }),
  ...Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2;
    const h = i % 2 ? 0.14 : 0.28;
    return paint(new THREE.ConeGeometry(0.06, h, 4), '#fde047', { rot: [0, 0, -a], at: [Math.sin(a) * (0.06 + h / 2), Math.cos(a) * (0.06 + h / 2), 0], shade: 0 });
  }),
];

const chartStandParts = () => [
  ...[-0.55, 0.55].map((x) => paint(box(0.06, 0.8, 0.06), WOOD, { at: [x, 0, -0.1] })),
  paint(rbox(1.34, 0.84, 0.05, 0.02), BRASS, { rot: [BOARD_TILT, 0, 0], at: [0, 0.46, -0.04] }),
];
/** Echo of the Baeuda Constellation: stars and the lines between them, flat on the board. */
const CHART_STARS: readonly (readonly [number, number])[] = [[-0.45, -0.18], [-0.25, 0.14], [0, -0.02], [0.2, 0.22], [0.45, 0.04], [0.22, -0.22]];
const constellationParts = () => [
  ...CHART_STARS.map(([x, y]) => paint(ball(0.04, 10, 8), '#fde68a', { scale: [1, 1, 0.3], at: [x, y, 0], shade: 0 })),
  ...CHART_STARS.slice(1).map(([x, y], i) => {
    const [px, py] = CHART_STARS[i];
    return paint(box(Math.hypot(x - px, y - py), 0.014, 0.008), '#7dd3fc', { rot: [0, 0, Math.atan2(y - py, x - px)], at: [(x + px) / 2, (y + py) / 2, 0], shade: 0 });
  }),
];

const globeParts = () => [
  paint(cyl(0.22, 0.28, 0.08, 18), WOOD, { at: [0, 0.04, 0] }),
  paint(cyl(0.03, 0.03, 0.5, 8), BRASS, { at: [0, 0.32, 0] }),
  paint(ball(0.26, 22, 16), '#2f6fae', { at: [0, 0.72, 0], shade: 0.3 }),
  paint(ring(0.31, 0.018, Math.PI * 2, 30), BRASS, { rot: [0, 0, 0.4], at: [0, 0.72, 0] }),
];

/** Every merged, vertex-painted geometry of the observatory, by name. */
export const OBSERVATORY_GEOMETRY = {
  seedShelf: seedShelfParts,
  seed: seedParts,
  pottingTable: pottingTableParts,
  can: canParts,
  bed: bedParts,
  mound: moundParts,
  pot: potParts,
  wet: wetParts,
  sprout: sproutParts,
  tripod: tripodParts,
  tube: tubeParts,
  planet: planetParts,
  star: starParts,
  chartStand: chartStandParts,
  constellation: constellationParts,
  globe: globeParts,
};
export type ObservatoryKind = keyof typeof OBSERVATORY_GEOMETRY;

const geometryOf = (kind: ObservatoryKind) => once(`observatory:${kind}`, () => merge(OBSERVATORY_GEOMETRY[kind]()));

/** One merged mesh, built once. Props never take taps: their Target's hit box does. */
export function ObservatoryProp({ kind, ...props }: { kind: ObservatoryKind } & ThreeElements['mesh']) {
  return <mesh geometry={geometryOf(kind)} material={toyMaterial()} castShadow receiveShadow raycast={noRaycast} {...props} />;
}

// ------------------------------------------------------------------ the pieces that change

export function Seeds({ inHand }: { inHand: boolean }) {
  return (
    <>
      <ObservatoryProp kind="seedShelf" />
      <ObservatoryProp kind="seed" position={[0.05, 0.6, 0.1]} scale={1.4} visible={inHand} />
    </>
  );
}

export const GardenBed = () => <ObservatoryProp kind="bed" />;

export const WateringCan = () => (
  <>
    <ObservatoryProp kind="pottingTable" />
    <ObservatoryProp kind="can" position={[-0.1, 0, 0]} />
  </>
);

export function PlantPot({ planted, watered, grown }: { planted: boolean; watered: boolean; grown: boolean }) {
  const sprout = useRef<THREE.Group>(null);
  useMapFrame((_, delta) => {
    const g = sprout.current;
    if (g) g.scale.setScalar(THREE.MathUtils.damp(g.scale.x, grown ? 1 : SPROUT_SMALL, 3, delta));
  });
  return (
    <>
      <ObservatoryProp kind="pot" />
      <ObservatoryProp kind="wet" visible={watered} />
      <ObservatoryProp kind="mound" visible={planted} />
      <group ref={sprout} position={at(SPROUT_AT)} scale={SPROUT_SMALL} visible={watered}>
        <ObservatoryProp kind="sprout" />
      </group>
    </>
  );
}

export function Telescope({ aimed }: { aimed: boolean }) {
  const tube = useRef<THREE.Group>(null);
  useMapFrame((_, delta) => {
    const g = tube.current;
    if (!g) return;
    const to = aimed ? TUBE_AIMED : TUBE_REST;
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, to[0], 4, delta);
    g.rotation.z = THREE.MathUtils.damp(g.rotation.z, to[2], 4, delta);
  });
  return (
    <>
      <ObservatoryProp kind="tripod" />
      <group ref={tube} position={at(TUBE_PIVOT)} rotation={at(TUBE_REST)}>
        <ObservatoryProp kind="tube" />
      </group>
    </>
  );
}

/** Planet or star floating against the sky; once found it grows and gets a halo. */
export function SkyBody({ kind, found }: { kind: 'planet' | 'star'; found: boolean }) {
  const ref = useRef<THREE.Group>(null);
  useMapFrame((_, delta) => {
    const g = ref.current;
    if (!g) return;
    g.scale.setScalar(THREE.MathUtils.damp(g.scale.x, found ? 1 : 0.82, 5, delta));
    if (kind === 'planet') g.rotation.y += delta * (found ? 0.8 : 0.2);
  });
  return (
    <group position={at(SKY_AT)}>
      <group ref={ref} scale={0.82}>
        <mesh geometry={geometryOf(kind)} material={toyMaterial('glow')} raycast={noRaycast} />
      </group>
      <mesh position={[0, 0, -0.2]} visible={found} raycast={noRaycast}>
        <circleGeometry args={[0.4, 32]} />
        <meshBasicMaterial color="#fde68a" transparent opacity={0.28} depthWrite={false} />
      </mesh>
    </group>
  );
}

export function StarChart({ shown }: { shown: boolean }) {
  return (
    <>
      <ObservatoryProp kind="chartStand" />
      <group position={[0, 0.46, -0.04]} rotation={[BOARD_TILT, 0, 0]}>
        <mesh position={[0, 0, 0.03]} raycast={noRaycast}>
          <planeGeometry args={[1.22, 0.72]} />
          <meshStandardMaterial color="#15234a" emissive="#1d3a8a" emissiveIntensity={shown ? 0.9 : 0} roughness={0.8} />
        </mesh>
        <mesh geometry={geometryOf('constellation')} material={toyMaterial(shown ? 'glow' : 'matte')} position={[0, 0, 0.042]} raycast={noRaycast} />
      </group>
    </>
  );
}

/** Nova the astronomer: glasses and a white lab coat. */
export function Astronomer({ waveRef }: { waveRef: MutableRefObject<number> }) {
  return (
    <group position={[0, 0.05, 0]} scale={1.6}>
      <StylizedHumanoid
        shirtColor="#f8fafc"
        apronColor="#e2e8f0"
        collarColor="#7c3aed"
        skinColor="#8d5a3b"
        hairColor="#1c1917"
        glasses
        glassesColor="#7c3aed"
        waveTimerRef={waveRef}
        blinkOffset={0.9}
      />
    </group>
  );
}

// ------------------------------------------------------------------ the two rooms

interface Spot {
  p: Vec3;
  s: number;
  turn: number;
  color: string;
}

function Instanced({ geometry, items }: { geometry: THREE.BufferGeometry; items: readonly Spot[] }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    items.forEach((item, i) => {
      dummy.position.set(...at(item.p));
      dummy.rotation.y = item.turn;
      dummy.scale.setScalar(item.s);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, color.set(item.color));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [items]);
  return <instancedMesh ref={ref} args={[geometry, toyMaterial(), items.length]} castShadow frustumCulled={false} raycast={noRaycast} />;
}

/** Low borders along the west wall, clear of the targets. */
const FRONDS: readonly Spot[] = Array.from({ length: 7 }, (_, i) => i).flatMap((i) =>
  Array.from({ length: 6 }, (_, j) => ({
    p: [-5.35, 0.28 + (j % 2) * 0.12, -0.9 + i * 0.62] as Vec3,
    s: 0.8 + (i % 3) * 0.12,
    turn: (j / 6) * Math.PI * 2,
    color: j % 2 ? '#2f8f4e' : '#4caf50',
  })),
);
const FLOWERS: readonly Spot[] = Array.from({ length: 24 }, (_, i) => ({
  p: [-5.1 + (i % 2) * 0.14, 0.16 + (i % 3) * 0.05, -0.8 + i * 0.16] as Vec3,
  s: 1,
  turn: i,
  color: ['#f472b6', '#fbbf24', '#f87171', '#c084fc'][i % 4],
}));

const glass = () => (
  <meshPhysicalMaterial color="#bfeede" transparent opacity={0.22} roughness={0.05} metalness={0} depthWrite={false} side={THREE.DoubleSide} />
);

/** Back and low side of the greenhouse in green iron and glass (front open), tropical plants and flowers. */
export function Greenhouse() {
  const frond = once('observatory:frond', () => paint(pill(0.05, 0.34), '#ffffff', { scale: [1.6, 1, 0.35], rot: [0.9, 0, 0], at: [0, 0.08, 0.14], shade: 0 }));
  const flower = once('observatory:flower', () => paint(ball(0.07, 8, 6), '#ffffff', { shade: 0.2 }));
  const iron = once('observatory:iron', () =>
    merge([
      ...[-5.75, -3.85, -1.95, -0.08].map((x) => paint(box(0.08, 2.1, 0.08), IRON, { at: [x, 1.05, -3.28] })),
      ...[-4.8, -2.9, -1.015].map((x) => paint(ring(0.94, 0.04, Math.PI, 24), IRON, { scale: [1, 0.55, 1], at: [x, 2.1, -3.28] })),
      paint(box(5.7, 0.07, 0.08), IRON, { at: [-2.92, 1.1, -3.28] }),
      ...[-3, -1.1, 0.8, 2.7, 4.4].map((z) => paint(box(0.08, 0.95, 0.08), IRON, { at: [-5.75, 0.47, z] })),
      paint(box(0.08, 0.07, 7.4), IRON, { at: [-5.75, 0.95, 0.7] }),
    ]),
  );
  return (
    <>
      <mesh geometry={iron} material={toyMaterial('gloss')} castShadow raycast={noRaycast} />
      <mesh position={[-2.92, 1.35, -3.31]} raycast={noRaycast}>
        <planeGeometry args={[5.7, 1.5]} />
        {glass()}
      </mesh>
      <mesh position={[-5.75, 0.66, 0.7]} rotation={[0, HALF, 0]} raycast={noRaycast}>
        <planeGeometry args={[7.4, 0.56]} />
        {glass()}
      </mesh>
      <Instanced geometry={frond} items={FRONDS} />
      <Instanced geometry={flower} items={FLOWERS} />
      <mesh geometry={pottedPlantGeometry()} material={toyMaterial()} position={[-5.15, 0, 3.4]} castShadow raycast={noRaycast} />
    </>
  );
}

/** Back half of the dome: low and small enough to show below the HUD over the low wall. It only sways. */
export const DOME = { at: [2.95, 0.35, -3.6] as Vec3, radius: 1.1, slit: 0.28, sway: 0.1 };

const starPoints = () =>
  once('observatory:stars', () => {
    const rand = mulberry32(25);
    const points: number[] = [];
    // loose stars in the sky on both sides of the dome
    for (let i = 0; i < 60; i++) points.push(i % 2 ? 0.3 + rand() * 1.4 : 4.2 + rand() * 1.4, 0.7 + rand() * 1.2, -3.6);
    return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  });

/** Stars inside the slit, on the dome's own surface so they sway with it. */
const slitStars = () =>
  once('observatory:slitStars', () => {
    const rand = mulberry32(7);
    const points: number[] = [];
    for (let i = 0; i < 40; i++) {
      const phi = 1.5 * Math.PI + (rand() - 0.5) * 1.7 * DOME.slit;
      const theta = 0.2 + rand() * 1.3;
      const r = DOME.radius * 0.97;
      points.push(-r * Math.cos(phi) * Math.sin(theta), r * Math.cos(theta), r * Math.sin(phi) * Math.sin(theta));
    }
    return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  });

/** Metal dome with an open slit showing the starry sky, behind the wall. */
export function Dome() {
  const ref = useRef<THREE.Group>(null);
  useMapFrame(({ clock }) => {
    if (ref.current) ref.current.rotation.y = Math.sin(clock.elapsedTime * 0.18) * DOME.sway;
  });
  const { radius, slit } = DOME;
  const middle = 1.5 * Math.PI;
  return (
    <>
      <group ref={ref} position={at(DOME.at)}>
        {[Math.PI, middle + slit].map((start) => (
          <mesh key={start} raycast={noRaycast}>
            <sphereGeometry args={[radius, 18, 10, start, HALF - slit, 0, HALF]} />
            <meshStandardMaterial color={METAL} metalness={0.45} roughness={0.38} side={THREE.DoubleSide} flatShading />
          </mesh>
        ))}
        <mesh raycast={noRaycast}>
          <sphereGeometry args={[radius, 6, 10, middle - slit, 2 * slit, 0, HALF]} />
          <meshBasicMaterial color="#070b1c" side={THREE.DoubleSide} />
        </mesh>
        <points geometry={slitStars()} raycast={noRaycast}>
          <pointsMaterial color="#fef9c3" size={0.05} sizeAttenuation />
        </points>
      </group>
      <points geometry={starPoints()} raycast={noRaycast}>
        <pointsMaterial color="#fef9c3" size={0.05} sizeAttenuation />
      </points>
    </>
  );
}
