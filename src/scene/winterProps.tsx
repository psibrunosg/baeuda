import { useRef } from 'react';
import { type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import {
  WINTER_BENCH,
  WINTER_CHALETS,
  WINTER_LAKE,
  WINTER_MOUNDS,
  WINTER_MOUNTAIN_DOOR,
  WINTER_MOUNTAIN_GATE_DZ,
  WINTER_PINES,
  WINTER_PYLON,
  WINTER_STALL_SIZE,
  WINTER_STATION,
} from './winterLayout';
import { useMapFrame } from './mapVisibility';
import { Sign, signTexture, write } from './maps/stationSigns';
import { ball, box, cyl, merge, once, paint, ring, toyMaterial } from './toyKit';
import { Scatter } from './wildlifeProps';

const noRaycast = () => null;
const HALF = Math.PI / 2;
const SNOW = '#f4f8fc';
const SNOW_SHADE = '#dbe7f3';
const DARK_WOOD = '#5b3a24';
const WOOD = '#a9744a';
const ROOF = '#8b2c2c';
const PINE = '#2f6b4a';
const INK = '#1f2937';
const RED = '#dc2626';

// ------------------------------------------------------------------ chalets

/** A log chalet facing south: dark wood walls, a red gabled roof under a thick coat of snow, a chimney, lit windows. */
const chaletParts = (w: number, d: number) => {
  const wallH = 1.4;
  const rise = 0.95;
  const run = d / 2 + 0.28;
  const pitch = Math.atan2(rise, run);
  const slope = Math.hypot(run, rise);
  const ridgeY = wallH + rise;
  return [
    paint(box(w, wallH, d), DARK_WOOD, { at: [0, wallH / 2, 0], shade: 0.2 }),
    ...[0.3, 0.7, 1.1].map((y) => paint(box(w + 0.04, 0.07, d + 0.04), '#3b2414', { at: [0, y, 0], shade: 0 })),
    // gable ends, filled in under the slopes
    ...[-1, 1].map((s) => paint(cyl(1, 1, 0.06, 3).rotateZ(HALF).rotateX(-HALF), DARK_WOOD, { scale: [1, rise / 1.5, d / 1.732], at: [s * (w / 2 - 0.02), wallH + rise / 3, 0] })),
    ...[-1, 1].flatMap((s) => [
      paint(box(w + 0.5, 0.14, slope), ROOF, { rot: [s * pitch, 0, 0], at: [0, wallH + rise / 2, s * (run / 2)], shade: 0.1 }),
      // the snow: thicker, with a rounded edge hanging over the eave
      paint(box(w + 0.56, 0.2, slope + 0.04), SNOW, { rot: [s * pitch, 0, 0], at: [0, wallH + rise / 2 + 0.16, s * (run / 2)], shade: 0.08 }),
      paint(cyl(0.11, 0.11, w + 0.56, 8), SNOW, { rot: [0, 0, HALF], at: [0, wallH + 0.02, s * (run + 0.02)], shade: 0 }),
    ]),
    paint(cyl(0.16, 0.16, w + 0.56, 8), SNOW, { rot: [0, 0, HALF], at: [0, ridgeY + 0.16, 0], shade: 0 }),
    // door, two lit windows and a snow-capped chimney
    paint(box(0.55, 0.95, 0.07), '#3b2414', { at: [0, 0.475, d / 2 + 0.03], shade: 0.1 }),
    paint(ball(0.035, 6, 5), '#fbbf24', { at: [0.18, 0.5, d / 2 + 0.08], shade: 0 }),
    paint(box(0.7, 0.08, 0.2), SNOW, { at: [0, 1.0, d / 2 + 0.12], shade: 0 }),
    ...[-1, 1].flatMap((s) => {
      const x = s * Math.min(w / 2 - 0.6, 1.0);
      return [
        paint(box(0.5, 0.5, 0.05), '#5b3a24', { at: [x, 0.85, d / 2 + 0.02], shade: 0 }),
        paint(box(0.4, 0.4, 0.06), '#fde68a', { at: [x, 0.85, d / 2 + 0.03], shade: 0 }),
        paint(box(0.04, 0.4, 0.07), '#5b3a24', { at: [x, 0.85, d / 2 + 0.035], shade: 0 }),
        paint(box(0.58, 0.07, 0.12), SNOW, { at: [x, 0.62, d / 2 + 0.07], shade: 0 }),
      ];
    }),
    paint(box(0.4, 0.9, 0.4), '#78716c', { at: [w / 4, ridgeY + 0.1, -d / 4], shade: 0.2 }),
    paint(box(0.5, 0.14, 0.5), SNOW, { at: [w / 4, ridgeY + 0.6, -d / 4], shade: 0 }),
  ];
};

// ------------------------------------------------------------------ the cable car

const [STATION_W, STATION_D] = WINTER_STATION.size;
const [SX, SZ] = WINTER_STATION.at;
const [PX, PZ] = WINTER_PYLON.at;
/** Both ends of the cable: [x, y, z]. */
const CABLE_FROM = new THREE.Vector3(SX, WINTER_STATION.roofY + 0.7, SZ);
const CABLE_TO = new THREE.Vector3(PX, WINTER_PYLON.topY, PZ);

const stationParts = () => [
  paint(box(STATION_W, 1.9, STATION_D), '#7c5a3c', { at: [0, 0.95, 0], shade: 0.2 }),
  paint(box(STATION_W + 0.4, 0.14, STATION_D + 0.4), ROOF, { at: [0, 1.97, 0], shade: 0.1 }),
  paint(box(STATION_W + 0.46, 0.2, STATION_D + 0.46), SNOW, { at: [0, 2.14, 0], shade: 0.08 }),
  // the wheel on the roof that carries the cable, on a post
  paint(cyl(0.07, 0.07, 0.7, 8), '#64748b', { at: [0, WINTER_STATION.roofY - 0.1, 0] }),
  paint(ring(0.28, 0.04, Math.PI * 2, 20), '#334155', { rot: [0, HALF, 0], at: [0, WINTER_STATION.roofY + 0.5, 0] }),
  // the doorway, open to the south, and a lit sign above it
  paint(box(0.9, 1.3, 0.06), '#1f2937', { at: [0, 0.65, STATION_D / 2 + 0.02], shade: 0 }),
  paint(box(1.3, 0.28, 0.06), '#0f766e', { at: [0, 1.6, STATION_D / 2 + 0.03], shade: 0 }),
];

const pylonParts = () => [
  ...[-1, 1].map((s) => paint(cyl(0.05, 0.09, WINTER_PYLON.topY, 8), '#64748b', { rot: [0, 0, s * 0.07], at: [s * 0.1, WINTER_PYLON.topY / 2, 0] })),
  ...[0.8, 1.7, 2.6].map((y) => paint(box(0.42 - y * 0.05, 0.04, 0.04), '#64748b', { at: [0, y, 0] })),
  paint(box(0.9, 0.06, 0.06), '#334155', { at: [0, WINTER_PYLON.topY, 0] }),
  paint(box(0.3, 0.1, 0.16), SNOW, { at: [0, WINTER_PYLON.topY + 0.08, 0], shade: 0 }),
  paint(cyl(0.28, 0.34, 0.14, 10), '#57534e', { at: [0, 0.07, 0] }),
];

const cableParts = () => {
  const dir = CABLE_TO.clone().sub(CABLE_FROM);
  const mid = CABLE_FROM.clone().add(CABLE_TO).multiplyScalar(0.5);
  const euler = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir.clone().normalize()));
  return [paint(box(dir.length(), 0.03, 0.03), INK, { rot: [euler.x, euler.y, euler.z], at: [mid.x, mid.y, mid.z], shade: 0 })];
};

/** The gondola, hanging from the cable: origin at the cable. */
const gondolaParts = () => [
  paint(cyl(0.02, 0.02, 0.4, 6), INK, { at: [0, -0.2, 0], shade: 0 }),
  paint(box(0.2, 0.06, 0.1), INK, { at: [0, -0.03, 0], shade: 0 }),
  paint(box(0.62, 0.42, 0.42), RED, { at: [0, -0.62, 0], shade: 0.15 }),
  paint(box(0.64, 0.08, 0.44), '#f8fafc', { at: [0, -0.4, 0], shade: 0 }),
  paint(box(0.5, 0.18, 0.44), '#bae6fd', { at: [0, -0.62, 0], shade: 0 }),
];

/** The gondola rides the cable up and down; it stops when the map is hidden. */
function Gondola() {
  const ref = useRef<THREE.Mesh>(null);
  useMapFrame(({ clock }) => {
    const u = 0.5 + 0.4 * Math.sin(clock.elapsedTime * 0.25);
    ref.current?.position.lerpVectors(CABLE_FROM, CABLE_TO, u);
  });
  return <mesh ref={ref} geometry={geometryOf('gondola')} material={toyMaterial()} position={CABLE_FROM} castShadow raycast={noRaycast} />;
}

// ------------------------------------------------------------------ pines, mounds, bench

/** A pine in three green tiers, each under a cap of snow. */
const pineParts = () => [
  paint(cyl(0.1, 0.14, 0.7, 7), '#4a2f1b', { at: [0, 0.35, 0] }),
  ...[
    [0.85, 0.5, 1.0],
    [0.65, 0.5, 1.55],
    [0.42, 0.5, 2.05],
  ].flatMap(([r, h, y]) => [
    paint(cyl(0, r!, h! * 1.5, 8), PINE, { at: [0, y!, 0], shade: 0.3 }),
    paint(cyl(0, r! * 0.8, h! * 1.1, 8), SNOW, { at: [0, y! + 0.2, 0], shade: 0.1 }),
  ]),
];

const moundParts = () => [paint(ball(0.7, 12, 8), SNOW, { scale: [1.5, 0.5, 1.15], at: [0, 0, 0], shade: 0.1 })];

/** A wooden bench in the snow, with a pair of red gloves on its seat. */
const benchParts = () => {
  const [w, d] = WINTER_BENCH.size;
  return [
    paint(box(w, 0.06, d), WOOD, { at: [0, 0.45, 0] }),
    paint(box(w, 0.4, 0.05), WOOD, { at: [0, 0.7, -d / 2 + 0.03] }),
    ...[-1, 1].map((s) => paint(box(0.07, 0.45, d - 0.06), DARK_WOOD, { at: [s * (w / 2 - 0.1), 0.225, 0] })),
    // a drift of snow on the seat
    paint(box(w - 0.1, 0.05, d - 0.1), SNOW, { at: [0.15, 0.5, 0], shade: 0 }),
  ];
};

const glovesParts = () =>
  [-0.2, 0.2].flatMap((x, i) => {
    const flip = i ? -1 : 1;
    return [
      paint(box(0.13, 0.05, 0.16), RED, { at: [x, 0.55, 0], shade: 0.1 }),
      paint(box(0.14, 0.07, 0.06), '#f8fafc', { at: [x, 0.56, 0.1], shade: 0 }),
      ...[-0.04, -0.013, 0.013, 0.04].map((dx) => paint(box(0.025, 0.04, 0.08), RED, { at: [x + dx, 0.55, -0.11], shade: 0.1 })),
      paint(box(0.05, 0.04, 0.07), RED, { rot: [0, flip * 0.6, 0], at: [x + flip * 0.09, 0.55, -0.02], shade: 0.1 }),
    ];
  });

// ------------------------------------------------------------------ the snowman, the sled, the skates

const snowmanParts = () => [
  paint(ball(0.4, 16, 12), SNOW, { at: [0, 0.36, 0], shade: 0.12 }),
  paint(ball(0.29, 14, 10), SNOW, { at: [0, 0.88, 0], shade: 0.12 }),
  paint(ball(0.21, 14, 10), SNOW, { at: [0, 1.3, 0], shade: 0.12 }),
  // the scarf: a red band with two stripes and a tail hanging in front
  paint(ring(0.2, 0.055, Math.PI * 2, 18), RED, { rot: [HALF, 0, 0], at: [0, 1.12, 0], shade: 0.1 }),
  paint(ring(0.2, 0.056, Math.PI * 2, 18), '#f8fafc', { rot: [HALF, 0, 0], at: [0, 1.1, 0], scale: [1, 1, 0.35], shade: 0 }),
  paint(box(0.12, 0.34, 0.04), RED, { rot: [0, 0, 0.12], at: [0.1, 0.92, 0.25], shade: 0.1 }),
  paint(box(0.12, 0.06, 0.042), '#f8fafc', { rot: [0, 0, 0.12], at: [0.1, 0.84, 0.25], shade: 0 }),
  // face
  paint(cyl(0, 0.04, 0.22, 6), '#f97316', { rot: [HALF, 0, 0], at: [0, 1.28, 0.27], shade: 0 }),
  ...[-0.07, 0.07].map((x) => paint(ball(0.025, 6, 5), INK, { at: [x, 1.36, 0.19], shade: 0 })),
  ...[0.84, 0.66].map((y) => paint(ball(0.03, 6, 5), INK, { at: [0, y, 0.28], shade: 0 })),
  // twig arms and a small hat
  ...[-1, 1].map((s) => paint(cyl(0.015, 0.02, 0.5, 5), '#6b4423', { rot: [0, 0, s * 1.1], at: [s * 0.4, 0.98, 0], shade: 0 })),
  paint(cyl(0.2, 0.2, 0.03, 12), INK, { at: [0, 1.5, 0], shade: 0 }),
  paint(cyl(0.12, 0.12, 0.18, 12), INK, { at: [0, 1.6, 0], shade: 0 }),
  paint(cyl(0.125, 0.125, 0.04, 12), '#16a34a', { at: [0, 1.54, 0], shade: 0 }),
];

/** A wooden sled with two runners, a rope and a drift of snow behind it. */
const sledParts = () => [
  ...[-0.2, 0.2].map((z) => paint(box(1.1, 0.04, 0.05), '#64748b', { at: [0, 0.07, z], shade: 0 })),
  ...[-0.5, 0.5].flatMap((x) => [-0.2, 0.2].map((z) => paint(box(0.04, 0.12, 0.04), DARK_WOOD, { at: [x, 0.12, z] }))),
  ...Array.from({ length: 5 }, (_, i) => paint(box(0.14, 0.04, 0.55), i % 2 ? WOOD : '#96653f', { at: [-0.42 + i * 0.21, 0.2, 0] })),
  paint(ring(0.11, 0.012, Math.PI, 8), '#f59e0b', { rot: [0, HALF, 0], at: [0.56, 0.16, 0], shade: 0 }),
  paint(ball(0.35, 10, 6), SNOW, { scale: [1.3, 0.3, 1], at: [-0.2, 0.1, 0.3], shade: 0.1 }),
];

/** A crate on the shore with a pair of white skates on it, blades down. */
const skatesParts = () => [
  paint(box(0.7, 0.34, 0.5), WOOD, { at: [0, 0.17, 0], shade: 0.2 }),
  paint(box(0.72, 0.04, 0.52), DARK_WOOD, { at: [0, 0.35, 0], shade: 0 }),
  paint(box(0.66, 0.05, 0.46), SNOW, { at: [0, 0.39, 0], shade: 0 }),
  ...[-0.17, 0.17].flatMap((z) => [
    paint(box(0.34, 0.18, 0.12), '#f8fafc', { at: [0, 0.52, z], shade: 0.1 }),
    paint(box(0.12, 0.26, 0.12), '#f8fafc', { at: [-0.12, 0.6, z], shade: 0.1 }),
    paint(box(0.36, 0.03, 0.12), '#d4af37', { at: [0, 0.43, z], shade: 0 }),
    paint(box(0.44, 0.025, 0.03), '#e2e8f0', { at: [0.02, 0.4, z], shade: 0 }),
    paint(box(0.3, 0.02, 0.02), '#2563eb', { at: [0.02, 0.57, z + 0.065], shade: 0 }),
  ]),
];

// ------------------------------------------------------------------ the hot chocolate stall

const [STALL_W, STALL_D] = WINTER_STALL_SIZE;

/** Local to the counter front: the hut is behind it, to the north (-z). */
const cocoaStallParts = () => [
  paint(box(STALL_W, 0.95, STALL_D * 0.6), WOOD, { at: [0, 0.475, -STALL_D * 0.3 - 0.05], shade: 0.25 }),
  paint(box(STALL_W + 0.06, 0.08, STALL_D * 0.6 + 0.06), DARK_WOOD, { at: [0, 0.97, -STALL_D * 0.3 - 0.05], shade: 0 }),
  // back wall, posts and a snow-covered roof sloping to the front
  paint(box(STALL_W, 1.9, 0.08), DARK_WOOD, { at: [0, 0.95, -STALL_D + 0.2], shade: 0.2 }),
  ...[-1, 1].map((s) => paint(box(0.08, 2.0, 0.08), DARK_WOOD, { at: [s * (STALL_W / 2 - 0.04), 1.0, -0.05] })),
  paint(box(STALL_W + 0.3, 0.1, STALL_D + 0.3), ROOF, { rot: [0.14, 0, 0], at: [0, 2.05, -STALL_D / 2 + 0.1], shade: 0.1 }),
  paint(box(STALL_W + 0.36, 0.2, STALL_D + 0.3), SNOW, { rot: [0.14, 0, 0], at: [0, 2.2, -STALL_D / 2 + 0.08], shade: 0.08 }),
  // a pot on the counter with a spoon, and a stack of cups
  paint(cyl(0.17, 0.15, 0.22, 12), '#7c2d12', { at: [-0.4, 1.12, -0.3], shade: 0.1 }),
  paint(cyl(0.15, 0.15, 0.03, 12), '#3b1d0e', { at: [-0.4, 1.23, -0.3], shade: 0 }),
  ...[0, 1, 2].map((i) => paint(cyl(0.05, 0.04, 0.07, 8), '#f8fafc', { at: [-0.05, 1.04 + i * 0.065, -0.3], shade: 0 })),
  // string lights along the front edge of the roof
  ...Array.from({ length: 7 }, (_, i) => paint(ball(0.035, 6, 5), ['#fde68a', '#fb923c', '#f87171'][i % 3]!, { at: [-0.7 + i * 0.233, 1.9, 0.38], shade: 0 })),
];

/** The hero mug: a steaming mug of hot chocolate, set on the counter. */
const mugParts = () => [
  paint(cyl(0.1, 0.085, 0.16, 14), '#f8fafc', { at: [0, 0.08, 0], shade: 0.1 }),
  paint(cyl(0.085, 0.085, 0.01, 14), '#5a2d12', { at: [0, 0.155, 0], shade: 0 }),
  paint(ring(0.055, 0.016, Math.PI * 1.2, 10), '#f8fafc', { rot: [0, 0, -0.6], at: [0.1, 0.09, 0], shade: 0 }),
  // a candy cane in it
  paint(cyl(0.008, 0.008, 0.2, 5), RED, { rot: [0, 0, 0.2], at: [-0.04, 0.22, 0], shade: 0 }),
];

const STEAM = 7;
const steamGeometry = () => once('winter:steam', () => new THREE.SphereGeometry(1, 8, 6));
const steamMaterial = () => once('winter:steamMaterial', () => new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, depthWrite: false }));

/** Puffs of steam rising from the mug, each swelling and then shrinking away; they stop when the map is hidden. */
function Steam({ position }: { position: [number, number, number] }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const dummy = useRef(new THREE.Object3D());
  useMapFrame(({ clock }) => {
    const mesh = ref.current;
    if (!mesh) return;
    for (let i = 0; i < STEAM; i++) {
      const age = (clock.elapsedTime * 0.35 + i / STEAM) % 1;
      dummy.current.position.set(Math.sin(age * 6 + i * 2) * 0.05, 0.1 + age * 0.55, Math.cos(age * 5 + i) * 0.03);
      dummy.current.scale.setScalar(0.03 + 0.05 * Math.sin(age * Math.PI));
      dummy.current.updateMatrix();
      mesh.setMatrixAt(i, dummy.current.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });
  return (
    <group position={position}>
      <instancedMesh ref={ref} args={[steamGeometry(), steamMaterial(), STEAM]} frustumCulled={false} raycast={noRaycast} />
    </group>
  );
}

// ------------------------------------------------------------------ falling snow

const FLAKES = 150;
const FLAKE_BOX = { x: 22, y: 8, z: 18 };
/** [x, y, z, speed, phase]: spread over the whole village by a fixed pseudo-random walk, so it is the same every visit. */
const FLAKE_SEEDS = Array.from({ length: FLAKES }, (_, i) => {
  const r = (n: number) => {
    const v = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453;
    return v - Math.floor(v);
  };
  return [(r(1) - 0.5) * FLAKE_BOX.x, r(2) * FLAKE_BOX.y, (r(3) - 0.5) * FLAKE_BOX.z, 0.5 + r(4) * 0.7, r(5) * 6.28] as const;
});
const flakeGeometry = () => once('winter:flake', () => new THREE.SphereGeometry(1, 6, 4));
const flakeMaterial = () => once('winter:flakeMaterial', () => new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85 }));

/** Snow falling over the village; it stops when the map is hidden. Same instanced pattern as the city rain. */
export function SnowFall() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const dummy = useRef(new THREE.Object3D());
  useMapFrame(({ clock }) => {
    const mesh = ref.current;
    if (!mesh) return;
    const t = clock.elapsedTime;
    FLAKE_SEEDS.forEach(([x, y, z, speed, phase], i) => {
      const fall = (((y - t * speed) % FLAKE_BOX.y) + FLAKE_BOX.y) % FLAKE_BOX.y;
      dummy.current.position.set(x + Math.sin(t * 0.6 + phase) * 0.35, fall, z + Math.cos(t * 0.5 + phase) * 0.25);
      dummy.current.scale.setScalar(0.04 + (i % 3) * 0.012);
      dummy.current.updateMatrix();
      mesh.setMatrixAt(i, dummy.current.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[flakeGeometry(), flakeMaterial(), FLAKES]} frustumCulled={false} raycast={noRaycast} />;
}

// ------------------------------------------------------------------ the frozen lake

const [LAKE_W, LAKE_D] = WINTER_LAKE.size;

/** Scratches that skaters left on the ice: thin pale arcs, flush with the surface. */
const scratchParts = () =>
  [
    [-0.8, 0.3, 1.5, 0.2, 2.4],
    [0.9, -0.5, 1.1, 1.0, 2.8],
    [-0.2, -0.9, 0.8, 3.4, 2.2],
    [1.5, 0.7, 0.9, 4.2, 2.6],
  ].map(([x, z, r, start, arc]) => paint(ring(r!, 0.012, arc!, 24), '#eaf6ff', { rot: [-HALF, 0, start!], at: [x!, 0.042, z!], shade: 0 }));

/** A low bank of snow all round the ice, so it sits in the ground like a pond. */
const bankParts = () => {
  const out: THREE.BufferGeometry[] = [];
  const n = 26;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    // a rounded rectangle: push each point out to the box edge
    const ex = Math.cos(a);
    const ez = Math.sin(a);
    const k = 1 / Math.max(Math.abs(ex) / (LAKE_W / 2 + 0.1), Math.abs(ez) / (LAKE_D / 2 + 0.1));
    out.push(paint(ball(0.34, 8, 6), SNOW, { scale: [1.3, 0.45, 1], at: [ex * k, 0.04, ez * k], shade: 0.1 }));
  }
  return out;
};

const iceMaterial = () =>
  once(
    'winter:ice',
    () => new THREE.MeshPhysicalMaterial({ color: '#a9d6ee', roughness: 0.06, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.04, reflectivity: 0.9, envMapIntensity: 1.4 }),
  );

/** The frozen lake: a mirror of ice (clearcoat) with skate marks, inside a bank of snow. */
function FrozenLake() {
  return (
    <group position={[WINTER_LAKE.at[0], 0, WINTER_LAKE.at[1]]}>
      <mesh position={[0, 0.02, 0]} material={iceMaterial()} receiveShadow raycast={noRaycast}>
        <boxGeometry args={[LAKE_W, 0.04, LAKE_D]} />
      </mesh>
      <mesh geometry={geometryOf('scratches')} material={toyMaterial()} raycast={noRaycast} />
      <mesh geometry={geometryOf('bank')} material={toyMaterial()} receiveShadow raycast={noRaycast} />
    </group>
  );
}

// ------------------------------------------------------------------ the gate on Misty Peak

const gateParts = () => [
  ...[-0.55, 0.55].map((x) => paint(box(0.12, 1.6, 0.12), DARK_WOOD, { at: [x, 0.8, 0] })),
  paint(box(1.4, 0.34, 0.08), '#1e3a5f', { at: [0, 1.6, 0] }),
  paint(box(1.5, 0.12, 0.2), SNOW, { at: [0, 1.82, 0], shade: 0 }),
  ...[-0.55, 0.55].map((x) => paint(box(0.18, 0.1, 0.18), SNOW, { at: [x, 1.65, 0], shade: 0 })),
];

const treeParts = () => pineParts();

export const WINTER_GEOMETRY = {
  chaletA: () => chaletParts(...WINTER_CHALETS[0]!.size),
  chaletB: () => chaletParts(...WINTER_CHALETS[1]!.size),
  station: stationParts,
  pylon: pylonParts,
  cable: cableParts,
  gondola: gondolaParts,
  pine: treeParts,
  mound: moundParts,
  bench: benchParts,
  gloves: glovesParts,
  snowman: snowmanParts,
  sled: sledParts,
  skates: skatesParts,
  cocoaStall: cocoaStallParts,
  mug: mugParts,
  scratches: scratchParts,
  bank: bankParts,
  gate: gateParts,
} as const;

const geometryOf = (kind: keyof typeof WINTER_GEOMETRY) => once(`winter:${kind}`, () => merge(WINTER_GEOMETRY[kind]()));

export function WinterProp({ kind }: { kind: keyof typeof WINTER_GEOMETRY }) {
  return <mesh geometry={geometryOf(kind)} material={toyMaterial()} castShadow receiveShadow />;
}

/** The bench in the snow; the gloves lie on it until the learner has found them. */
export function GlovesBench({ taken }: { taken: boolean }) {
  return (
    <>
      <WinterProp kind="bench" />
      {!taken && <WinterProp kind="gloves" />}
    </>
  );
}

/** The cocoa stall with the steaming mug on its counter. */
export function CocoaStall() {
  return (
    <>
      <WinterProp kind="cocoaStall" />
      <mesh geometry={geometryOf('mug')} material={toyMaterial()} position={[0.25, 0.97, -0.28]} castShadow raycast={noRaycast} />
      <Steam position={[0.25, 1.13, -0.28]} />
    </>
  );
}

// ------------------------------------------------------------------ the village

/** Everything that does not change: snow, the lake, the chalets, the cable car, the pines and the falling snow. */
export function WinterGround({ onGroundClick }: { onGroundClick: (e: ThreeEvent<MouseEvent>) => void }) {
  return (
    <>
      <mesh position={[0, -0.25, 0]} receiveShadow onClick={onGroundClick}>
        <boxGeometry args={[40, 0.5, 40]} />
        <meshStandardMaterial color={SNOW} roughness={0.95} />
      </mesh>
      {/* trodden snow, from the way in to the stall and the lake */}
      <mesh position={[0, 0.004, 2.4]} raycast={noRaycast} receiveShadow>
        <boxGeometry args={[17, 0.008, 3.2]} />
        <meshStandardMaterial color={SNOW_SHADE} roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.005, 5.6]} raycast={noRaycast} receiveShadow>
        <boxGeometry args={[3, 0.008, 4.4]} />
        <meshStandardMaterial color={SNOW_SHADE} roughness={0.95} />
      </mesh>
      <FrozenLake />
      {WINTER_CHALETS.map(({ at }, i) => (
        <group key={i} position={[at[0], 0, at[1]]}>
          <WinterProp kind={i ? 'chaletB' : 'chaletA'} />
        </group>
      ))}
      <group position={[SX, 0, SZ]}>
        <WinterProp kind="station" />
      </group>
      <group position={[PX, 0, PZ]}>
        <WinterProp kind="pylon" />
      </group>
      <mesh geometry={geometryOf('cable')} material={toyMaterial()} raycast={noRaycast} />
      <Gondola />
      <Scatter geometry={geometryOf('pine')} spots={WINTER_PINES} />
      <Scatter geometry={geometryOf('mound')} spots={WINTER_MOUNDS} />
      <SnowFall />
    </>
  );
}

/** A small gate behind the trail portal on Misty Peak, with a sign; no collider. */
export function WinterTrailGate() {
  const [x, , z] = WINTER_MOUNTAIN_DOOR.position;
  const texture = signTexture('winter:gate', 448, 112, (c) => {
    c.fillStyle = '#1e3a5f';
    c.fillRect(0, 0, 448, 112);
    write(c, 'WINTER VILLAGE ❄️', 224, 58, 46, '#f4f8fc');
  });
  return (
    <group position={[x, 0, z + WINTER_MOUNTAIN_GATE_DZ]}>
      <mesh geometry={geometryOf('gate')} material={toyMaterial()} castShadow raycast={noRaycast} />
      <Sign texture={texture} size={[1.32, 0.28]} fallback="#1e3a5f" position={[0, 1.6, 0.045]} />
    </group>
  );
}
