import { useLayoutEffect, useRef } from 'react';
import { type ThreeElements } from '@react-three/fiber';
import * as THREE from 'three';
import { CITY_SERVICES_CHAIRS, CITY_SERVICES_TARGETS } from '../cityServicesLayout';
import { useMapFrame } from '../mapVisibility';
import { ball, box, cyl, merge, once, paint, rbox, ring, toyMaterial } from '../toyKit';
import { chairGeometry, pottedPlantGeometry } from '../toyProps';
import { Pop } from './petShopProps';
import { Sign, signTexture, write } from './stationSigns';

const noRaycast = () => null;
const HALF = Math.PI / 2;
const WOOD = '#c69a6d';
const DARK_WOOD = '#6b4226';
const STEEL = '#cbd5e1';
const WHITE = '#f8fafc';
const INK = '#1f2937';
const SLATE = '#334155';
const TEAL = '#0f766e';
const GOLD = '#facc15';
const RED = '#dc2626';

/** Colour multiplier of the queue panel: lifts its amber digits above the Bloom threshold (1.08). */
export const PANEL_GLOW = 2.2;
export const PANEL_DIGIT = '#ffd34d';
export const PANEL = { at: [0.05, 1.45, -1.96] as [number, number, number], size: [1.1, 0.46] as [number, number] };
/** Tilt that turns a flat sign toward the camera. */
export const FACE_CAMERA = -0.9;
export const RECEIPT = { y: 0.012, lift: 0.15, tilt: 0.7 };
export const HANDSET = { y: 0.15, lift: 0.17, tilt: 0.35 };
export const TICKET = { hidden: 0.66, out: 0.47 };
export const STAMP = { restX: 0.19, restY: 0.036, markX: -0.13, markY: 0.022, lift: 0.1, seconds: 0.9 };

/** Position of the rubber stamp at `k`: 0 resting on the ink pad, 1 hitting the form. */
export function stampPose(k: number): [number, number, number] {
  const mix = THREE.MathUtils.lerp;
  return [mix(STAMP.restX, STAMP.markX, k), mix(STAMP.restY, STAMP.markY, k) + Math.sin(Math.PI * k) * STAMP.lift, 0];
}

/** A thin bar between two points of the x-y plane. */
const bar = (x1: number, y1: number, x2: number, y2: number, thick: number, color: string, z = 0) =>
  paint(box(Math.hypot(x2 - x1, y2 - y1), thick, thick), color, {
    rot: [0, 0, Math.atan2(y2 - y1, x2 - x1)],
    at: [(x1 + x2) / 2, (y1 + y2) / 2, z],
    shade: 0,
  });

/** Round-topped stand under a target. */
const stand = ([x, y, z]: readonly [number, number, number], r: number) => [
  paint(cyl(r, r - 0.02, 0.05, 24), WOOD, { at: [x, y - 0.025, z] }),
  paint(cyl(0.05, 0.08, y - 0.07, 12), DARK_WOOD, { at: [x, (y - 0.07) / 2 + 0.02, z] }),
  paint(cyl(0.22, 0.25, 0.04, 20), DARK_WOOD, { at: [x, 0.02, z] }),
];

/** Bookcase full of coloured folders, against the back wall. */
const folderShelf = (x: number, z: number) => [
  ...[-0.34, 0.34].map((dx) => paint(box(0.04, 1.7, 0.3), DARK_WOOD, { at: [x + dx, 0.85, z] })),
  paint(box(0.7, 1.7, 0.02), '#8a5a3b', { at: [x, 0.85, z - 0.14] }),
  ...[0.04, 0.46, 0.88, 1.3, 1.69].map((y) => paint(box(0.7, 0.035, 0.3), DARK_WOOD, { at: [x, y, z] })),
  ...[0.06, 0.48, 0.9, 1.32].flatMap((y, row) =>
    Array.from({ length: 6 }, (_, i) => {
      const h = 0.3 + ((i + row) % 3) * 0.025;
      const dx = -0.25 + i * 0.1;
      return [
        paint(rbox(0.082, h, 0.22, 0.008), [TEAL, '#2563eb', '#b45309', RED, '#7c3aed'][(i + row * 2) % 5], {
          at: [x + dx, y + h / 2, z + 0.02],
        }),
        paint(box(0.05, 0.08, 0.006), WHITE, { at: [x + dx, y + h * 0.62, z + 0.134], shade: 0 }),
      ];
    }).flat(),
  ),
];

/** [label, x] of each numbered counter position. */
export const COUNTER_NUMBERS: readonly (readonly [string, number])[] = [
  ['1', -0.85],
  ['2', 0.85],
  ['3', 2.25],
];

/** Everything that never moves: counter, queue panel, number posts, table, stands and the folder shelf. */
function furnitureParts() {
  const { receipt, contract, stamp, keys, phone } = CITY_SERVICES_TARGETS;
  const top = phone.at[1];
  return [
    paint(box(3.35, top - 0.06, 0.62), '#e2e8f0', { at: [0.525, (top - 0.06) / 2, -1.68] }),
    paint(rbox(3.45, 0.06, 0.68, 0.02), DARK_WOOD, { at: [0.525, top - 0.03, -1.68] }),
    paint(box(3.37, 0.09, 0.02), TEAL, { at: [0.525, 0.38, -1.36] }),
    // the three service positions
    ...[-0.04, 1.09].map((x) => paint(box(0.03, 0.5, 0.025), SLATE, { at: [x, 0.28, -1.36] })),
    ...COUNTER_NUMBERS.map(([, x]) => paint(box(0.035, 0.72, 0.035), STEEL, { at: [x, top + 0.36, -2.0] })),
    // table of the model homes
    paint(rbox(2.1, 0.06, 0.66, 0.02), WOOD, { at: [0, 0.27, -0.65] }),
    ...[-0.95, 0.95].flatMap((x) =>
      [-0.9, -0.4].map((z) => paint(box(0.07, 0.24, 0.07), DARK_WOOD, { at: [x, 0.12, z] })),
    ),
    ...stand(receipt.at, 0.35),
    ...stand(contract.at, 0.36),
    ...stand(stamp.at, 0.35),
    ...stand(keys.at, 0.34),
    ...folderShelf(2.92, -2.04),
    // queue panel on two posts behind the counter, low enough to stay under the top bars
    ...[-0.45, 0.45].map((dx) => paint(box(0.04, 0.6, 0.04), STEEL, { at: [PANEL.at[0] + dx, top + 0.3, -2.0] })),
    paint(rbox(PANEL.size[0] + 0.1, PANEL.size[1] + 0.1, 0.05, 0.02), SLATE, { at: [PANEL.at[0], PANEL.at[1], PANEL.at[2] - 0.035] }),
  ];
}

const lampParts = () => [
  paint(cyl(0.15, 0.17, 0.045, 24), TEAL, { at: [-0.06, 0.023, 0] }),
  bar(-0.06, 0.04, -0.18, 0.52, 0.035, SLATE),
  paint(ball(0.04, 10, 8), SLATE, { at: [-0.18, 0.52, 0] }),
  // the upper arm is snapped and hangs down
  bar(-0.18, 0.52, 0.1, 0.4, 0.035, SLATE),
  bar(0.1, 0.4, 0.14, 0.47, 0.012, INK),
  // cracked shade, tipped over
  paint(new THREE.CylinderGeometry(0.06, 0.15, 0.17, 20, 1, true), TEAL, { rot: [0.25, 0, 0.9], at: [0.18, 0.31, 0] }),
  paint(new THREE.CylinderGeometry(0.058, 0.145, 0.165, 20, 1, true).scale(-1, 1, 1), '#fef3c7', {
    rot: [0.25, 0, 0.9],
    at: [0.18, 0.31, 0],
    shade: 0,
  }),
  bar(0.12, 0.37, 0.18, 0.31, 0.012, INK, 0.115),
  bar(0.18, 0.31, 0.15, 0.25, 0.012, INK, 0.115),
  // bulb dangling on its wire
  bar(0.2, 0.27, 0.25, 0.14, 0.01, INK, 0.08),
  paint(ball(0.045, 12, 9), '#fef9c3', { at: [0.25, 0.11, 0.08], shade: 0 }),
  // shards on the counter
  ...[
    [0.13, 0.16],
    [0.24, 0.2],
    [0.31, 0.11],
  ].map(([x, z], i) => paint(box(0.06, 0.008, 0.03), '#e0f2fe', { rot: [0, i * 1.1, 0], at: [x, 0.006, z], shade: 0 })),
];

const lampTagParts = () => [
  paint(box(0.13, 0.09, 0.012), RED, { at: [-0.24, 0.24, 0.1], shade: 0 }),
  bar(-0.24, 0.28, -0.13, 0.33, 0.008, INK, 0.08),
];

const phoneBaseParts = () => [
  paint(rbox(0.46, 0.09, 0.34, 0.03, 2), SLATE, { at: [0, 0.045, 0] }),
  ...[-0.16, 0.16].map((x) => paint(rbox(0.07, 0.05, 0.1, 0.015), INK, { at: [x, 0.105, -0.07] })),
  ...[-1, 0, 1].flatMap((i) =>
    [0, 1, 2].map((j) => paint(box(0.05, 0.014, 0.036), WHITE, { at: [i * 0.075, 0.094, j * 0.055], shade: 0 })),
  ),
  // curly cord
  ...[0, 1, 2, 3, 4].map((i) =>
    paint(ring(0.026, 0.007, Math.PI * 2, 12), INK, { rot: [0, HALF, 0], at: [-0.27 - i * 0.017, 0.05, 0.02] }),
  ),
];

const handsetParts = () => [
  paint(rbox(0.46, 0.06, 0.085, 0.025, 2), TEAL, { at: [0, 0.03, 0] }),
  ...[-0.19, 0.19].map((x) => paint(cyl(0.065, 0.075, 0.07, 18), TEAL, { at: [x, 0, 0] })),
];

const receiptParts = () => [paint(box(0.34, 0.012, 0.46), WHITE, { at: [0, -0.002, 0], shade: 0 })];

const clipboardParts = () => [
  paint(rbox(0.5, 0.03, 0.54, 0.01), DARK_WOOD, { at: [-0.04, 0.015, 0] }),
  paint(box(0.4, 0.008, 0.46), WHITE, { at: [-0.04, 0.033, 0.02], shade: 0 }),
  paint(rbox(0.18, 0.035, 0.07, 0.012), STEEL, { at: [-0.04, 0.05, -0.23] }),
];

const penParts = () => [
  paint(cyl(0.018, 0.018, 0.26, 10), '#1d4ed8', { rot: [HALF, 0, 0] }),
  paint(cyl(0.018, 0.001, 0.05, 10), GOLD, { rot: [-HALF, 0, 0], at: [0, 0, 0.155] }),
];

const stampDeskParts = () => [
  paint(box(0.3, 0.008, 0.34), WHITE, { at: [STAMP.markX, 0.006, 0], shade: 0 }),
  ...[-0.12, -0.08, 0.1].map((z) => paint(box(0.2, 0.004, 0.012), '#94a3b8', { at: [STAMP.markX, 0.012, z], shade: 0 })),
  paint(rbox(0.2, 0.03, 0.2, 0.01), INK, { at: [STAMP.restX, 0.015, 0] }),
  paint(box(0.17, 0.008, 0.17), '#991b1b', { at: [STAMP.restX, 0.031, 0], shade: 0 }),
];

/** Wooden rubber stamp, base at y 0. */
const rubberStampParts = () => [
  paint(cyl(0.075, 0.075, 0.03, 20), '#7f1d1d', { at: [0, 0.015, 0] }),
  paint(cyl(0.08, 0.085, 0.05, 20), WOOD, { at: [0, 0.055, 0] }),
  paint(cyl(0.025, 0.035, 0.07, 12), DARK_WOOD, { at: [0, 0.11, 0] }),
  paint(ball(0.05, 14, 10), DARK_WOOD, { at: [0, 0.165, 0] }),
];

const keyRackParts = () => [
  paint(rbox(0.56, 0.035, 0.26, 0.012), TEAL, { at: [0, 0.018, 0] }),
  ...[-0.24, 0.24].map((x) => paint(box(0.035, 0.3, 0.035), DARK_WOOD, { at: [x, 0.17, -0.04] })),
  paint(box(0.54, 0.04, 0.045), DARK_WOOD, { at: [0, 0.32, -0.04] }),
];

const keyParts = () =>
  [-0.1, 0.1].flatMap((x) => [
    paint(ring(0.045, 0.014, Math.PI * 2, 18), GOLD, { at: [x, 0.25, 0] }),
    bar(x, 0.21, x, 0.08, 0.028, GOLD),
    bar(x, 0.09, x + 0.055, 0.09, 0.024, GOLD),
    bar(x, 0.13, x + 0.04, 0.13, 0.024, GOLD),
  ]);

const ticketMachineParts = () => [
  paint(cyl(0.19, 0.22, 0.05, 20), SLATE, { at: [0, 0.025, 0] }),
  paint(cyl(0.05, 0.05, 0.4, 12), STEEL, { at: [0, 0.24, 0] }),
  paint(rbox(0.52, 0.42, 0.26, 0.05, 2), RED, { at: [0, 0.64, 0] }),
  paint(cyl(0.07, 0.08, 0.05, 18), GOLD, { at: [0, 0.875, 0] }),
  paint(box(0.26, 0.028, 0.012), INK, { at: [0, 0.52, 0.132], shade: 0 }),
];

/** Base of a model home: a slab of the same size for both, so only the building differs. */
const plot = (color: string) => paint(box(0.74, 0.04, 0.32), color, { at: [0, 0.02, -0.12] });

const flatModelParts = () => [
  plot(STEEL),
  paint(box(0.42, 0.46, 0.2), '#f59e72', { at: [0, 0.27, -0.14] }),
  paint(box(0.45, 0.03, 0.23), SLATE, { at: [0, 0.515, -0.14] }),
  ...[0.12, 0.27, 0.42].flatMap((y) => [
    ...[-0.11, 0.11].map((x) => paint(box(0.1, 0.09, 0.008), '#bae6fd', { at: [x, y + 0.01, -0.037], shade: 0 })),
    // balcony: slab, rail and posts
    paint(box(0.38, 0.018, 0.07), WHITE, { at: [0, y - 0.05, -0.01] }),
    paint(box(0.38, 0.012, 0.012), SLATE, { at: [0, y, 0.02] }),
    ...[-0.18, -0.06, 0.06, 0.18].map((x) => paint(box(0.012, 0.05, 0.012), SLATE, { at: [x, y - 0.025, 0.02] })),
  ]),
];

const houseModelParts = () => [
  plot('#65a30d'),
  paint(box(0.32, 0.2, 0.2), '#fde68a', { at: [-0.1, 0.14, -0.15] }),
  paint(new THREE.ConeGeometry(0.25, 0.16, 4).rotateY(Math.PI / 4).scale(1.05, 1, 0.7), '#b91c1c', { at: [-0.1, 0.32, -0.15] }),
  paint(box(0.07, 0.12, 0.008), DARK_WOOD, { at: [-0.1, 0.1, -0.047] }),
  ...[-0.2, 0.0].map((x) => paint(box(0.065, 0.065, 0.008), '#bae6fd', { at: [x, 0.15, -0.047], shade: 0 })),
  // garden: a tree, flowers and a fence
  paint(cyl(0.018, 0.022, 0.12, 8), DARK_WOOD, { at: [0.22, 0.1, -0.16] }),
  paint(ball(0.09, 12, 9), '#3f7447', { at: [0.22, 0.22, -0.16] }),
  ...[0.1, 0.17, 0.24, 0.31].map((x, i) => paint(ball(0.022, 8, 6), i % 2 ? '#f472b6' : GOLD, { at: [x, 0.065, -0.03] })),
  ...[-0.35, -0.28, 0.12, 0.2, 0.28, 0.35].map((x) => paint(box(0.018, 0.07, 0.018), WHITE, { at: [x, 0.075, 0.025] })),
];

const chosenParts = () => [
  paint(cyl(0.075, 0.075, 0.025, 24), '#16a34a', { rot: [HALF, 0, 0], shade: 0 }),
  bar(-0.04, 0, -0.01, -0.03, 0.02, WHITE, 0.018),
  bar(-0.01, -0.03, 0.045, 0.032, 0.02, WHITE, 0.018),
];

/** Every merged, vertex-painted geometry of the office, by name. */
export const CITY_SERVICES_GEOMETRY = {
  furniture: furnitureParts,
  lamp: lampParts,
  lampTag: lampTagParts,
  phoneBase: phoneBaseParts,
  handset: handsetParts,
  receipt: receiptParts,
  clipboard: clipboardParts,
  pen: penParts,
  stampDesk: stampDeskParts,
  rubberStamp: rubberStampParts,
  keyRack: keyRackParts,
  keys: keyParts,
  ticketMachine: ticketMachineParts,
  flatModel: flatModelParts,
  houseModel: houseModelParts,
  chosen: chosenParts,
};

/** One merged mesh, built once. Moving or decorative parts never take taps. */
export function CityServicesProp({
  kind,
  gloss = false,
  ...props
}: { kind: keyof typeof CITY_SERVICES_GEOMETRY; gloss?: boolean } & ThreeElements['mesh']) {
  const geometry = once(`cityServices:${kind}`, () => merge(CITY_SERVICES_GEOMETRY[kind]()));
  return <mesh geometry={geometry} material={toyMaterial(gloss ? 'gloss' : 'matte')} castShadow receiveShadow raycast={noRaycast} {...props} />;
}

/** Canvas card of centred text lines [text, y, size, colour] on a plain background; null outside the browser. */
function textTexture(
  name: string,
  width: number,
  height: number,
  background: string,
  lines: readonly (readonly [string, number, number, string])[],
) {
  return signTexture(`cityServices:${name}`, width, height, (c) => {
    c.fillStyle = background;
    c.fillRect(0, 0, width, height);
    for (const [text, y, size, color] of lines) write(c, text, width / 2, y, size, color);
  });
}

export const CARD_TEXT = {
  polite: ['Could you help me?', 'I would like a refund.'],
  rude: ['Give me my money', 'now!'],
} as const;

/** A speech card facing the learner. Both look alike: only the words tell them apart. */
export function SpeechCard({ card }: { card: keyof typeof CARD_TEXT }) {
  const [first, second] = CARD_TEXT[card];
  const texture = textTexture(`card:${card}`, 700, 200, '#fffbeb', [
    [first, 62, 56, INK],
    [second, 138, 56, INK],
  ]);
  return (
    <group position={[0, CITY_SERVICES_TARGETS[card].hit[1] / 2, 0]} rotation={[FACE_CAMERA, 0, 0]}>
      <mesh position={[0, 0, -0.012]} raycast={noRaycast}>
        <boxGeometry args={[2.58, 0.77, 0.016]} />
        <meshStandardMaterial color={TEAL} />
      </mesh>
      <Sign texture={texture} size={[2.5, 0.714]} fallback="#fffbeb" />
    </group>
  );
}

const panelMaterial = (number: string) =>
  once(`cityServices:panel:${number}`, () => {
    const map = textTexture(`panel:${number}`, 480, 216, '#0b1220', [
      ['NOW SERVING', 38, 40, PANEL_DIGIT],
      [number, 140, 150, PANEL_DIGIT],
    ]);
    return new THREE.MeshBasicMaterial({ map, color: map ? new THREE.Color().setScalar(PANEL_GLOW) : new THREE.Color('#0b1220') });
  });

/** Emissive queue panel behind the counter: it moves to our number once the ticket is taken. */
export function QueuePanel({ called }: { called: boolean }) {
  return (
    <mesh position={PANEL.at} material={panelMaterial(called ? '12' : '11')} raycast={noRaycast}>
      <planeGeometry args={PANEL.size} />
    </mesh>
  );
}

export function CounterNumbers() {
  return (
    <>
      {COUNTER_NUMBERS.map(([label, x]) => (
        <Sign
          key={label}
          texture={textTexture(`counter:${label}`, 96, 96, TEAL, [[label, 52, 72, WHITE]])}
          size={[0.32, 0.32]}
          fallback={TEAL}
          position={[x, 1.44, -1.97]}
        />
      ))}
    </>
  );
}

/** The ticket slides out of the slot once taken. */
export function TicketMachine({ taken }: { taken: boolean }) {
  const slip = useRef<THREE.Group>(null);
  useMapFrame((_, delta) => {
    if (!slip.current) return;
    const goal = taken ? TICKET.out : TICKET.hidden;
    slip.current.position.y = THREE.MathUtils.damp(slip.current.position.y, goal, 5, Math.min(delta, 0.05));
  });
  return (
    <>
      <CityServicesProp kind="ticketMachine" gloss />
      <Sign
        texture={textTexture('takeNumber', 220, 110, WHITE, [
          ['TAKE A', 34, 40, INK],
          ['NUMBER', 78, 44, RED],
        ])}
        size={[0.42, 0.21]}
        fallback={WHITE}
        position={[0, 0.72, 0.132]}
      />
      <group ref={slip} position={[0, TICKET.hidden, 0.16]} visible={taken}>
        <Sign texture={textTexture('ticket', 100, 110, '#fef9c3', [['12', 60, 70, INK]])} size={[0.2, 0.22]} fallback="#fef9c3" />
      </group>
    </>
  );
}

/** A broken desk lamp; its bare bulb sparks now and then. A refund tag appears once it was shown. */
export function BrokenLamp({ tagged }: { tagged: boolean }) {
  const spark = useRef<THREE.Mesh>(null);
  useMapFrame(({ clock }) => {
    if (spark.current) spark.current.visible = clock.elapsedTime % 1.7 < 0.18;
  });
  return (
    <>
      <CityServicesProp kind="lamp" gloss />
      <mesh ref={spark} position={[0.13, 0.46, 0]} raycast={noRaycast} visible={false}>
        <octahedronGeometry args={[0.035]} />
        <meshBasicMaterial color={[2.4, 1.9, 0.5]} />
      </mesh>
      <Pop show={tagged}>
        <CityServicesProp kind="lampTag" />
      </Pop>
    </>
  );
}

/** The receipt lifts and tips toward the learner once presented. */
export function Receipt({ shown }: { shown: boolean }) {
  const ref = useRef<THREE.Group>(null);
  useMapFrame((_, delta) => {
    const group = ref.current;
    if (!group) return;
    const dt = Math.min(delta, 0.05);
    group.position.y = THREE.MathUtils.damp(group.position.y, RECEIPT.y + (shown ? RECEIPT.lift : 0), 6, dt);
    group.rotation.x = THREE.MathUtils.damp(group.rotation.x, shown ? RECEIPT.tilt : 0, 6, dt);
  });
  return (
    <group ref={ref} position={[0, RECEIPT.y, 0]}>
      <CityServicesProp kind="receipt" />
      <Sign
        texture={textTexture('receipt', 240, 320, WHITE, [
          ['Desk lamp', 130, 38, SLATE],
          ['$30', 200, 52, INK],
          ['Thank you', 275, 32, SLATE],
        ])}
        size={[0.32, 0.43]}
        fallback={WHITE}
        position={[0, 0.006, 0]}
        rotation={[-HALF, 0, 0]}
      />
    </group>
  );
}

const contractTexture = (signed: boolean) =>
  signTexture(`cityServices:contract:${signed}`, 280, 320, (c) => {
    c.fillStyle = WHITE;
    c.fillRect(0, 0, 280, 320);
    c.fillStyle = INK;
    c.fillRect(70, 40, 140, 18);
    c.fillStyle = '#94a3b8';
    for (const y of [105, 140, 175, 210]) c.fillRect(34, y, 212, 8);
    c.fillRect(60, 286, 160, 4);
    if (signed) write(c, 'Alex Lee', 140, 260, 44, '#1d4ed8');
  });

/** Clipboard with the rental contract: the signature shows and the pen moves once signed. */
export function Contract({ signed }: { signed: boolean }) {
  return (
    <>
      <CityServicesProp kind="clipboard" />
      <Sign
        texture={contractTexture(signed)}
        size={[0.37, 0.42]}
        fallback={WHITE}
        position={[-0.04, 0.039, 0.025]}
        rotation={[-HALF, 0, 0]}
      />
      <CityServicesProp kind="pen" gloss position={signed ? [0.1, 0.06, 0.1] : [0.27, 0.02, 0]} rotation={[0, signed ? 0.7 : 0, 0]} />
    </>
  );
}

/** The rubber stamp hits the form once and the REFUND mark stays. */
export function RefundStamp({ stamped }: { stamped: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const mark = useRef<THREE.Group>(null);
  const since = useRef(0);
  useMapFrame((_, delta) => {
    since.current = stamped ? since.current + Math.min(delta, 0.05) : 0;
    const t = Math.min(since.current / STAMP.seconds, 1);
    ref.current?.position.set(...stampPose(Math.sin(Math.PI * t)));
    if (mark.current) mark.current.visible = t >= 0.5;
  });
  return (
    <>
      <CityServicesProp kind="stampDesk" />
      <group ref={mark} position={[STAMP.markX, 0.016, 0.02]} visible={false}>
        <Sign
          texture={textTexture('refund', 200, 80, WHITE, [['REFUND', 42, 46, RED]])}
          size={[0.25, 0.1]}
          fallback={RED}
          rotation={[-HALF, 0, 0.2]}
        />
      </group>
      <group ref={ref} position={stampPose(0)}>
        <CityServicesProp kind="rubberStamp" gloss />
      </group>
    </>
  );
}

/** A model home with its rent plate. */
export function ModelHome({ kind, chosen = false }: { kind: 'flat' | 'house'; chosen?: boolean }) {
  const rent = kind === 'flat' ? '$500' : '$900';
  return (
    <>
      <CityServicesProp kind={kind === 'flat' ? 'flatModel' : 'houseModel'} />
      <Sign
        texture={textTexture(`rent:${kind}`, 256, 112, GOLD, [
          ['RENT', 24, 32, INK],
          [rent, 76, 68, INK],
        ])}
        size={[0.7, 0.3]}
        fallback={GOLD}
        position={[0, 0.125, 0.17]}
        rotation={[FACE_CAMERA, 0, 0]}
      />
      <group position={[0.3, 0.48, -0.08]}>
        <Pop show={chosen}>
          <CityServicesProp kind="chosen" />
        </Pop>
      </group>
    </>
  );
}

/** The handset leaves the cradle for the call. */
export function DeskPhone({ offHook }: { offHook: boolean }) {
  const ref = useRef<THREE.Group>(null);
  useMapFrame((_, delta) => {
    const group = ref.current;
    if (!group) return;
    const dt = Math.min(delta, 0.05);
    group.position.y = THREE.MathUtils.damp(group.position.y, HANDSET.y + (offHook ? HANDSET.lift : 0), 6, dt);
    group.rotation.z = THREE.MathUtils.damp(group.rotation.z, offHook ? HANDSET.tilt : 0, 6, dt);
  });
  return (
    <>
      <CityServicesProp kind="phoneBase" gloss />
      <group ref={ref} position={[0, HANDSET.y, -0.07]}>
        <CityServicesProp kind="handset" gloss />
      </group>
    </>
  );
}

export function KeyRack({ taken }: { taken: boolean }) {
  return (
    <>
      <CityServicesProp kind="keyRack" />
      <CityServicesProp kind="keys" gloss visible={!taken} />
    </>
  );
}

/** Waiting chairs (one instanced draw call) and the plant in the corner. */
export function WaitingArea() {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    CITY_SERVICES_CHAIRS.forEach(([x, z], i) => {
      dummy.position.set(x, 0, z);
      dummy.rotation.y = Math.PI; // backs to the door, facing the counter
      dummy.scale.setScalar(0.75);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, []);
  return (
    <>
      <instancedMesh
        ref={ref}
        args={[chairGeometry('#64748b', TEAL), toyMaterial(), CITY_SERVICES_CHAIRS.length]}
        castShadow
        receiveShadow
        raycast={noRaycast}
      />
      <mesh geometry={pottedPlantGeometry()} material={toyMaterial()} position={[-2.9, 0, -1.9]} scale={1.2} castShadow raycast={noRaycast} />
    </>
  );
}
