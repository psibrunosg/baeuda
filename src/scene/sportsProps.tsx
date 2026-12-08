import { useLayoutEffect, useRef } from 'react';
import { type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { createWaterBottleGeometry } from './cafeGeometries';
import { useMapFrame } from './mapVisibility';
import { Sign, signTexture, write } from './maps/stationSigns';
import { SPORTS_COURT } from './sportsParkLayout';
import { ball, box, cyl, merge, once, paint, ring, toyMaterial, type Vec3 } from './toyKit';

const noRaycast = () => null;
const HALF = Math.PI / 2;
const WHITE = '#f8fafc';
const ORANGE = '#f97316';
const STEEL = '#94a3b8';
const DARK = '#1f2937';
const WOOD = '#b7793f';
const LINE = '#f8fafc';

/** A thin cylinder from `a` to `b`: posts, bars and net strings. */
function rod(a: Vec3, b: Vec3, r: number, color: string): THREE.BufferGeometry {
  const from = new THREE.Vector3(...a);
  const dir = new THREE.Vector3(...b).sub(from);
  const geometry = cyl(r, r, dir.length(), 6);
  geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()));
  geometry.translate(...from.addScaledVector(dir, 0.5).toArray());
  return paint(geometry, color, { shade: 0 });
}

// ------------------------------------------------------------------ props (local coordinates, front on +z)

/** Four training cones in a row along x. */
const conesParts = () =>
  [-0.6, -0.2, 0.2, 0.6].flatMap((x) => [
    paint(box(0.22, 0.02, 0.22), ORANGE, { at: [x, 0.01, 0] }),
    paint(cyl(0.015, 0.1, 0.3, 14), ORANGE, { at: [x, 0.17, 0] }),
    paint(cyl(0.054, 0.068, 0.05, 14), WHITE, { at: [x, 0.17, 0], shade: 0 }),
  ]);

/** A low red-and-white hurdle across x. */
const hurdleParts = () => [
  ...[-0.5, 0.5].flatMap((x) => [
    paint(box(0.06, 0.04, 0.36), DARK, { at: [x, 0.02, 0] }),
    paint(box(0.05, 0.5, 0.05), STEEL, { at: [x, 0.27, 0] }),
  ]),
  paint(box(1.06, 0.1, 0.03), '#dc2626', { at: [0, 0.5, 0] }),
  ...[-0.3, 0, 0.3].map((x) => paint(box(0.14, 0.102, 0.034), WHITE, { at: [x, 0.5, 0], shade: 0 })),
];

/** Goal mouth 1.8 x 1.0 on z 0.1, its net sloping back to the ground at z -0.55. */
const GOAL_W = 0.9;
const goalFrameParts = () => {
  const top = (x: number): Vec3 => [x, 1.0, 0.1];
  const foot = (x: number): Vec3 => [x, 0.02, -0.55];
  /** A point on the sloping back, `t` of the way from the crossbar down to the ground bar. */
  const slope = (x: number, t: number): Vec3 => [x, 1.0 - 0.98 * t, 0.1 - 0.65 * t];
  return [
    ...[-GOAL_W, GOAL_W].flatMap((x) => [
      rod([x, 0, 0.1], top(x), 0.045, WHITE),
      rod(top(x), foot(x), 0.025, WHITE),
      rod([x, 0.02, 0.1], foot(x), 0.025, WHITE),
    ]),
    rod(top(-GOAL_W - 0.045), top(GOAL_W + 0.045), 0.045, WHITE),
    rod(foot(-GOAL_W), foot(GOAL_W), 0.025, WHITE),
    // the net: strings down the back, across it, and on the two sides
    ...Array.from({ length: 9 }, (_, i) => rod(top(-GOAL_W + i * 0.225), foot(-GOAL_W + i * 0.225), 0.006, '#e2e8f0')),
    ...[0.2, 0.4, 0.6, 0.8].map((t) => rod(slope(-GOAL_W, t), slope(GOAL_W, t), 0.006, '#e2e8f0')),
    ...[-GOAL_W, GOAL_W].flatMap((x) => [
      ...[0.25, 0.5, 0.75].map((t) => rod([x, 0.02, 0.1 - 0.65 * t], slope(x, t), 0.006, '#e2e8f0')),
      ...[0.25, 0.5, 0.75].map((y) => rod([x, y, 0.1], slope(x, (1.0 - y) / 0.98), 0.006, '#e2e8f0')),
    ]),
  ];
};

/** Pole at z -0.2, backboard at z 0.2, rim at y 1.6 and z 0.4. */
const RIM: Vec3 = [0, 1.6, 0.4];
const hoopParts = () => [
  paint(box(0.42, 0.08, 0.42), DARK, { at: [0, 0.04, -0.2] }),
  paint(cyl(0.06, 0.07, 2.0, 12), '#475569', { at: [0, 1.0, -0.2] }),
  paint(box(0.08, 0.08, 0.36), '#475569', { at: [0, 1.8, 0.0] }),
  paint(box(0.9, 0.6, 0.04), WHITE, { at: [0, 1.85, 0.2], shade: 0.05 }),
  // the red square above the rim
  ...[
    [0.3, 0.03, 0, 1.86],
    [0.3, 0.03, 0, 1.64],
    [0.03, 0.25, -0.135, 1.75],
    [0.03, 0.25, 0.135, 1.75],
  ].map(([w, h, x, y]) => paint(box(w!, h!, 0.01), '#dc2626', { at: [x!, y!, 0.225], shade: 0 })),
  paint(box(0.06, 0.04, 0.12), ORANGE, { at: [0, 1.6, 0.25] }),
  paint(ring(0.16, 0.014, Math.PI * 2, 24), ORANGE, { rot: [HALF, 0, 0], at: RIM, shade: 0 }),
  // the net hangs from the rim
  ...Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2;
    return rod(
      [RIM[0] + Math.cos(a) * 0.155, RIM[1], RIM[2] + Math.sin(a) * 0.155],
      [RIM[0] + Math.cos(a + 0.4) * 0.1, RIM[1] - 0.26, RIM[2] + Math.sin(a + 0.4) * 0.1],
      0.005,
      WHITE,
    );
  }),
  paint(ring(0.125, 0.005, Math.PI * 2, 20), WHITE, { rot: [HALF, 0, 0], at: [RIM[0], RIM[1] - 0.13, RIM[2]], shade: 0 }),
];

const dumbbell = (x: number, y: number, z: number) => [
  paint(cyl(0.018, 0.018, 0.34, 8), STEEL, { rot: [0, 0, HALF], at: [x, y, z] }),
  ...[-0.13, 0.13].map((dx) => paint(cyl(0.07, 0.07, 0.07, 14), DARK, { rot: [0, 0, HALF], at: [x + dx, y, z] })),
];

/** A low gym bench with two dumbbells on it. */
const weightsParts = () => [
  paint(box(0.9, 0.08, 0.34), '#1d4ed8', { at: [0, 0.34, 0] }),
  ...[-0.35, 0.35].map((x) => paint(box(0.06, 0.3, 0.28), DARK, { at: [x, 0.15, 0] })),
  ...dumbbell(0, 0.45, -0.08),
  ...dumbbell(0, 0.45, 0.09),
];

/** A small wooden stool, 0.45 high. */
const stoolParts = () => [
  paint(box(0.5, 0.05, 0.36), WOOD, { at: [0, 0.45, 0] }),
  ...[-0.2, 0.2].flatMap((x) => [-0.13, 0.13].map((z) => paint(box(0.04, 0.43, 0.04), '#7c4a21', { at: [x, 0.215, z] }))),
];

const bottleParts = () => [
  ...stoolParts(),
  paint(createWaterBottleGeometry(), '#38bdf8', { scale: [1.3, 1.3, 1.3], at: [0.05, 0.475, 0], shade: 0.1 }),
  paint(cyl(0.05, 0.05, 0.05, 12), WHITE, { at: [0.05, 0.88, 0] }),
  paint(box(0.18, 0.025, 0.22), '#facc15', { at: [-0.14, 0.487, 0] }),
];

/** The stool and the stopwatch case; the face and its hand are in <Stopwatch>. */
const stopwatchParts = () => [
  ...stoolParts(),
  paint(cyl(0.13, 0.13, 0.05, 24), '#e11d48', { rot: [0.5, 0, 0], at: [0, 0.53, 0.02] }),
  paint(cyl(0.025, 0.025, 0.05, 10), STEEL, { rot: [0.5 - HALF, 0, 0], at: [0, 0.6, -0.12] }),
  paint(ring(0.04, 0.008, Math.PI * 2, 12), STEEL, { rot: [0.5, 0, 0], at: [0, 0.62, -0.165] }),
  // a tennis ball beside it
  paint(ball(0.05, 12, 9), '#d9f99d', { at: [0.18, 0.525, 0.08], shade: 0 }),
];

/** Two posts and the dark board; the lit numbers are in <Scoreboard>. */
const scoreboardParts = () => [
  ...[-0.55, 0.55].map((x) => paint(box(0.08, 1.2, 0.08), '#475569', { at: [x, 0.6, 0] })),
  paint(box(1.34, 0.74, 0.12), '#0f172a', { at: [0, 1.52, 0] }),
  paint(box(1.38, 0.06, 0.14), '#334155', { at: [0, 1.9, 0] }),
];

const soccerBallParts = () => [
  paint(ball(0.11, 16, 12), WHITE, { shade: 0 }),
  ...([
    [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1],
  ] as const).map(([x, y, z]) => paint(ball(0.04, 8, 6), DARK, { at: [x * 0.085, y * 0.085, z * 0.085], shade: 0 })),
];

const basketballParts = () => [
  paint(ball(0.1, 16, 12), '#ea580c', { shade: 0 }),
  paint(ring(0.1, 0.006, Math.PI * 2, 20), DARK, { shade: 0 }),
  paint(ring(0.1, 0.006, Math.PI * 2, 20), DARK, { rot: [0, HALF, 0], shade: 0 }),
];

const whistleParts = () => [
  paint(cyl(0.025, 0.025, 0.05, 12), STEEL, { rot: [HALF, 0, 0] }),
  paint(box(0.02, 0.018, 0.05), STEEL, { at: [0, 0.012, 0.045] }),
  paint(ring(0.012, 0.004, Math.PI * 2, 8), '#facc15', { at: [0, 0.03, -0.01] }),
];

export const SPORTS_GEOMETRY = {
  cones: conesParts,
  hurdle: hurdleParts,
  goal: goalFrameParts,
  hoop: hoopParts,
  weights: weightsParts,
  bottle: bottleParts,
  stopwatch: stopwatchParts,
  scoreboard: scoreboardParts,
  soccerBall: soccerBallParts,
  basketball: basketballParts,
  whistle: whistleParts,
} as const;

export type SportsPropKind = keyof typeof SPORTS_GEOMETRY;

const geometryOf = (kind: SportsPropKind) => once(`sports:${kind}`, () => merge(SPORTS_GEOMETRY[kind]()));

export function SportsProp({ kind }: { kind: SportsPropKind }) {
  return <mesh geometry={geometryOf(kind)} material={toyMaterial()} castShadow receiveShadow />;
}

/** The coach's whistle, for `rightHandProp`. */
export function Whistle() {
  return <mesh geometry={geometryOf('whistle')} material={toyMaterial('gloss')} raycast={noRaycast} />;
}

/** A ball that glides to where the game has put it (on its spot, in the goal, in the net). */
export function MovingBall({ kind, to }: { kind: 'soccerBall' | 'basketball'; to: Vec3 }) {
  const ref = useRef<THREE.Mesh>(null);
  const goal = useRef(new THREE.Vector3());
  const placed = useRef(false);
  // No `position` prop: R3F would snap the ball there instead of letting it glide.
  useMapFrame((_, delta) => {
    const mesh = ref.current;
    if (!mesh) return;
    goal.current.set(...to);
    if (!placed.current) {
      mesh.position.copy(goal.current);
      placed.current = true;
    }
    mesh.position.lerp(goal.current, Math.min(1, delta * 4));
    mesh.rotation.x += mesh.position.distanceTo(goal.current) * delta * 8;
  });
  return <mesh ref={ref} geometry={geometryOf(kind)} material={toyMaterial('gloss')} castShadow raycast={noRaycast} />;
}

// ------------------------------------------------------------------ the lit scoreboard and the stopwatch

/** Above the Bloom threshold (1.08), so the numbers glow. */
const ledMaterial = (name: string, texture: THREE.Texture | null) =>
  once(`sports:led:${name}`, () =>
    texture
      ? new THREE.MeshBasicMaterial({ map: texture, color: new THREE.Color(1.6, 1.6, 1.6), toneMapped: false })
      : new THREE.MeshBasicMaterial({ color: '#fbbf24' }),
  );

export function Scoreboard({ home, guests, won }: { home: number; guests: number; won: boolean }) {
  const name = `${home}-${guests}${won ? '-win' : ''}`;
  const texture = signTexture(`sports:score:${name}`, 256, 128, (c) => {
    c.fillStyle = '#020617';
    c.fillRect(0, 0, 256, 128);
    write(c, 'HOME', 64, 22, 22, '#38bdf8');
    write(c, 'GUEST', 192, 22, 22, '#f87171');
    write(c, String(home), 64, 72, 64, '#fde047');
    write(c, ':', 128, 70, 56, '#fde047');
    write(c, String(guests), 192, 72, 64, '#fde047');
    if (won) write(c, 'WIN!', 128, 112, 24, '#4ade80');
  });
  return (
    <>
      <SportsProp kind="scoreboard" />
      <mesh position={[0, 1.52, 0.062]} material={ledMaterial(name, texture)} raycast={noRaycast}>
        <planeGeometry args={[1.22, 0.62]} />
      </mesh>
    </>
  );
}

/** The stopwatch on its stool; its hand keeps ticking round. */
export function Stopwatch() {
  const hand = useRef<THREE.Group>(null);
  useMapFrame(({ clock }) => {
    if (hand.current) hand.current.rotation.z = -Math.floor(clock.elapsedTime * 2) * (Math.PI / 30);
  });
  return (
    <>
      <SportsProp kind="stopwatch" />
      {/* the face, on the case tilted 0.5 rad towards the camera */}
      <group position={[0, 0.53, 0.02]} rotation={[0.5 - HALF, 0, 0]}>
        <mesh position={[0, 0, 0.026]} raycast={noRaycast}>
          <circleGeometry args={[0.11, 24]} />
          <meshStandardMaterial color="#fffbeb" roughness={0.4} />
        </mesh>
        <group ref={hand} position={[0, 0, 0.028]}>
          <mesh position={[0, 0.045, 0]} raycast={noRaycast}>
            <boxGeometry args={[0.012, 0.09, 0.004]} />
            <meshBasicMaterial color={DARK} />
          </mesh>
        </group>
      </group>
    </>
  );
}

// ------------------------------------------------------------------ ground, court, bleachers and floodlights

const [CX0, CX1, CZ0, CZ1] = SPORTS_COURT;
const CW = CX1 - CX0;
const CD = CZ1 - CZ0;
const MID_Z = (CZ0 + CZ1) / 2;

/** Crisp white lines, a hair above the court: border, halfway line, centre circle, goal box and key. */
const linesGeometry = () =>
  once('sports:lines', () => {
    const y = 0.026;
    const w = 0.05;
    const lineX = (x0: number, x1: number, z: number) => paint(box(x1 - x0 + w, 0.004, w), LINE, { at: [(x0 + x1) / 2, y, z], shade: 0 });
    const lineZ = (z0: number, z1: number, x: number) => paint(box(w, 0.004, z1 - z0 + w), LINE, { at: [x, y, (z0 + z1) / 2], shade: 0 });
    const rect = (x0: number, x1: number, z0: number, z1: number) => [lineX(x0, x1, z0), lineX(x0, x1, z1), lineZ(z0, z1, x0), lineZ(z0, z1, x1)];
    return merge([
      ...rect(CX0, CX1, CZ0, CZ1),
      lineX(CX0, CX1, MID_Z),
      paint(ring(0.7, 0.025, Math.PI * 2, 40), LINE, { rot: [HALF, 0, 0], scale: [1, 1, 0.16], at: [0, y, MID_Z], shade: 0 }),
      paint(cyl(0.07, 0.07, 0.004, 16), LINE, { at: [0, y, MID_Z], shade: 0 }),
      // the goal box in front of the goal, the key under the hoop
      lineX(-3.0, -1.0, CZ0 + 1.0), lineZ(CZ0, CZ0 + 1.0, -3.0), lineZ(CZ0, CZ0 + 1.0, -1.0),
      lineX(1.4, 2.6, CZ0 + 1.2), lineZ(CZ0, CZ0 + 1.2, 1.4), lineZ(CZ0, CZ0 + 1.2, 2.6),
      paint(cyl(0.05, 0.05, 0.004, 12), LINE, { at: [-2.0, y, CZ0 + 0.55], shade: 0 }),
    ]);
  });

/** The court and the running track around it, with the lane lines of the track. */
const surfaceGeometry = () =>
  once('sports:surface', () =>
    merge([
      paint(box(CW + 1.6, 0.016, CD + 1.6), '#b4532a', { at: [0, 0.008, MID_Z], shade: 0 }),
      paint(box(CW, 0.02, CD), '#2f7d6d', { at: [0, 0.012, MID_Z], shade: 0 }),
      ...[0.3, 0.55].flatMap((d) => [
        paint(box(CW + 2 * d, 0.004, 0.03), LINE, { at: [0, 0.018, CZ1 + d], shade: 0 }),
        paint(box(CW + 2 * d, 0.004, 0.03), LINE, { at: [0, 0.018, CZ0 - d], shade: 0 }),
        paint(box(0.03, 0.004, CD + 2 * d), LINE, { at: [CX0 - d, 0.018, MID_Z], shade: 0 }),
        paint(box(0.03, 0.004, CD + 2 * d), LINE, { at: [CX1 + d, 0.018, MID_Z], shade: 0 }),
      ]),
    ]),
  );

/** [x, y, z, rotation y] of each wooden seat plank: three tiers on either side, outside the bounds. */
const PLANKS: readonly (readonly [number, number, number, number])[] = [-1, 1].flatMap((side) =>
  [0, 1, 2].flatMap((tier) =>
    [-1.6, -0.55, 0.5, 1.55, 2.6].map((z) => [side * (5.1 + tier * 0.4), 0.3 + tier * 0.3, z, HALF] as const),
  ),
);

function Instances({ geometry, items, step }: { geometry: THREE.BufferGeometry; items: typeof PLANKS; step?: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    items.forEach(([x, y, z, yaw], i) => {
      // a step fills the ground under its plank
      dummy.position.set(x, step ? y / 2 - 0.02 : y, z);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(1, step ? y - 0.04 : 1, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [items, step]);
  return <instancedMesh ref={ref} args={[geometry, toyMaterial(), items.length]} castShadow receiveShadow raycast={noRaycast} />;
}

const plankGeometry = () => once('sports:plank', () => paint(box(1.0, 0.06, 0.34), WOOD, { shade: 0.2 }));
const stepGeometry = () => once('sports:step', () => paint(box(1.04, 1, 0.38), '#9ca3af', { shade: 0.3 }));

/** [x, z] of the four floodlight poles, outside the bounds. */
const FLOODLIGHTS: readonly (readonly [number, number])[] = [
  [-5.2, -3.6], [5.2, -3.6], [-5.2, 6.4], [5.2, 6.4],
];

/** Turns a part built facing +z down by `tilt` and round to `face`, then puts it at `at`. */
const aim = (geometry: THREE.BufferGeometry, tilt: number, face: number, at: Vec3) =>
  geometry.rotateX(tilt).rotateY(face).translate(...at);

/** Each head faces the middle of the court, tipped down onto it. */
const faceOf = (x: number, z: number) => Math.atan2(-x, MID_Z - z);

const floodlightGeometry = () =>
  once('sports:floodlights', () =>
    merge(
      FLOODLIGHTS.flatMap(([x, z]) => [
        paint(box(0.4, 0.1, 0.4), DARK, { at: [x, 0.05, z] }),
        paint(cyl(0.06, 0.09, 4.2, 10), STEEL, { at: [x, 2.1, z] }),
        paint(aim(box(0.9, 0.55, 0.14), 0.45, faceOf(x, z), [x, 4.3, z]), DARK),
      ]),
    ),
  );

const floodlightLampGeometry = () =>
  once('sports:lamps', () =>
    merge(
      FLOODLIGHTS.flatMap(([x, z]) =>
        [-0.22, 0, 0.22].flatMap((dx) =>
          [-0.12, 0.12].map((dy) =>
            paint(aim(box(0.18, 0.18, 0.02).translate(dx, dy, 0.075), 0.45, faceOf(x, z), [x, 4.3, z]), '#fef9c3', { shade: 0 }),
          ),
        ),
      ),
    ),
  );

/** Tennis balls in a wire basket and a spare football, beside the west stand. */
const sideKitGeometry = () =>
  once('sports:sideKit', () =>
    merge([
      paint(cyl(0.22, 0.18, 0.3, 14), STEEL, { at: [-4.85, 0.15, 3.6] }),
      ...[[-0.08, 0], [0.08, 0.03], [0, -0.09], [0.02, 0.09], [-0.1, -0.06]].map(([dx, dz]) =>
        paint(ball(0.05, 10, 8), '#d9f99d', { at: [-4.85 + dx!, 0.33, 3.6 + dz!], shade: 0 }),
      ),
      ...soccerBallParts().map((g) => g.translate(4.9, 0.11, 3.7)),
    ]),
  );

export function SportsGround({ onGroundClick }: { onGroundClick: (e: ThreeEvent<MouseEvent>) => void }) {
  return (
    <>
      <mesh position={[0, -0.25, 0]} receiveShadow onClick={onGroundClick}>
        <boxGeometry args={[40, 0.5, 40]} />
        <meshStandardMaterial color="#6a9f55" roughness={0.95} />
      </mesh>
      <mesh geometry={surfaceGeometry()} material={toyMaterial()} receiveShadow onClick={onGroundClick} />
      <mesh geometry={linesGeometry()} material={toyMaterial()} raycast={noRaycast} />
      <Instances geometry={stepGeometry()} items={PLANKS} step />
      <Instances geometry={plankGeometry()} items={PLANKS} />
      <mesh geometry={floodlightGeometry()} material={toyMaterial()} castShadow raycast={noRaycast} />
      <mesh geometry={floodlightLampGeometry()} material={toyMaterial('glow')} raycast={noRaycast} />
      <mesh geometry={sideKitGeometry()} material={toyMaterial()} castShadow raycast={noRaycast} />
    </>
  );
}

// ------------------------------------------------------------------ the gate in town

/** Fits the 0.9 x 0.9 footprint of SPORTS_TOWN_OBSTACLES, built front on +z, origin at its centre. */
const townGateParts = () => [
  // the arch: two posts, a beam for the sign and a little football on top
  ...[-0.38, 0.38].flatMap((x) => [
    paint(box(0.14, 0.06, 0.14), '#334155', { at: [x, 0.03, 0.3] }),
    paint(box(0.08, 1.1, 0.08), WHITE, { at: [x, 0.58, 0.3] }),
  ]),
  paint(box(0.86, 0.22, 0.06), '#0f766e', { at: [0, 1.02, 0.3] }),
  ...soccerBallParts().map((g) => g.scale(1.2, 1.2, 1.2).translate(0, 1.27, 0.3)),
  // a stretch of green mesh fence round the back, posts and two rails
  ...([
    [[-0.42, 0.3], [-0.42, -0.42]],
    [[-0.42, -0.42], [0.42, -0.42]],
    [[0.42, -0.42], [0.42, 0.3]],
  ] as const).flatMap(([[x0, z0], [x1, z1]]) => [
    rod([x0, 0, z0], [x0, 0.55, z0], 0.018, '#166534'),
    rod([x1, 0, z1], [x1, 0.55, z1], 0.018, '#166534'),
    ...[0.2, 0.52].map((y) => rod([x0, y, z0], [x1, y, z1], 0.01, '#166534')),
    ...[0.25, 0.5, 0.75].map((t) => rod([x0 + (x1 - x0) * t, 0.03, z0 + (z1 - z0) * t], [x0 + (x1 - x0) * t, 0.52, z0 + (z1 - z0) * t], 0.006, '#4ade80')),
  ]),
  // a cone and a basketball inside the fence
  paint(cyl(0.015, 0.08, 0.24, 12), ORANGE, { at: [-0.2, 0.12, -0.2] }),
  ...basketballParts().map((g) => g.translate(0.2, 0.1, -0.15)),
];

/** Sports Arena gate on the sand south of the east-centre street; `position` is the centre of the footprint. */
export function SportsParkTownGate({ position }: { position: [number, number, number] }) {
  const sign = signTexture('sports:town', 512, 128, (c) => {
    c.fillStyle = '#0f766e';
    c.fillRect(0, 0, 512, 128);
    write(c, 'SPORTS', 256, 68, 78, '#fef9c3');
  });
  // built facing +z, turned to face the street to the north
  return (
    <group position={position} rotation={[0, Math.PI, 0]}>
      <mesh geometry={once('sports:townGate', () => merge(townGateParts()))} material={toyMaterial()} castShadow receiveShadow />
      <Sign texture={sign} size={[0.8, 0.2]} fallback="#0f766e" position={[0, 1.02, 0.331]} />
      {/* the town camera looks from the south, so the beam carries the name on its back too */}
      <Sign texture={sign} size={[0.8, 0.2]} fallback="#0f766e" position={[0, 1.02, 0.269]} rotation={[0, Math.PI, 0]} />
    </group>
  );
}
