import { useLayoutEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { type ThreeElements } from '@react-three/fiber';
import * as THREE from 'three';
import type { HospitalItem } from '../../domain/hospitalVisit';
import { createWaterBottleGeometry } from '../cafeGeometries';
import { StylizedHumanoid } from '../StylizedCharacters';
import { ball, box, cyl, merge, once, paint, pill, rbox, ring, tile, toyMaterial, type Vec3 } from '../toyKit';

const noRaycast = () => null;
const HALF = Math.PI / 2;
const WHITE = '#f8fafc';
const SILVER = '#cbd5e1';
const STEEL = '#94a3b8';
const INK = '#1f2937';
const RED = '#dc2626';
const TEAL = '#0d9488';
const SKY = '#0ea5e9';
const PLASTIC = '#efc9a6';
const PINK = '#ec4899';

/** Items that are a model on a stand; the bed is the couch itself. */
export type ModelItem = Exclude<HospitalItem, 'bed'>;

/** The four stations stand in a row at this z; the wall models stand on shelves at WALL_Z (the targets share both). */
export const STATION_Z = -1.8;
export const WALL_Z = -2.84;
export const STATION_X = { desk: -3.6, cart: -1.2, water: 1.2, couch: 3.6 };
/** The three wall shelves, by the body part on them. */
export const SHELF_X = { head: -3.6, stomach: -1.2, arm: 1.2 };
/** Bedside stool for the glass of water, east of the couch and clear of its hit box. */
export const STOOL_AT: Vec3 = [4.75, 0, STATION_Z];
export const PEDESTAL_H = 0.03;

/** Where the pedestal stands in the target's coordinates: table tops are at world y 0.75 (targets start at 0.4), shelves at 1.1 (the target base). */
export const ITEM_AT: Record<ModelItem, Vec3> = {
  thermometer: [0, 0.35, 0],
  stethoscope: [0, 0.35, 0],
  water: [0, 0.35, 0],
  head: [0, 0, 0],
  stomach: [0, 0, 0],
  arm: [0, 0, 0],
};

/** The model itself stands on top of its pedestal. */
export const modelAt = (item: ModelItem): Vec3 => [ITEM_AT[item][0], ITEM_AT[item][1] + PEDESTAL_H, ITEM_AT[item][2]];

/** The big, readable model of each target, standing on y = 0, front towards +z. */
const MODEL_PARTS: Record<ModelItem, () => THREE.BufferGeometry[]> = {
  // mercury thermometer: glass case, scale ticks, red column rising from the bulb
  thermometer: () => [
    paint(rbox(0.1, 0.5, 0.05, 0.022, 2), '#e0f2fe', { at: [0, 0.29, 0], shade: 0.1 }),
    paint(ball(0.065, 14, 10), RED, { at: [0, 0.065, 0.012], shade: 0.2 }),
    paint(pill(0.016, 0.3), RED, { at: [0, 0.3, 0.02], shade: 0 }),
    ...Array.from({ length: 9 }, (_, i) => paint(box(i % 3 === 0 ? 0.04 : 0.025, 0.006, 0.01), INK, { at: [0.04, 0.2 + i * 0.035, 0.028], shade: 0 })),
    paint(ball(0.028, 8, 6), STEEL, { at: [0, 0.54, 0] }),
  ],
  // stethoscope standing on its chest piece: ear tubes, U-tube, stem
  stethoscope: () => [
    paint(cyl(0.075, 0.075, 0.03, 20), SILVER, { rot: [HALF, 0, 0], at: [0, 0.09, 0] }),
    paint(cyl(0.058, 0.058, 0.034, 18), '#475569', { rot: [HALF, 0, 0], at: [0, 0.09, 0], shade: 0 }),
    paint(cyl(0.016, 0.016, 0.14, 8), STEEL, { at: [0, 0.19, 0], shade: 0 }),
    paint(ring(0.17, 0.014, Math.PI, 22), INK, { rot: [0, 0, Math.PI], at: [0, 0.43, 0], shade: 0 }),
    ...[-1, 1].flatMap((s) => [
      paint(cyl(0.013, 0.013, 0.12, 8), SILVER, { at: [s * 0.17, 0.49, 0], shade: 0 }),
      paint(ball(0.024, 8, 6), TEAL, { at: [s * 0.17, 0.565, 0], shade: 0 }),
    ]),
  ],
  // the same bottle the supermarket sells, bigger and with a teal band
  water: () => [
    paint(createWaterBottleGeometry(), '#bfe6ff', { scale: [1.6, 1.6, 1.6], shade: 0.1 }),
    paint(cyl(0.136, 0.136, 0.13, 20), TEAL, { at: [0, 0.2, 0], shade: 0.1 }),
    paint(cyl(0.05, 0.05, 0.04, 12), TEAL, { at: [0, 0.495, 0] }),
  ],
  // teaching bust: neck, head, features, and the brain showing through the open top
  head: () => [
    paint(rbox(0.46, 0.12, 0.26, 0.04, 2), '#e9d8c0', { at: [0, 0.06, 0] }),
    paint(cyl(0.075, 0.09, 0.14, 14), PLASTIC, { at: [0, 0.19, 0] }),
    paint(ball(0.2, 20, 14), PLASTIC, { scale: [0.85, 1.08, 0.95], at: [0, 0.45, 0], shade: 0.25 }),
    paint(ball(0.17, 16, 10), '#f9a8d4', { scale: [0.9, 0.55, 0.85], at: [0, 0.62, 0], shade: 0.2 }),
    ...[-1, 1].flatMap((s) => [
      paint(ball(0.03, 8, 6), PLASTIC, { scale: [0.5, 1, 0.8], at: [s * 0.172, 0.45, 0] }),
      paint(ball(0.024, 8, 6), WHITE, { at: [s * 0.07, 0.5, 0.165], shade: 0 }),
      paint(ball(0.013, 8, 6), INK, { at: [s * 0.07, 0.5, 0.186], shade: 0 }),
    ]),
    paint(new THREE.ConeGeometry(0.035, 0.08, 8), PLASTIC, { rot: [HALF, 0, 0], at: [0, 0.43, 0.2], shade: 0.1 }),
    paint(box(0.09, 0.015, 0.02), '#be123c', { at: [0, 0.35, 0.18], shade: 0 }),
  ],
  // torso with an open belly: the pink stomach is the big piece, liver and intestines around it
  stomach: () => [
    paint(box(0.36, 0.04, 0.2), SILVER, { at: [0, 0.02, 0] }),
    paint(rbox(0.42, 0.6, 0.22, 0.06, 2), PLASTIC, { at: [0, 0.34, 0], shade: 0.25 }),
    ...[-0.22, 0.22].map((x) => paint(ball(0.065, 10, 8), PLASTIC, { at: [x, 0.6, 0] })),
    paint(cyl(0.055, 0.065, 0.1, 12), PLASTIC, { at: [0, 0.69, 0] }),
    paint(box(0.3, 0.38, 0.012), '#c9855f', { at: [0, 0.33, 0.108], shade: 0 }),
    paint(ball(0.07, 12, 8), '#9f1239', { scale: [1.3, 0.8, 0.5], at: [-0.07, 0.43, 0.12] }),
    paint(cyl(0.014, 0.014, 0.14, 8), '#f472b6', { rot: [0, 0, -0.4], at: [0.0, 0.5, 0.118], shade: 0 }),
    paint(ball(0.085, 16, 12), PINK, { scale: [1.25, 1, 0.7], rot: [0, 0, 0.5], at: [0.05, 0.34, 0.13], shade: 0.15 }),
    ...[[-0.07, 0.2], [0.07, 0.2], [0, 0.13]].map(([x, y]) => paint(ring(0.055, 0.02, Math.PI * 2, 14), '#fda4af', { at: [x, y - 0.03, 0.124] })),
  ],
  // arm bent at the elbow with a plaster cast and a few scribbles; the cut shoulder end is red
  arm: () => [
    paint(pill(0.055, 0.2), PLASTIC, { rot: [0, 0, HALF], at: [-0.05, 0.11, 0], shade: 0.25 }),
    paint(cyl(0.058, 0.058, 0.02, 14), '#fb7185', { rot: [0, 0, HALF], at: [-0.205, 0.11, 0], shade: 0 }),
    paint(ball(0.062, 12, 9), PLASTIC, { at: [0.12, 0.11, 0] }),
    paint(cyl(0.065, 0.055, 0.34, 16), '#fafaf9', { at: [0.12, 0.33, 0], shade: 0.3 }),
    ...[0.2, 0.46].map((y) => paint(ring(0.06, 0.01, Math.PI * 2, 16), '#d6d3d1', { rot: [HALF, 0, 0], at: [0.12, y, 0], shade: 0 })),
    paint(box(0.045, 0.02, 0.01), '#60a5fa', { at: [0.11, 0.3, 0.06], shade: 0 }),
    paint(ball(0.015, 6, 5), RED, { at: [0.14, 0.38, 0.06], shade: 0 }),
    paint(ball(0.055, 12, 9), PLASTIC, { at: [0.12, 0.56, 0] }),
    paint(ball(0.022, 8, 6), PLASTIC, { at: [0.17, 0.55, 0.025] }),
  ],
};

// ------------------------------------------------------------------ furniture (world coordinates, origin on the floor under the station)

/** Reception desk: counter with a teal front, a clipboard and a pen cup. */
const deskParts = () => [
  paint(box(1.7, 0.05, 0.7), '#f1f5f9', { at: [0, 0.725, 0], shade: 0.1 }),
  ...[-0.8, 0.8].map((x) => paint(box(0.06, 0.7, 0.66), '#e2e8f0', { at: [x, 0.35, 0] })),
  paint(box(1.54, 0.62, 0.03), TEAL, { at: [0, 0.38, 0.32] }),
  paint(box(1.54, 0.5, 0.03), SILVER, { at: [0, 0.4, -0.3] }),
  paint(box(1.54, 0.07, 0.6), '#334155', { at: [0, 0.035, 0], shade: 0 }),
  paint(box(0.2, 0.012, 0.28), '#a16207', { rot: [0, 0.1, 0], at: [-0.55, 0.756, 0.05] }),
  paint(box(0.17, 0.004, 0.24), WHITE, { rot: [0, 0.1, 0], at: [-0.55, 0.764, 0.05], shade: 0 }),
  paint(box(0.08, 0.02, 0.03), STEEL, { at: [-0.55, 0.772, -0.07], shade: 0 }),
  paint(cyl(0.04, 0.035, 0.09, 12), TEAL, { at: [0.58, 0.795, -0.1] }),
  ...[RED, SKY, INK].map((c, i) => paint(cyl(0.006, 0.006, 0.1, 6), c, { rot: [0, 0, (i - 1) * 0.25], at: [0.58 + (i - 1) * 0.02, 0.87, -0.1], shade: 0 })),
];

/** Rolling exam cart: top tray with amber bottles, cotton jar and gauze, drawers, lower shelf with a box of gloves. */
const examCartParts = () => [
  paint(box(1.5, 0.04, 0.6), '#e2e8f0', { at: [0, 0.73, 0] }),
  ...[-1, 1].map((s) => paint(box(1.5, 0.04, 0.025), SILVER, { at: [0, 0.775, s * 0.2875], shade: 0 })),
  ...[-1, 1].map((s) => paint(box(0.025, 0.04, 0.6), SILVER, { at: [s * 0.7375, 0.775, 0], shade: 0 })),
  ...[-0.7, 0.7].flatMap((x) => [-0.26, 0.26].map((z) => paint(box(0.04, 0.7, 0.04), STEEL, { at: [x, 0.35, z], shade: 0.1 }))),
  paint(box(1.4, 0.03, 0.52), SILVER, { at: [0, 0.28, 0] }),
  paint(box(0.55, 0.3, 0.54), TEAL, { at: [-0.45, 0.55, 0] }),
  ...[0.47, 0.63].map((y) => paint(box(0.3, 0.012, 0.012), SILVER, { at: [-0.45, y, 0.275], shade: 0 })),
  ...[-0.7, 0.7].flatMap((x) => [-0.26, 0.26].map((z) => paint(cyl(0.04, 0.04, 0.03, 10), INK, { rot: [0, 0, HALF], at: [x, 0.04, z], shade: 0 }))),
  paint(box(0.26, 0.12, 0.14), '#60a5fa', { at: [0.35, 0.355, 0] }),
  // top: amber bottles with white caps and labels, cotton jar, gauze roll
  ...[[0.42, 0.1, 0.13], [0.54, -0.1, 0.16], [0.66, 0.1, 0.11]].flatMap(([x, z, h]) => [
    paint(cyl(0.04, 0.04, h, 12), '#b45309', { at: [x, 0.75 + h / 2, z] }),
    paint(cyl(0.0415, 0.0415, 0.05, 12), '#fef3c7', { at: [x, 0.75 + h / 2, z], shade: 0 }),
    paint(cyl(0.022, 0.022, 0.03, 8), WHITE, { at: [x, 0.75 + h + 0.015, z] }),
  ]),
  paint(cyl(0.06, 0.06, 0.12, 14), '#e0f2fe', { at: [-0.62, 0.81, 0], shade: 0.1 }),
  paint(ball(0.052, 10, 8), WHITE, { at: [-0.62, 0.885, 0], shade: 0 }),
  paint(cyl(0.04, 0.04, 0.07, 12), WHITE, { rot: [HALF, 0, 0], at: [-0.42, 0.79, 0.12] }),
];

/** Water station: counter with a blue front, a tabletop jug dispenser on its west part and paper cups on the east. */
const waterTableParts = () => [
  paint(box(1.7, 0.05, 0.7), '#f1f5f9', { at: [0, 0.725, 0], shade: 0.1 }),
  ...[-0.8, 0.8].map((x) => paint(box(0.06, 0.7, 0.66), '#e2e8f0', { at: [x, 0.35, 0] })),
  paint(box(1.54, 0.62, 0.03), SKY, { at: [0, 0.38, 0.32] }),
  paint(box(1.54, 0.5, 0.03), SILVER, { at: [0, 0.4, -0.3] }),
  paint(box(1.54, 0.07, 0.6), '#334155', { at: [0, 0.035, 0], shade: 0 }),
  paint(rbox(0.3, 0.22, 0.3, 0.04, 2), WHITE, { at: [-0.55, 0.86, -0.1] }),
  paint(box(0.14, 0.012, 0.06), '#475569', { at: [-0.55, 0.78, 0.07], shade: 0 }),
  paint(cyl(0.12, 0.12, 0.26, 20), '#7dd3fc', { at: [-0.55, 1.1, -0.1], shade: 0.1 }),
  paint(ball(0.06, 10, 8), '#7dd3fc', { scale: [1, 0.6, 1], at: [-0.55, 1.24, -0.1] }),
  paint(cyl(0.05, 0.05, 0.03, 10), SKY, { at: [-0.55, 1.27, -0.1] }),
  ...[0, 0.075].map((x) => paint(cyl(0.045, 0.032, 0.1, 12), '#f1f5f9', { at: [0.5 + x, 0.8, 0.02] })),
  paint(cyl(0.045, 0.032, 0.1, 12), '#f1f5f9', { at: [0.5, 0.9, 0.02], shade: 0.05 }),
];

/** Exam couch, 1.6 x 0.68: padded top, white base, pillow at the east end. */
const couchParts = () => [
  paint(box(1.46, 0.05, 0.52), '#334155', { at: [0, 0.025, 0], shade: 0 }),
  paint(box(1.5, 0.42, 0.56), '#e2e8f0', { at: [0, 0.26, 0], shade: 0.25 }),
  paint(rbox(1.6, 0.14, 0.68, 0.05, 2), '#5eead4', { at: [0, 0.54, 0], shade: 0.2 }),
  paint(rbox(0.4, 0.1, 0.3, 0.04, 2), WHITE, { at: [0.55, 0.66, 0] }),
  paint(box(0.014, 0.1, 0.2), STEEL, { at: [-0.755, 0.3, 0.29], shade: 0 }),
];
/** Blanket over the patient's legs, white folded edge; shown once the patient rests. */
const blanketParts = () => [
  paint(rbox(1.0, 0.07, 0.66, 0.03, 2), '#38bdf8', { at: [-0.25, 0.645, 0], shade: 0.2 }),
  paint(box(0.06, 0.072, 0.66), WHITE, { at: [0.2, 0.646, 0], shade: 0 }),
];
const stoolParts = () => [
  paint(cyl(0.18, 0.18, 0.04, 20), '#e2e8f0', { at: [0, 0.48, 0] }),
  paint(cyl(0.025, 0.025, 0.46, 8), STEEL, { at: [0, 0.23, 0] }),
  paint(cyl(0.16, 0.18, 0.03, 16), '#334155', { at: [0, 0.015, 0], shade: 0 }),
];
/** The glass of water on the stool, shown once it is poured. */
const cupParts = () => [
  paint(cyl(0.05, 0.04, 0.11, 14), '#bfe6ff', { at: [0, 0.055, 0], shade: 0.1 }),
  paint(cyl(0.046, 0.046, 0.006, 14), '#38bdf8', { at: [0, 0.108, 0], shade: 0 }),
];

/** Wall shelf for the anatomical models: board at y 1.1, brackets underneath, a mint backdrop. Origin at the target's x and z. */
const shelfParts = () => [
  paint(box(1.6, 0.03, 0.7), '#f1f5f9', { at: [0, 1.085, -0.11] }),
  ...[-0.7, 0.7].map((x) => paint(box(0.03, 0.16, 0.5), TEAL, { at: [x, 0.99, -0.2] })),
  paint(box(1.5, 0.82, 0.02), '#99d5cc', { at: [0, 1.5, -0.44], shade: 0.1 }),
  paint(box(1.5, 0.04, 0.02), TEAL, { at: [0, 1.93, -0.435], shade: 0 }),
];

// ------------------------------------------------------------------ doctor (local coordinates of the doctor target)

export const DOCTOR_AT: Vec3 = [0.27, 0, 0];
/** Desk between the doctor and the learner, on the west part of the target. */
const doctorDeskParts = () => [
  paint(box(0.5, 0.05, 1.5), '#f1f5f9', { at: [-0.3, 0.725, 0], shade: 0.1 }),
  ...[-1, 1].map((s) => paint(box(0.46, 0.7, 0.04), '#e2e8f0', { at: [-0.3, 0.35, s * 0.73] })),
  paint(box(0.03, 0.62, 1.42), TEAL, { at: [-0.53, 0.38, 0] }),
  paint(box(0.03, 0.5, 1.42), SILVER, { at: [-0.08, 0.4, 0] }),
  paint(box(0.012, 0.3, 0.3), WHITE, { at: [-0.552, 0.38, 0], shade: 0 }),
  paint(box(0.012, 0.2, 0.06), RED, { at: [-0.558, 0.38, 0], shade: 0 }),
  paint(box(0.012, 0.06, 0.2), RED, { at: [-0.558, 0.38, 0], shade: 0 }),
  // monitor (its back to the learner) and keyboard
  paint(box(0.12, 0.015, 0.2), '#475569', { at: [-0.3, 0.7575, -0.5] }),
  paint(cyl(0.012, 0.012, 0.1, 8), STEEL, { at: [-0.3, 0.81, -0.5], shade: 0 }),
  paint(box(0.025, 0.24, 0.36), INK, { at: [-0.3, 0.97, -0.5] }),
  paint(box(0.14, 0.012, 0.4), '#e2e8f0', { at: [-0.2, 0.756, 0.05] }),
];
/** Stethoscope round the doctor's neck, in the humanoid's coordinates. */
const doctorGearParts = () => [
  paint(ring(0.125, 0.012, Math.PI * 2, 22), INK, { rot: [HALF + 0.16, 0, 0], at: [0, 0.535, 0.012], shade: 0 }),
  ...[-1, 1].map((s) => paint(cyl(0.008, 0.008, 0.152, 6), INK, { rot: [0, 0, s * 0.48], at: [-s * 0.035, 0.4675, 0.158], shade: 0 })),
  paint(cyl(0.03, 0.03, 0.015, 14), SILVER, { rot: [HALF, 0, 0], at: [0, 0.39, 0.165], shade: 0 }),
];

// ------------------------------------------------------------------ decoration (world coordinates)

/** Light box on the north wall, frame only: the film is `xrayGlow`. */
const xrayParts = () => [
  paint(box(1.2, 0.9, 0.08), '#334155', { at: [0, 1.55, -0.02] }),
  paint(box(1.24, 0.04, 0.1), STEEL, { at: [0, 2.02, -0.02], shade: 0 }),
];
/** Glowing film with a knee: femur, tibia and fibula, condyles and kneecap, flat against the film. */
const xrayGlowParts = () => {
  const flat = (r: number, x: number, y: number, sy = 1) => paint(ball(r, 10, 8), '#e0f2fe', { scale: [1, sy, 0.1], at: [x, y, 0.034], shade: 0 });
  return [
    paint(box(1.0, 0.72, 0.01), '#1d4e6b', { at: [0, 1.55, 0.025], shade: 0 }),
    paint(pill(0.045, 0.22), '#e0f2fe', { scale: [1, 1, 0.08], at: [0, 1.72, 0.034], shade: 0 }),
    flat(0.06, -0.045, 1.55, 0.8),
    flat(0.06, 0.045, 1.55, 0.8),
    flat(0.035, 0, 1.5),
    paint(pill(0.04, 0.2), '#e0f2fe', { scale: [1, 1, 0.08], at: [-0.01, 1.36, 0.034], shade: 0 }),
    paint(pill(0.018, 0.2), '#c7e3f5', { scale: [1, 1, 0.08], at: [0.075, 1.36, 0.034], shade: 0 }),
  ];
};

/** Three-panel privacy screen of teal fabric on a steel frame, folded in a zigzag. */
const screenParts = () =>
  [-1, 0, 1].flatMap((i) => {
    const yaw = i === 0 ? -0.45 : 0.45;
    const at = (x: number, y: number, z = 0): Vec3 => [i * 0.28 + x, y, z];
    return [
      paint(box(0.3, 1.2, 0.025), '#5eead4', { rot: [0, yaw, 0], at: at(0, 0.8), shade: 0.1 }),
      paint(box(0.3, 0.03, 0.04), STEEL, { rot: [0, yaw, 0], at: at(0, 1.41), shade: 0 }),
      paint(box(0.3, 0.03, 0.04), STEEL, { rot: [0, yaw, 0], at: at(0, 0.2), shade: 0 }),
      paint(box(0.012, 0.9, 0.028), '#2dd4bf', { rot: [0, yaw, 0], at: at(0, 0.8), shade: 0 }),
      ...[-0.12, 0.12].map((x) => paint(cyl(0.012, 0.012, 0.2, 6), STEEL, { at: at(x * Math.cos(yaw), 0.1, -x * Math.sin(yaw)), shade: 0 })),
    ];
  });

/** Waiting-room chair facing east (+x), against the west wall. */
const chairParts = () => [
  paint(rbox(0.46, 0.05, 0.5, 0.02), '#38bdf8', { at: [0.02, 0.44, 0] }),
  paint(rbox(0.05, 0.4, 0.5, 0.02), '#0ea5e9', { at: [-0.2, 0.68, 0] }),
  ...[-0.17, 0.19].flatMap((x) => [-0.2, 0.2].map((z) => paint(cyl(0.015, 0.015, 0.43, 6), STEEL, { at: [x, 0.215, z], shade: 0 }))),
];

/** First-aid kit on the wall: white case with a red cross and a handle. Origin on the wall face. */
const firstAidParts = () => [
  paint(rbox(0.34, 0.24, 0.08, 0.015), WHITE, { at: [0, 1.45, -0.02] }),
  paint(box(0.1, 0.03, 0.03), STEEL, { at: [0, 1.585, 0.0], shade: 0 }),
  paint(box(0.14, 0.04, 0.01), RED, { at: [0, 1.45, 0.025], shade: 0 }),
  paint(box(0.04, 0.14, 0.01), RED, { at: [0, 1.45, 0.025], shade: 0 }),
];

/** Eye chart on the wall: a white board and rows of shrinking dark blocks. */
const eyeChartParts = () => [
  paint(box(0.5, 0.7, 0.03), WHITE, { at: [0, 1.7, -0.015] }),
  ...[0.12, 0.075, 0.05, 0.035].flatMap((s, row) =>
    Array.from({ length: row + 1 }, (_, i) =>
      paint(box(s, s, 0.008), INK, { at: [(i - row / 2) * s * 1.9, 1.9 - row * 0.15 - s / 2 + 0.05, 0.004], shade: 0 }),
    ),
  ),
];

/** Every merged, vertex-painted geometry of the clinic, by name. */
export const HOSPITAL_GEOMETRY = {
  ...MODEL_PARTS,
  pedestal: () => [paint(cyl(0.24, 0.26, PEDESTAL_H, 24), '#f1f5f9', { at: [0, PEDESTAL_H / 2, 0], shade: 0.1 })],
  shelf: shelfParts,
  desk: deskParts,
  examCart: examCartParts,
  waterTable: waterTableParts,
  couch: couchParts,
  blanket: blanketParts,
  stool: stoolParts,
  cup: cupParts,
  doctorDesk: doctorDeskParts,
  doctorGear: doctorGearParts,
  xray: xrayParts,
  xrayGlow: xrayGlowParts,
  screen: screenParts,
  chair: chairParts,
  firstAid: firstAidParts,
  eyeChart: eyeChartParts,
};
export type HospitalKind = keyof typeof HOSPITAL_GEOMETRY;

/** Pieces that are not targets and never take taps, with their position in the room. Their own boxes stay clear of every hit box. */
export const DECOR: readonly { kind: HospitalKind; at: Vec3 }[] = [
  { kind: 'xray', at: [STATION_X.couch, 0, -3.29] },
  { kind: 'xrayGlow', at: [STATION_X.couch, 0, -3.29] },
  { kind: 'firstAid', at: [-2.4, 0, -3.29] },
  { kind: 'eyeChart', at: [0, 0, -3.29] },
  { kind: 'screen', at: [5.0, 0, -2.5] },
  { kind: 'chair', at: [-5.0, 0, 0.9] },
  { kind: 'chair', at: [-5.0, 0, 1.7] },
  { kind: 'chair', at: [-5.0, 0, 2.5] },
];

/** One merged mesh, built once. Props never take taps: their Target's hit box does. */
export function HospitalProp({ kind, ...props }: { kind: HospitalKind } & ThreeElements['mesh']) {
  const geometry = once(`hospital:${kind}`, () => merge(HOSPITAL_GEOMETRY[kind]()));
  const glow = kind.endsWith('Glow');
  return <mesh geometry={geometry} material={toyMaterial(glow ? 'glow' : 'matte')} castShadow={!glow} receiveShadow={!glow} raycast={noRaycast} {...props} />;
}

/** The big model of a target on its pedestal; `visible` goes false once it has been used. */
export function BigItem({ item, visible }: { item: ModelItem; visible: boolean }) {
  return (
    <>
      <HospitalProp kind="pedestal" position={ITEM_AT[item] as [number, number, number]} />
      <HospitalProp kind={item} visible={visible} position={modelAt(item) as [number, number, number]} />
    </>
  );
}

/** Wall decoration and the waiting chairs. */
export function Decor() {
  return (
    <>
      {DECOR.map(({ kind, at }, i) => (
        <HospitalProp key={i} kind={kind} position={at as [number, number, number]} />
      ))}
    </>
  );
}

/** Wall shelf under a body-part model. */
export function WallShelf({ x }: { x: number }) {
  return <HospitalProp kind="shelf" position={[x, 0, WALL_Z]} />;
}

export const Desk = () => <HospitalProp kind="desk" position={[STATION_X.desk, 0, STATION_Z]} />;
export const ExamCart = () => <HospitalProp kind="examCart" position={[STATION_X.cart, 0, STATION_Z]} />;
export const WaterTable = () => <HospitalProp kind="waterTable" position={[STATION_X.water, 0, STATION_Z]} />;

/** Exam couch with its pillow; the blanket shows once the patient rests, the glass on the stool once the water is poured. */
export function Couch({ watered, rested }: { watered: boolean; rested: boolean }) {
  const at: [number, number, number] = [STATION_X.couch, 0, STATION_Z];
  return (
    <>
      <HospitalProp kind="couch" position={at} />
      <HospitalProp kind="blanket" position={at} visible={rested} />
      <HospitalProp kind="stool" position={STOOL_AT as [number, number, number]} />
      <HospitalProp kind="cup" position={[STOOL_AT[0], 0.5, STOOL_AT[2]]} visible={watered} />
    </>
  );
}

/** Desk between the doctor and the learner, in the doctor target's coordinates. */
export const DoctorDesk = () => <HospitalProp kind="doctorDesk" />;

/** The doctor: white coat, glasses and a stethoscope, facing the learner (west). */
export function Doctor({ waveRef }: { waveRef: MutableRefObject<number> }) {
  return (
    <group position={DOCTOR_AT as [number, number, number]} rotation={[0, -HALF, 0]} scale={1.5}>
      <StylizedHumanoid
        shirtColor="#ffffff"
        apronColor="#f1f5f9"
        collarColor={TEAL}
        skinColor="#e0ac84"
        hairColor="#3b2417"
        glasses
        glassesColor={INK}
        waveTimerRef={waveRef}
        blinkOffset={0.9}
      />
      <HospitalProp kind="doctorGear" />
    </group>
  );
}

/** Clinical floor: grout underneath (takes the walking taps) and 14 x 10 instanced tiles in mint and white. */
export function FloorTiles({ onClick }: { onClick?: ThreeElements['mesh']['onClick'] }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const tiles = useMemo(() => Array.from({ length: 140 }, (_, i) => ({ x: -5.2 + (i % 14) * 0.8, z: -3.2 + Math.floor(i / 14) * 0.8, odd: ((i % 14) + Math.floor(i / 14)) % 2 })), []);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const m = new THREE.Matrix4();
    const color = new THREE.Color();
    tiles.forEach((t, i) => {
      mesh.setMatrixAt(i, m.makeTranslation(t.x, 0.007, t.z));
      mesh.setColorAt(i, color.set(t.odd ? '#c8ebe4' : '#f4fbf9'));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [tiles]);
  const geometry = once('hospital:tile', () => paint(tile(0.78, 0.014, 0.78, 0.012), '#ffffff', { shade: 0 }));
  return (
    <>
      <mesh position={[0, 0, 0.4]} rotation={[-HALF, 0, 0]} receiveShadow onClick={onClick}>
        <planeGeometry args={[11.6, 8.4]} />
        <meshStandardMaterial color="#9db8b6" roughness={0.9} />
      </mesh>
      <instancedMesh ref={ref} args={[geometry, toyMaterial('gloss'), tiles.length]} receiveShadow frustumCulled={false} raycast={noRaycast} />
    </>
  );
}
