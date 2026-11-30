import { useRef } from 'react';
import { type ThreeElements } from '@react-three/fiber';
import * as THREE from 'three';
import { useMapFrame } from '../mapVisibility';
import { POST_BANK_TARGETS } from '../postBankLayout';
import { ball, box, cyl, merge, once, paint, rbox, ring, tone, toyMaterial } from '../toyKit';
import { Pop } from './petShopProps';

const noRaycast = () => null;
const HALF = Math.PI / 2;
const WOOD = '#b98352';
const DARK_WOOD = '#6b4226';
const STEEL = '#cbd5e1';
const WHITE = '#f8fafc';
const PAPER = '#fffbeb';
const KRAFT = '#c28b5b';
const ROYAL = '#1d4ed8';
const GOLD = '#facc15';
const RED = '#dc2626';

/** How high the top envelope floats once taken, and how far it tips toward the learner. */
export const LETTER = { y: 0.077, lift: 0.14, tilt: 0.7 };
/** The rubber stamp swings from the ink pad (rest) down onto the postage stamp (mark). */
export const STAMP = { restX: 0.19, restY: 0.036, markX: -0.14, markY: 0.022, lift: 0.08, period: 1.6 };
/** Flag pivot and its lowered angle; the posted envelope slides from `from` to `to` (y, z). */
export const MAILBOX = {
  flagAt: [0.27, 0.36, -0.05] as [number, number, number],
  flagDown: HALF,
  from: [0.55, 0.215] as const,
  to: [0.48, 0.07] as const,
};
/** `panY` and `panScale`: where the same parcel lands on the scale, and how small it gets to fit. */
export const PARCEL = { yaw: 0.35, hop: 0.1, panY: 0.4, panScale: 0.42 };
/** Dial pose on the scale and the needle angle before and after weighing. */
export const SCALE = { dialAt: [0, 0.19, 0.2] as [number, number, number], dialTilt: -0.35, needleZ: 0.025, empty: 2.2, loaded: -0.9 };
export const COIN = { y: 0.19, tilt: -0.45, hop: 0.06 };

/** Position of the rubber stamp at `k`: 0 resting on the ink pad, 1 hitting the postage stamp. */
export function stampPose(k: number): [number, number, number] {
  const mix = THREE.MathUtils.lerp;
  return [mix(STAMP.restX, STAMP.markX, k), mix(STAMP.restY, STAMP.markY, k) + Math.sin(Math.PI * k) * STAMP.lift, 0];
}

/** A perforated postage stamp with a little landscape, standing in the x-y plane. */
function postageStamp(w: number, h: number, color: string) {
  const teeth = (n: number) => Array.from({ length: n }, (_, i) => i / (n - 1) - 0.5);
  const tooth = (x: number, y: number) => paint(cyl(w * 0.07, w * 0.07, 0.012, 8), WHITE, { rot: [HALF, 0, 0], at: [x, y, 0], shade: 0 });
  return [
    paint(box(w, h, 0.012), WHITE, { shade: 0 }),
    ...teeth(5).flatMap((t) => [tooth(t * w * 0.88, h / 2), tooth(t * w * 0.88, -h / 2)]),
    ...teeth(5).flatMap((t) => [tooth(w / 2, t * h * 0.88), tooth(-w / 2, t * h * 0.88)]),
    paint(box(w * 0.74, h * 0.74, 0.006), color, { at: [0, 0, 0.007], shade: 0 }),
    paint(cyl(w * 0.14, w * 0.14, 0.004, 14), GOLD, { rot: [HALF, 0, 0], at: [w * 0.14, h * 0.15, 0.011], shade: 0 }),
    paint(box(w * 0.74, h * 0.24, 0.004), '#15803d', { at: [0, -h * 0.25, 0.011], shade: 0 }),
  ];
}

/** An envelope lying flat, flap lines and airmail edge on top, centred on the origin. */
function envelope(w: number, d: number, color = PAPER) {
  const length = Math.hypot(w / 2, d * 0.57);
  const angle = Math.atan2(d * 0.57, w / 2);
  return [
    paint(box(w, 0.025, d), color, { shade: 0 }),
    ...[-1, 1].map((s) =>
      paint(box(length, 0.006, 0.014), '#64748b', { rot: [0, s * angle, 0], at: [s * (w / 4), 0.015, -d * 0.215], shade: 0 }),
    ),
    ...Array.from({ length: 8 }, (_, i) =>
      paint(box(w / 12, 0.006, d * 0.09), i % 2 ? ROYAL : RED, { at: [(i - 3.5) * (w / 8), 0.015, d * 0.41], shade: 0 }),
    ),
  ];
}

const moved = (parts: THREE.BufferGeometry[], x: number, y: number, z: number, yaw = 0) =>
  parts.map((part) => part.rotateY(yaw).translate(x, y, z));

/** A cardboard box with a strip of tape, base at (x, 0, z). */
const carton = (x: number, z: number, w: number, h: number, d: number) => [
  paint(rbox(w, h, d, 0.015), KRAFT, { at: [x, h / 2, z] }),
  paint(box(w * 0.2, 0.008, d * 1.01), '#fde68a', { at: [x, h + 0.002, z], shade: 0 }),
];

/** Round-topped stand under a target, like the pet shop stools. */
const stand = ([x, y, z]: readonly [number, number, number], r: number) => [
  paint(cyl(r, r - 0.02, 0.05, 24), WOOD, { at: [x, y - 0.025, z] }),
  paint(cyl(0.05, 0.08, y - 0.07, 12), DARK_WOOD, { at: [x, (y - 0.07) / 2 + 0.02, z] }),
  paint(cyl(0.22, 0.25, 0.04, 20), DARK_WOOD, { at: [x, 0.02, z] }),
];

/** Wall clock showing three o'clock. */
const clock = (x: number, y: number, z: number) => [
  paint(cyl(0.3, 0.3, 0.05, 32), DARK_WOOD, { rot: [HALF, 0, 0], at: [x, y, z] }),
  paint(cyl(0.25, 0.25, 0.012, 32), WHITE, { rot: [HALF, 0, 0], at: [x, y, z + 0.028], shade: 0 }),
  ...Array.from({ length: 12 }, (_, i) =>
    paint(ball(0.012, 6, 5), '#1f2937', { at: [x + Math.sin((i * Math.PI) / 6) * 0.21, y + Math.cos((i * Math.PI) / 6) * 0.21, z + 0.036], shade: 0 }),
  ),
  paint(box(0.022, 0.18, 0.008), '#1f2937', { at: [x, y + 0.08, z + 0.04], shade: 0 }),
  paint(box(0.13, 0.028, 0.008), RED, { at: [x + 0.055, y, z + 0.046], shade: 0 }),
];

/** Round vault door with its wheel and bolts, flat against the back wall. */
const vault = (x: number, y: number, z: number) => [
  paint(cyl(0.54, 0.54, 0.05, 36), '#64748b', { rot: [HALF, 0, 0], at: [x, y, z] }),
  paint(ring(0.54, 0.05, Math.PI * 2, 40), '#334155', { at: [x, y, z + 0.025] }),
  paint(ring(0.36, 0.02, Math.PI * 2, 32), STEEL, { at: [x, y, z + 0.035] }),
  ...Array.from({ length: 8 }, (_, i) =>
    paint(ball(0.03, 8, 6), STEEL, { at: [x + Math.cos((i * Math.PI) / 4) * 0.45, y + Math.sin((i * Math.PI) / 4) * 0.45, z + 0.04] }),
  ),
  paint(ring(0.17, 0.025, Math.PI * 2, 28), GOLD, { at: [x, y, z + 0.08] }),
  ...[0, 1, 2].map((i) => paint(box(0.34, 0.028, 0.025), GOLD, { rot: [0, 0, (i * Math.PI) / 3], at: [x, y, z + 0.075] })),
  paint(cyl(0.045, 0.045, 0.07, 14), '#b45309', { rot: [HALF, 0, 0], at: [x, y, z + 0.065] }),
];

/** Framed collection of six stamps. */
const mural = (x: number, y: number, z: number) => [
  paint(box(1.18, 0.78, 0.04), DARK_WOOD, { at: [x, y, z] }),
  paint(box(1.08, 0.68, 0.012), '#fde68a', { at: [x, y, z + 0.024], shade: 0 }),
  ...['#38bdf8', '#f472b6', '#a855f7', '#fb923c', '#22c55e', '#ef4444'].flatMap((color, i) =>
    moved(postageStamp(0.26, 0.24, color), x + ((i % 3) - 1) * 0.34, y + (i < 3 ? 0.16 : -0.16), z + 0.04),
  ),
];

/** Everything that never moves: counter, glass frame, stands, wall decoration, boxes and mail basket. */
function furnitureParts() {
  const { letter, stamp, coin, change } = POST_BANK_TARGETS;
  const counterTop = POST_BANK_TARGETS.scale.at[1];
  return [
    paint(box(3.35, counterTop - 0.06, 0.62), WOOD, { at: [0.525, (counterTop - 0.06) / 2, -1.68] }),
    paint(rbox(3.45, 0.06, 0.68, 0.02), DARK_WOOD, { at: [0.525, counterTop - 0.03, -1.68] }),
    paint(box(3.37, 0.07, 0.02), GOLD, { at: [0.525, 0.38, -1.36] }),
    // brass frame of the glass screen at the back of the counter
    ...[-1.12, -0.6, 0.7, 1.22].map((x) => paint(box(0.045, 0.8, 0.045), '#d4a017', { at: [x, counterTop + 0.4, -1.99] })),
    paint(box(2.39, 0.05, 0.055), '#d4a017', { at: [0.05, counterTop + 0.8, -1.99] }),
    ...stand(letter.at, 0.36),
    ...stand(stamp.at, 0.34),
    ...stand(coin.at, 0.3),
    ...stand(change.at, 0.36),
    ...clock(-1.75, 1.95, -2.17),
    ...vault(0.05, 1.62, -2.18),
    ...mural(1.8, 2.05, -2.18),
    // large, medium and small boxes by the door
    ...carton(-2.39, 1.45, 0.4, 0.38, 0.38),
    ...carton(-2.0, 1.55, 0.3, 0.27, 0.3),
    ...carton(-1.74, 1.62, 0.18, 0.16, 0.18),
    // mail basket on the other side
    paint(cyl(0.36, 0.29, 0.3, 20), ROYAL, { at: [2.15, 0.15, 1.5] }),
    paint(ring(0.36, 0.03, Math.PI * 2, 24), GOLD, { rot: [HALF, 0, 0], at: [2.15, 0.3, 1.5] }),
    ...[-0.17, -0.05, 0.08, 0.18].flatMap((dx, i) => {
      const pose = { rot: [-0.25, dx * 2, dx] as [number, number, number], at: [2.15 + dx, 0.34, 1.5 + (i % 2) * 0.1 - 0.05] as [number, number, number] };
      return [
        paint(box(0.2, 0.24, 0.02), i % 2 ? WHITE : '#fde68a', pose),
        paint(box(0.055, 0.065, 0.006).translate(0.05, 0.065, 0.013), RED, { ...pose, shade: 0 }),
      ];
    }),
  ];
}

const envelopeStackParts = () => [
  ...moved(envelope(0.44, 0.29, '#fde68a'), 0.04, 0.0125, 0.02, 0.2),
  ...moved(envelope(0.44, 0.29, WHITE), -0.03, 0.043, -0.01, -0.12),
  // stamped corner of the envelope under the top one
  ...moved([box(0.08, 0.006, 0.09)].map((g) => paint(g, RED, { shade: 0 })), -0.2, 0.058, -0.09, -0.12),
];

const postmarkParts = () => [
  paint(ring(0.065, 0.009, Math.PI * 2, 24), '#991b1b', { rot: [HALF, 0, 0], shade: 0 }),
  ...[-0.022, 0.022].map((z) => paint(box(0.15, 0.006, 0.012), '#991b1b', { at: [0.01, 0.002, z], shade: 0 })),
];

/** Flat postage stamp on the left, red ink pad on the right. */
const stampDeskParts = () => [
  ...moved(
    postageStamp(0.27, 0.3, '#38bdf8').map((part) => part.rotateX(-HALF)),
    STAMP.markX,
    0.006,
    0,
  ),
  paint(rbox(0.2, 0.03, 0.2, 0.01), '#1e293b', { at: [STAMP.restX, 0.015, 0] }),
  paint(box(0.17, 0.008, 0.17), '#991b1b', { at: [STAMP.restX, 0.031, 0], shade: 0 }),
];

/** Wooden rubber stamp, base at y 0. */
const rubberStampParts = () => [
  paint(cyl(0.075, 0.075, 0.03, 20), '#7f1d1d', { at: [0, 0.015, 0] }),
  paint(cyl(0.08, 0.085, 0.05, 20), WOOD, { at: [0, 0.055, 0] }),
  paint(cyl(0.025, 0.035, 0.07, 12), DARK_WOOD, { at: [0, 0.11, 0] }),
  paint(ball(0.05, 14, 10), DARK_WOOD, { at: [0, 0.165, 0] }),
];

const mailboxParts = () => [
  paint(cyl(0.17, 0.2, 0.04, 20), '#334155', { at: [0, 0.02, 0] }),
  paint(cyl(0.06, 0.06, 0.2, 14), '#334155', { at: [0, 0.13, 0] }),
  paint(rbox(0.48, 0.4, 0.34, 0.08, 3), RED, { at: [0, 0.4, 0] }),
  paint(box(0.3, 0.035, 0.02), '#111827', { at: [0, 0.48, 0.168], shade: 0 }),
  paint(box(0.2, 0.12, 0.012), WHITE, { at: [0, 0.33, 0.172], shade: 0 }),
  ...[-1, 1].map((s) => paint(box(0.115, 0.012, 0.006), ROYAL, { rot: [0, 0, s * 0.5], at: [s * 0.048, 0.355, 0.181], shade: 0 })),
  paint(ball(0.028, 10, 8), STEEL, { at: [MAILBOX.flagAt[0] - 0.02, MAILBOX.flagAt[1], MAILBOX.flagAt[2]] }),
];

/** Pole and flag, pivot at the origin. */
const flagParts = () => [
  paint(box(0.022, 0.3, 0.022), STEEL, { at: [0, 0.15, 0] }),
  paint(box(0.09, 0.09, 0.016), GOLD, { at: [0.048, 0.255, 0], shade: 0 }),
];

/** The parcel to take: red ribbon and address label set it apart from the plain boxes. */
const parcelParts = () => [
  paint(rbox(0.54, 0.34, 0.4, 0.02), KRAFT, { at: [0, 0.17, 0] }),
  paint(box(0.07, 0.35, 0.41), RED, { at: [-0.08, 0.175, 0], shade: 0 }),
  paint(box(0.55, 0.35, 0.06), RED, { at: [0, 0.175, -0.04], shade: 0 }),
  paint(box(0.19, 0.012, 0.13), WHITE, { at: [0.13, 0.348, 0.09], shade: 0 }),
  ...[-0.025, 0.02].map((z) => paint(box(0.13, 0.006, 0.014), '#334155', { at: [0.13, 0.356, 0.09 + z], shade: 0 })),
];

const scaleParts = () => [
  paint(rbox(0.56, 0.05, 0.3, 0.015), '#134e4a', { at: [0, 0.025, 0] }),
  paint(rbox(0.42, 0.28, 0.28, 0.04, 2), '#0f766e', { at: [0, 0.19, 0] }),
  paint(cyl(0.05, 0.05, 0.05, 14), STEEL, { at: [0, 0.35, 0] }),
  paint(rbox(0.58, 0.03, 0.28, 0.012), STEEL, { at: [0, 0.385, 0] }),
];

const dialParts = () => [
  paint(cyl(0.125, 0.125, 0.025, 32), PAPER, { rot: [HALF, 0, 0], shade: 0 }),
  paint(ring(0.123, 0.012, Math.PI * 2, 32), GOLD, { at: [0, 0, 0.012], shade: 0 }),
  ...Array.from({ length: 9 }, (_, i) => {
    const a = SCALE.loaded + (i * (SCALE.empty - SCALE.loaded)) / 8;
    return paint(box(0.008, 0.024, 0.006), '#1f2937', { rot: [0, 0, a], at: [-Math.sin(a) * 0.095, Math.cos(a) * 0.095, 0.015], shade: 0 });
  }),
];

const needleParts = () => [
  paint(box(0.018, 0.095, 0.008), RED, { at: [0, 0.042, 0], shade: 0 }),
  paint(ball(0.018, 10, 8), '#1f2937', { shade: 0 }),
];

/** Big gold coin facing +z, centred on the origin, with a "1" on both sides. */
const coinParts = () => [
  paint(cyl(0.14, 0.14, 0.035, 32), '#eab308', { rot: [HALF, 0, 0] }),
  ...[-1, 1].flatMap((s) => [
    paint(ring(0.112, 0.01, Math.PI * 2, 32), '#fde047', { at: [0, 0, s * 0.019], shade: 0 }),
    paint(box(0.03, 0.13, 0.008), '#854d0e', { at: [0, 0, s * 0.02], shade: 0 }),
    paint(box(0.05, 0.024, 0.008), '#854d0e', { rot: [0, 0, s * 0.7], at: [-s * 0.026, 0.048, s * 0.02], shade: 0 }),
  ]),
];

const coinSlotParts = () => [paint(rbox(0.22, 0.04, 0.12, 0.012), ROYAL, { at: [0, 0.02, 0] })];

const moneyCoin = (x: number, y: number, z: number, color: THREE.ColorRepresentation) =>
  paint(cyl(0.055, 0.055, 0.018, 18), color, { at: [x, y, z] });

/** Green tray with a banknote and two silver coins. */
const trayParts = () => [
  paint(rbox(0.58, 0.035, 0.4, 0.012), '#14532d', { at: [0, 0.018, 0] }),
  paint(box(0.3, 0.01, 0.17), '#86efac', { rot: [0, 0.25, 0], at: [-0.09, 0.042, -0.04], shade: 0 }),
  paint(cyl(0.05, 0.05, 0.006, 18), '#15803d', { at: [-0.09, 0.05, -0.04], shade: 0 }),
  moneyCoin(0.04, 0.045, 0.12, STEEL),
  moneyCoin(-0.11, 0.045, 0.12, '#d97706'),
];

/** Coin stacks that appear when the change is handed over. */
const changeCoinsParts = () =>
  (
    [
      [0.13, -0.08, 6, GOLD],
      [0.2, 0.05, 4, STEEL],
      [0.09, 0.09, 3, '#d97706'],
    ] as const
  ).flatMap(([x, z, n, color]) =>
    Array.from({ length: n }, (_, i) => moneyCoin(x + (i % 2) * 0.006, 0.047 + i * 0.022, z, tone(color, i % 2 ? -0.12 : 0))),
  );

/** Cash machine body; the screen is a separate mesh so it can light up. */
const atmParts = () => [
  paint(rbox(0.66, 0.8, 0.4, 0.04, 2), ROYAL, { at: [0, 0.4, 0] }),
  paint(rbox(0.7, 0.07, 0.46, 0.025), '#1e3a8a', { at: [0, 0.82, 0] }),
  paint(box(0.5, 0.035, 0.012), GOLD, { at: [0, 0.735, 0.202], shade: 0 }),
  paint(box(0.48, 0.3, 0.014), '#0f172a', { at: [0, 0.54, 0.201], shade: 0 }),
  paint(box(0.3, 0.17, 0.03), STEEL, { at: [-0.09, 0.26, 0.205] }),
  ...[-1, 0, 1].flatMap((x) =>
    [-1, 0, 1].map((y) => paint(box(0.055, 0.032, 0.012), '#475569', { at: [-0.09 + x * 0.08, 0.26 + y * 0.048, 0.224], shade: 0 })),
  ),
  paint(box(0.13, 0.05, 0.016), '#22c55e', { at: [0.2, 0.28, 0.205], shade: 0 }),
  paint(box(0.38, 0.04, 0.016), '#0f172a', { at: [0, 0.09, 0.205], shade: 0 }),
];

/** Every merged, vertex-painted geometry of the post office, by name. */
export const POST_BANK_GEOMETRY = {
  furniture: furnitureParts,
  envelopeStack: envelopeStackParts,
  envelope: () => envelope(0.44, 0.29),
  envelopeStamp: () => postageStamp(0.1, 0.11, RED).map((part) => part.rotateX(-HALF)),
  postedEnvelope: () => envelope(0.22, 0.14),
  stampDesk: stampDeskParts,
  rubberStamp: rubberStampParts,
  postmark: postmarkParts,
  mailbox: mailboxParts,
  flag: flagParts,
  parcel: parcelParts,
  scale: scaleParts,
  dial: dialParts,
  needle: needleParts,
  coin: coinParts,
  coinSlot: coinSlotParts,
  tray: trayParts,
  changeCoins: changeCoinsParts,
  atm: atmParts,
};

/** One merged mesh, built once. Moving or decorative parts never take taps. */
export function PostBankProp({
  kind,
  gloss = false,
  ...props
}: { kind: keyof typeof POST_BANK_GEOMETRY; gloss?: boolean } & ThreeElements['mesh']) {
  const geometry = once(`postBank:${kind}`, () => merge(POST_BANK_GEOMETRY[kind]()));
  return <mesh geometry={geometry} material={toyMaterial(gloss ? 'gloss' : 'matte')} castShadow receiveShadow raycast={noRaycast} {...props} />;
}

/** Glass screen along the back of the counter, behind every target. */
export function GlassScreen() {
  return (
    <mesh position={[0.05, POST_BANK_TARGETS.scale.at[1] + 0.4, -1.99]} raycast={noRaycast}>
      <boxGeometry args={[2.34, 0.78, 0.012]} />
      <meshStandardMaterial color="#bae6fd" transparent opacity={0.22} roughness={0.05} depthWrite={false} />
    </mesh>
  );
}

/** The top envelope floats up when taken, gets its stamp, and leaves the pile once posted. */
export function Letters({ taken, stamped, posted }: { taken: boolean; stamped: boolean; posted: boolean }) {
  const top = useRef<THREE.Group>(null);
  useMapFrame((_, delta) => {
    const group = top.current;
    if (!group) return;
    const dt = Math.min(delta, 0.05);
    group.position.y = THREE.MathUtils.damp(group.position.y, LETTER.y + (taken ? LETTER.lift : 0), 6, dt);
    group.rotation.x = THREE.MathUtils.damp(group.rotation.x, taken ? LETTER.tilt : 0, 6, dt);
  });
  return (
    <>
      <PostBankProp kind="envelopeStack" />
      <group ref={top} position={[0, LETTER.y, 0]} visible={!posted}>
        <PostBankProp kind="envelope" />
        <group position={[0.14, 0.022, -0.06]}>
          <Pop show={stamped}>
            <PostBankProp kind="envelopeStamp" />
          </Pop>
        </group>
      </group>
    </>
  );
}

/** Once the stamp is taken the rubber stamp keeps hitting it; the postmark shows after the first hit. */
export function RubberStamp({ stamping }: { stamping: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const mark = useRef<THREE.Group>(null);
  const since = useRef(0);
  useMapFrame((_, delta) => {
    since.current = stamping ? since.current + Math.min(delta, 0.05) : 0;
    const k = (1 - Math.cos((since.current / STAMP.period) * Math.PI * 2)) / 2;
    ref.current?.position.set(...stampPose(k));
    if (mark.current) mark.current.visible = since.current >= STAMP.period / 2;
  });
  return (
    <>
      <PostBankProp kind="stampDesk" />
      <group ref={mark} position={[STAMP.markX, 0.022, 0]} visible={false}>
        <PostBankProp kind="postmark" />
      </group>
      <group ref={ref} position={stampPose(0)}>
        <PostBankProp kind="rubberStamp" gloss />
      </group>
    </>
  );
}

/** A letter slides into the slot and the flag goes up. */
export function Mailbox({ posted }: { posted: boolean }) {
  const flag = useRef<THREE.Group>(null);
  const letter = useRef<THREE.Group>(null);
  const progress = useRef(0);
  useMapFrame((_, delta) => {
    progress.current = posted ? THREE.MathUtils.damp(progress.current, 1, 2.5, Math.min(delta, 0.05)) : 0;
    const p = progress.current;
    const mix = THREE.MathUtils.lerp;
    if (flag.current) flag.current.rotation.x = mix(MAILBOX.flagDown, 0, p);
    if (letter.current) {
      letter.current.visible = posted;
      letter.current.position.set(0, mix(MAILBOX.from[0], MAILBOX.to[0], p), mix(MAILBOX.from[1], MAILBOX.to[1], p));
    }
  });
  return (
    <>
      <PostBankProp kind="mailbox" gloss />
      <group ref={flag} position={MAILBOX.flagAt} rotation={[MAILBOX.flagDown, 0, 0]}>
        <PostBankProp kind="flag" />
      </group>
      <group ref={letter} position={[0, MAILBOX.from[0], MAILBOX.from[1]]} visible={false}>
        <PostBankProp kind="postedEnvelope" />
      </group>
    </>
  );
}

/** Hops on its own spot while it waits to be weighed. */
export function Parcel({ jumping }: { jumping: boolean }) {
  const ref = useRef<THREE.Group>(null);
  useMapFrame(({ clock }) => {
    if (ref.current) ref.current.position.y = jumping ? Math.abs(Math.sin(clock.elapsedTime * 4.5)) * PARCEL.hop : 0;
  });
  return (
    <group ref={ref}>
      <PostBankProp kind="parcel" rotation={[0, PARCEL.yaw, 0]} />
    </group>
  );
}

/** A parcel lands on the pan and the needle swings round. */
export function PostalScale({ weighed }: { weighed: boolean }) {
  const needle = useRef<THREE.Group>(null);
  useMapFrame((_, delta) => {
    if (!needle.current) return;
    const goal = weighed ? SCALE.loaded : SCALE.empty;
    needle.current.rotation.z = THREE.MathUtils.damp(needle.current.rotation.z, goal, 4, Math.min(delta, 0.05));
  });
  return (
    <>
      <PostBankProp kind="scale" gloss />
      <group position={SCALE.dialAt} rotation={[SCALE.dialTilt, 0, 0]}>
        <PostBankProp kind="dial" />
        <group ref={needle} position={[0, 0, SCALE.needleZ]} rotation={[0, 0, SCALE.empty]}>
          <PostBankProp kind="needle" />
        </group>
      </group>
      <group position={[0, PARCEL.panY, 0]}>
        <Pop show={weighed}>
          <PostBankProp kind="parcel" scale={PARCEL.panScale} rotation={[0, PARCEL.yaw, 0]} />
        </Pop>
      </group>
    </>
  );
}

/** Spins and hops once the learner pays. */
export function Coin({ paid }: { paid: boolean }) {
  const ref = useRef<THREE.Group>(null);
  useMapFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime;
    ref.current.rotation.y = paid ? t * 3 : 0;
    ref.current.position.y = COIN.y + (paid ? Math.abs(Math.sin(t * 4)) * COIN.hop : 0);
  });
  return (
    <>
      <PostBankProp kind="coinSlot" />
      <group ref={ref} position={[0, COIN.y, 0]} rotation={[COIN.tilt, 0, 0]}>
        <PostBankProp kind="coin" gloss />
      </group>
    </>
  );
}

export function ChangeTray({ given }: { given: boolean }) {
  return (
    <>
      <PostBankProp kind="tray" />
      <Pop show={given}>
        <PostBankProp kind="changeCoins" gloss />
      </Pop>
    </>
  );
}

/** The screen turns bright green after a tap. */
export function Atm({ on }: { on: boolean }) {
  return (
    <>
      <PostBankProp kind="atm" gloss />
      <mesh position={[0, 0.54, 0.212]} raycast={noRaycast}>
        <planeGeometry args={[0.42, 0.24]} />
        <meshStandardMaterial
          color={on ? '#86efac' : '#1e3a5f'}
          emissive={on ? '#22c55e' : '#0ea5e9'}
          emissiveIntensity={on ? 1.1 : 0.15}
        />
      </mesh>
    </>
  );
}
