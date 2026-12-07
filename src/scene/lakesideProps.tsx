import { useRef, type ReactNode } from 'react';
import { type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import {
  LAKE_BENCH,
  LAKE_BLANKET,
  LAKE_BUSHES,
  LAKE_DECK,
  LAKE_FALL_TIERS,
  LAKE_RENTED_KAYAK,
  LAKE_ROCKS,
  LAKE_SHORE_Z,
  LAKE_TARGETS,
  LAKE_TOWN_BUILDING,
  LAKE_TOWN_DOOR,
  LAKE_TREES,
} from './lakesideLayout';
import { useMapFrame } from './mapVisibility';
import { Sign, signTexture, write } from './maps/stationSigns';
import { HallProp } from './townHallProps';
import { ball, box, cyl, merge, once, paint, ring, toyMaterial } from './toyKit';
import { bushGeometry, treeCanopyGeometry, treeTrunkGeometry } from './toyProps';
import { Scatter } from './wildlifeProps';

const noRaycast = () => null;
const HALF = Math.PI / 2;
const WOOD = '#a9744a';
const DARK_WOOD = '#6b4423';
const ROCK = '#8a8f98';
const ROCK_DARK = '#6b7280';
const SAFETY = '#f97316';
const INK = '#1f2937';
const PARK_GREEN = '#15803d';
const WATER = '#2b7a8c';

// ------------------------------------------------------------------ the waterfall

const TIERS = LAKE_FALL_TIERS;
/** Width of the falling water. */
const FALL_W = 0.8;

const cliffParts = () => [
  ...TIERS.map(({ z, top, w, d }, i) => paint(box(w, top, d), i % 2 ? ROCK_DARK : ROCK, { at: [0, top / 2, z], shade: 0.3 })),
  // boulders on the shoulders of each step
  ...TIERS.flatMap(({ z, top, w }, i) =>
    [-1, 1].map((s) => paint(ball(0.28 + i * 0.04, 9, 7), i % 2 ? ROCK : ROCK_DARK, { scale: [1, 0.7, 1], at: [s * (w / 2 - 0.15), top, z + 0.1] })),
  ),
  // grass on top
  paint(box(1.9, 0.08, 0.85), '#4d7c0f', { at: [0, TIERS[0].top + 0.04, TIERS[0].z] }),
];

/** The water: a sheet down each step's face and a shallow pool on each step. */
const fallParts = () =>
  TIERS.flatMap(({ z, top, d }, i) => {
    const below = TIERS[i + 1]?.top ?? 0;
    return [
      paint(box(FALL_W, top - below, 0.05), '#bfe9ff', { at: [0, (top + below) / 2, z + d / 2 + 0.03], shade: 0.35 }),
      paint(box(FALL_W, 0.03, d - 0.1), '#7dd3fc', { at: [0, top + 0.015, z], shade: 0 }),
    ];
  });

const foamParts = () =>
  Array.from({ length: 7 }, (_, i) => paint(ball(0.13 + (i % 3) * 0.03, 8, 6), '#ffffff', { scale: [1, 0.55, 1], at: [(i - 3) * 0.14, 0.04, 0.1 + (i % 2) * 0.1], shade: 0 }));

const waterMaterial = () => once('lake:fall', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.15, transparent: true, opacity: 0.88 }));

/** The cliff, the falling water and the foam at the foot of each step, which churns. */
export function Waterfall() {
  const foam = useRef<(THREE.Group | null)[]>([]);
  const sheet = useRef<THREE.Mesh>(null);
  useMapFrame(({ clock }) => {
    const t = clock.elapsedTime;
    foam.current.forEach((g, i) => {
      if (!g) return;
      const churn = Math.sin(t * 6 + i * 1.7);
      g.scale.set(1 + churn * 0.12, 1 + Math.sin(t * 9 + i) * 0.3, 1 + churn * 0.08);
    });
    if (sheet.current) sheet.current.scale.x = 1 + Math.sin(t * 11) * 0.025;
  });
  const foamAt = TIERS.map(({ z, d }, i) => [0, TIERS[i + 1]?.top ?? 0, z + d / 2] as const);
  return (
    <group position={LAKE_TARGETS.waterfall.at}>
      <mesh geometry={geometryOf('cliff')} material={toyMaterial()} castShadow receiveShadow />
      <mesh ref={sheet} geometry={geometryOf('fall')} material={waterMaterial()} raycast={noRaycast} />
      {foamAt.map((at, i) => (
        <group
          key={i}
          position={at}
          ref={(g) => {
            foam.current[i] = g;
          }}
        >
          <mesh geometry={geometryOf('foam')} material={toyMaterial()} raycast={noRaycast} />
        </group>
      ))}
    </group>
  );
}

// ------------------------------------------------------------------ bridge, deck, kayaks and paddles

/** Height of the arch above the water at `x` (local, centre 0, span 2.4). */
const archY = (x: number) => 0.15 + 0.55 * (1 - (x / 1.2) ** 2);
const archTilt = (x: number) => Math.atan((-0.55 * 2 * x) / 1.44);

const bridgeParts = () => {
  const xs = Array.from({ length: 13 }, (_, i) => -1.2 + i * 0.2);
  return [
    ...xs.map((x, i) => paint(box(0.21, 0.05, 0.7), i % 2 ? WOOD : '#96653f', { rot: [0, 0, archTilt(x)], at: [x, archY(x), 0], shade: 0.1 })),
    // rails and their posts on both sides
    ...[-0.33, 0.33].flatMap((z) => [
      ...xs.map((x) => paint(box(0.21, 0.04, 0.04), DARK_WOOD, { rot: [0, 0, archTilt(x)], at: [x, archY(x) + 0.38, z] })),
      ...[-1.2, -0.6, 0, 0.6, 1.2].map((x) => paint(box(0.05, 0.38, 0.05), DARK_WOOD, { at: [x, archY(x) + 0.19, z] })),
    ]),
    // the feet rest on rocks in the water
    ...[-1.3, 1.3].map((x) => paint(ball(0.32, 9, 7), ROCK, { scale: [1.2, 0.6, 1.3], at: [x, 0.08, 0] })),
  ];
};

const deckParts = () => {
  const [w, d] = LAKE_DECK.size;
  return [
    ...Array.from({ length: Math.round(d / 0.15) }, (_, i) => paint(box(w, 0.05, 0.13), i % 2 ? WOOD : '#96653f', { at: [0, 0.06, -d / 2 + 0.075 + i * 0.15] })),
    ...[-1, 1].flatMap((sx) => [-1, 1].map((sz) => paint(cyl(0.05, 0.05, 0.45, 8), DARK_WOOD, { at: [(sx * w) / 2, 0.12, (sz * d) / 2] }))),
  ];
};

const KAYAK_COLORS = ['#ef4444', '#facc15', '#14b8a6'] as const;

const kayakParts = (color: string, x: number) => [
  paint(ball(0.5, 16, 10), color, { scale: [0.4, 0.18, 1.6], at: [x, 0.04, 0], shade: 0.25 }),
  paint(ring(0.1, 0.022, Math.PI * 2, 16), INK, { scale: [1, 1.6, 1], rot: [HALF, 0, 0], at: [x, 0.12, 0.05] }),
  paint(cyl(0.09, 0.09, 0.02, 12), '#374151', { scale: [1, 1, 1.5], at: [x, 0.11, 0.05], shade: 0 }),
];

/** Kayaks moored side by side, pointing into the lake, local to the kayak target; the red one (west) is rented. */
const KAYAK_XS = [-0.45, 0, 0.45] as const;
const kayaksParts = () => KAYAK_COLORS.slice(1).flatMap((color, i) => kayakParts(color, KAYAK_XS[i + 1]));
const rentedKayakParts = () => kayakParts(KAYAK_COLORS[0], 0);

const paddle = (color: string) => [
  paint(cyl(0.02, 0.02, 1.3, 6), '#e5e7eb', {}),
  ...[-0.62, 0.62].map((y) => paint(box(0.13, 0.28, 0.025), color, { at: [0, y, 0] })),
];

/** On the rack, local to the paddle target: `i` -1, 0 or 1 from west to east. */
const rackPaddle = (i: number) => paddle(KAYAK_COLORS[i + 1]).map((p) => p.rotateX(-0.12).translate(i * 0.2, 0.68, 0.02));

/** The rack and two paddles; the third (west), taken by the learner, is its own geometry. */
const paddleRackParts = () => [
  ...[-0.32, 0.32].map((x) => paint(box(0.07, 1.05, 0.07), DARK_WOOD, { at: [x, 0.525, -0.08] })),
  paint(box(0.78, 0.06, 0.08), DARK_WOOD, { at: [0, 1.0, -0.08] }),
  ...rackPaddle(0),
  ...rackPaddle(1),
];
const loosePaddleParts = () => rackPaddle(-1);

// ------------------------------------------------------------------ the gear bench

const benchParts = () => {
  const [w, d] = LAKE_BENCH.size;
  return [
    paint(box(w, 0.08, d), WOOD, { at: [0, 0.45, 0] }),
    ...[-1, 1].flatMap((sx) => [-1, 1].map((sz) => paint(box(0.07, 0.41, 0.07), DARK_WOOD, { at: [sx * (w / 2 - 0.1), 0.205, sz * (d / 2 - 0.08)] }))),
  ];
};

/** On the bench top (y 0.49), local to its target. */
const jacketParts = () => [
  paint(box(0.08, 0.62, 0.04), DARK_WOOD, { at: [0, 0.8, -0.12] }),
  paint(box(0.44, 0.44, 0.14), SAFETY, { at: [0, 0.78, 0], shade: 0.2 }),
  ...[-1, 1].map((s) => paint(box(0.12, 0.14, 0.14), SAFETY, { at: [s * 0.16, 1.06, 0] })),
  paint(box(0.04, 0.44, 0.15), '#c2410c', { at: [0, 0.78, 0.002], shade: 0 }),
  ...[0.68, 0.86].map((y) => paint(box(0.46, 0.04, 0.15), INK, { at: [0, y, 0.002], shade: 0 })),
  paint(box(0.46, 0.03, 0.152), '#e5e7eb', { at: [0, 0.96, 0.002], shade: 0 }),
];

const sunglassesParts = () => [
  paint(box(0.4, 0.14, 0.24), '#fde68a', { at: [0, 0.56, 0] }),
  ...[-0.11, 0.11].map((x) => paint(cyl(0.085, 0.085, 0.025, 16), '#111827', { rot: [HALF, 0, 0], at: [x, 0.72, 0.02], shade: 0 })),
  paint(box(0.06, 0.025, 0.025), '#be185d', { at: [0, 0.75, 0.02] }),
  ...[-0.2, 0.2].map((x) => paint(box(0.025, 0.025, 0.24), '#be185d', { at: [x, 0.75, -0.1] })),
];

const sandwichParts = () => [
  paint(cyl(0.22, 0.2, 0.025, 18), '#f8fafc', { at: [0, 0.505, 0] }),
  paint(box(0.32, 0.06, 0.26), '#e7b46a', { at: [0, 0.55, 0] }),
  paint(box(0.35, 0.03, 0.29), '#65a30d', { at: [0, 0.595, 0] }),
  paint(box(0.3, 0.025, 0.24), '#facc15', { at: [0, 0.62, 0] }),
  ...[-0.07, 0.08].map((x) => paint(cyl(0.06, 0.06, 0.02, 12), '#dc2626', { at: [x, 0.64, 0.02] })),
  paint(box(0.32, 0.06, 0.26), '#e7b46a', { at: [0, 0.68, 0] }),
];

// ------------------------------------------------------------------ the picnic

const blanketParts = () => {
  const [w, d] = LAKE_BLANKET.size;
  const cols = Math.round(w / 0.2);
  const rows = Math.round(d / 0.2);
  return Array.from({ length: cols * rows }, (_, i) => {
    const c = i % cols;
    const r = Math.floor(i / cols);
    return paint(box(0.2, 0.012, 0.2), (c + r) % 2 ? '#fff7ed' : '#dc2626', { at: [-w / 2 + 0.1 + c * 0.2, 0.006, -d / 2 + 0.1 + r * 0.2], shade: 0 });
  });
};

/** Local to the blanket. */
const basketParts = () => [
  paint(cyl(0.2, 0.16, 0.22, 14), '#b7793f', { at: [0.3, 0.12, -0.2] }),
  paint(ring(0.16, 0.018, Math.PI, 12), '#8a5a2b', { at: [0.3, 0.23, -0.2] }),
  ...[-0.35, -0.1].map((x) => paint(cyl(0.13, 0.12, 0.02, 16), '#f8fafc', { at: [x, 0.02, 0.2] })),
  ...[-0.38, -0.3, -0.13].map((x, i) => paint(ball(0.05, 8, 6), i === 2 ? '#65a30d' : '#dc2626', { at: [x, 0.07, 0.2 + (i % 2) * 0.04] })),
  paint(cyl(0.045, 0.05, 0.24, 10), '#fb923c', { at: [-0.55, 0.13, -0.25] }),
];

/** A life vest worn over a humanoid's shirt (StylizedHumanoid torso: radius 0.155, y 0.06..0.62). */
const vestParts = () => [
  paint(cyl(0.18, 0.185, 0.34, 18), SAFETY, { at: [0, 0.38, 0], shade: 0.2 }),
  ...[-1, 1].map((s) => paint(box(0.08, 0.06, 0.2), SAFETY, { at: [s * 0.1, 0.57, 0] })),
  ...[0.3, 0.44].map((y) => paint(cyl(0.188, 0.19, 0.03, 18), INK, { at: [0, y, 0], shade: 0 })),
  paint(box(0.03, 0.32, 0.02), '#c2410c', { at: [0, 0.38, 0.185], shade: 0 }),
];

// ------------------------------------------------------------------ the park gate, in town

const gateParts = () => [
  ...[-0.62, 0.62].map((x) => paint(box(0.12, 1.2, 0.12), DARK_WOOD, { at: [x, 0.6, 0] })),
  paint(box(1.5, 0.36, 0.1), PARK_GREEN, { at: [0, 1.28, 0] }),
];

/** A kayak on a stand and a paddle, local to LAKE_TOWN_BUILDING; as wide and deep as its collider (±0.55, ±0.2). */
const townKayakParts = () => [
  ...[-0.3, 0.3].map((x) => paint(box(0.08, 0.36, 0.38), DARK_WOOD, { at: [x, 0.18, 0] })),
  paint(ball(0.5, 16, 10), '#ef4444', { scale: [1.1, 0.2, 0.4], at: [0, 0.42, 0], shade: 0.25 }),
  paint(ring(0.1, 0.022, Math.PI * 2, 16), INK, { scale: [1.6, 1, 1], rot: [HALF, 0, 0], at: [0.05, 0.5, 0] }),
  ...paddle('#facc15').map((p) => p.rotateZ(0.6).translate(0, 0.66, 0.12)),
];

const treeParts = () => [treeTrunkGeometry().clone(), treeCanopyGeometry().clone()];
const rockParts = () => [paint(ball(0.3, 9, 7), ROCK, { scale: [1.2, 0.65, 1], at: [0, 0.08, 0], shade: 0.3 })];

export const LAKE_GEOMETRY = {
  cliff: cliffParts,
  fall: fallParts,
  foam: foamParts,
  bridge: bridgeParts,
  deck: deckParts,
  kayaks: kayaksParts,
  rentedKayak: rentedKayakParts,
  paddleRack: paddleRackParts,
  loosePaddle: loosePaddleParts,
  bench: benchParts,
  jacket: jacketParts,
  sunglasses: sunglassesParts,
  sandwich: sandwichParts,
  blanket: blanketParts,
  basket: basketParts,
  vest: vestParts,
  gate: gateParts,
  townKayak: townKayakParts,
  tree: treeParts,
  rock: rockParts,
} as const;

const geometryOf = (kind: keyof typeof LAKE_GEOMETRY) => once(`lake:${kind}`, () => merge(LAKE_GEOMETRY[kind]()));

export function LakeProp({ kind }: { kind: keyof typeof LAKE_GEOMETRY }) {
  return <mesh geometry={geometryOf(kind)} material={toyMaterial()} castShadow receiveShadow />;
}

/** The orange vest over Coach Rita; give it her position and scale. */
export function LifeVest(props: { position: [number, number, number]; scale: number }) {
  return <mesh geometry={geometryOf('vest')} material={toyMaterial()} position={props.position} scale={props.scale} castShadow raycast={noRaycast} />;
}

/** Rocks its children gently on the water. */
function Bob({ phase = 0, children }: { phase?: number; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useMapFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime + phase;
    ref.current.position.y = Math.sin(t * 1.6) * 0.02;
    ref.current.rotation.z = Math.sin(t * 1.2) * 0.03;
  });
  return <group ref={ref}>{children}</group>;
}

/** The kayaks at the deck; once `rented`, the red one waits on the water near the waterfall (and is not a target). */
export function Kayaks({ rented }: { rented: boolean }) {
  return (
    <Bob>
      <LakeProp kind="kayaks" />
      {!rented && (
        <group position={[KAYAK_XS[0], 0, 0]}>
          <LakeProp kind="rentedKayak" />
        </group>
      )}
    </Bob>
  );
}

export function RentedKayak() {
  const [x, z, yaw] = LAKE_RENTED_KAYAK;
  return (
    <group position={[x, 0, z]} rotation={[0, yaw, 0]}>
      <Bob phase={1.1}>
        <mesh geometry={geometryOf('rentedKayak')} material={toyMaterial()} castShadow receiveShadow raycast={noRaycast} />
      </Bob>
    </group>
  );
}

/** One answer on an easel, its words as big as the card allows. */
export function AnswerCard({ id, lines }: { id: string; lines: readonly [string, string] }) {
  const texture = signTexture(`lake:card:${id}`, 256, 196, (c) => {
    c.fillStyle = '#fffdf5';
    c.fillRect(0, 0, 256, 196);
    lines.forEach((text, i) => write(c, text, 128, 56 + i * 86, Math.min(72, Math.floor(400 / text.length)), INK));
  });
  return (
    <>
      <HallProp kind="easel" />
      <Sign texture={texture} size={[0.99, 0.76]} fallback="#fffdf5" position={[0, 0.88, 0.012]} />
    </>
  );
}

// ------------------------------------------------------------------ the park

const lakeDepth = 8 + LAKE_SHORE_Z;

/** Everything that does not change: grass, shore, lake, waterfall, bridge, deck, bench, picnic and the trees. */
export function LakeGround({ onGroundClick }: { onGroundClick: (e: ThreeEvent<MouseEvent>) => void }) {
  const [bx, bz] = LAKE_BENCH.at;
  const [kx, , kz] = LAKE_TARGETS.paddle.at;
  return (
    <>
      <mesh position={[0, -0.25, 0]} receiveShadow onClick={onGroundClick}>
        <boxGeometry args={[40, 0.5, 40]} />
        <meshStandardMaterial color="#7fb069" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.006, LAKE_SHORE_Z + 0.2]} raycast={noRaycast} receiveShadow>
        <boxGeometry args={[20, 0.012, 0.6]} />
        <meshStandardMaterial color="#d6cab6" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.012, LAKE_SHORE_Z - lakeDepth / 2]} raycast={noRaycast}>
        <boxGeometry args={[20, 0.024, lakeDepth]} />
        <meshPhysicalMaterial color={WATER} roughness={0.12} clearcoat={0.9} />
      </mesh>
      <Waterfall />
      <group position={LAKE_TARGETS.bridge.at}>
        <LakeProp kind="bridge" />
      </group>
      <group position={[LAKE_DECK.at[0], 0, LAKE_DECK.at[1]]}>
        <LakeProp kind="deck" />
      </group>
      <group position={[bx, 0, bz]}>
        <LakeProp kind="bench" />
      </group>
      <group position={[kx, 0, kz]}>
        <LakeProp kind="paddleRack" />
      </group>
      <group position={[LAKE_BLANKET.at[0], 0, LAKE_BLANKET.at[1]]}>
        <mesh geometry={geometryOf('blanket')} material={toyMaterial()} receiveShadow raycast={noRaycast} />
        <LakeProp kind="basket" />
      </group>
      <Scatter geometry={geometryOf('tree')} spots={LAKE_TREES} />
      <Scatter geometry={geometryOf('rock')} spots={LAKE_ROCKS} />
      <Scatter geometry={bushGeometry()} spots={LAKE_BUSHES} />
    </>
  );
}

/** Arch south of the town portal and a red kayak on its stand beside it (that one has a collider). */
export function LakesideTownGate() {
  const [x, , z] = LAKE_TOWN_DOOR.position;
  const texture = signTexture('lake:town', 512, 112, (c) => {
    c.fillStyle = PARK_GREEN;
    c.fillRect(0, 0, 512, 112);
    write(c, 'KAYAK PARK 🛶', 256, 58, 56, '#fff7e6');
  });
  return (
    <>
      <group position={[x, 0.04, z + 0.45]}>
        <mesh geometry={geometryOf('gate')} material={toyMaterial()} castShadow raycast={noRaycast} />
        <Sign texture={texture} size={[1.4, 0.3]} fallback={PARK_GREEN} position={[0, 1.28, 0.056]} />
      </group>
      <group position={[LAKE_TOWN_BUILDING[0], 0.04, LAKE_TOWN_BUILDING[1]]}>
        <mesh geometry={geometryOf('townKayak')} material={toyMaterial()} castShadow raycast={noRaycast} />
      </group>
    </>
  );
}
