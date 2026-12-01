import { useRef, type ReactNode } from 'react';
import { type ThreeElements } from '@react-three/fiber';
import * as THREE from 'three';
import type { workshop } from '../../domain/tireShopVisit';
import { useMapFrame } from '../mapVisibility';
import { ball, box, cyl, merge, once, paint, rbox, ring, toyMaterial } from '../toyKit';
import { carGeometry } from '../toyProps';
import { TIRE_SHOP_TARGETS } from '../tireShopLayout';

const noRaycast = () => null;
const HALF = Math.PI / 2;
const WHITE = '#f1f5f9';
const SILVER = '#cbd5e1';
const STEEL = '#94a3b8';
const SLATE = '#475569';
const INK = '#0f172a';
const RUBBER = '#20242c';
const RED = '#dc2626';
const DARK_RED = '#991b1b';
const YELLOW = '#facc15';
const AMBER = '#f59e0b';
const BLUE = '#1d4ed8';
const GREEN = '#22c55e';
const CAR_COLOR = '#60a5fa';

/** The retro car (centre on the floor) and how high the lift holds it until the job is done. */
export const CAR = { x: -0.25, z: -1.0, scale: 2, lift: 0.34 };
/** The big front wheel, in the wheel target's coordinates. */
export const WHEEL = {
  centre: [0, 0.28, -0.03] as [number, number, number],
  radius: 0.28,
  /** Share of the radius left under the hub when flat. */
  squash: 0.68,
  /** Askew while the nuts are loose. */
  tilt: 0.18,
  nutRadius: 0.095,
  nutLoose: 0.105,
  nutTight: 0.065,
  /** The wrench sitting on the top nut. */
  wrench: { z: 0.13, scale: 0.65, angle: Math.PI + Math.PI / 6 },
};
/** The wrench hanging on the tool panel, in the wrench target's coordinates. */
export const WRENCH = { at: [0.24, 0.3, -0.07] as [number, number, number], angle: 0.3 };
/** Needle angles from straight up; the dial leans back to face the camera. */
export const GAUGE = { at: [0.15, 0.66, 0.1] as [number, number, number], tilt: -0.55, low: 1.9, high: -1.0 };
export const COMPRESSOR_SHAKE = 0.012;

const disc = (r: number, depth: number, color: string, at: [number, number, number], seg = 24) =>
  paint(cyl(r, r, depth, seg), color, { rot: [HALF, 0, 0], at, shade: 0 });

/** Rubber facing +z around its hub. Flat: the bottom squashes against a straight line and bulges. */
function tireParts(flat: boolean) {
  const geo = new THREE.TorusGeometry(0.215, 0.065, 12, 40);
  if (flat) {
    const pos = geo.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      const low = Math.max(0, -pos.getY(i) / WHEEL.radius);
      pos.setXYZ(
        i,
        pos.getX(i) * (1 + 0.5 * low),
        Math.max(pos.getY(i), -WHEEL.radius * WHEEL.squash),
        pos.getZ(i) * (1 + 0.25 * low),
      );
    }
    geo.computeVertexNormals();
  }
  return [paint(geo, RUBBER, { shade: 0.05 })];
}

const nutAngle = (i: number) => HALF + (i * Math.PI * 2) / 5;
const aroundHub = (i: number, r: number, z: number): [number, number, number] => [
  Math.cos(nutAngle(i)) * r,
  Math.sin(nutAngle(i)) * r,
  z,
];
const five = [0, 1, 2, 3, 4];

/** Alloy rim with its five bolts. */
const rimParts = () => [
  disc(0.165, 0.1, SILVER, [0, 0, 0]),
  disc(0.132, 0.104, SLATE, [0, 0, 0]),
  ...five.map((i) =>
    paint(box(0.13, 0.034, 0.012), SILVER, { rot: [0, 0, nutAngle(i)], at: aroundHub(i, 0.07, 0.056), shade: 0 }),
  ),
  disc(0.042, 0.014, STEEL, [0, 0, 0.062], 16),
  ...five.map((i) => disc(0.009, 0.042, INK, aroundHub(i, WHEEL.nutRadius, 0.07), 8)),
];

/** Six-sided nuts around the hub, so a turn is visible. */
const nutParts = () => five.map((i) => disc(0.027, 0.04, AMBER, aroundHub(i, WHEEL.nutRadius, 0), 6));

/** Wrench lying in the x-y plane: open jaw at the origin, handle towards -x. */
const wrenchParts = (color = SILVER) => [
  paint(ring(0.07, 0.028, Math.PI * 1.5, 20), color, { rot: [0, 0, Math.PI / 4], shade: 0 }),
  paint(rbox(0.42, 0.06, 0.036, 0.015), color, { at: [-0.28, 0, 0], shade: 0 }),
  paint(ring(0.045, 0.022, Math.PI * 2, 18), color, { at: [-0.52, 0, 0], shade: 0 }),
];

const compressorParts = () => [
  // pressure tank
  paint(cyl(0.17, 0.17, 0.48, 24), RED, { rot: [0, 0, HALF], at: [0, 0.28, 0] }),
  ...[-0.24, 0.24].map((x) => paint(ball(0.17, 20, 12), RED, { scale: [0.45, 1, 1], at: [x, 0.28, 0] })),
  ...[-0.14, 0.14].map((x) => paint(cyl(0.176, 0.176, 0.025, 24), DARK_RED, { rot: [0, 0, HALF], at: [x, 0.28, 0] })),
  // foot and wheels
  paint(box(0.07, 0.13, 0.22), INK, { at: [-0.22, 0.065, 0] }),
  ...[-0.17, 0.17].flatMap((z) => [
    disc(0.085, 0.05, RUBBER, [0.22, 0.085, z], 18),
    disc(0.035, 0.056, SILVER, [0.22, 0.085, z], 12),
  ]),
  // motor with cooling fins
  paint(rbox(0.24, 0.16, 0.2, 0.03), SLATE, { at: [-0.14, 0.52, -0.02] }),
  ...[0.62, 0.65, 0.68].map((y) => paint(box(0.17, 0.014, 0.16), STEEL, { at: [-0.14, y, -0.02] })),
  // gauge stem, push handle and wound hose
  paint(cyl(0.025, 0.025, 0.2, 10), STEEL, { at: [GAUGE.at[0], 0.53, 0.05] }),
  ...[-0.1, 0.1].map((z) => paint(box(0.025, 0.24, 0.025), INK, { rot: [0, 0, -0.25], at: [0.33, 0.47, z] })),
  paint(box(0.03, 0.03, 0.23), INK, { at: [0.36, 0.585, 0] }),
  ...[0.16, 0.185].map((z) => paint(ring(0.09, 0.012, Math.PI * 2, 22), INK, { at: [-0.04, 0.27, z] })),
];

/** Dial facing +z, with a red band where the needle rests and a green one where it ends. */
const gaugeParts = () => [
  disc(0.16, 0.05, INK, [0, 0, 0], 28),
  disc(0.138, 0.01, WHITE, [0, 0, 0.025], 28),
  ...(
    [
      [GAUGE.low, RED],
      [GAUGE.high, GREEN],
    ] as const
  ).map(([angle, color]) =>
    paint(ring(0.108, 0.014, 0.8, 14), color, { rot: [0, 0, angle + HALF - 0.4], at: [0, 0, 0.03], shade: 0 }),
  ),
];

/** Needle pointing up from its pivot. */
const needleParts = () => [
  paint(box(0.018, 0.125, 0.008), DARK_RED, { at: [0, 0.048, 0.046], shade: 0 }),
  disc(0.022, 0.016, INK, [0, 0, 0.046], 12),
];

/** Low floor jack: wheels, lifting arm with its saddle and a long handle. */
const jackParts = () => [
  paint(rbox(0.56, 0.1, 0.24, 0.03), RED, { at: [0.03, 0.11, 0] }),
  ...[-0.2, 0.25].flatMap((x) =>
    [-0.14, 0.14].map((z) => disc(0.055, 0.045, INK, [x, 0.055, z], 14)),
  ),
  paint(box(0.34, 0.055, 0.1), STEEL, { rot: [0, 0, -0.5], at: [-0.07, 0.21, 0] }),
  paint(cyl(0.035, 0.035, 0.07, 10), SLATE, { at: [-0.21, 0.31, 0] }),
  paint(cyl(0.095, 0.075, 0.045, 18), INK, { at: [-0.21, 0.36, 0] }),
  paint(box(0.034, 0.42, 0.034), SILVER, { rot: [0, 0, -0.2], at: [0.29, 0.33, 0] }),
  paint(cyl(0.032, 0.032, 0.11, 12), INK, { rot: [0, 0, -0.2], at: [0.33, 0.52, 0] }),
];

const toolboxParts = () => [
  paint(rbox(0.66, 0.26, 0.34, 0.03), RED, { at: [0, 0.14, 0] }),
  paint(rbox(0.7, 0.09, 0.37, 0.025), DARK_RED, { at: [0, 0.31, 0] }),
  paint(box(0.62, 0.012, 0.006), INK, { at: [0, 0.15, 0.172], shade: 0 }),
  ...[0.09, 0.21].map((y) => paint(box(0.24, 0.022, 0.016), SILVER, { at: [0, y, 0.176] })),
  ...[-0.23, 0.23].map((x) => paint(box(0.055, 0.075, 0.02), SILVER, { at: [x, 0.275, 0.19] })),
  paint(ring(0.14, 0.024, Math.PI, 20), INK, { at: [0, 0.355, 0] }),
];

/** Motor oil can with a spout and a drop on the label. */
const oilParts = () => [
  paint(cyl(0.2, 0.2, 0.42, 24), YELLOW, { at: [0, 0.22, 0] }),
  ...[0.015, 0.14, 0.425].map((y) => paint(cyl(0.212, 0.212, 0.03, 24), STEEL, { at: [0, y, 0] })),
  paint(ball(0.055, 14, 10), INK, { scale: [1, 1, 0.3], at: [0, 0.25, 0.2], shade: 0 }),
  paint(cyl(0, 0.048, 0.085, 14), INK, { scale: [1, 1, 0.3], at: [0, 0.318, 0.2], shade: 0 }),
  paint(cyl(0.025, 0.06, 0.2, 12), STEEL, { rot: [0, 0, -0.75], at: [0.14, 0.5, 0] }),
  paint(cyl(0.032, 0.032, 0.035, 12), RED, { rot: [0, 0, -0.75], at: [0.215, 0.58, 0] }),
  paint(ring(0.08, 0.018, Math.PI, 16), INK, { at: [-0.07, 0.44, 0] }),
];

/** Lift platform under the car, its arms to the posts and the piston, which hides in the floor when down. */
function platformParts() {
  const arm = (side: number) => {
    const [x1, z1, x2, z2] = [side * 1.05, -0.65, side * 0.6, -0.18];
    return paint(box(Math.hypot(x2 - x1, z2 - z1), 0.05, 0.1), AMBER, {
      rot: [0, Math.atan2(z1 - z2, x2 - x1), 0],
      at: [(x1 + x2) / 2, 0.085, (z1 + z2) / 2],
    });
  };
  return [
    paint(rbox(1.5, 0.07, 0.46, 0.02), SLATE, { at: [0, 0.095, 0] }),
    paint(box(1.4, 0.025, 0.02), YELLOW, { at: [0, 0.095, 0.235] }),
    ...[-1, 1].flatMap((s) => [arm(s), paint(box(0.2, 0.14, 0.2), INK, { at: [s * 1.05, 0.1, -0.65] })]),
    paint(cyl(0.085, 0.085, 0.45, 16), SILVER, { at: [0, -0.165, 0] }),
  ];
}

/** Everything that never moves: tool panel, lift posts, floor markings, shelf, spare tires and drum. */
function furnitureParts() {
  const [wx, wy, wz] = TIRE_SHOP_TARGETS.wrench.at;
  const [px, py] = WRENCH.at;
  /** Painted behind the wrench, so its place shows while it is away. */
  const shadow = wrenchParts(INK).map((part) =>
    part
      .scale(1.08, 1.15, 0.2)
      .rotateZ(WRENCH.angle)
      .translate(wx + px, wy + py, wz - 0.1),
  );
  return [
    // tool panel with the other tools
    paint(box(2.16, 1.1, 0.03), YELLOW, { at: [1.75, 1.05, -2.188] }),
    paint(box(2.06, 1.0, 0.03), SLATE, { at: [1.75, 1.05, -2.175], shade: 0 }),
    ...shadow,
    // hammer
    paint(box(0.045, 0.48, 0.03), '#a16207', { at: [2.15, 0.98, -2.14] }),
    paint(rbox(0.22, 0.09, 0.06, 0.015), SILVER, { at: [2.15, 1.25, -2.13] }),
    // screwdrivers
    ...[2.42, 2.58].flatMap((x, i) => [
      paint(cyl(0.036, 0.036, 0.18, 12), [RED, YELLOW][i], { at: [x, 1.22, -2.12] }),
      paint(cyl(0.012, 0.012, 0.26, 8), SILVER, { at: [x, 1.0, -2.12] }),
    ]),
    // lift posts and the piston socket
    ...[-1.05, 1.05].flatMap((dx) => [
      paint(box(0.14, 1.35, 0.14), YELLOW, { at: [CAR.x + dx, 0.675, CAR.z - 0.65] }),
      paint(box(0.32, 0.03, 0.3), INK, { at: [CAR.x + dx, 0.015, CAR.z - 0.65] }),
      paint(box(0.18, 0.06, 0.18), INK, { at: [CAR.x + dx, 1.38, CAR.z - 0.65] }),
    ]),
    paint(cyl(0.15, 0.17, 0.04, 20), INK, { at: [CAR.x, 0.02, CAR.z] }),
    // safety lines on the floor, around the lift
    paint(box(2.5, 0.008, 0.06), YELLOW, { at: [CAR.x, 0.006, -0.14], shade: 0 }),
    ...[-1.25, 1.25].map((dx) => paint(box(0.06, 0.008, 1.7), YELLOW, { at: [CAR.x + dx, 0.006, -0.99], shade: 0 })),
    // shelf with spare cans on the left of the wall
    paint(box(1.4, 0.04, 0.22), STEEL, { at: [-1.85, 1.72, -2.1] }),
    ...[-2.3, -2.0, -1.7].map((x, i) =>
      paint(cyl(0.1, 0.1, 0.24 - i * 0.03, 16), [RED, BLUE, YELLOW][i], { at: [x, 1.86 - i * 0.015, -2.1] }),
    ),
    paint(rbox(0.3, 0.16, 0.16, 0.025), SILVER, { at: [-1.35, 1.82, -2.1] }),
    // spare tires by the door
    ...[0.085, 0.245, 0.405].flatMap((y, i) => [
      paint(new THREE.TorusGeometry(0.25, 0.08, 10, 28), RUBBER, {
        rot: [HALF, 0, 0],
        at: [-2.15 + (i % 2) * 0.04, y, 1.5],
      }),
      paint(cyl(0.13, 0.13, 0.09, 20), SILVER, { at: [-2.15 + (i % 2) * 0.04, y, 1.5] }),
    ]),
    // oil drum
    paint(cyl(0.26, 0.26, 0.62, 24), BLUE, { at: [2.15, 0.31, 1.5] }),
    ...[0.1, 0.5, 0.61].map((y) => paint(cyl(0.272, 0.272, 0.03, 24), STEEL, { at: [2.15, y, 1.5] })),
  ];
}

/** Every merged, vertex-painted geometry of the garage, by name. */
export const TIRE_SHOP_GEOMETRY = {
  furniture: furnitureParts,
  platform: platformParts,
  tireFull: () => tireParts(false),
  tireFlat: () => tireParts(true),
  rim: rimParts,
  nuts: nutParts,
  wrench: () => wrenchParts(),
  compressor: compressorParts,
  gauge: gaugeParts,
  needle: needleParts,
  jack: jackParts,
  toolbox: toolboxParts,
  oil: oilParts,
};

/** One merged mesh, built once. Props never take taps: their Target's hit box does. */
export function TireShopProp({ kind, ...props }: { kind: keyof typeof TIRE_SHOP_GEOMETRY } & ThreeElements['mesh']) {
  const geometry = once(`tireShop:${kind}`, () => merge(TIRE_SHOP_GEOMETRY[kind]()));
  return <mesh geometry={geometry} material={toyMaterial()} castShadow receiveShadow raycast={noRaycast} {...props} />;
}

const gloss = () => toyMaterial('gloss');

/** Held up by the lift until the job is done. */
function Lifted({ down, children }: { down: boolean; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useMapFrame((_, delta) => {
    if (!ref.current) return;
    ref.current.position.y = THREE.MathUtils.damp(ref.current.position.y, down ? 0 : CAR.lift, 2.5, Math.min(delta, 0.05));
  });
  return (
    <group ref={ref} position-y={CAR.lift}>
      {children}
    </group>
  );
}

/**
 * The retro car on its platform, in the car target's coordinates. Its body takes taps too, since it
 * reaches past the hit box. The headlights come on when it is ready to drive.
 */
export function Car({ ready }: { ready: boolean }) {
  const car = carGeometry(CAR_COLOR, 1);
  const { at } = TIRE_SHOP_TARGETS.car;
  const wheel = TIRE_SHOP_TARGETS.wheel.at;
  const [, wheelY, wheelZ] = WHEEL.centre;
  // mirrors the front wheel on the other side of the car's centre
  const rear: [number, number, number] = [CAR.x - wheel[0], wheelY, wheel[2] + wheelZ - CAR.z];
  return (
    <group position={[CAR.x - at[0], 0, CAR.z - at[2]]}>
      <Lifted down={ready}>
        <group scale={CAR.scale}>
          <mesh geometry={car.body} material={gloss()} castShadow receiveShadow />
          <mesh geometry={car.lights} material={toyMaterial(ready ? 'glow' : 'gloss')} />
        </group>
        <group position={rear}>
          <TireShopProp kind="tireFull" />
          <TireShopProp kind="rim" material={gloss()} />
          <TireShopProp kind="nuts" position-z={WHEEL.nutTight} />
        </group>
        <TireShopProp kind="platform" />
      </Lifted>
    </group>
  );
}

/** Flat and askew with loose nuts; then full, and at last straight with the nuts turned in. */
export function Wheel({ inflated, tight, wrenchTaken, ready }: ReturnType<typeof workshop>) {
  const tilt = useRef<THREE.Group>(null);
  const air = useRef<THREE.Group>(null);
  const nuts = useRef<THREE.Group>(null);
  useMapFrame((_, delta) => {
    if (!tilt.current || !air.current || !nuts.current) return;
    const dt = Math.min(delta, 0.05);
    const { damp } = THREE.MathUtils;
    tilt.current.rotation.y = damp(tilt.current.rotation.y, tight ? 0 : WHEEL.tilt, 5, dt);
    air.current.scale.y = damp(air.current.scale.y, inflated ? 1 : WHEEL.squash, 2.5, dt);
    nuts.current.position.z = damp(nuts.current.position.z, tight ? WHEEL.nutTight : WHEEL.nutLoose, 3, dt);
    // one full turn on the way in
    nuts.current.rotation.z = damp(nuts.current.rotation.z, tight ? -Math.PI * 2 : 0, 3, dt);
  });
  return (
    <Lifted down={ready}>
      <group position={WHEEL.centre}>
        <group ref={tilt} rotation-y={WHEEL.tilt}>
          <TireShopProp kind="tireFlat" visible={!inflated} />
          <group ref={air} scale-y={WHEEL.squash}>
            <TireShopProp kind="tireFull" visible={inflated} />
          </group>
          <TireShopProp kind="rim" material={gloss()} />
          <group ref={nuts} position-z={WHEEL.nutLoose}>
            <TireShopProp kind="nuts" />
          </group>
          <TireShopProp
            kind="wrench"
            visible={wrenchTaken}
            material={gloss()}
            position={[0, WHEEL.nutRadius, WHEEL.wrench.z]}
            rotation={[0, 0, WHEEL.wrench.angle]}
            scale={WHEEL.wrench.scale}
          />
        </group>
      </group>
    </Lifted>
  );
}

/** Shakes while pumping; the needle climbs from the red band to the green one. */
export function Compressor({ pumpOn, pressure }: { pumpOn: boolean; pressure: boolean }) {
  const body = useRef<THREE.Group>(null);
  const needle = useRef<THREE.Group>(null);
  useMapFrame(({ clock }, delta) => {
    if (!body.current || !needle.current) return;
    body.current.position.x = pumpOn ? Math.sin(clock.elapsedTime * 48) * COMPRESSOR_SHAKE : 0;
    needle.current.rotation.z = THREE.MathUtils.damp(
      needle.current.rotation.z,
      pressure ? GAUGE.high : GAUGE.low,
      2,
      Math.min(delta, 0.05),
    );
  });
  return (
    <group ref={body}>
      <TireShopProp kind="compressor" material={gloss()} />
      <group position={GAUGE.at} rotation={[GAUGE.tilt, 0, 0]}>
        <TireShopProp kind="gauge" />
        <group ref={needle} rotation-z={GAUGE.low}>
          <TireShopProp kind="needle" />
        </group>
      </group>
    </group>
  );
}
