import { useLayoutEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { type ThreeElements } from '@react-three/fiber';
import * as THREE from 'three';
import { useMapFrame } from '../mapVisibility';
import { StylizedHumanoid } from '../StylizedCharacters';
import { ball, box, cyl, merge, once, paint, pill, rbox, ring, tile, toyMaterial, type Vec3 } from '../toyKit';
import { armchairGeometry, pottedPlantGeometry } from '../toyProps';
import { BrassBell } from './bakeryProps';
import { Sign, signTexture, write } from './stationSigns';

const noRaycast = () => null;
const HALF = Math.PI / 2;
const WALNUT = '#5c3a26';
const WALNUT_LIGHT = '#7a4e32';
const BRASS = '#d4a017';
const CREAM = '#fdf6e3';
const WHITE = '#f8fafc';
const NAVY = '#1e3a5f';
const TERRACOTTA = '#c2603d';
const SEA = '#2f7fae';

/** Motion of the pieces that change with the stay; the tests keep each inside its target's hit box. */
export const LID_HINGE: Vec3 = [0, 0.43, -0.25];
export const LID_OPEN = -1.62;
export const HANDSET_AT: Vec3 = [0, 0.19, 0];
export const HANDSET_LIFT = 0.24;
export const DOOR_EDGE = 0.58;
export const DOOR_OPEN_SCALE = 0.18;
export const PILLOW_X = 0.32;
export const PILLOW_ASKEW = { z: 0.03, yaw: 0.35 };
export const PILLOW_AT: Vec3 = [0, 0.19, -0.05];
export const LAMP_SHADE = { y: 0.8, top: 0.15, bottom: 0.26, height: 0.28 };

// ------------------------------------------------------------------ pieces in their target's coordinates

const elevatorParts = () => [
  paint(box(1.2, 1.64, 0.04), '#26313d', { at: [0, 0.82, -0.2], shade: 0.3 }),
  ...[-0.65, 0.65].map((x) => paint(box(0.12, 1.72, 0.3), WALNUT, { at: [x, 0.86, -0.07] })),
  paint(box(1.42, 0.1, 0.34), BRASS, { at: [0, 1.7, -0.07] }),
  paint(rbox(0.86, 0.2, 0.08, 0.02), WALNUT, { at: [0, 1.85, -0.05] }),
  paint(cyl(0.035, 0.035, 0.03, 12), '#fbbf24', { rot: [HALF, 0, 0], at: [0.65, 0.95, 0.1], shade: 0 }),
];
/** One sliding door, from its outer edge (origin) towards -x. */
const elevatorDoorParts = () => [
  paint(box(DOOR_EDGE - 0.005, 1.62, 0.04), '#c9a24b', { at: [-DOOR_EDGE / 2, 0.81, 0], shade: 0.25 }),
  paint(box(DOOR_EDGE - 0.14, 1.38, 0.012), '#e0bd6a', { at: [-DOOR_EDGE / 2, 0.81, 0.024], shade: 0.15 }),
  paint(box(0.025, 0.4, 0.02), WALNUT, { at: [-DOOR_EDGE + 0.05, 0.82, 0.03], shade: 0 }),
];

/** One key with a ring bow and a round tag; hangs from the origin. */
const key = (x: number, y: number, z: number, s: number, tag: string) => [
  paint(ring(0.04 * s, 0.012 * s, Math.PI * 2, 14), BRASS, { at: [x, y, z], shade: 0 }),
  paint(box(0.018 * s, 0.12 * s, 0.015), BRASS, { at: [x, y - 0.1 * s, z], shade: 0 }),
  paint(box(0.045 * s, 0.018 * s, 0.015), BRASS, { at: [x + 0.025 * s, y - 0.15 * s, z], shade: 0 }),
  paint(cyl(0.045 * s, 0.045 * s, 0.015, 14), tag, { rot: [HALF, 0, 0], at: [x - 0.055 * s, y - 0.07 * s, z], shade: 0 }),
];
const keyPanelParts = () => [
  paint(rbox(1.36, 0.74, 0.05, 0.02), WALNUT, { at: [0, 0.43, -0.4] }),
  paint(box(1.24, 0.62, 0.012), WALNUT_LIGHT, { at: [0, 0.43, -0.37], shade: 0.1 }),
  paint(box(1.4, 0.04, 0.16), BRASS, { at: [0, 0.04, -0.34] }),
  ...[-0.45, -0.15, 0.15, 0.45].flatMap((x) => [
    ...key(x, 0.66, -0.34, 0.8, '#94a3b8'),
    ...(Math.abs(x) > 0.3 ? key(x, 0.34, -0.34, 0.8, '#94a3b8') : []),
  ]),
];
/** The learner's room key: bigger, red tag, in front of an empty hook. */
const roomKeyParts = () => key(0.03, 0.4, -0.25, 2, '#dc2626');

const phoneParts = () => [
  paint(box(1.4, 0.03, 0.6), CREAM, { at: [0, -0.015, -0.04] }),
  ...[-0.6, 0.6].map((x) => paint(box(0.04, 0.14, 0.4), WALNUT, { at: [x, -0.09, -0.14] })),
  paint(rbox(0.52, 0.15, 0.32, 0.05, 2), TERRACOTTA, { at: [0, 0.085, 0] }),
  paint(cyl(0.085, 0.085, 0.02, 20), CREAM, { rot: [HALF, 0, 0], at: [0, 0.08, 0.165], shade: 0 }),
  ...Array.from({ length: 8 }, (_, i) => paint(ball(0.012, 6, 5), WALNUT, { at: [Math.cos(i * 0.75) * 0.055, 0.08 + Math.sin(i * 0.75) * 0.055, 0.178], shade: 0 })),
];
const handsetParts = () => [
  paint(pill(0.035, 0.42), TERRACOTTA, { rot: [0, 0, HALF], at: [0, 0.02, 0] }),
  ...[-0.23, 0.23].map((x) => paint(cyl(0.07, 0.075, 0.07, 16), TERRACOTTA, { at: [x, -0.005, 0] })),
];

const lampParts = () => [
  paint(cyl(0.12, 0.15, 0.05, 20), BRASS, { at: [0, 0.325, 0] }),
  paint(ball(0.09, 16, 12), NAVY, { scale: [1, 1.2, 1], at: [0, 0.45, 0] }),
  paint(cyl(0.018, 0.018, 0.2, 10), BRASS, { at: [0, 0.62, 0] }),
];

const pillowParts = () => [
  paint(rbox(0.55, 0.17, 0.36, 0.08, 3), WHITE, { shade: 0.2 }),
  paint(box(0.36, 0.006, 0.04), '#93c5fd', { at: [0, 0.087, 0.07], shade: 0 }),
];
const chocolateParts = () => [
  paint(rbox(0.12, 0.035, 0.09, 0.01), '#4a2c1d', { at: [0, 0.3, 0.02] }),
  paint(box(0.03, 0.038, 0.092), BRASS, { at: [0, 0.3, 0.02], shade: 0 }),
];

const suitcaseParts = () => [
  paint(rbox(0.9, 0.18, 0.5, 0.04, 2), '#b45309', { at: [0, 0.34, 0] }),
  paint(box(0.82, 0.012, 0.42), '#fde68a', { at: [0, 0.431, 0], shade: 0 }),
  // folded clothes, hidden by the closed lid
  paint(box(0.32, 0.02, 0.3), '#2563eb', { at: [-0.2, 0.44, 0], shade: 0 }),
  paint(box(0.32, 0.02, 0.3), '#dc2626', { at: [0.18, 0.44, 0.02], shade: 0 }),
  paint(ring(0.07, 0.016, Math.PI, 14), WALNUT, { rot: [HALF, 0, 0], at: [0, 0.34, 0.25], shade: 0 }),
];
/** Lid from its hinge (origin) towards +z. */
const suitcaseLidParts = () => [
  paint(rbox(0.9, 0.09, 0.5, 0.03, 2), '#c2711d', { at: [0, 0.045, 0.25] }),
  ...[-0.28, 0.28].map((x) => paint(box(0.07, 0.096, 0.505), WALNUT, { at: [x, 0.045, 0.25], shade: 0 })),
];

const towelShelfParts = () => [
  paint(box(1.3, 0.03, 0.6), CREAM, { at: [0, -0.015, -0.04] }),
  ...[-0.55, 0.55].map((x) => paint(box(0.04, 0.14, 0.4), WALNUT, { at: [x, -0.09, -0.14] })),
  paint(cyl(0.015, 0.015, 1.1, 8), BRASS, { rot: [0, 0, HALF], at: [0, 0.6, -0.28], shade: 0 }),
  ...[-0.55, 0.55].map((x) => paint(box(0.03, 0.03, 0.14), BRASS, { at: [x, 0.6, -0.35], shade: 0 })),
];
const towelParts = () => [
  ...[WHITE, '#7dd3fc', WHITE].flatMap((c, i) => [
    paint(rbox(0.62 - i * 0.05, 0.11, 0.36, 0.045, 2), c, { at: [0, 0.06 + i * 0.112, 0] }),
    paint(box(0.05, 0.112, 0.362), '#0ea5e9', { at: [0.18, 0.06 + i * 0.112, 0], shade: 0 }),
  ]),
];

// ------------------------------------------------------------------ furniture (world x/z of each station, origin on the floor)

const counterParts = () => [
  paint(box(3.3, 0.07, 0.72), WALNUT_LIGHT, { at: [0, 0.715, 0], shade: 0.1 }),
  paint(box(3.2, 0.66, 0.6), WALNUT, { at: [0, 0.35, -0.02] }),
  ...[-1.2, -0.4, 0.4, 1.2].map((x) => paint(rbox(0.62, 0.46, 0.03, 0.015), WALNUT_LIGHT, { at: [x, 0.37, 0.29] })),
  paint(cyl(0.02, 0.02, 3.2, 8), BRASS, { rot: [0, 0, HALF], at: [0, 0.09, 0.33], shade: 0 }),
  paint(box(3.24, 0.025, 0.012), BRASS, { at: [0, 0.665, 0.365], shade: 0 }),
];
/** Reservation book with its card. */
const bookParts = () => [
  paint(box(0.32, 0.03, 0.28), NAVY, { at: [0, 0.765, 0] }),
  ...[-0.075, 0.075].map((x) => paint(box(0.14, 0.012, 0.25), CREAM, { at: [x, 0.786, 0], shade: 0 })),
  ...[-0.06, -0.01, 0.04].map((z) => paint(box(0.1, 0.004, 0.012), '#64748b', { at: [-0.075, 0.794, z], shade: 0 })),
  paint(box(0.1, 0.006, 0.15), WHITE, { at: [0.075, 0.795, 0], shade: 0 }),
];
/** Green check on the card once the learner is checked in. */
const checkMarkParts = () => [
  paint(box(0.018, 0.006, 0.05), '#16a34a', { rot: [0, -0.7, 0], at: [0.058, 0.802, 0.01], shade: 0 }),
  paint(box(0.018, 0.006, 0.09), '#16a34a', { rot: [0, 0.7, 0], at: [0.092, 0.802, -0.005], shade: 0 }),
];

const nightstandParts = () => [
  paint(rbox(0.96, 0.06, 0.62, 0.02), WALNUT_LIGHT, { at: [0, 0.67, 0] }),
  paint(box(0.86, 0.4, 0.54), WALNUT, { at: [0, 0.44, 0] }),
  paint(box(0.72, 0.14, 0.02), WALNUT_LIGHT, { at: [0, 0.5, 0.275] }),
  paint(ball(0.025, 8, 6), BRASS, { at: [0, 0.5, 0.3] }),
  ...[-0.38, 0.38].flatMap((x) => [-0.22, 0.22].map((z) => paint(cyl(0.03, 0.02, 0.24, 8), WALNUT, { at: [x, 0.12, z] }))),
];

/** Sculpted bed along z: headboard on the wall (z = -0.9 from the origin), foot towards the learner. */
const bedParts = () => [
  paint(rbox(1.5, 0.24, 1.8, 0.04, 2), WALNUT, { at: [0, 0.26, 0.04] }),
  paint(rbox(1.42, 0.18, 1.72, 0.07, 2), WHITE, { at: [0, 0.46, 0.04] }),
  paint(rbox(1.46, 0.08, 1.05, 0.035, 2), NAVY, { at: [0, 0.545, 0.38] }),
  paint(box(1.47, 0.084, 0.12), BRASS, { at: [0, 0.546, -0.1], shade: 0 }),
  paint(rbox(1.5, 0.85, 0.09, 0.03, 2), WALNUT, { at: [0, 0.55, -0.87] }),
  paint(cyl(0.5, 0.5, 0.09, 28), WALNUT, { scale: [1.2, 1, 0.42], rot: [HALF, 0, 0], at: [0, 0.95, -0.87] }),
  paint(ring(0.14, 0.025, Math.PI * 2, 20), BRASS, { at: [0, 0.9, -0.815], shade: 0 }),
  ...[-0.75, 0.75].flatMap((x) => [
    paint(cyl(0.055, 0.055, 1.05, 12), WALNUT_LIGHT, { at: [x, 0.52, -0.87] }),
    paint(ball(0.075, 12, 9), BRASS, { at: [x, 1.08, -0.87] }),
    paint(cyl(0.055, 0.055, 0.6, 12), WALNUT_LIGHT, { at: [x, 0.3, 0.92] }),
    paint(ball(0.065, 12, 9), BRASS, { at: [x, 0.63, 0.92] }),
  ]),
];

const rackParts = () => [
  ...[-0.46, 0.46].flatMap((x) => [-0.24, 0.24].map((z) => paint(box(0.05, 0.62, 0.05), WALNUT, { at: [x, 0.31, z] }))),
  ...[-0.24, 0.24].map((z) => paint(box(0.98, 0.05, 0.05), WALNUT, { at: [0, 0.62, z] })),
  ...[-0.3, 0, 0.3].map((x) => paint(box(0.12, 0.02, 0.52), TERRACOTTA, { at: [x, 0.645, 0], shade: 0 })),
];

/** Balcony door with the harbor behind it, flat on the back wall; origin on the wall face. */
const balconyParts = () => [
  paint(box(1.4, 0.55, 0.02), '#bfe3f5', { at: [0, 2.0, 0.01], shade: 0.1 }),
  paint(box(1.4, 0.55, 0.02), SEA, { at: [0, 1.45, 0.01], shade: 0.2 }),
  paint(ball(0.11, 14, 10), '#fde047', { scale: [1, 1, 0.1], at: [0.42, 2.07, 0.025], shade: 0 }),
  // sailboat and lighthouse
  paint(box(0.22, 0.05, 0.02), WALNUT, { at: [-0.3, 1.56, 0.03], shade: 0 }),
  paint(new THREE.ConeGeometry(0.1, 0.24, 3), WHITE, { scale: [1, 1, 0.1], at: [-0.28, 1.71, 0.03], shade: 0 }),
  paint(box(0.09, 0.34, 0.02), WHITE, { at: [0.5, 1.73, 0.03], shade: 0 }),
  paint(box(0.095, 0.07, 0.022), '#dc2626', { at: [0.5, 1.76, 0.03], shade: 0 }),
  paint(box(0.12, 0.06, 0.022), '#dc2626', { at: [0.5, 1.92, 0.03], shade: 0 }),
  ...[-0.55, -0.05, 0.25].map((x, i) => paint(box(0.18, 0.014, 0.02), '#bfe3f5', { at: [x, 1.3 + i * 0.07, 0.025], shade: 0 })),
  // frame, centre mullion and the balcony rail
  ...[-0.73, 0, 0.73].map((x) => paint(box(0.06, 1.18, 0.07), WHITE, { at: [x, 1.73, 0.035] })),
  ...[1.17, 2.3].map((y) => paint(box(1.52, 0.07, 0.07), WHITE, { at: [0, y, 0.035] })),
  paint(box(1.46, 0.035, 0.035), WALNUT, { at: [0, 1.46, 0.09], shade: 0 }),
  ...Array.from({ length: 9 }, (_, i) => paint(box(0.018, 0.26, 0.018), WALNUT, { at: [-0.64 + i * 0.16, 1.31, 0.09], shade: 0 })),
];

/** Flat geometric rug: nested rectangles and a row of diamonds. */
const rugParts = () => [
  paint(box(3.6, 0.008, 2.0), NAVY, { at: [0, 0.018, 0], shade: 0 }),
  paint(box(3.3, 0.008, 1.7), CREAM, { at: [0, 0.021, 0], shade: 0 }),
  paint(box(3.14, 0.008, 1.54), TERRACOTTA, { at: [0, 0.024, 0], shade: 0 }),
  ...[-1.05, 0, 1.05].flatMap((x) => [
    paint(box(0.62, 0.008, 0.62), CREAM, { rot: [0, Math.PI / 4, 0], at: [x, 0.027, 0], shade: 0 }),
    paint(box(0.32, 0.008, 0.32), NAVY, { rot: [0, Math.PI / 4, 0], at: [x, 0.03, 0], shade: 0 }),
  ]),
];

/** Bow tie, in the humanoid's coordinates, in front of the collar. */
const bowTieParts = () => [
  ...[-1, 1].map((s) => paint(new THREE.ConeGeometry(0.035, 0.07, 4), '#b91c1c', { rot: [0, 0, s * HALF], scale: [1, 1, 0.5], at: [s * 0.036, 0.515, 0.17], shade: 0 })),
  paint(ball(0.018, 8, 6), '#7f1d1d', { at: [0, 0.515, 0.175], shade: 0 }),
];

/** Every merged, vertex-painted geometry of the hotel, by name. */
export const HOTEL_GEOMETRY = {
  elevator: elevatorParts,
  elevatorDoor: elevatorDoorParts,
  keyPanel: keyPanelParts,
  roomKey: roomKeyParts,
  phone: phoneParts,
  handset: handsetParts,
  lamp: lampParts,
  pillow: pillowParts,
  chocolate: chocolateParts,
  suitcase: suitcaseParts,
  suitcaseLid: suitcaseLidParts,
  towelShelf: towelShelfParts,
  towel: towelParts,
  counter: counterParts,
  book: bookParts,
  checkMark: checkMarkParts,
  nightstand: nightstandParts,
  bed: bedParts,
  rack: rackParts,
  balcony: balconyParts,
  rug: rugParts,
  bowTie: bowTieParts,
};
export type HotelKind = keyof typeof HOTEL_GEOMETRY;

/** One merged mesh, built once. Props never take taps: their Target's hit box does. */
export function HotelProp({ kind, ...props }: { kind: HotelKind } & ThreeElements['mesh']) {
  const geometry = once(`hotel:${kind}`, () => merge(HOTEL_GEOMETRY[kind]()));
  return <mesh geometry={geometry} material={toyMaterial()} castShadow={kind !== 'rug'} receiveShadow raycast={noRaycast} {...props} />;
}

const at = (v: Vec3) => v as [number, number, number];

// ------------------------------------------------------------------ the pieces that move

export function Elevator({ open }: { open: boolean }) {
  const left = useRef<THREE.Group>(null);
  const right = useRef<THREE.Group>(null);
  useMapFrame((_, delta) => {
    for (const [ref, side] of [[left, -1], [right, 1]] as const) {
      if (ref.current) ref.current.scale.x = side * THREE.MathUtils.damp(Math.abs(ref.current.scale.x), open ? DOOR_OPEN_SCALE : 1, 6, delta);
    }
  });
  const sign = signTexture('hotel-floor', 256, 60, (c) => {
    c.fillStyle = WALNUT;
    c.fillRect(0, 0, 256, 60);
    write(c, 'FLOOR 2', 128, 32, 40, '#fbbf24');
  });
  return (
    <>
      <HotelProp kind="elevator" />
      <group ref={right} position={[DOOR_EDGE, 0, 0]}>
        <HotelProp kind="elevatorDoor" />
      </group>
      {/* the left door is the right one mirrored */}
      <group ref={left} position={[-DOOR_EDGE, 0, 0]} scale={[-1, 1, 1]}>
        <HotelProp kind="elevatorDoor" />
      </group>
      <Sign texture={sign} size={[0.78, 0.17]} fallback={BRASS} position={[0, 1.85, -0.005]} />
    </>
  );
}

export function KeyPanel({ keyOnPanel }: { keyOnPanel: boolean }) {
  return (
    <>
      <HotelProp kind="keyPanel" />
      <HotelProp kind="roomKey" visible={keyOnPanel} />
    </>
  );
}

/** Brass bell on the counter, in the bell target's coordinates (the counter top is 0.35 above its base). */
export const Bell = () => (
  <group position={[0, 0.35, 0]} scale={1.3}>
    <BrassBell />
  </group>
);

export function Phone({ offHook }: { offHook: boolean }) {
  const ref = useRef<THREE.Group>(null);
  useMapFrame((_, delta) => {
    const g = ref.current;
    if (!g) return;
    g.position.y = THREE.MathUtils.damp(g.position.y, HANDSET_AT[1] + (offHook ? HANDSET_LIFT : 0), 8, delta);
    g.rotation.z = THREE.MathUtils.damp(g.rotation.z, offHook ? 0.35 : 0, 8, delta);
  });
  return (
    <>
      <HotelProp kind="phone" />
      <group ref={ref} position={at(HANDSET_AT)}>
        <HotelProp kind="handset" />
      </group>
    </>
  );
}

/** The light stays mounted at intensity 0: adding a light later would recompile every shader. */
export function Lamp({ on }: { on: boolean }) {
  return (
    <>
      <HotelProp kind="lamp" />
      <mesh position={[0, LAMP_SHADE.y, 0]} raycast={noRaycast}>
        <cylinderGeometry args={[LAMP_SHADE.top, LAMP_SHADE.bottom, LAMP_SHADE.height, 20, 1, true]} />
        <meshStandardMaterial color={on ? '#fde9a8' : '#a8a29e'} emissive="#fbbf24" emissiveIntensity={on ? 1.8 : 0} side={THREE.DoubleSide} roughness={0.7} />
      </mesh>
      <pointLight position={[0, LAMP_SHADE.y, 0.1]} color="#ffcf70" intensity={on ? 4 : 0} distance={4} decay={2} />
    </>
  );
}

export function Pillows({ ready }: { ready: boolean }) {
  const refs = [useRef<THREE.Group>(null), useRef<THREE.Group>(null)];
  useMapFrame((_, delta) => {
    refs.forEach((ref, i) => {
      const g = ref.current;
      if (!g) return;
      g.rotation.y = THREE.MathUtils.damp(g.rotation.y, ready ? 0 : (i ? 1 : -1) * PILLOW_ASKEW.yaw, 8, delta);
      g.position.z = THREE.MathUtils.damp(g.position.z, PILLOW_AT[2] + (ready ? 0 : PILLOW_ASKEW.z), 8, delta);
    });
  });
  return (
    <>
      {[-1, 1].map((s, i) => (
        <group key={s} ref={refs[i]} position={[s * PILLOW_X, PILLOW_AT[1], PILLOW_AT[2] + PILLOW_ASKEW.z]} rotation={[0, s * PILLOW_ASKEW.yaw, 0]}>
          <HotelProp kind="pillow" />
        </group>
      ))}
      <HotelProp kind="chocolate" visible={ready} />
    </>
  );
}

export function Suitcase({ open }: { open: boolean }) {
  const lid = useRef<THREE.Group>(null);
  useMapFrame((_, delta) => {
    if (lid.current) lid.current.rotation.x = THREE.MathUtils.damp(lid.current.rotation.x, open ? LID_OPEN : 0, 6, delta);
  });
  return (
    <>
      <HotelProp kind="suitcase" />
      <group ref={lid} position={at(LID_HINGE)}>
        <HotelProp kind="suitcaseLid" />
      </group>
    </>
  );
}

export function TowelShelf({ towelHere }: { towelHere: boolean }) {
  return (
    <>
      <HotelProp kind="towelShelf" />
      <HotelProp kind="towel" visible={towelHere} />
    </>
  );
}

/** The receptionist: navy vest and red bow tie, raised so the counter does not hide him. */
export function Receptionist({ waveRef }: { waveRef: MutableRefObject<number> }) {
  return (
    <group position={[0, 0.28, -0.2]} scale={1.5}>
      <StylizedHumanoid
        shirtColor="#ffffff"
        apronColor={NAVY}
        collarColor="#e2e8f0"
        skinColor="#c68a63"
        hairColor="#1c1917"
        waveTimerRef={waveRef}
        blinkOffset={1.7}
      />
      <HotelProp kind="bowTie" />
    </group>
  );
}

/** Counter, reservation book, nightstand, bed, luggage rack, balcony, rug, armchair and plant. */
export function Furniture({ checkedIn }: { checkedIn: boolean }) {
  return (
    <>
      <HotelProp kind="counter" position={[-2.05, 0, -1.8]} />
      <HotelProp kind="book" position={[-1.85, 0, -1.65]} />
      <HotelProp kind="checkMark" position={[-1.85, 0, -1.65]} visible={checkedIn} />
      <HotelProp kind="nightstand" position={[1.35, 0, -1.8]} />
      <HotelProp kind="bed" position={[3.1, 0, -2.25]} />
      <HotelProp kind="rack" position={[4.7, 0, -1.8]} />
      <HotelProp kind="balcony" position={[3.1, 0, -3.3]} />
      <HotelProp kind="rug" position={[-2.8, 0, 1.0]} />
      <mesh geometry={armchairGeometry('#2f6f6a')} material={toyMaterial()} position={[-5.15, 0, 3.4]} rotation={[0, Math.PI, 0]} scale={0.85} castShadow raycast={noRaycast} />
      <mesh geometry={pottedPlantGeometry()} material={toyMaterial()} position={[5.15, 0, 3.4]} castShadow raycast={noRaycast} />
    </>
  );
}

/** Warm plank floor: a dark base (takes the walking taps) under 21 rows of staggered boards. */
export function PlankFloor({ onClick }: { onClick?: ThreeElements['mesh']['onClick'] }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const planks = useMemo(
    () =>
      Array.from({ length: 21 }, (_, row) =>
        Array.from({ length: 8 }, (_, i) => {
          // odd rows are shifted by half a board; the end boards are cut at the walls
          const start = -5.65 + (i - (row % 2) / 2) * 1.92;
          const x0 = Math.max(start, -5.65);
          const x1 = Math.min(start + 1.92, 5.65);
          return { x: (x0 + x1) / 2, w: x1 - x0 - 0.02, z: -3.2 + row * 0.4, tone: (i * 2 + row) % 3 };
        }).filter((p) => p.w > 0.05),
      ).flat(),
    [],
  );
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const m = new THREE.Matrix4();
    const color = new THREE.Color();
    planks.forEach((p, i) => {
      mesh.setMatrixAt(i, m.makeScale(p.w, 1, 1).setPosition(p.x, 0.007, p.z));
      mesh.setColorAt(i, color.set(['#b77f4f', '#a86f42', '#c28d5c'][p.tone]));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [planks]);
  const geometry = once('hotel:plank', () => paint(tile(1, 0.014, 0.385, 0.004), '#ffffff', { shade: 0 }));
  return (
    <>
      <mesh position={[0, 0, 0.4]} rotation={[-HALF, 0, 0]} receiveShadow onClick={onClick}>
        <planeGeometry args={[11.6, 8.4]} />
        <meshStandardMaterial color="#6b4730" roughness={0.9} />
      </mesh>
      <instancedMesh ref={ref} args={[geometry, toyMaterial('gloss'), planks.length]} receiveShadow frustumCulled={false} raycast={noRaycast} />
    </>
  );
}
