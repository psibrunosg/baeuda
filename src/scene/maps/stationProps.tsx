import { useLayoutEffect, useRef } from 'react';
import { type ThreeElements } from '@react-three/fiber';
import * as THREE from 'three';
import { useMapFrame } from '../mapVisibility';
import { Sign, signTexture, write } from './stationSigns';
import { CLOCK_POST, STATION_TARGETS, STATION_TRAIN_WAITING } from '../stationLayout';
import { ball, box, cyl, merge, once, paint, rbox, ring, toyMaterial, type ToyFinish, type Vec3 } from '../toyKit';

const noRaycast = () => null;
const HALF = Math.PI / 2;
export const WHITE = '#f8fafc';
const CREAM = '#f3e8d0';
const SILVER = '#cbd5e1';
const INK = '#1f2937';
const IRON = '#27313f';
const BRASS = '#d4a017';
const RED = '#b91c1c';
const GREEN = '#1f5c4a';
const NAVY = '#1e3a8a';
const WOOD = '#b47b4e';
const DARK_WOOD = '#6b4226';
const LEATHER = '#9a5b32';
const STONE = '#d9d0bf';

/** The clock shows five to nine: the train leaves at nine. */
export const CLOCK_TIME = { hour: 8, minute: 55 };

export const STATION_BOARDS = {
  departures: {
    title: 'DEPARTURES',
    rows: [
      { time: '09:00', platform: 2, status: 'ON TIME' },
      { time: '09:30', platform: 1, status: 'ON TIME' },
    ],
  },
  arrivals: {
    title: 'ARRIVALS',
    rows: [
      { time: '08:45', platform: 1, status: 'LATE' },
      { time: '09:15', platform: 2, status: 'ON TIME' },
    ],
  },
};

/** Boards and clock lean back to face the camera. */
const BOARD = { tilt: 0.4, y: 1.22, width: 1.66, height: 0.98 };
const CLOCK = { tilt: 0.35, y: 0.42 };

/** The roof: iron columns and open arches behind the tracks, where they cover nothing. */
const ROOF = { z: -6.2, span: 2.4, spring: 1.0, first: -16.8, columns: 15 };
const RAIL_ZS = [-4.75, -4.05];

// ------------------------------------------------------------------ targets (local coordinates)

/** Ticket kiosk: counter, window with brass bars and a little roof; the sign text is a canvas plane. */
const boothParts = () => [
  paint(rbox(1.2, 0.74, 0.54, 0.03), GREEN, { at: [0, 0.37, 0] }),
  ...[-0.38, 0, 0.38].map((x) => paint(box(0.28, 0.48, 0.02), '#2f7a62', { at: [x, 0.38, 0.275] })),
  paint(rbox(1.28, 0.06, 0.66, 0.015), WOOD, { at: [0, 0.77, 0] }),
  paint(box(1.1, 0.56, 0.05), INK, { at: [0, 1.08, -0.22], shade: 0.4 }),
  ...[-0.56, 0.56].map((x) => paint(box(0.1, 0.56, 0.5), GREEN, { at: [x, 1.08, -0.02] })),
  ...[-0.3, 0, 0.3].map((x) => paint(cyl(0.012, 0.012, 0.32, 8), BRASS, { at: [x, 1.2, -0.17] })),
  paint(rbox(1.28, 0.09, 0.64, 0.025), RED, { at: [0, 1.39, 0] }),
  paint(rbox(1.0, 0.2, 0.06, 0.02), CREAM, { at: [0, 1.535, 0.22] }),
];

/** The ticket lying on the counter, propped up a little. */
const ticketParts = () =>
  (
    [
      [0.28, 0.16, 0.014, '#fde047', 0],
      [0.05, 0.16, 0.016, RED, -0.08],
      [0.13, 0.02, 0.018, INK, 0.04],
    ] as const
  ).map(([w, h, d, color, dx]) =>
    paint(box(w, h, d), color, { rot: [-0.9, 0, 0], at: [0.26 + dx, 0.87, 0.2], shade: 0 }),
  );

/** Vintage leather suitcase with straps, brass corners and travel stickers. */
const suitcaseParts = () => [
  paint(rbox(0.72, 0.46, 0.28, 0.06, 2), LEATHER, { at: [0, 0.24, 0] }),
  ...[-0.22, 0.22].map((x) => paint(rbox(0.06, 0.48, 0.3, 0.01), DARK_WOOD, { at: [x, 0.24, 0] })),
  ...[-0.33, 0.33].flatMap((x) => [0.05, 0.43].map((y) => paint(rbox(0.09, 0.09, 0.3, 0.02), BRASS, { at: [x, y, 0] }))),
  paint(ring(0.1, 0.022, Math.PI, 16), DARK_WOOD, { at: [0, 0.46, 0] }),
  paint(cyl(0.085, 0.085, 0.012, 20), '#38bdf8', { rot: [HALF, 0, 0], at: [-0.07, 0.31, 0.145], shade: 0 }),
  paint(box(0.16, 0.1, 0.012), '#fde047', { rot: [0, 0, 0.3], at: [0.1, 0.17, 0.146], shade: 0 }),
  paint(cyl(0.065, 0.065, 0.014, 3), RED, { rot: [HALF, 0, 0], at: [-0.1, 0.12, 0.146], shade: 0 }),
  paint(box(0.13, 0.012, 0.11), WHITE, { rot: [0, -0.35, 0], at: [0.07, 0.473, 0.03], shade: 0 }),
  paint(cyl(0.05, 0.05, 0.014, 16), '#4ade80', { at: [-0.1, 0.473, -0.04], shade: 0 }),
];

/** Posts and tilted frame of a timetable board; the text is a canvas plane. */
const boardParts = () => [
  ...[-0.7, 0.7].flatMap((x) => [
    paint(box(0.08, 0.9, 0.08), IRON, { at: [x, 0.45, -0.1] }),
    paint(rbox(0.18, 0.06, 0.22, 0.015), IRON, { at: [x, 0.03, -0.08] }),
  ]),
  paint(box(BOARD.width, BOARD.height, 0.07), BRASS, { rot: [-BOARD.tilt, 0, 0], at: [0, BOARD.y, 0] }),
];

/** Hanging station clock: face-on parts, then tilted and raised; the rod meets the bracket at y 0.9. */
function clockParts() {
  const hand = (length: number, width: number, turns: number, z: number) =>
    paint(box(width, length, 0.012).translate(0, length / 2 - 0.02, 0), INK, {
      rot: [0, 0, -turns * Math.PI * 2],
      at: [0, 0, z],
      shade: 0,
    });
  const face = [
    paint(cyl(0.33, 0.33, 0.1, 32), IRON, { rot: [HALF, 0, 0] }),
    paint(ring(0.33, 0.035, Math.PI * 2, 32), BRASS),
    paint(cyl(0.3, 0.3, 0.02, 32), WHITE, { rot: [HALF, 0, 0], at: [0, 0, 0.05], shade: 0 }),
    ...Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * Math.PI * 2;
      return paint(box(i % 3 ? 0.012 : 0.028, i % 3 ? 0.035 : 0.065, 0.006), INK, {
        rot: [0, 0, -a],
        at: [Math.sin(a) * 0.245, Math.cos(a) * 0.245, 0.064],
        shade: 0,
      });
    }),
    hand(0.17, 0.04, (CLOCK_TIME.hour + CLOCK_TIME.minute / 60) / 12, 0.072),
    hand(0.26, 0.024, CLOCK_TIME.minute / 60, 0.082),
    paint(ball(0.025, 10, 8), RED, { at: [0, 0, 0.082], shade: 0 }),
  ];
  face.forEach((part) => part.rotateX(-CLOCK.tilt).translate(0, CLOCK.y, 0));
  return [...face, paint(cyl(0.018, 0.018, 0.2, 8), IRON, { at: [0, 0.8, -0.1] })];
}

/** Number plate on top of its post (the post is scenery); origin at the bottom of the plate. */
const plateParts = () => [
  paint(rbox(0.72, 0.64, 0.08, 0.04), WHITE, { at: [0, 0.34, 0] }),
  paint(ball(0.05, 10, 8), BRASS, { at: [0, 0.65, 0] }),
];

/** Wood and iron platform bench, facing the camera. */
const benchParts = () => [
  ...[-0.1, 0.05, 0.2].map((z) => paint(rbox(1.36, 0.05, 0.12, 0.015), WOOD, { at: [0, 0.36, z] })),
  ...[0.54, 0.7].map((y) => paint(rbox(1.36, 0.12, 0.05, 0.015), WOOD, { rot: [-0.15, 0, 0], at: [0, y, -0.19] })),
  ...[-0.66, 0.66].flatMap((x) => [
    paint(box(0.07, 0.36, 0.07), IRON, { at: [x, 0.18, 0.22] }),
    paint(box(0.07, 0.76, 0.07), IRON, { rot: [-0.12, 0, 0], at: [x, 0.39, -0.2] }),
    paint(rbox(0.08, 0.05, 0.46, 0.02), IRON, { at: [x, 0.52, 0.03] }),
    paint(box(0.05, 0.18, 0.05), IRON, { at: [x, 0.43, 0.2] }),
  ]),
];

const wheelParts = (x: number, r: number) =>
  [-0.34, 0.34].flatMap((z) => [
    paint(cyl(r, r, 0.08, 18), INK, { rot: [HALF, 0, 0], at: [x, 0.07 + r, z] }),
    paint(cyl(r * 0.45, r * 0.45, 0.1, 12), SILVER, { rot: [HALF, 0, 0], at: [x, 0.07 + r, z] }),
  ]);

/** Steam locomotive (heading west) and one carriage, centred on x 0, wheels on the rails. */
const trainParts = () => [
  // locomotive
  paint(rbox(1.66, 0.12, 0.62, 0.02), IRON, { at: [-0.88, 0.37, 0] }),
  paint(cyl(0.27, 0.27, 1.04, 22), '#166534', { rot: [0, 0, HALF], at: [-1.13, 0.68, 0] }),
  paint(cyl(0.22, 0.22, 0.06, 22), INK, { rot: [0, 0, HALF], at: [-1.67, 0.68, 0] }),
  ...[-1.55, -1.13, -0.72].map((x) => paint(ring(0.272, 0.018, Math.PI * 2, 24), BRASS, { rot: [0, HALF, 0], at: [x, 0.68, 0] })),
  paint(cyl(0.12, 0.08, 0.38, 16), INK, { at: [-1.42, 1.1, 0] }),
  paint(ball(0.13, 14, 10), BRASS, { at: [-0.95, 0.93, 0] }),
  paint(ball(0.07, 10, 8), '#fef08a', { at: [-1.68, 0.98, 0], shade: 0 }),
  paint(rbox(0.58, 0.76, 0.7, 0.03), RED, { at: [-0.34, 0.8, 0] }),
  paint(rbox(0.68, 0.09, 0.76, 0.03), INK, { at: [-0.34, 1.23, 0] }),
  ...[-0.353, 0.353].map((z) => paint(box(0.32, 0.28, 0.012), '#bae6fd', { at: [-0.34, 0.93, z], shade: 0.1 })),
  paint(new THREE.ConeGeometry(0.26, 0.2, 4), RED, { rot: [0, 0, HALF], scale: [0.8, 1, 1.5], at: [-1.68, 0.3, 0] }),
  ...[-1.35, -0.85, -0.35].flatMap((x) => wheelParts(x, 0.17)),
  // coupling and carriage
  paint(box(0.2, 0.06, 0.1), INK, { at: [0.03, 0.37, 0] }),
  paint(rbox(1.62, 0.74, 0.68, 0.04), NAVY, { at: [0.93, 0.73, 0] }),
  paint(box(1.63, 0.05, 0.69), BRASS, { at: [0.93, 0.54, 0] }),
  paint(rbox(1.7, 0.12, 0.76, 0.05), CREAM, { at: [0.93, 1.15, 0] }),
  ...[0.36, 0.74, 1.12, 1.5].flatMap((x) =>
    [-0.343, 0.343].map((z) => paint(box(0.26, 0.28, 0.012), '#fde68a', { at: [x, 0.84, z], shade: 0.1 })),
  ),
  ...[0.45, 1.4].flatMap((x) => wheelParts(x, 0.15)),
];

/** Stationmaster's whistle, held in front of the body. */
const whistleParts = () => [
  paint(cyl(0.032, 0.032, 0.09, 12), SILVER, { rot: [0, 0, HALF] }),
  paint(box(0.05, 0.028, 0.03), SILVER, { at: [-0.065, 0.014, 0] }),
  paint(ring(0.024, 0.008, Math.PI * 2, 12), RED, { at: [0.065, 0, 0] }),
];

// ------------------------------------------------------------------ scenery (world coordinates)

function sceneryParts() {
  const [px, pz] = CLOCK_POST;
  const clock = STATION_TARGETS.clock.at;
  const armEnd = clock[2] - 0.1;
  return [
    // rails, platform edge and the safety line
    ...RAIL_ZS.map((z) => paint(box(36, 0.045, 0.07), '#8b97a8', { at: [0, 0.048, z] })),
    paint(box(36, 0.05, 0.16), STONE, { at: [0, -0.013, -3.54] }),
    paint(box(36, 0.01, 0.07), '#facc15', { at: [0, 0.008, -3.4], shade: 0 }),
    // low brick wall that closes the back of the station
    paint(box(36, 0.7, 0.24), '#a4533a', { at: [0, 0.35, -7.0] }),
    paint(box(36, 0.08, 0.34), STONE, { at: [0, 0.74, -7.0] }),
    // post and bracket that carry the clock
    paint(cyl(0.045, 0.06, 2.24, 12), IRON, { at: [px, 1.12, pz] }),
    paint(box(clock[0] - px + 0.04, 0.05, 0.05), IRON, { at: [(clock[0] + px) / 2, clock[1] + 0.92, armEnd] }),
    paint(box(0.05, 0.05, Math.abs(armEnd - pz) + 0.04), IRON, { at: [px, clock[1] + 0.92, (armEnd + pz) / 2] }),
    paint(ball(0.07, 10, 8), BRASS, { at: [px, 2.3, pz] }),
    // posts of the platform numbers
    ...(['platform1', 'platform2'] as const).map((id) => {
      const [x, y, z] = STATION_TARGETS[id].at;
      return paint(cyl(0.035, 0.05, y + 0.04, 10), IRON, { at: [x, (y + 0.04) / 2, z - 0.03] });
    }),
    // west gate back to town
    ...[-0.85, 0.85].flatMap((z) => [
      paint(box(0.18, 1.1, 0.18), DARK_WOOD, { at: [-9.8, 0.55, z] }),
      paint(ball(0.13, 12, 9), BRASS, { at: [-9.8, 1.18, z] }),
    ]),
  ];
}

const columnParts = () => [
  paint(rbox(0.26, 0.16, 0.26, 0.03), IRON, { at: [0, 0.08, 0] }),
  paint(cyl(0.065, 0.085, ROOF.spring, 12), '#3f6f64', { at: [0, ROOF.spring / 2, 0] }),
  paint(rbox(0.22, 0.1, 0.22, 0.02), BRASS, { at: [0, ROOF.spring, 0] }),
];

/** One open arch between two columns, centred between them. */
const archParts = () => {
  const r = ROOF.span / 2;
  return [
    paint(ring(r, 0.055, Math.PI, 32), '#3f6f64', { at: [0, ROOF.spring, 0] }),
    paint(ring(r - 0.22, 0.025, Math.PI, 28), '#3f6f64', { at: [0, ROOF.spring, 0] }),
    ...[0.25, 0.5, 0.75].map((t) => {
      const a = t * Math.PI;
      return paint(box(0.035, 0.22, 0.035), '#3f6f64', {
        rot: [0, 0, a - HALF],
        at: [Math.cos(a) * (r - 0.11), ROOF.spring + Math.sin(a) * (r - 0.11), 0],
      });
    }),
    paint(box(ROOF.span, 0.07, 0.1), IRON, { at: [0, ROOF.spring + r + 0.07, 0] }),
  ];
};

/** Lamp hanging from the top of an arch. */
const lampParts = () => {
  const top = ROOF.spring + ROOF.span / 2 - 0.25;
  return [
    paint(cyl(0.012, 0.012, 0.24, 6), IRON, { at: [0, top - 0.12, 0] }),
    paint(new THREE.ConeGeometry(0.17, 0.14, 16, 1, true), IRON, { at: [0, top - 0.28, 0] }),
  ];
};
const bulbParts = () => [paint(ball(0.08, 12, 9), '#ffe3a1', { at: [0, ROOF.spring + ROOF.span / 2 - 0.61, 0], shade: 0 })];

/** Every merged, vertex-painted geometry of the station, by name. */
export const STATION_GEOMETRY = {
  scenery: sceneryParts,
  booth: boothParts,
  ticket: ticketParts,
  suitcase: suitcaseParts,
  board: boardParts,
  clock: clockParts,
  plate: plateParts,
  bench: benchParts,
  train: trainParts,
  whistle: whistleParts,
  column: columnParts,
  arch: archParts,
  lamp: lampParts,
  bulb: bulbParts,
  sleeper: () => [paint(box(0.18, 0.04, 1.15), DARK_WOOD)],
};

const geometryOf = (kind: keyof typeof STATION_GEOMETRY) => once(`station:${kind}`, () => merge(STATION_GEOMETRY[kind]()));

/** One merged mesh, built once. Props never take taps: their Target's hit box does. */
export function StationProp({
  kind,
  ...props
}: { kind: keyof typeof STATION_GEOMETRY } & ThreeElements['mesh']) {
  return <mesh geometry={geometryOf(kind)} material={toyMaterial()} castShadow receiveShadow raycast={noRaycast} {...props} />;
}

function Instances({ kind, at, finish }: { kind: keyof typeof STATION_GEOMETRY; at: readonly Vec3[]; finish?: ToyFinish }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const matrix = new THREE.Matrix4();
    at.forEach((p, i) => mesh.setMatrixAt(i, matrix.makeTranslation(...p)));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [at]);
  return <instancedMesh ref={ref} args={[geometryOf(kind), toyMaterial(finish), at.length]} receiveShadow raycast={noRaycast} />;
}

const SLEEPERS: readonly Vec3[] = Array.from({ length: 73 }, (_, i) => [-18 + i * 0.5, 0.01, -4.4]);
const COLUMNS: readonly Vec3[] = Array.from({ length: ROOF.columns }, (_, i) => [ROOF.first + i * ROOF.span, 0, ROOF.z]);
const ARCHES: readonly Vec3[] = COLUMNS.slice(1).map(([x, y, z]) => [x - ROOF.span / 2, y, z]);

/** Track bed furniture and the open iron roof, repeated along the platform. */
export function StationStructure() {
  return (
    <>
      <StationProp kind="scenery" />
      <Instances kind="sleeper" at={SLEEPERS} />
      <Instances kind="column" at={COLUMNS} />
      <Instances kind="arch" at={ARCHES} />
      <Instances kind="lamp" at={ARCHES} />
      <Instances kind="bulb" at={ARCHES} finish="glow" />
    </>
  );
}

/** The train waits to the east and glides to platform two when called. */
export function Train({ arrived }: { arrived: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const x = (arrived ? STATION_TARGETS.train : STATION_TRAIN_WAITING).at[0];
  useMapFrame((_, delta) => {
    if (ref.current) ref.current.position.x = THREE.MathUtils.damp(ref.current.position.x, x, 1.4, Math.min(delta, 0.05));
  });
  return (
    // a constant position: a re-render must not send the train back to where it started
    <group ref={ref} position={STATION_TRAIN_WAITING.at}>
      <StationProp kind="train" />
    </group>
  );
}

// ------------------------------------------------------------------ signs (canvas text, no font download)

export function BoardText({ kind }: { kind: keyof typeof STATION_BOARDS }) {
  const { title, rows } = STATION_BOARDS[kind];
  const texture = signTexture(kind, 640, 368, (c) => {
    c.fillStyle = '#10213f';
    c.fillRect(0, 0, 640, 368);
    write(c, title, 320, 44, 62, '#facc15');
    rows.forEach(({ time, platform, status }, i) => {
      const y = 130 + i * 134;
      write(c, `${time}  PLATFORM ${platform}`, 320, y, 52, WHITE);
      write(c, status, 320, y + 58, 52, status === 'LATE' ? '#f87171' : '#4ade80');
    });
  });
  // just in front of the tilted frame
  const lift = 0.04;
  return (
    <Sign
      texture={texture}
      size={[BOARD.width - 0.1, BOARD.height - 0.1]}
      fallback="#10213f"
      position={[0, BOARD.y + lift * Math.sin(BOARD.tilt), lift * Math.cos(BOARD.tilt)]}
      rotation={[-BOARD.tilt, 0, 0]}
    />
  );
}

export function PlateNumber({ number }: { number: 1 | 2 }) {
  const texture = signTexture(`platform${number}`, 288, 256, (c) => {
    c.fillStyle = NAVY;
    c.fillRect(0, 0, 288, 256);
    write(c, String(number), 144, 140, 210, WHITE);
  });
  return <Sign texture={texture} size={[0.64, 0.56]} fallback={NAVY} position={[0, 0.34, 0.043]} />;
}

export function TicketsSign() {
  const texture = signTexture('tickets', 512, 100, (c) => {
    c.fillStyle = CREAM;
    c.fillRect(0, 0, 512, 100);
    write(c, 'TICKETS', 256, 54, 78, RED);
  });
  return <Sign texture={texture} size={[0.92, 0.18]} fallback={CREAM} position={[0, 1.535, 0.253]} />;
}
