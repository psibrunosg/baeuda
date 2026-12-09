import { useLayoutEffect, useRef } from 'react';
import { type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { FLEA_BIKE, FLEA_GROUND, FLEA_POLES, FLEA_TARGETS, FLEA_TOWN_DOOR } from './fleaLayout';
import { useMapFrame } from './mapVisibility';
import { Sign, signTexture, write } from './maps/stationSigns';
import { ball, box, cyl, lathe, merge, once, paint, ring, toyMaterial } from './toyKit';

export { AnswerCard } from './lakesideProps';

const noRaycast = () => null;
const HALF = Math.PI / 2;
const WOOD = '#b9854f';
const DARK_WOOD = '#6b4423';
const CREAM = '#fff7ed';
const BRASS = '#d4a017';
const SILVER = '#cbd5e1';
const FLAG_COLORS = ['#ef4444', '#facc15', '#22d3ee', '#a855f7', '#22c55e', '#fb923c'] as const;

// ------------------------------------------------------------------ the instanced decor

interface Spot {
  p: readonly [number, number, number];
  ry?: number;
  color: string;
}

/** One draw call for many copies of one geometry, each with its own position, turn and colour. */
function Instances({ geometry, material, spots, shadow = false }: { geometry: THREE.BufferGeometry; material: THREE.Material; spots: readonly Spot[]; shadow?: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    spots.forEach(({ p, ry = 0, color: c }, i) => {
      dummy.position.set(...p);
      dummy.rotation.set(0, ry, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, color.set(c));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [spots]);
  return <instancedMesh ref={ref} args={[geometry, material, spots.length]} castShadow={shadow} receiveShadow={shadow} raycast={noRaycast} />;
}

/** The tents: width, colours of the stripes and where each stands (the awning's scalloped edge is instanced). */
const TENTS = [
  { id: 'clock', w: 2.1, a: '#dc2626', b: CREAM },
  { id: 'vase', w: 2.1, a: '#0e7490', b: CREAM },
  { id: 'record', w: 2.1, a: '#d97706', b: CREAM },
] as const;
const SCALLOPS: readonly Spot[] = TENTS.flatMap(({ id, w, a, b }) => {
  const [x, , z] = FLEA_TARGETS[id].at;
  return Array.from({ length: 8 }, (_, i) => ({
    p: [x - w / 2 + (i + 0.5) * (w / 8), 2.2, z + 0.7] as const,
    color: i % 2 ? b : a,
  }));
});
const scallopGeometry = () => once('flea:scallop', () => paint(ball(0.13, 8, 6), '#ffffff', { scale: [1, 0.55, 0.7], shade: 0 }));

/** Wooden crates: stacked behind the stalls and beside the lanes, as [x, y, z, turn]. */
const CRATES: readonly Spot[] = [
  { p: [-4.35, 0.2, -2.45], ry: 0.2, color: '#c08a52' },
  { p: [-4.35, 0.6, -2.45], ry: -0.1, color: '#a9743f' },
  { p: [-3.85, 0.2, -2.6], ry: 0.4, color: '#b9854f' },
  { p: [1.2, 0.2, -2.7], ry: 0.1, color: '#b9854f' },
  { p: [4.1, 0.2, -2.3], ry: -0.2, color: '#c08a52' },
  { p: [4.1, 0.6, -2.3], ry: 0.3, color: '#a9743f' },
  { p: [4.55, 0.2, -1.7], ry: 0.5, color: '#b9854f' },
  { p: [-4.4, 0.2, 2.8], ry: 0.3, color: '#c08a52' },
  { p: [4.4, 0.2, 3.0], ry: -0.3, color: '#b9854f' },
];
const crateGeometry = () =>
  once('flea:crate', () =>
    merge([
      paint(box(0.42, 0.36, 0.42), '#ffffff', { shade: 0.1 }),
      paint(box(0.46, 0.05, 0.46), '#ffffff', { at: [0, 0.16, 0], shade: 0 }),
      paint(box(0.46, 0.05, 0.46), '#ffffff', { at: [0, -0.16, 0], shade: 0 }),
    ]),
  );

/** Flags of the bunting strung between the poles; flags sag to y 2.75 in the middle. */
const sag = (t: number) => 3.0 - 0.28 * Math.sin(t * Math.PI);
const FLAG_COUNT = 9;
const FLAGS: readonly Spot[] = (() => {
  const out: Spot[] = [];
  const strings: [readonly [number, number], readonly [number, number]][] = [];
  for (const side of [-5.3, 5.3]) {
    const zs = FLEA_POLES.filter(([x]) => x === side).map(([, z]) => z).sort((a, b) => a - b);
    zs.slice(1).forEach((z, i) => strings.push([[side, zs[i]!], [side, z]]));
  }
  const back = FLEA_POLES.filter(([, z]) => z === -3.5).sort((a, b) => a[0] - b[0]);
  back.slice(1).forEach((q, i) => strings.push([back[i]!, q]));
  strings.forEach(([a, b], s) => {
    const n = Math.max(3, Math.round((Math.hypot(b[0] - a[0], b[1] - a[1]) / 3.6) * FLAG_COUNT));
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      out.push({
        p: [a[0] + (b[0] - a[0]) * t, sag(t), a[1] + (b[1] - a[1]) * t],
        // the flags face the square
        ry: a[0] === b[0] ? HALF : 0,
        color: FLAG_COLORS[(s * 3 + i) % FLAG_COLORS.length]!,
      });
    }
  });
  return out;
})();
// a triangle hanging point down, seen from both sides
const flagGeometry = () => once('flea:flag', () => paint(new THREE.CircleGeometry(0.15, 3).rotateZ(Math.PI / 2 + Math.PI), '#ffffff', { shade: 0 }));
const flagMaterial = () => once('flea:flagMat', () => new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.85 }));

const poleParts = () => [
  ...FLEA_POLES.map(([x, z]) => paint(cyl(0.045, 0.06, 3.0, 8), DARK_WOOD, { at: [x, 1.5, z] })),
  ...FLEA_POLES.map(([x, z]) => paint(ball(0.08, 8, 6), BRASS, { at: [x, 3.04, z] })),
];

/** Rugs on the ground: striped, in front of the stalls. */
const rugParts = () => {
  const rug = (x: number, z: number, w: number, d: number, a: string, b: string, turn = 0) => [
    paint(box(w, 0.02, d), a, { rot: [0, turn, 0], at: [x, 0.012, z], shade: 0 }),
    ...[-0.3, 0, 0.3].map((k) => paint(box(w * 0.9, 0.022, d * 0.1), b, { rot: [0, turn, 0], at: [x + Math.sin(turn) * k * d, 0.014, z + Math.cos(turn) * k * d], shade: 0 })),
  ];
  return [
    ...rug(-3.2, -0.7, 1.9, 0.9, '#9f1239', '#fde68a'),
    ...rug(-0.5, -0.9, 1.9, 0.9, '#155e75', '#fcd34d', 0.05),
    ...rug(2.1, -0.8, 1.9, 0.9, '#7c2d12', '#fdba74', -0.05),
    ...rug(0, 3.0, 2.4, 1.2, '#4338ca', '#fef3c7'),
  ];
};

// ------------------------------------------------------------------ the stalls

/** A tent over a table: four poles, a striped slanting roof, a back cloth; the table and its skirt. */
const tentParts = (w: number, a: string, b: string) => [
  ...[-1, 1].flatMap((s) => [
    paint(cyl(0.04, 0.04, 2.3, 8), DARK_WOOD, { at: [s * (w / 2 - 0.05), 1.15, 0.65] }),
    paint(cyl(0.04, 0.04, 2.5, 8), DARK_WOOD, { at: [s * (w / 2 - 0.05), 1.25, -0.5] }),
  ]),
  ...Array.from({ length: 8 }, (_, i) =>
    paint(box(w / 8 + 0.004, 0.05, 1.4), i % 2 ? b : a, { rot: [0.14, 0, 0], at: [-w / 2 + (i + 0.5) * (w / 8), 2.32, 0.1] }),
  ),
  paint(box(w, 1.9, 0.03), '#f5ead8', { at: [0, 1.2, -0.52] }),
  // the table and its skirt
  paint(box(w - 0.3, 0.06, 0.62), WOOD, { at: [0, 0.8, 0.12] }),
  ...[-1, 1].flatMap((s) => [0.28, -0.04].map((z) => paint(box(0.06, 0.78, 0.06), DARK_WOOD, { at: [s * (w / 2 - 0.2), 0.39, z] }))),
  paint(box(w - 0.3, 0.48, 0.02), b === CREAM ? a : b, { at: [0, 0.54, 0.43] }),
];

const clockParts = () => [
  ...tentParts(2.1, '#dc2626', CREAM),
  // the antique mantel clock: a dark wooden case, a cream face, brass trim, a pendulum below
  paint(box(0.42, 0.55, 0.22), '#4a2c14', { at: [0, 1.11, 0.1] }),
  paint(box(0.5, 0.06, 0.28), '#4a2c14', { at: [0, 1.4, 0.1] }),
  paint(cyl(0.2, 0.2, 0.03, 20), CREAM, { rot: [HALF, 0, 0], at: [0, 1.2, 0.22], shade: 0 }),
  paint(ring(0.2, 0.02, Math.PI * 2, 20), BRASS, { at: [0, 1.2, 0.23] }),
  paint(box(0.02, 0.15, 0.015), '#111827', { at: [0, 1.26, 0.24], shade: 0 }),
  paint(box(0.11, 0.02, 0.015), '#111827', { rot: [0, 0, 0.6], at: [0.04, 1.18, 0.24], shade: 0 }),
  paint(box(0.2, 0.2, 0.01), '#7a4a22', { at: [0, 0.97, 0.22] }),
  paint(ball(0.05, 8, 6), BRASS, { at: [0, 0.97, 0.23] }),
  // other old things on the table: a candlestick, books, a teapot
  paint(cyl(0.025, 0.05, 0.3, 8), BRASS, { at: [-0.7, 0.98, 0.1] }),
  paint(cyl(0.05, 0.05, 0.02, 10), BRASS, { at: [-0.7, 0.84, 0.1] }),
  paint(box(0.3, 0.05, 0.22), '#7f1d1d', { at: [0.62, 0.85, 0.1] }),
  paint(box(0.28, 0.05, 0.2), '#1e3a8a', { rot: [0, 0.2, 0], at: [0.62, 0.9, 0.1] }),
  paint(ball(0.1, 10, 8), '#e5e7eb', { scale: [1.2, 0.9, 1], at: [0.62, 1.0, 0.1] }),
  paint(cyl(0.025, 0.03, 0.05, 8), '#e5e7eb', { at: [0.62, 1.1, 0.1] }),
];

const potteryParts = () => {
  const colors = ['#b45309', '#0e7490', '#be123c', '#a16207', '#4d7c0f', '#7c3aed'];
  // belly, a tall neck, a wide bowl: each profile is [radius, height] from the base up
  const profiles = [
    [[0, 0], [0.07, 0], [0.1, 0.04], [0.15, 0.16], [0.12, 0.3], [0.06, 0.38], [0.07, 0.43], [0.09, 0.45]],
    [[0, 0], [0.06, 0], [0.08, 0.1], [0.07, 0.3], [0.05, 0.45], [0.06, 0.52], [0.09, 0.55]],
    [[0, 0], [0.08, 0], [0.16, 0.06], [0.2, 0.14], [0.19, 0.2], [0.17, 0.22]],
  ] as const;
  const vase = (x: number, y: number, z: number, p: 0 | 1 | 2, c: number) => paint(lathe(profiles[p], 14), colors[c % colors.length]!, { at: [x, y, z], shade: 0.1 });
  return [
    ...tentParts(2.1, '#0e7490', CREAM),
    vase(-0.75, 0.83, 0.15, 0, 0),
    vase(-0.4, 0.83, 0.22, 1, 1),
    vase(-0.05, 0.83, 0.12, 2, 2),
    vase(0.3, 0.83, 0.2, 0, 3),
    vase(0.65, 0.83, 0.12, 1, 4),
    // a shelf at the back with more
    paint(box(1.7, 0.04, 0.22), WOOD, { at: [0, 1.4, -0.38] }),
    ...[-0.6, -0.2, 0.2, 0.6].map((x, i) => vase(x, 1.42, -0.38, ([0, 1, 2, 0] as const)[i]!, i + 2)),
    // a pot with a plant on the floor
    paint(cyl(0.16, 0.12, 0.28, 12), '#b45309', { at: [-0.95, 0.14, 0.62] }),
    paint(ball(0.18, 8, 6), '#4d7c0f', { scale: [1, 0.8, 1], at: [-0.95, 0.42, 0.62] }),
  ];
};

const recordStallParts = () => [
  ...tentParts(2.1, '#d97706', CREAM),
  // the wooden record player: a case, a black record, a metal arm, a horn
  paint(box(0.7, 0.2, 0.5), '#8b5a2b', { at: [-0.3, 0.93, 0.12] }),
  paint(box(0.74, 0.03, 0.54), '#6b4423', { at: [-0.3, 1.04, 0.12] }),
  paint(cyl(0.2, 0.2, 0.02, 24), '#111827', { at: [-0.35, 1.07, 0.12], shade: 0 }),
  paint(cyl(0.06, 0.06, 0.022, 12), '#dc2626', { at: [-0.35, 1.075, 0.12], shade: 0 }),
  paint(box(0.3, 0.015, 0.02), SILVER, { rot: [0, 0.5, 0], at: [-0.2, 1.1, 0.0] }),
  paint(cyl(0.012, 0.012, 0.12, 6), SILVER, { at: [-0.05, 1.12, -0.08] }),
  // the horn
  paint(new THREE.ConeGeometry(0.2, 0.34, 14, 1, true), BRASS, { rot: [HALF, 0, 0], at: [-0.3, 1.34, -0.12] }),
  paint(cyl(0.02, 0.02, 0.22, 6), BRASS, { at: [-0.3, 1.2, -0.04] }),
  // a crate of records on the table, sleeves standing in a row
  paint(box(0.7, 0.16, 0.34), '#a9743f', { at: [0.62, 0.9, 0.12] }),
  ...Array.from({ length: 7 }, (_, i) =>
    paint(box(0.04, 0.3, 0.3), ['#ef4444', '#facc15', '#22d3ee', '#a855f7', '#f9fafb', '#22c55e', '#fb923c'][i]!, { rot: [0, 0, (i - 3) * 0.05], at: [0.4 + i * 0.07, 1.06, 0.12] }),
  ),
  // records on the back cloth
  ...[-0.8, -0.2, 0.5].map((x, i) => paint(cyl(0.18, 0.18, 0.015, 18), '#111827', { rot: [HALF, 0, 0], at: [x + 0.1, 1.55 + (i % 2) * 0.12, -0.49], shade: 0 })),
];

const cameraTableParts = () => [
  // a small round table
  paint(cyl(0.5, 0.5, 0.05, 20), WOOD, { at: [0, 0.78, 0.1] }),
  paint(cyl(0.05, 0.08, 0.76, 8), DARK_WOOD, { at: [0, 0.38, 0.1] }),
  paint(cyl(0.3, 0.3, 0.04, 14), DARK_WOOD, { at: [0, 0.02, 0.1] }),
  // the retro camera: a silver body with a black leather top and bottom, a lens, a finder and a flash
  paint(box(0.4, 0.14, 0.18), SILVER, { at: [0, 0.94, 0.1], shade: 0.05 }),
  paint(box(0.4, 0.04, 0.18), '#1f2937', { at: [0, 1.03, 0.1] }),
  paint(box(0.4, 0.04, 0.18), '#1f2937', { at: [0, 0.86, 0.1] }),
  paint(cyl(0.065, 0.075, 0.1, 14), '#374151', { rot: [HALF, 0, 0], at: [0, 0.95, 0.24] }),
  paint(cyl(0.045, 0.045, 0.02, 14), '#60a5fa', { rot: [HALF, 0, 0], at: [0, 0.95, 0.3], shade: 0 }),
  paint(box(0.08, 0.06, 0.05), '#e5e7eb', { at: [-0.14, 1.08, 0.1] }),
  paint(cyl(0.03, 0.03, 0.04, 8), BRASS, { at: [0.14, 1.07, 0.1] }),
  // a price card leaning on the table
  paint(box(0.26, 0.17, 0.012), '#fef3c7', { rot: [-0.25, 0, 0], at: [0.3, 0.87, 0.38], shade: 0 }),
  // an old suitcase and a stack of photo albums on the floor beside
  paint(box(0.42, 0.28, 0.2), '#92400e', { at: [-0.62, 0.14, 0.2] }),
  paint(box(0.44, 0.03, 0.22), '#451a03', { at: [-0.62, 0.17, 0.2] }),
];

/** A vintage bicycle leaning, 1.4 long and 0.9 tall, facing +x; a basket on the front. */
const bikeParts = () => {
  const R = 0.36;
  const wheel = (x: number) => [
    paint(ring(R, 0.025, Math.PI * 2, 24), '#1f2937', { at: [x, R + 0.02, 0] }),
    paint(cyl(0.04, 0.04, 0.05, 8), SILVER, { rot: [HALF, 0, 0], at: [x, R + 0.02, 0] }),
    ...[0, 1, 2, 3].map((i) => paint(box(R * 2 - 0.04, 0.008, 0.008), SILVER, { rot: [0, 0, (i * Math.PI) / 4], at: [x, R + 0.02, 0], shade: 0 })),
  ];
  return [
    ...wheel(-0.5),
    ...wheel(0.5),
    // the frame, in teal
    paint(box(0.92, 0.035, 0.035), '#0f766e', { rot: [0, 0, 0.05], at: [0, 0.6, 0] }),
    paint(box(0.62, 0.035, 0.035), '#0f766e', { rot: [0, 0, -0.62], at: [-0.28, 0.45, 0] }),
    paint(box(0.5, 0.035, 0.035), '#0f766e', { rot: [0, 0, 0.9], at: [0.25, 0.43, 0] }),
    paint(box(0.035, 0.5, 0.035), '#0f766e', { rot: [0, 0, 0.35], at: [0.47, 0.5, 0] }),
    // the seat, the handlebar and the basket
    paint(box(0.2, 0.04, 0.1), '#7c2d12', { at: [-0.46, 0.8, 0] }),
    paint(box(0.03, 0.2, 0.03), SILVER, { at: [-0.4, 0.68, 0] }),
    paint(box(0.04, 0.04, 0.5), '#1f2937', { at: [0.55, 0.88, 0] }),
    paint(box(0.26, 0.16, 0.3), '#a16207', { at: [0.62, 0.7, 0] }),
    paint(ball(0.04, 6, 5), BRASS, { at: [0.55, 0.88, 0.26] }),
  ];
};

// ------------------------------------------------------------------ the gate, in town

const gateParts = () => [
  ...[-0.7, 0.7].map((x) => paint(box(0.12, 1.55, 0.12), DARK_WOOD, { at: [x, 0.78, 0] })),
  paint(box(1.7, 0.42, 0.1), '#b45309', { at: [0, 1.6, 0] }),
  paint(box(1.82, 0.07, 0.15), '#dc2626', { at: [0, 1.86, 0] }),
  ...Array.from({ length: 8 }, (_, i) => paint(ball(0.07, 6, 5), i % 2 ? CREAM : '#dc2626', { scale: [1, 0.6, 0.8], at: [-0.77 + i * 0.22, 1.8, 0.06] })),
  // a crate and a vase beside the arch
  paint(box(0.34, 0.3, 0.34), '#b9854f', { at: [0.95, 0.15, 0.1] }),
  paint(lathe([[0, 0], [0.06, 0], [0.12, 0.12], [0.08, 0.3], [0.09, 0.34]], 12), '#0e7490', { at: [0.95, 0.3, 0.1] }),
];

export const FLEA_GEOMETRY = {
  clockStall: clockParts,
  potteryStall: potteryParts,
  recordStall: recordStallParts,
  cameraTable: cameraTableParts,
  bike: bikeParts,
  rugs: rugParts,
  poles: poleParts,
  gate: gateParts,
} as const;

type GeometryKey = keyof typeof FLEA_GEOMETRY;
const geometryOf = (kind: GeometryKey) => once(`flea:${kind}`, () => merge(FLEA_GEOMETRY[kind]()));

export function FleaProp({ kind }: { kind: GeometryKey }) {
  return <mesh geometry={geometryOf(kind)} material={toyMaterial()} castShadow receiveShadow />;
}

/** A sign over a stall: coloured plate, bold words. */
export function StallSign({ text, color, width = 1.2, position }: { text: string; color: string; width?: number; position: [number, number, number] }) {
  const texture = signTexture(`flea:sign:${text}`, 256, 72, (c) => {
    c.fillStyle = color;
    c.fillRect(0, 0, 256, 72);
    write(c, text, 128, 38, 40, '#ffffff');
  });
  return <Sign texture={texture} size={[width, width * (72 / 256)]} fallback={color} position={position} />;
}

/** The record turns while the player is on; it speeds up when the learner found it. */
export function SpinningRecord({ playing }: { playing: boolean }) {
  const disc = useRef<THREE.Mesh>(null);
  useMapFrame((_, delta) => {
    if (disc.current && playing) disc.current.rotation.y += Math.min(delta, 0.05) * 3;
  });
  // the label is off centre, so the turn can be seen
  return (
    <group position={[-0.35, 1.085, 0.12]}>
      <mesh ref={disc} raycast={noRaycast}>
        <cylinderGeometry args={[0.15, 0.15, 0.004, 24]} />
        <meshStandardMaterial color="#1f2937" roughness={0.4} />
        <mesh position={[0.08, 0.004, 0]} raycast={noRaycast}>
          <cylinderGeometry args={[0.035, 0.035, 0.004, 10]} />
          <meshBasicMaterial color="#facc15" />
        </mesh>
      </mesh>
    </group>
  );
}

/** The clock's pendulum: swings from the case. */
export function Pendulum() {
  const arm = useRef<THREE.Group>(null);
  useMapFrame(({ clock }) => {
    if (arm.current) arm.current.rotation.z = Math.sin(clock.elapsedTime * 3) * 0.25;
  });
  return (
    <group ref={arm} position={[0, 1.0, 0.24]}>
      <mesh position={[0, -0.1, 0]} raycast={noRaycast}>
        <boxGeometry args={[0.012, 0.2, 0.008]} />
        <meshStandardMaterial color={BRASS} />
      </mesh>
      <mesh position={[0, -0.21, 0]} raycast={noRaycast}>
        <sphereGeometry args={[0.035, 8, 6]} />
        <meshStandardMaterial color={BRASS} metalness={0.5} roughness={0.3} />
      </mesh>
    </group>
  );
}

// ------------------------------------------------------------------ the market

/** Everything that does not change: the ground, crates, bunting, poles, rugs, the awning edges and the bicycle. */
export function FleaGround({ onGroundClick }: { onGroundClick: (e: ThreeEvent<MouseEvent>) => void }) {
  const [w, d] = FLEA_GROUND.size;
  return (
    <>
      <mesh position={[0, -0.25, 0]} receiveShadow onClick={onGroundClick}>
        <boxGeometry args={[40, 0.5, 40]} />
        <meshStandardMaterial color="#8fb56a" roughness={0.95} />
      </mesh>
      <mesh position={[FLEA_GROUND.at[0], 0.0, FLEA_GROUND.at[1]]} receiveShadow onClick={onGroundClick}>
        <boxGeometry args={[w, 0.02, d]} />
        <meshStandardMaterial color="#cdbb97" roughness={0.9} />
      </mesh>
      <mesh geometry={geometryOf('rugs')} material={toyMaterial()} receiveShadow raycast={noRaycast} />
      <mesh geometry={geometryOf('poles')} material={toyMaterial()} castShadow raycast={noRaycast} />
      <Instances geometry={scallopGeometry()} material={toyMaterial()} spots={SCALLOPS} shadow />
      <Instances geometry={crateGeometry()} material={toyMaterial()} spots={CRATES} shadow />
      <Instances geometry={flagGeometry()} material={flagMaterial()} spots={FLAGS} />
      <group position={[FLEA_BIKE.at[0], 0, FLEA_BIKE.at[2]]} rotation={[0, 0, 0]}>
        <mesh geometry={geometryOf('bike')} material={toyMaterial()} castShadow raycast={noRaycast} />
      </group>
    </>
  );
}

/** Arch at the town portal. */
export function FleaTownGate() {
  const [x, , z] = FLEA_TOWN_DOOR.position;
  const texture = signTexture('flea:town', 512, 112, (c) => {
    c.fillStyle = '#b45309';
    c.fillRect(0, 0, 512, 112);
    write(c, 'FLEA MARKET', 256, 58, 60, '#fff7e6');
  });
  return (
    <group position={[x, 0.04, z - 0.5]}>
      <mesh geometry={geometryOf('gate')} material={toyMaterial()} castShadow raycast={noRaycast} />
      <Sign texture={texture} size={[1.5, 0.33]} fallback="#b45309" position={[0, 1.6, 0.056]} />
    </group>
  );
}
