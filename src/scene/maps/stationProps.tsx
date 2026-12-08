import { useLayoutEffect, useRef } from 'react';
import { type ThreeElements } from '@react-three/fiber';
import * as THREE from 'three';
import { useMapFrame } from '../mapVisibility';
import { CLOCK_POST, STATION_TARGETS, STATION_TRAIN_WAITING } from '../stationLayout';
import { awningGeometry } from '../toyBuildings';
import { ball, BlobShadow, box, cyl, lathe, merge, once, paint, rbox, ring, tile, tone, toyMaterial, type ToyFinish, type Vec3 } from '../toyKit';
import { birdBodyGeometry, pottedPlantGeometry, streetlampGeometry } from '../toyProps';
import { Sign, signTexture, write } from './stationSigns';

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
const SAGE = '#3f6f64';
const NAVY = '#1e3a8a';
const BRICK = '#b45f3c';
const WOOD = '#b47b4e';
const DARK_WOOD = '#6b4226';
const LEATHER = '#9a5b32';
const STONE = '#d9d0bf';
const TERRACOTTA = '#c2593f';
const SKY = '#38bdf8';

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
const RAIL_ZS = [-4.75, -4.05, -5.85, -5.15];

// ------------------------------------------------------------------ core boarding targets (local coordinates)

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
  paint(cyl(0.085, 0.085, 0.012, 20), SKY, { rot: [HALF, 0, 0], at: [-0.07, 0.31, 0.145], shade: 0 }),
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

/** Steam locomotive (heading west) and passenger carriage, centred on x 0, wheels resting on y 0.07 rails. */
const trainParts = () => [
  // locomotive chassis & boiler
  paint(rbox(1.66, 0.12, 0.62, 0.02), IRON, { at: [-0.88, 0.37, 0] }),
  paint(cyl(0.27, 0.27, 1.04, 22), '#166534', { rot: [0, 0, HALF], at: [-1.13, 0.68, 0] }),
  paint(cyl(0.22, 0.22, 0.06, 22), INK, { rot: [0, 0, HALF], at: [-1.67, 0.68, 0] }),
  ...[-1.55, -1.13, -0.72].map((x) => paint(ring(0.272, 0.018, Math.PI * 2, 24), BRASS, { rot: [0, HALF, 0], at: [x, 0.68, 0] })),
  // coupling rods along wheels
  ...[-0.39, 0.39].map((z) => paint(box(1.04, 0.035, 0.02), BRASS, { at: [-0.85, 0.24, z] })),
  paint(cyl(0.12, 0.08, 0.38, 16), INK, { at: [-1.42, 1.1, 0] }),
  paint(ring(0.122, 0.018, Math.PI * 2, 16), BRASS, { rot: [HALF, 0, 0], at: [-1.42, 1.28, 0] }),
  paint(ball(0.13, 14, 10), BRASS, { at: [-0.95, 0.93, 0] }),
  paint(ball(0.07, 10, 8), '#fef08a', { at: [-1.68, 0.98, 0], shade: 0 }),
  paint(rbox(0.58, 0.76, 0.7, 0.03), RED, { at: [-0.34, 0.8, 0] }),
  paint(rbox(0.68, 0.09, 0.76, 0.03), INK, { at: [-0.34, 1.23, 0] }),
  ...[-0.353, 0.353].map((z) => paint(box(0.32, 0.28, 0.012), '#bae6fd', { at: [-0.34, 0.93, z], shade: 0.1 })),
  paint(new THREE.ConeGeometry(0.26, 0.2, 4), RED, { rot: [0, 0, HALF], scale: [0.8, 1, 1.5], at: [-1.68, 0.3, 0] }),
  ...[-1.35, -0.85, -0.35].flatMap((x) => wheelParts(x, 0.17)),
  // coupling and first-class carriage with clerestory roof & brass handrails
  paint(box(0.2, 0.06, 0.1), INK, { at: [0.03, 0.37, 0] }),
  paint(rbox(1.62, 0.74, 0.68, 0.04), NAVY, { at: [0.93, 0.73, 0] }),
  paint(box(1.63, 0.05, 0.69), BRASS, { at: [0.93, 0.54, 0] }),
  paint(rbox(1.7, 0.12, 0.76, 0.05), CREAM, { at: [0.93, 1.15, 0] }),
  paint(rbox(1.36, 0.08, 0.42, 0.03), SAGE, { at: [0.93, 1.24, 0] }),
  ...[0.36, 0.74, 1.12, 1.5].flatMap((x) =>
    [-0.343, 0.343].flatMap((z) => [
      paint(box(0.26, 0.28, 0.012), '#fde68a', { at: [x, 0.84, z], shade: 0.1 }),
      paint(box(0.29, 0.025, 0.018), BRASS, { at: [x, 0.99, z] }),
    ]),
  ),
  ...[0.45, 1.4].flatMap((x) => wheelParts(x, 0.15)),
];

/** Stationmaster's whistle, held in front of the body. */
const whistleParts = () => [
  paint(cyl(0.032, 0.032, 0.09, 12), SILVER, { rot: [0, 0, HALF] }),
  paint(box(0.05, 0.028, 0.03), SILVER, { at: [-0.065, 0.014, 0] }),
  paint(ring(0.024, 0.008, Math.PI * 2, 12), RED, { at: [0.065, 0, 0] }),
];

// ------------------------------------------------------------------ 8 new concourse interactive props (local coordinates)

/** Automatic brass & cast-iron ticket turnstile pedestals (hit: 1.10 x 1.15 x 0.56). */
const turnstileParts = () => [
  ...[-0.38, 0.38].flatMap((x) => [
    paint(rbox(0.22, 0.9, 0.46, 0.035), IRON, { at: [x, 0.45, 0] }),
    paint(rbox(0.24, 0.06, 0.48, 0.02), STONE, { at: [x, 0.03, 0] }),
    paint(rbox(0.23, 0.07, 0.47, 0.025), BRASS, { at: [x, 0.92, 0] }),
    // angled card tap target on +z end
    paint(cyl(0.065, 0.065, 0.02, 18), '#facc15', { rot: [0.35, 0, 0], at: [x, 0.97, 0.15], shade: 0 }),
    paint(ring(0.068, 0.009, Math.PI * 2, 18), INK, { rot: [HALF + 0.35, 0, 0], at: [x, 0.975, 0.15] }),
  ]),
  // floor threshold mat between pedestals
  paint(box(0.54, 0.016, 0.44), '#334155', { at: [0, 0.008, 0] }),
  paint(box(0.46, 0.02, 0.06), '#facc15', { at: [0, 0.011, 0.17], shade: 0 }),
];

/** One swinging barrier paddle, origin at its hinge so rotation-y swings it open cleanly. */
const turnstilePaddleParts = () => [
  paint(rbox(0.23, 0.42, 0.03, 0.012), RED, { at: [0.125, 0, 0] }),
  paint(box(0.18, 0.05, 0.034), WHITE, { at: [0.13, 0.04, 0], shade: 0 }),
  paint(cyl(0.022, 0.022, 0.46, 10), BRASS, { at: [0, 0, 0] }),
];

/** Self-service touch-screen ticket kiosk (hit: 0.86 x 1.50 x 0.56). */
const kioskParts = () => [
  paint(rbox(0.7, 0.07, 0.46, 0.02), IRON, { at: [0, 0.035, 0] }),
  paint(rbox(0.66, 1.32, 0.4, 0.04), NAVY, { at: [0, 0.7, -0.02] }),
  paint(rbox(0.7, 0.14, 0.44, 0.03), BRASS, { at: [0, 1.39, 0] }),
  // recessed screen bezel facing +z
  paint(rbox(0.52, 0.44, 0.05, 0.02), INK, { rot: [-0.16, 0, 0], at: [0, 1.0, 0.17] }),
  // contactless card pad + coin slot + ticket mouth
  paint(rbox(0.14, 0.14, 0.03, 0.015), '#facc15', { at: [0.18, 0.66, 0.19], shade: 0 }),
  paint(box(0.02, 0.07, 0.03), SILVER, { at: [0.18, 0.8, 0.19] }),
  paint(rbox(0.28, 0.07, 0.06, 0.015), IRON, { at: [-0.1, 0.63, 0.19] }),
  paint(box(0.2, 0.016, 0.07), '#0f172a', { at: [-0.1, 0.64, 0.2] }),
];

/** Dispensed golden return ticket that slides out of the kiosk slot. */
const kioskPassParts = () => [
  paint(box(0.15, 0.012, 0.11), '#fde047', { at: [0, 0, 0], shade: 0 }),
  paint(box(0.15, 0.014, 0.025), RED, { at: [0, 0, 0.035], shade: 0 }),
];

/** 2x3 bank of left-luggage lockers with locker #3 cavity open for hinged door (hit: 1.16 x 1.56 x 0.54). */
function lockerParts() {
  const parts: THREE.BufferGeometry[] = [
    paint(rbox(1.06, 0.07, 0.42, 0.02), IRON, { at: [0, 0.035, -0.04] }),
    // cabinet shell around all cells
    paint(box(1.04, 1.34, 0.04), '#1e3a5f', { at: [0, 0.74, -0.22] }),
    ...[-0.5, 0, 0.5].map((x) => paint(box(0.04, 1.34, 0.36), '#1e3a5f', { at: [x, 0.74, -0.04] })),
    ...[0.08, 0.52, 0.96, 1.4].map((y) => paint(box(1.04, 0.035, 0.36), '#1e3a5f', { at: [0, y, -0.04] })),
    // header crown
    paint(rbox(1.08, 0.11, 0.42, 0.025), BRASS, { at: [0, 1.465, -0.03] }),
    // cozy backpack tucked inside open locker #3 (left middle cell: x -0.25, y 0.54..0.94)
    paint(rbox(0.26, 0.28, 0.18, 0.05, 2), TERRACOTTA, { at: [-0.25, 0.68, -0.06] }),
    paint(rbox(0.2, 0.14, 0.06, 0.025), CREAM, { at: [-0.25, 0.63, 0.04] }),
    paint(rbox(0.18, 0.05, 0.16, 0.02), BRASS, { at: [-0.25, 0.83, -0.05] }),
  ];
  // five fixed doors (skipping row 1, col 0 which is hinged locker #3)
  const xs = [-0.25, 0.25];
  const ys = [1.18, 0.74, 0.3];
  ys.forEach((y, r) => {
    xs.forEach((x, c) => {
      if (r === 1 && c === 0) return;
      parts.push(
        paint(rbox(0.44, 0.39, 0.03, 0.012), (r + c) % 2 ? '#2b547e' : '#3b6ea5', { at: [x, y, 0.135] }),
        paint(box(0.09, 0.055, 0.015), BRASS, { at: [x, y + 0.11, 0.154], shade: 0 }),
        paint(cyl(0.018, 0.018, 0.02, 10), SILVER, { rot: [HALF, 0, 0], at: [x + 0.15, y, 0.155] }),
      );
      for (const vy of [0.03, 0, -0.03]) {
        parts.push(paint(box(0.22, 0.012, 0.012), IRON, { at: [x, y - 0.08 + vy, 0.153] }));
      }
    });
  });
  return parts;
}

/** Hinged door for locker #3, origin at left hinge [-0.47, 0.74, 0.135]. */
const lockerDoorParts = () => [
  paint(rbox(0.44, 0.39, 0.03, 0.012), '#3b6ea5', { at: [0.22, 0, 0] }),
  paint(box(0.09, 0.055, 0.015), '#fde047', { at: [0.22, 0.11, 0.019], shade: 0 }),
  paint(cyl(0.018, 0.018, 0.024, 10), SILVER, { rot: [HALF, 0, 0], at: [0.37, 0, 0.02] }),
];

/** Brass birdcage porter's luggage trolley stacked with steamer trunks & hatbox (hit: 1.14 x 1.26 x 0.62). */
const trolleyParts = () => [
  // 4 rubber caster wheels
  ...[-0.36, 0.36].flatMap((x) =>
    [-0.19, 0.19].flatMap((z) => [
      paint(cyl(0.07, 0.07, 0.045, 14), INK, { rot: [HALF, 0, 0], at: [x, 0.07, z] }),
      paint(cyl(0.032, 0.032, 0.052, 10), BRASS, { rot: [HALF, 0, 0], at: [x, 0.07, z] }),
      paint(box(0.04, 0.07, 0.04), BRASS, { at: [x, 0.13, z] }),
    ]),
  ),
  // brass bumper & red-carpeted deck
  paint(rbox(1.0, 0.065, 0.52, 0.025), BRASS, { at: [0, 0.18, 0] }),
  paint(rbox(0.92, 0.03, 0.44, 0.015), RED, { at: [0, 0.22, 0] }),
  // vertical side posts & twin brass birdcage arches
  ...[-0.44, 0.44].flatMap((x) =>
    [-0.2, 0.2].map((z) => paint(cyl(0.02, 0.02, 0.56, 10), BRASS, { at: [x, 0.48, z] })),
  ),
  ...[-0.2, 0.2].map((z) => paint(ring(0.44, 0.02, Math.PI, 24), BRASS, { at: [0, 0.75, z] })),
  paint(cyl(0.018, 0.018, 0.42, 10), BRASS, { rot: [HALF, 0, 0], at: [0, 1.19, 0] }),
  paint(ball(0.042, 10, 8), BRASS, { at: [0, 1.21, 0] }),
  // stacked steamer trunk, vintage suitcase & hatbox
  paint(rbox(0.56, 0.28, 0.34, 0.03), GREEN, { at: [-0.08, 0.37, 0] }),
  ...[-0.24, 0.08].map((x) => paint(box(0.045, 0.29, 0.35), BRASS, { at: [x, 0.37, 0] })),
  paint(rbox(0.42, 0.22, 0.26, 0.035), LEATHER, { rot: [0, 0.12, 0], at: [-0.06, 0.62, 0.02] }),
  paint(cyl(0.14, 0.14, 0.18, 18), CREAM, { at: [0.25, 0.32, 0.03] }),
  paint(cyl(0.148, 0.148, 0.04, 18), RED, { at: [0.25, 0.39, 0.03] }),
  // hanging express tag
  paint(box(0.1, 0.14, 0.015), '#fde047', { rot: [0, 0, -0.25], at: [0.43, 0.72, 0.21], shade: 0 }),
];

/** Illuminated regional rail map lightbox (hit: 1.34 x 1.64 x 0.46). */
const railMapParts = () => [
  ...[-0.54, 0.54].flatMap((x) => [
    paint(rbox(0.16, 0.06, 0.24, 0.015), IRON, { at: [x, 0.03, 0] }),
    paint(cyl(0.038, 0.045, 1.48, 12), IRON, { at: [x, 0.76, 0] }),
    paint(ball(0.055, 10, 8), BRASS, { at: [x, 1.54, 0] }),
  ]),
  paint(rbox(1.22, 0.88, 0.1, 0.03), IRON, { rot: [-0.15, 0, 0], at: [0, 1.08, 0] }),
  paint(rbox(1.16, 0.82, 0.04, 0.02), BRASS, { rot: [-0.15, 0, 0], at: [0, 1.08, 0.042] }),
];

/** Illuminated station drinks & snacks vending machine (hit: 0.98 x 1.64 x 0.58). */
function vendingParts() {
  const parts: THREE.BufferGeometry[] = [
    paint(rbox(0.88, 0.07, 0.5, 0.02), IRON, { at: [0, 0.035, 0] }),
    paint(rbox(0.84, 1.44, 0.46, 0.04), RED, { at: [0, 0.77, -0.01] }),
    paint(rbox(0.86, 0.12, 0.48, 0.025), CREAM, { at: [0, 1.52, 0] }),
    // lit interior showcase on left + selection panel on right
    paint(box(0.5, 0.82, 0.08), '#fef9c3', { at: [-0.11, 0.98, 0.19], shade: 0.08 }),
    paint(rbox(0.2, 0.82, 0.04, 0.015), IRON, { at: [0.27, 0.98, 0.21] }),
    ...[1.22, 1.12, 1.02, 0.92].map((y, i) =>
      paint(box(0.11, 0.045, 0.02), i === 1 ? '#38bdf8' : '#fde047', { at: [0.27, y, 0.235], shade: 0 }),
    ),
    // dispensing bin at bottom
    paint(rbox(0.56, 0.2, 0.08, 0.02), IRON, { at: [-0.08, 0.3, 0.2] }),
    paint(box(0.48, 0.12, 0.05), '#0f172a', { at: [-0.08, 0.3, 0.22] }),
  ];
  // 3 shelves of colorful cold bottles & cans
  const colors = [SKY, '#fb923c', '#4ade80'];
  [1.22, 0.98, 0.74].forEach((y, row) => {
    parts.push(paint(box(0.46, 0.02, 0.07), SILVER, { at: [-0.11, y - 0.08, 0.21] }));
    [-0.27, -0.16, -0.05, 0.05].forEach((x) => {
      parts.push(
        paint(cyl(0.03, 0.03, 0.12, 10), colors[row], { at: [x, y - 0.01, 0.215], shade: 0.1 }),
        paint(cyl(0.016, 0.016, 0.025, 8), WHITE, { at: [x, y + 0.06, 0.215], shade: 0 }),
      );
    });
  });
  return parts;
}

/** Chilled water bottle dispensed into the pickup tray. */
const vendingBottleParts = () => [
  paint(cyl(0.034, 0.034, 0.14, 12), SKY, { rot: [0, 0, HALF], shade: 0 }),
  paint(cyl(0.018, 0.018, 0.03, 10), WHITE, { rot: [0, 0, HALF], at: [0.08, 0, 0], shade: 0 }),
];

/** Walnut & green newsstand counter; spinning postcard carousel sits beside it at x +0.36 (hit: 1.22 x 1.54 x 0.58). */
function newsstandParts() {
  const parts: THREE.BufferGeometry[] = [
    paint(rbox(0.72, 0.72, 0.46, 0.03), GREEN, { at: [-0.2, 0.36, 0] }),
    paint(rbox(0.76, 0.06, 0.5, 0.018), WOOD, { at: [-0.2, 0.74, 0] }),
    ...[-0.53, 0.13].map((x) => paint(box(0.05, 0.66, 0.05), DARK_WOOD, { at: [x, 1.08, -0.18] })),
    paint(rbox(0.76, 0.14, 0.1, 0.02), BRASS, { at: [-0.2, 1.42, -0.16] }),
    // tiered newspaper & magazine stacks
    ...[0.84, 1.04].flatMap((y, tier) => [
      paint(box(0.66, 0.03, 0.24), WOOD, { rot: [0.35, 0, 0], at: [-0.2, y, 0.02 - tier * 0.08] }),
      ...[-0.4, -0.2, 0.0].map((x, k) =>
        paint(box(0.16, 0.2, 0.025), ['#f8fafc', '#fde047', '#fb7185'][(k + tier) % 3], {
          rot: [-0.45, 0, 0],
          at: [x, y + 0.09, 0.03 - tier * 0.08],
          shade: 0.05,
        }),
      ),
    ]),
    // base & center pole for the postcard spinner at x +0.36
    paint(cyl(0.16, 0.18, 0.05, 16), IRON, { at: [0.36, 0.025, 0.02] }),
    paint(cyl(0.018, 0.022, 1.38, 10), BRASS, { at: [0.36, 0.72, 0.02] }),
    paint(ball(0.04, 10, 8), BRASS, { at: [0.36, 1.44, 0.02] }),
  ];
  return parts;
}

/** 4-sided rotating postcard rack, centred on its own Y spin axis. */
function postcardRackParts() {
  const parts: THREE.BufferGeometry[] = [paint(rbox(0.18, 0.84, 0.18, 0.02), IRON, { at: [0, 0.92, 0] })];
  const palette = [SKY, '#facc15', '#fb7185', '#4ade80'];
  [0, 1, 2, 3].forEach((side) => {
    const yaw = (side * Math.PI) / 2;
    [0.64, 0.84, 1.04, 1.22].forEach((y, row) => {
      const card = box(0.12, 0.14, 0.016);
      card.translate(0, y, 0.105);
      card.rotateY(yaw);
      parts.push(paint(card, palette[(side + row) % 4], { shade: 0.05 }));
    });
  });
  return parts;
}

/** European platform espresso & croissant cart with scalloped awning (hit: 1.52 x 1.74 x 0.72). */
const cafeCartParts = () => [
  // spoked cart wheels on front + rear casters
  ...[-0.42, 0.42].flatMap((x) => [
    paint(ring(0.16, 0.024, Math.PI * 2, 20), DARK_WOOD, { at: [x, 0.185, 0.28] }),
    paint(ring(0.135, 0.01, Math.PI * 2, 18), BRASS, { at: [x, 0.185, 0.28] }),
    paint(cyl(0.03, 0.03, 0.05, 10), BRASS, { rot: [HALF, 0, 0], at: [x, 0.185, 0.28] }),
    paint(cyl(0.06, 0.06, 0.04, 12), IRON, { rot: [HALF, 0, 0], at: [x, 0.06, -0.22] }),
  ]),
  // panelled green body & walnut counter
  paint(rbox(1.28, 0.68, 0.52, 0.035), GREEN, { at: [0, 0.48, 0] }),
  ...[-0.42, 0, 0.42].map((x) => paint(rbox(0.32, 0.46, 0.025, 0.01), SAGE, { at: [x, 0.48, 0.265] })),
  paint(rbox(1.36, 0.065, 0.6, 0.02), WOOD, { at: [0, 0.84, 0] }),
  // brass push handle on -x
  paint(cyl(0.018, 0.018, 0.44, 10), BRASS, { rot: [HALF, 0, 0], at: [-0.71, 0.82, 0] }),
  ...[-0.18, 0.18].map((z) => paint(box(0.08, 0.025, 0.025), BRASS, { at: [-0.67, 0.82, z] })),
  // gleaming brass dome espresso machine on left
  paint(cyl(0.13, 0.14, 0.22, 18), BRASS, { at: [-0.38, 0.98, -0.02] }),
  paint(ball(0.125, 16, 12), BRASS, { at: [-0.38, 1.09, -0.02] }),
  paint(ball(0.03, 10, 8), DARK_WOOD, { at: [-0.38, 1.23, -0.02] }),
  paint(box(0.12, 0.025, 0.1), IRON, { at: [-0.38, 0.95, 0.12] }),
  // pastry display case with golden croissants on right
  paint(rbox(0.44, 0.2, 0.28, 0.02), '#bae6fd', { at: [0.34, 0.97, 0.02], shade: 0.08 }),
  paint(box(0.46, 0.025, 0.3), BRASS, { at: [0.34, 0.88, 0.02] }),
  ...[0.22, 0.34, 0.46].map((x) =>
    paint(ring(0.05, 0.022, Math.PI * 1.15, 12), '#d97706', { rot: [HALF, 0, 0.2], at: [x, 0.92, 0.03] }),
  ),
  // 4 brass canopy poles + striped scalloped awning
  ...[-0.6, 0.6].flatMap((x) =>
    [-0.24, 0.24].map((z) => paint(cyl(0.016, 0.016, 0.72, 8), BRASS, { at: [x, 1.21, z] })),
  ),
  awningGeometry([GREEN, CREAM, GREEN, CREAM, GREEN], 0.27, 0.6, 1).clone().translate(0, 1.59, 0),
];

/** Fresh espresso cup & warm croissant plate served on the café cart counter. */
const cafeCupParts = () => [
  paint(cyl(0.08, 0.06, 0.016, 16), WHITE, { at: [-0.04, 0.88, 0.14], shade: 0 }),
  paint(lathe([[0, 0], [0.038, 0], [0.048, 0.075], [0.04, 0.075], [0.032, 0.01]], 16), CREAM, { at: [-0.04, 0.89, 0.14] }),
  paint(cyl(0.038, 0.038, 0.008, 14), '#4a2511', { at: [-0.04, 0.955, 0.14], shade: 0 }),
  paint(cyl(0.085, 0.07, 0.016, 16), WHITE, { at: [0.11, 0.88, 0.15], shade: 0 }),
  paint(ring(0.045, 0.02, Math.PI * 1.15, 12), '#ea580c', { rot: [HALF, 0, -0.3], at: [0.11, 0.9, 0.15] }),
];

// ------------------------------------------------------------------ Victorian Grand Station scenery (world coordinates)

function bufferStopParts(x: number, z: number) {
  return [
    ...[-0.32, 0.32].flatMap((dz) => [
      paint(box(0.55, 0.08, 0.07), IRON, { rot: [0, 0, -0.65], at: [x - 0.18, 0.26, z + dz] }),
      paint(box(0.08, 0.56, 0.08), IRON, { at: [x, 0.28, z + dz] }),
      paint(cyl(0.06, 0.06, 0.12, 10), IRON, { rot: [0, 0, HALF], at: [x + 0.1, 0.44, z + dz] }),
    ]),
    paint(rbox(0.1, 0.18, 0.84, 0.02), RED, { at: [x + 0.04, 0.44, z] }),
    paint(box(0.11, 0.05, 0.32), WHITE, { at: [x + 0.045, 0.44, z], shade: 0 }),
  ];
}

function planterParts(x: number, z: number) {
  return [
    paint(rbox(1.1, 0.36, 0.46, 0.035), STONE, { at: [x, 0.18, z] }),
    paint(rbox(1.16, 0.06, 0.52, 0.02), CREAM, { at: [x, 0.37, z] }),
    paint(box(1.0, 0.04, 0.36), '#4a2f1f', { at: [x, 0.38, z] }),
    ...[-0.32, 0, 0.32].flatMap((dx, i) => [
      paint(ball(0.16, 10, 8), i % 2 ? '#4d8b55' : '#65a365', { scale: [1.15, 0.85, 1], at: [x + dx, 0.49, z] }),
      paint(ball(0.045, 8, 6), ['#facc15', '#fb7185', '#f97316'][i], { at: [x + dx * 0.9, 0.61, z + 0.04], shade: 0 }),
    ]),
  ];
}

function litterBinParts(x: number, z: number, accent: string) {
  return [
    paint(cyl(0.16, 0.14, 0.48, 14), IRON, { at: [x, 0.24, z] }),
    paint(ring(0.162, 0.016, Math.PI * 2, 16), BRASS, { rot: [HALF, 0, 0], at: [x, 0.45, z] }),
    paint(cyl(0.17, 0.16, 0.07, 14), accent, { at: [x, 0.52, z] }),
    paint(ball(0.03, 8, 6), BRASS, { at: [x, 0.57, z] }),
  ];
}

function sceneryParts() {
  const [px, pz] = CLOCK_POST;
  const clock = STATION_TARGETS.clock.at;
  const armEnd = clock[2] - 0.1;

  // Victorian brick concourse backdrop behind the dual tracks (z = -7.35, strictly north of every target)
  const bayXs = [-14.4, -12.0, -9.6, -7.2, -4.8, -2.4, 2.4, 4.8, 7.2, 9.6, 12.0, 14.4];
  const pilasterXs = [-15.6, -13.2, -10.8, -8.4, -6.0, -3.6, -1.2, 1.2, 3.6, 6.0, 8.4, 10.8, 13.2, 15.6];

  return [
    // dual railway tracks, stone platform coping and tactile yellow safety strip
    ...RAIL_ZS.map((z) => paint(box(36, 0.045, 0.07), '#8b97a8', { at: [0, 0.048, z] })),
    paint(box(36, 0.06, 0.2), STONE, { at: [0, -0.01, -3.54] }),
    paint(box(36, 0.012, 0.09), '#facc15', { at: [0, 0.008, -3.38], shade: 0 }),
    ...bufferStopParts(-15.6, -4.4),

    // inlaid concourse floor compass medallion & promenade border runners (flush at y <= 0.007)
    paint(cyl(0.95, 0.95, 0.008, 32), STONE, { at: [0, 0.004, 0.05], shade: 0 }),
    paint(ring(0.92, 0.025, Math.PI * 2, 32), BRASS, { rot: [HALF, 0, 0], at: [0, 0.007, 0.05], shade: 0 }),
    paint(cyl(0.62, 0.62, 0.01, 24), '#1e3a5f', { at: [0, 0.005, 0.05], shade: 0 }),
    ...[0, HALF].map((yaw) => paint(box(1.12, 0.012, 0.08), BRASS, { rot: [0, yaw, 0], at: [0, 0.006, 0.05], shade: 0 })),
    paint(box(17.2, 0.008, 0.1), '#cbbba2', { at: [-0.8, 0.004, 2.75], shade: 0 }),
    paint(box(17.2, 0.008, 0.1), '#cbbba2', { at: [-0.8, 0.004, 5.55], shade: 0 }),

    // Grand Victorian Brick Terminus Wall (z -7.35): stone plinth, brick arcade, pilasters, cornice & copper mansard roof
    paint(box(35.4, 0.34, 0.52), STONE, { at: [0, 0.17, -7.35] }),
    paint(box(35.0, 2.55, 0.4), BRICK, { at: [0, 1.6, -7.38], shade: 0.22 }),
    ...pilasterXs.flatMap((x) => [
      paint(rbox(0.36, 2.62, 0.52, 0.03), tone(BRICK, -0.1), { at: [x, 1.62, -7.33] }),
      paint(rbox(0.44, 0.14, 0.58, 0.025), CREAM, { at: [x, 2.86, -7.31] }),
    ]),
    ...bayXs.flatMap((x) => [
      // arched window surround & sill
      paint(rbox(1.18, 0.1, 0.18, 0.02), CREAM, { at: [x, 0.88, -7.14] }),
      paint(ring(0.5, 0.06, Math.PI, 18), CREAM, { at: [x, 2.02, -7.16] }),
      ...[-0.5, 0.5].map((dx) => paint(box(0.09, 1.1, 0.12), CREAM, { at: [x + dx, 1.47, -7.16] })),
      paint(box(0.035, 1.48, 0.08), CREAM, { at: [x, 1.68, -7.14] }),
      paint(box(0.96, 0.035, 0.08), CREAM, { at: [x, 1.98, -7.14] }),
    ]),
    paint(rbox(35.6, 0.18, 0.64, 0.03), CREAM, { at: [0, 2.98, -7.3] }),
    paint(rbox(35.2, 0.42, 0.72, 0.04), SAGE, { at: [0, 3.28, -7.36] }),
    // central Grand Station clock pediment & spire
    paint(rbox(3.4, 0.92, 0.54, 0.04), BRICK, { at: [0, 3.52, -7.24] }),
    paint(rbox(3.56, 0.12, 0.62, 0.025), CREAM, { at: [0, 4.0, -7.22] }),
    paint(new THREE.ConeGeometry(1.4, 0.62, 4).rotateY(Math.PI / 4).scale(1.85, 1, 0.48), GREEN, { at: [0, 4.37, -7.24] }),
    paint(ring(0.28, 0.04, Math.PI * 2, 24), BRASS, { at: [0, 3.62, -6.96] }),
    paint(rbox(3.0, 0.34, 0.08, 0.02), IRON, { at: [0, 3.12, -6.96] }),

    // post and bracket that carry the hanging platform clock
    paint(cyl(0.045, 0.06, 2.24, 12), IRON, { at: [px, 1.12, pz] }),
    paint(box(clock[0] - px + 0.04, 0.05, 0.05), IRON, { at: [(clock[0] + px) / 2, clock[1] + 0.92, armEnd] }),
    paint(box(0.05, 0.05, Math.abs(armEnd - pz) + 0.04), IRON, { at: [px, clock[1] + 0.92, (armEnd + pz) / 2] }),
    paint(ball(0.07, 10, 8), BRASS, { at: [px, 2.3, pz] }),

    // posts of the platform numbers
    ...(['platform1', 'platform2'] as const).map((id) => {
      const [x, y, z] = STATION_TARGETS[id].at;
      return paint(cyl(0.035, 0.05, y + 0.04, 10), IRON, { at: [x, (y + 0.04) / 2, z - 0.03] });
    }),

    // West Town Brick Archway (x -9.85, z 0): brick piers, arched bridge & sign board
    ...[-1.02, 1.02].flatMap((z) => [
      paint(rbox(0.42, 2.15, 0.42, 0.035), BRICK, { at: [-9.85, 1.075, z] }),
      paint(rbox(0.48, 0.16, 0.48, 0.02), STONE, { at: [-9.85, 0.08, z] }),
      paint(rbox(0.48, 0.12, 0.48, 0.02), CREAM, { at: [-9.85, 2.18, z] }),
      paint(ball(0.11, 12, 9), BRASS, { at: [-9.85, 2.66, z] }),
    ]),
    paint(rbox(0.38, 0.34, 2.48, 0.03), BRICK, { at: [-9.85, 2.38, 0] }),
    paint(rbox(0.44, 0.1, 2.56, 0.02), SAGE, { at: [-9.85, 2.58, 0] }),
    paint(rbox(0.08, 0.24, 1.54, 0.02), IRON, { at: [-9.63, 2.36, 0] }),

    // East Airport Express Shuttle Canopy (x 9.4, z -0.2): frames the orange airport portal
    ...[-1.05, 1.05].flatMap((dz) => [
      paint(cyl(0.055, 0.07, 2.28, 12), IRON, { at: [9.42, 1.14, -0.2 + dz] }),
      paint(rbox(0.22, 0.1, 0.22, 0.02), STONE, { at: [9.42, 0.05, -0.2 + dz] }),
    ]),
    paint(rbox(0.76, 0.14, 2.46, 0.035), GREEN, { at: [9.26, 2.32, -0.2] }),
    paint(rbox(0.82, 0.06, 2.52, 0.02), BRASS, { at: [9.26, 2.41, -0.2] }),
    paint(rbox(0.08, 0.26, 1.72, 0.02), IRON, { at: [8.86, 2.31, -0.2] }),

    // South Concourse Plaza Frame (z 6.28, height <= 0.85 m so camera rays pass > 1.1 m above it)
    ...[-6.6, -2.2, 2.2, 6.6].flatMap((x) => planterParts(x, 6.28)),
    ...[-8.4, -4.4, 0, 4.4, 8.4].flatMap((x) => [
      paint(rbox(0.26, 0.72, 0.26, 0.03), STONE, { at: [x, 0.36, 6.28] }),
      paint(ball(0.09, 10, 8), BRASS, { at: [x, 0.78, 6.28] }),
    ]),
    ...litterBinParts(-9.35, 4.7, GREEN),
    ...litterBinParts(7.45, 4.7, NAVY),
    // two extra decorative benches flanking the south gardens
    ...[-4.4, 4.4].flatMap((x) => benchParts().map((g) => g.translate(x, 0, 5.95))),
    // corner potted plants & ornate platform streetlamps well clear of target rays
    pottedPlantGeometry().clone().translate(-9.35, 0, -1.55),
    pottedPlantGeometry().clone().translate(-9.35, 0, 1.55),
    pottedPlantGeometry().clone().translate(9.3, 0, -1.65),
    pottedPlantGeometry().clone().translate(9.3, 0, 1.3),
    streetlampGeometry().clone().translate(-8.95, 0, 6.15),
    streetlampGeometry().clone().translate(8.95, 0, 6.15),
    streetlampGeometry().clone().translate(-9.65, 0, -3.55),
    streetlampGeometry().clone().translate(12.4, 0, -3.55),
  ];
}

/** Warm glowing window panes of the concourse hall, portal lanterns and streetlamps (one merged 'glow' mesh). */
function concourseGlowParts() {
  const bayXs = [-14.4, -12.0, -9.6, -7.2, -4.8, -2.4, 2.4, 4.8, 7.2, 9.6, 12.0, 14.4];
  return [
    ...bayXs.flatMap((x) => [
      paint(box(0.92, 1.08, 0.04), '#fff0a8', { at: [x, 1.47, -7.17], shade: 0 }),
      paint(cyl(0.46, 0.46, 0.04, 18, ), '#fff0a8', { rot: [HALF, 0, 0], at: [x, 2.01, -7.17], shade: 0 }),
    ]),
    paint(cyl(0.25, 0.25, 0.03, 20), '#fffbeb', { rot: [HALF, 0, 0], at: [0, 3.62, -6.97], shade: 0 }),
    ...[-1.02, 1.02].map((z) => paint(ball(0.08, 10, 8), '#ffe3a1', { at: [-9.58, 1.85, z], shade: 0 })),
    ...[-1.05, 1.05].map((dz) => paint(ball(0.085, 10, 8), '#fbbf24', { at: [9.02, 2.08, -0.2 + dz], shade: 0 })),
    ...[[-8.95, 6.15], [8.95, 6.15], [-9.65, -3.55], [12.4, -3.55]].map(([x, z]) =>
      paint(ball(0.11, 10, 8), '#ffe3a1', { at: [x, 1.96, z], shade: 0 }),
    ),
  ];
}

/** Railway signal mast between Track 1 and Track 2 (`z = -4.95`). */
const signalMastParts = () => [
  paint(rbox(0.24, 0.08, 0.24, 0.02), STONE, { at: [0, 0.04, 0] }),
  paint(cyl(0.04, 0.055, 2.15, 10), IRON, { at: [0, 1.1, 0] }),
  paint(ball(0.055, 10, 8), BRASS, { at: [0, 2.22, 0] }),
  paint(rbox(0.18, 0.34, 0.14, 0.03), IRON, { at: [0, 1.72, 0.07] }),
];

const signalArmParts = () => [
  paint(box(0.46, 0.1, 0.025), RED, { at: [0.22, 0, 0] }),
  paint(box(0.08, 0.1, 0.028), WHITE, { at: [0.34, 0, 0], shade: 0 }),
  paint(cyl(0.028, 0.028, 0.04, 10), BRASS, { rot: [HALF, 0, 0] }),
];

/** Streamlined Airport Express train (2 coaches + sloped nose, heading east on the outer through-track z -5.5). */
function expressTrainParts() {
  const coach = (cx: number, len: number) => [
    paint(rbox(len, 0.1, 0.62, 0.02), IRON, { at: [cx, 0.36, 0] }),
    paint(rbox(len, 0.72, 0.68, 0.05), CREAM, { at: [cx, 0.72, 0] }),
    paint(box(len + 0.01, 0.14, 0.69), RED, { at: [cx, 0.54, 0] }),
    paint(box(len + 0.01, 0.04, 0.69), BRASS, { at: [cx, 0.63, 0] }),
    paint(rbox(len + 0.04, 0.1, 0.72, 0.04), IRON, { at: [cx, 1.11, 0] }),
    ...[-0.54, -0.18, 0.18, 0.54].flatMap((dx) =>
      [-0.343, 0.343].map((z) => paint(box(0.24, 0.24, 0.012), '#fde68a', { at: [cx + dx, 0.84, z], shade: 0 })),
    ),
    ...[-len * 0.32, len * 0.32].flatMap((dx) => wheelParts(cx + dx, 0.15)),
  ];
  return [
    // rear & middle coaches + couplings
    ...coach(-2.05, 1.7),
    paint(box(0.22, 0.18, 0.28), IRON, { at: [-1.1, 0.56, 0] }),
    ...coach(-0.15, 1.7),
    paint(box(0.22, 0.18, 0.28), IRON, { at: [0.8, 0.56, 0] }),
    // streamlined eastbound power car
    ...coach(1.72, 1.64),
    paint(rbox(0.68, 0.52, 0.64, 0.14, 2), RED, { rot: [0, 0, -0.28], at: [2.56, 0.58, 0] }),
    paint(rbox(0.48, 0.28, 0.56, 0.08, 2), '#1e293b', { rot: [0, 0, -0.45], at: [2.44, 0.86, 0], shade: 0.1 }),
    paint(ball(0.08, 10, 8), '#fef08a', { at: [2.88, 0.54, 0], shade: 0 }),
    paint(box(0.32, 0.06, 0.28), BRASS, { at: [1.55, 1.19, 0] }),
  ];
}

const columnParts = () => [
  paint(rbox(0.26, 0.16, 0.26, 0.03), IRON, { at: [0, 0.08, 0] }),
  paint(cyl(0.065, 0.085, ROOF.spring, 12), SAGE, { at: [0, ROOF.spring / 2, 0] }),
  paint(rbox(0.22, 0.1, 0.22, 0.02), BRASS, { at: [0, ROOF.spring, 0] }),
];

/** One open arch between two columns, centred between them. */
const archParts = () => {
  const r = ROOF.span / 2;
  return [
    paint(ring(r, 0.055, Math.PI, 32), SAGE, { at: [0, ROOF.spring, 0] }),
    paint(ring(r - 0.22, 0.025, Math.PI, 28), SAGE, { at: [0, ROOF.spring, 0] }),
    ...[0.25, 0.5, 0.75].map((t) => {
      const a = t * Math.PI;
      return paint(box(0.035, 0.22, 0.035), SAGE, {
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
  concourseGlow: concourseGlowParts,
  booth: boothParts,
  ticket: ticketParts,
  suitcase: suitcaseParts,
  board: boardParts,
  clock: clockParts,
  plate: plateParts,
  bench: benchParts,
  train: trainParts,
  expressTrain: expressTrainParts,
  whistle: whistleParts,
  turnstile: turnstileParts,
  turnstilePaddle: turnstilePaddleParts,
  kiosk: kioskParts,
  kioskPass: kioskPassParts,
  locker: lockerParts,
  lockerDoor: lockerDoorParts,
  trolley: trolleyParts,
  railMap: railMapParts,
  vending: vendingParts,
  vendingBottle: vendingBottleParts,
  newsstand: newsstandParts,
  postcardRack: postcardRackParts,
  cafeCart: cafeCartParts,
  cafeCup: cafeCupParts,
  signalMast: signalMastParts,
  signalArm: signalArmParts,
  steamPuff: () => [paint(ball(0.11, 10, 8), WHITE, { shade: 0.06 })],
  tactileStud: () => [paint(tile(0.26, 0.014, 0.12, 0.02), '#eab308', { shade: 0 })],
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
  finish = 'matte',
  ...props
}: { kind: keyof typeof STATION_GEOMETRY; finish?: ToyFinish } & ThreeElements['mesh']) {
  return <mesh geometry={geometryOf(kind)} material={toyMaterial(finish)} castShadow={finish !== 'glow'} receiveShadow={finish !== 'glow'} raycast={noRaycast} {...props} />;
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

const SLEEPERS: readonly Vec3[] = [
  ...Array.from({ length: 73 }, (_, i): Vec3 => [-18 + i * 0.5, 0.01, -4.4]),
  ...Array.from({ length: 73 }, (_, i): Vec3 => [-18 + i * 0.5, 0.01, -5.5]),
];
const TACTILE_TILES: readonly Vec3[] = Array.from({ length: 49 }, (_, i): Vec3 => [-12 + i * 0.5, 0.008, -3.38]);
const COLUMNS: readonly Vec3[] = Array.from({ length: ROOF.columns }, (_, i) => [ROOF.first + i * ROOF.span, 0, ROOF.z]);
const ARCHES: readonly Vec3[] = COLUMNS.slice(1).map(([x, y, z]) => [x - ROOF.span / 2, y, z]);

/** Track bed furniture, Victorian concourse backdrop, signage banners, and open iron roof. */
export function StationStructure() {
  const hallBanner = signTexture('hallBanner', 640, 88, (c) => {
    c.fillStyle = IRON;
    c.fillRect(0, 0, 640, 88);
    write(c, 'GRAND STATION · EST. 1892', 320, 47, 44, '#facc15');
  });
  const townArchSign = signTexture('townArch', 420, 76, (c) => {
    c.fillStyle = IRON;
    c.fillRect(0, 0, 420, 76);
    write(c, '← BAEUDA TOWN', 210, 40, 42, CREAM);
  });
  const airportSign = signTexture('airportExpress', 480, 78, (c) => {
    c.fillStyle = IRON;
    c.fillRect(0, 0, 480, 78);
    write(c, 'AIRPORT EXPRESS ✈', 240, 41, 42, '#fbbf24');
  });

  return (
    <>
      <StationProp kind="scenery" />
      <StationProp kind="concourseGlow" finish="glow" />
      <Instances kind="sleeper" at={SLEEPERS} />
      <Instances kind="tactileStud" at={TACTILE_TILES} />
      <Instances kind="column" at={COLUMNS} />
      <Instances kind="arch" at={ARCHES} />
      <Instances kind="lamp" at={ARCHES} />
      <Instances kind="bulb" at={ARCHES} finish="glow" />
      <Sign texture={hallBanner} size={[2.86, 0.28]} fallback={IRON} position={[0, 3.12, -6.91]} />
      <Sign texture={townArchSign} size={[1.44, 0.2]} fallback={IRON} position={[-9.58, 2.36, 0]} rotation={[0, HALF, 0]} />
      <Sign texture={airportSign} size={[1.62, 0.22]} fallback={IRON} position={[8.81, 2.31, -0.2]} rotation={[0, -HALF, 0]} />
      <ExpressTrain />
      <StationPigeons />
    </>
  );
}

/** Periodically glides an eastbound express train across the outer through-track (z = -5.5). */
function ExpressTrain() {
  const ref = useRef<THREE.Group>(null);
  useMapFrame((state) => {
    if (!ref.current) return;
    const cycle = 14;
    const active = 6.2;
    const phase = (state.clock.elapsedTime + 11.5) % cycle;
    if (phase < active) {
      const u = phase / active;
      ref.current.visible = true;
      ref.current.position.set(-24 + u * 48, Math.abs(Math.sin(state.clock.elapsedTime * 26)) * 0.004, -5.5);
    } else {
      ref.current.visible = false;
    }
  });
  return (
    <group ref={ref} position={[-24, 0, -5.5]} visible={false}>
      <StationProp kind="expressTrain" />
    </group>
  );
}

/** Animated railway signal mast on the inter-track island: turns green & lifts its semaphore when the train arrives. */
export function StationSignal({ clear }: { clear: boolean }) {
  const armRef = useRef<THREE.Group>(null);
  useMapFrame((_, delta) => {
    if (armRef.current) {
      armRef.current.rotation.z = THREE.MathUtils.damp(armRef.current.rotation.z, clear ? 0.58 : 0, 5, Math.min(delta, 0.05));
    }
  });
  return (
    <group position={[2.05, 0, -4.95]}>
      <StationProp kind="signalMast" />
      <group ref={armRef} position={[0.04, 1.98, 0.05]}>
        <StationProp kind="signalArm" />
      </group>
      <mesh position={[0, 1.8, 0.145]} raycast={noRaycast}>
        <sphereGeometry args={[0.045, 10, 8]} />
        <meshBasicMaterial color={clear ? '#27313f' : '#ff4d4d'} />
      </mesh>
      <mesh position={[0, 1.64, 0.145]} raycast={noRaycast}>
        <sphereGeometry args={[0.045, 10, 8]} />
        <meshBasicMaterial color={clear ? '#4ade80' : '#27313f'} />
      </mesh>
    </group>
  );
}

/** Three station pigeons pecking and bobbing gently near the south planters. */
function StationPigeons() {
  const refs = [useRef<THREE.Group>(null), useRef<THREE.Group>(null), useRef<THREE.Group>(null)];
  const spots: readonly [number, number, number][] = [
    [-2.55, 5.45, 0.7],
    [-2.15, 5.58, 2.4],
    [1.85, 5.48, -1.1],
  ];
  const geo = birdBodyGeometry('#7c8aa0');
  useMapFrame((state) => {
    const t = state.clock.elapsedTime;
    refs.forEach((ref, i) => {
      if (!ref.current) return;
      const peck = Math.max(0, Math.sin(t * 3.4 + i * 2.1));
      ref.current.rotation.z = -peck * 0.42;
      ref.current.position.y = 0.065 + Math.abs(Math.sin(t * 1.9 + i)) * 0.015;
    });
  });
  return (
    <>
      {spots.map(([x, z, yaw], i) => (
        <group key={i} position={[x, 0, z]} rotation={[0, yaw, 0]}>
          <BlobShadow size={[0.18, 0.14]} />
          <group ref={refs[i]} position={[0, 0.065, 0]}>
            <mesh geometry={geo} material={toyMaterial()} castShadow raycast={noRaycast} />
          </group>
        </group>
      ))}
    </>
  );
}

/** The train waits to the east, glides to platform two when called, and puffs gentle white steam. */
export function Train({ arrived }: { arrived: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const puffRefs = [useRef<THREE.Mesh>(null), useRef<THREE.Mesh>(null), useRef<THREE.Mesh>(null)];
  const x = (arrived ? STATION_TARGETS.train : STATION_TRAIN_WAITING).at[0];
  useMapFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    if (ref.current) ref.current.position.x = THREE.MathUtils.damp(ref.current.position.x, x, 1.4, dt);
    const t = state.clock.elapsedTime;
    puffRefs.forEach((puff, i) => {
      if (!puff.current) return;
      const phase = (t * 0.65 + i / 3) % 1;
      puff.current.position.set(-1.42 + phase * 0.26, 1.34 + phase * 0.75, Math.sin(phase * 5 + i) * 0.05);
      const s = (0.55 + phase * 0.9) * (1 - phase * 0.72);
      puff.current.scale.setScalar(Math.max(0.01, s));
    });
  });
  return (
    // a constant position: a re-render must not send the train back to where it started
    <group ref={ref} position={STATION_TRAIN_WAITING.at}>
      <StationProp kind="train" />
      {puffRefs.map((puff, i) => (
        <mesh key={i} ref={puff} geometry={geometryOf('steamPuff')} material={toyMaterial()} position={[-1.42, 1.34, 0]} raycast={noRaycast} />
      ))}
    </group>
  );
}

// ------------------------------------------------------------------ stateful interactive concourse prop components

export function TurnstileProp({ open }: { open: boolean }) {
  const leftRef = useRef<THREE.Group>(null);
  const rightRef = useRef<THREE.Group>(null);
  useMapFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const angle = open ? 1.22 : 0;
    if (leftRef.current) leftRef.current.rotation.y = THREE.MathUtils.damp(leftRef.current.rotation.y, angle, 8, dt);
    if (rightRef.current) rightRef.current.rotation.y = THREE.MathUtils.damp(rightRef.current.rotation.y, -angle, 8, dt);
  });
  return (
    <>
      <BlobShadow size={[1.0, 0.5]} />
      <StationProp kind="turnstile" />
      <group ref={leftRef} position={[-0.26, 0.5, 0.02]}>
        <StationProp kind="turnstilePaddle" />
      </group>
      <group ref={rightRef} position={[0.26, 0.5, 0.02]} scale={[-1, 1, 1]}>
        <StationProp kind="turnstilePaddle" />
      </group>
      {[-0.38, 0.38].map((x) => (
        <mesh key={x} position={[x, 0.99, -0.14]} raycast={noRaycast}>
          <sphereGeometry args={[0.036, 10, 8]} />
          <meshBasicMaterial color={open ? '#4ade80' : '#ef4444'} />
        </mesh>
      ))}
    </>
  );
}

export function KioskProp({ printed }: { printed: boolean }) {
  const passRef = useRef<THREE.Group>(null);
  const header = signTexture('kioskHeader', 320, 64, (c) => {
    c.fillStyle = NAVY;
    c.fillRect(0, 0, 320, 64);
    write(c, 'FAST TICKETS', 160, 34, 38, '#fde047');
  });
  const screen = signTexture(printed ? 'kioskPrinted' : 'kioskIdle', 320, 260, (c) => {
    c.fillStyle = printed ? '#064e3b' : '#0f172a';
    c.fillRect(0, 0, 320, 260);
    write(c, printed ? 'PASS READY ✓' : 'BUY TICKET', 160, 64, 38, printed ? '#4ade80' : '#38bdf8');
    write(c, 'RETURN · DAY PASS', 160, 134, 28, WHITE);
    c.fillStyle = printed ? '#22c55e' : '#facc15';
    c.fillRect(50, 174, 220, 52);
    write(c, printed ? 'TAKE PASS ↓' : 'TOUCH HERE', 160, 202, 28, INK);
  });
  useMapFrame((_, delta) => {
    if (passRef.current) {
      passRef.current.position.z = THREE.MathUtils.damp(passRef.current.position.z, printed ? 0.225 : 0.13, 8, Math.min(delta, 0.05));
    }
  });
  return (
    <>
      <BlobShadow size={[0.8, 0.5]} />
      <StationProp kind="kiosk" />
      <Sign texture={header} size={[0.6, 0.1]} fallback={NAVY} position={[0, 1.39, 0.225]} />
      <Sign texture={screen} size={[0.45, 0.37]} fallback="#0f172a" position={[0, 1.005, 0.2]} rotation={[-0.16, 0, 0]} />
      <group ref={passRef} position={[-0.1, 0.64, 0.13]} visible={printed}>
        <StationProp kind="kioskPass" />
      </group>
    </>
  );
}

export function LockerProp({ open }: { open: boolean }) {
  const doorRef = useRef<THREE.Group>(null);
  const sign = signTexture('lockers', 440, 64, (c) => {
    c.fillStyle = '#1e3a5f';
    c.fillRect(0, 0, 440, 64);
    write(c, 'LUGGAGE LOCKERS', 220, 34, 38, '#fde047');
  });
  useMapFrame((_, delta) => {
    if (doorRef.current) {
      doorRef.current.rotation.y = THREE.MathUtils.damp(doorRef.current.rotation.y, open ? -0.32 : 0, 7, Math.min(delta, 0.05));
    }
  });
  return (
    <>
      <BlobShadow size={[1.1, 0.48]} />
      <StationProp kind="locker" />
      <group ref={doorRef} position={[-0.47, 0.74, 0.135]}>
        <StationProp kind="lockerDoor" />
      </group>
      <Sign texture={sign} size={[0.98, 0.09]} fallback="#1e3a5f" position={[0, 1.465, 0.183]} />
    </>
  );
}

export function TrolleyProp({ rockSeq }: { rockSeq: number }) {
  const ref = useRef<THREE.Group>(null);
  const energyRef = useRef(0);
  const seenRef = useRef(rockSeq);
  if (rockSeq !== seenRef.current) {
    seenRef.current = rockSeq;
    energyRef.current = 1;
  }
  useMapFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    energyRef.current = THREE.MathUtils.damp(energyRef.current, 0, 3.2, dt);
    if (ref.current) {
      ref.current.rotation.z = Math.sin(state.clock.elapsedTime * 18) * 0.06 * energyRef.current;
    }
  });
  return (
    <group ref={ref}>
      <BlobShadow size={[1.04, 0.56]} />
      <StationProp kind="trolley" />
    </group>
  );
}

export function RailMapProp({ lit }: { lit: boolean }) {
  const mapTex = signTexture(lit ? 'railMapLit' : 'railMapIdle', 560, 380, (c) => {
    c.fillStyle = '#0f1e36';
    c.fillRect(0, 0, 560, 380);
    write(c, 'BAEUDA RAIL NETWORK', 280, 36, 34, '#fde047');

    // Blue Town Line (horizontal)
    c.strokeStyle = '#38bdf8';
    c.lineWidth = 12;
    c.beginPath();
    c.moveTo(64, 210);
    c.lineTo(496, 210);
    c.stroke();

    // Green Mountain & Harbor Line
    c.strokeStyle = '#4ade80';
    c.lineWidth = 10;
    c.beginPath();
    c.moveTo(140, 105);
    c.lineTo(260, 210);
    c.lineTo(390, 305);
    c.stroke();

    // Gold Airport Express Line (highlighted when lit)
    c.strokeStyle = lit ? '#fde047' : '#d97706';
    c.lineWidth = lit ? 16 : 11;
    c.beginPath();
    c.moveTo(260, 210);
    c.lineTo(380, 130);
    c.lineTo(492, 130);
    c.stroke();

    const stops: readonly [number, number, string, string][] = [
      [84, 210, 'TOWN', WHITE],
      [140, 105, 'PEAK', '#86efac'],
      [260, 210, 'GRAND STN ★', '#fde047'],
      [390, 305, 'HARBOR', '#86efac'],
      [486, 130, 'AIRPORT ✈', lit ? '#fef08a' : WHITE],
    ];
    stops.forEach(([sx, sy, label, col]) => {
      c.fillStyle = WHITE;
      c.beginPath();
      c.arc(sx, sy, 10, 0, Math.PI * 2);
      c.fill();
      write(c, label, sx, sy - 24, 22, col);
    });
    write(c, lit ? 'GOLD EXPRESS: 2 STOPS TO AIRPORT' : 'TAP TO HIGHLIGHT AIRPORT EXPRESS', 280, 352, 22, lit ? '#fde047' : SILVER);
  });
  return (
    <>
      <BlobShadow size={[1.2, 0.4]} />
      <StationProp kind="railMap" />
      <Sign texture={mapTex} size={[1.08, 0.74]} fallback="#0f1e36" position={[0, 1.09, 0.066]} rotation={[-0.15, 0, 0]} />
    </>
  );
}

export function VendingProp({ dispensed }: { dispensed: boolean }) {
  const bottleRef = useRef<THREE.Group>(null);
  const sign = signTexture('vending', 360, 56, (c) => {
    c.fillStyle = RED;
    c.fillRect(0, 0, 360, 56);
    write(c, 'COLD DRINKS', 180, 30, 34, WHITE);
  });
  useMapFrame((_, delta) => {
    if (bottleRef.current) {
      bottleRef.current.position.y = THREE.MathUtils.damp(bottleRef.current.position.y, dispensed ? 0.29 : 0.44, 8, Math.min(delta, 0.05));
    }
  });
  return (
    <>
      <BlobShadow size={[0.92, 0.52]} />
      <StationProp kind="vending" />
      <Sign texture={sign} size={[0.78, 0.1]} fallback={RED} position={[0, 1.52, 0.244]} />
      <group ref={bottleRef} position={[-0.08, 0.44, 0.22]} visible={dispensed}>
        <StationProp kind="vendingBottle" />
      </group>
    </>
  );
}

export function NewsstandProp({ turns }: { turns: number }) {
  const rackRef = useRef<THREE.Group>(null);
  const sign = signTexture('newsstand', 340, 58, (c) => {
    c.fillStyle = GREEN;
    c.fillRect(0, 0, 340, 58);
    write(c, 'NEWS & CARDS', 170, 31, 34, CREAM);
  });
  useMapFrame((_, delta) => {
    if (rackRef.current) {
      rackRef.current.rotation.y = THREE.MathUtils.damp(
        rackRef.current.rotation.y,
        turns * ((Math.PI * 2) / 3),
        6,
        Math.min(delta, 0.05),
      );
    }
  });
  return (
    <>
      <BlobShadow size={[1.15, 0.52]} />
      <StationProp kind="newsstand" />
      <group ref={rackRef} position={[0.36, 0, 0.02]}>
        <StationProp kind="postcardRack" />
      </group>
      <Sign texture={sign} size={[0.7, 0.11]} fallback={GREEN} position={[-0.2, 1.42, -0.105]} />
    </>
  );
}

export function CafeCartProp({ served }: { served: boolean }) {
  const steamRef = useRef<THREE.Mesh>(null);
  const sign = signTexture('stationCafe', 360, 62, (c) => {
    c.fillStyle = CREAM;
    c.fillRect(0, 0, 360, 62);
    write(c, 'STATION CAFÉ', 180, 33, 36, GREEN);
  });
  useMapFrame((state) => {
    if (!steamRef.current || !served) return;
    const phase = (state.clock.elapsedTime * 0.8) % 1;
    steamRef.current.position.set(-0.04, 0.98 + phase * 0.28, 0.14);
    steamRef.current.scale.setScalar(Math.max(0.01, 0.36 * (1 - phase)));
  });
  return (
    <>
      <BlobShadow size={[1.38, 0.62]} />
      <StationProp kind="cafeCart" />
      <Sign texture={sign} size={[0.72, 0.12]} fallback={CREAM} position={[0, 0.66, 0.278]} />
      {served && (
        <>
          <StationProp kind="cafeCup" />
          <mesh ref={steamRef} geometry={geometryOf('steamPuff')} material={toyMaterial()} position={[-0.04, 0.98, 0.14]} raycast={noRaycast} />
        </>
      )}
    </>
  );
}

// ------------------------------------------------------------------ core boarding signs (canvas text, no font download)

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
