import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { type ThreeElements } from '@react-three/fiber';
import * as THREE from 'three';
import type { workshop } from '../../domain/constructionVisit';
import { getCafeTextures } from '../cafeTextures';
import { CONSTRUCTION_TARGETS } from '../constructionLayout';
import { useMapFrame } from '../mapVisibility';
import { ball, box, cyl, merge, once, paint, rbox, ring, toyMaterial, type Vec3 } from '../toyKit';

const noRaycast = () => null;
const HALF = Math.PI / 2;
const WHITE = '#f1f5f9';
const SILVER = '#cbd5e1';
const STEEL = '#94a3b8';
const INK = '#1f2937';
const RED = '#dc2626';
const YELLOW = '#facc15';
const AMBER = '#d97706';
const GREEN = '#4ade80';
const WOOD = '#d29a5c';
const TIMBER = '#b47b4e';
const DARK_WOOD = '#7c4a23';
const BRICK_COLOR = '#c2410c';
const PAPER = '#1d4ed8';
const STONE_COLORS = ['#9ca3af', '#8b939f', '#a8a29e'];

/** The wall as it stands, in the wall target's coordinates. */
export const WALL = { width: 1.1, depth: 0.28, course: 0.12, courses: 4 };
const wallTop = WALL.course * (WALL.courses + 1);
/** A new part appears this much above its place and settles. */
export const DROP = 0.15;
export const BOARD = { length: 0.72, height: 0.06 };
/** Where each step leaves its object, in the wall target's coordinates. */
export const BUILT = {
  stone: [-0.35, 0, 0.27] as Vec3,
  tape: [0.66, 0, 0.1] as Vec3,
  board: [0, wallTop, 0] as Vec3,
};
export const TAPE = { caseScale: 0.6, bladeBase: 0.08, blade: 0.66, restScale: 1.35 };
/** Origin at the end of the handle; the head hangs half below it. `pivot` is on the wall. */
export const HAMMER = {
  length: 0.34,
  head: 0.18,
  swing: 0.7,
  restScale: 1.55,
  pivot: [-0.24, wallTop + BOARD.height + 0.09, 0.02] as Vec3,
};
/** The loose pieces on their piles, in their targets' coordinates. */
export const LOOSE = {
  stone: [0.02, 0.2, 0.02] as Vec3,
  brick: [-0.13, 0.36, 0.01] as Vec3,
  brickLift: 0.18,
  board: [0, 0.24, 0.05] as Vec3,
  helmet: { at: [0, 0.22, 0] as Vec3, tilt: 0.5 },
  hammer: [-0.28, 0.082, 0] as Vec3,
  tape: [-0.09, 0, 0] as Vec3,
};

/** One brick lying on the floor. */
const brickPart = (at: Vec3, color = BRICK_COLOR) =>
  paint(rbox(0.25, 0.1, 0.13, 0.012), color, { at: [at[0], at[1] + 0.05, at[2]] });

/** Pallet with bricks stacked on it, up to y 0.36. */
const brickStack = (x: number, z: number) => [
  paint(box(0.62, 0.05, 0.36), DARK_WOOD, { at: [x, 0.025, z] }),
  ...[0.05, 0.155, 0.26].flatMap((y, row) =>
    [-0.13, 0.13].flatMap((dx) =>
      [-0.075, 0.075].map((dz) => brickPart([x + dx, y, z + dz], (row + (dx > 0 ? 1 : 0)) % 2 ? '#b91c1c' : BRICK_COLOR)),
    ),
  ),
];

/** A rough stone resting on y = at[1]. */
const stonePart = (at: Vec3, r: number, i = 0) =>
  paint(new THREE.IcosahedronGeometry(r, 0), STONE_COLORS[i % 3], {
    scale: [1.15, 0.75, 0.95],
    rot: [0, i * 1.3, 0],
    at: [at[0], at[1] + r * 0.65, at[2]],
    shade: 0.3,
  });

const stonePileParts = () =>
  (
    [
      [-0.2, 0, -0.08, 0.13],
      [0.19, 0, -0.1, 0.14],
      [-0.12, 0, 0.14, 0.11],
      [0.2, 0, 0.13, 0.11],
      [0, 0.07, -0.02, 0.13],
    ] as const
  ).map(([x, y, z, r], i) => stonePart([x, y, z], r, i));

/** A wooden plank resting on y = at[1]. */
const plankPart = (at: Vec3, color = WOOD) =>
  paint(rbox(BOARD.length, BOARD.height, 0.14, 0.01), color, { at: [at[0], at[1] + BOARD.height / 2, at[2]] });

const lumberParts = () => [
  ...[-0.24, 0.24].map((x) => paint(box(0.08, 0.06, 0.48), DARK_WOOD, { at: [x, 0.03, 0] })),
  ...[0.06, 0.12, 0.18].flatMap((y, i) =>
    [-0.15, 0, 0.15].map((z) => plankPart([0, y, z], (i + Math.round(z * 10)) % 2 ? TIMBER : WOOD)),
  ),
];

/** Hard hat standing on its brim. */
const helmetParts = () => [
  paint(new THREE.SphereGeometry(0.19, 22, 12, 0, Math.PI * 2, 0, HALF), YELLOW, { at: [0, 0.01, 0] }),
  paint(cyl(0.225, 0.235, 0.028, 26), '#eab308', { at: [0, 0.014, 0] }),
  paint(rbox(0.06, 0.04, 0.32, 0.018), '#fde047', { at: [0, 0.19, 0] }),
];

/** Tape measure case, standing, its face towards +z. */
const tapeCaseParts = () => [
  paint(cyl(0.12, 0.12, 0.09, 24), YELLOW, { rot: [HALF, 0, 0], at: [0, 0.12, 0] }),
  paint(cyl(0.065, 0.065, 0.096, 18), INK, { rot: [HALF, 0, 0], at: [0, 0.12, 0], shade: 0 }),
  paint(ball(0.022, 10, 8), RED, { at: [0, 0.12, 0.052], shade: 0 }),
];

/** The case on the bench, with a bit of tape pulled out. */
const tapeParts = () => [
  ...tapeCaseParts(),
  paint(box(0.2, 0.012, 0.06), YELLOW, { at: [0.2, 0.012, 0], shade: 0 }),
  ...[0.16, 0.23].map((x) => paint(box(0.01, 0.004, 0.05), INK, { at: [x, 0.02, 0], shade: 0 })),
  paint(box(0.015, 0.045, 0.07), SILVER, { at: [0.3, 0.023, 0] }),
];

/** Tape pulled straight up, with its marks; origin at the bottom. */
const bladeParts = () => [
  paint(box(0.065, TAPE.blade, 0.008), YELLOW, { at: [0, TAPE.blade / 2, 0], shade: 0 }),
  ...Array.from({ length: 8 }, (_, i) =>
    paint(box(i % 2 ? 0.05 : 0.03, 0.01, 0.004), INK, { at: [0, 0.07 * (i + 1), 0.006], shade: 0 }),
  ),
  paint(box(0.08, 0.016, 0.03), SILVER, { at: [0, TAPE.blade, 0], shade: 0 }),
];

const hammerParts = () => [
  paint(rbox(HAMMER.length, 0.05, 0.05, 0.018), WOOD, { at: [HAMMER.length / 2, 0, 0] }),
  paint(rbox(0.13, 0.062, 0.062, 0.02), RED, { at: [0.065, 0, 0] }),
  paint(rbox(0.1, HAMMER.head, 0.1, 0.02), STEEL, { at: [HAMMER.length, 0, 0] }),
  paint(box(0.104, 0.025, 0.104), INK, { at: [HAMMER.length, -HAMMER.head / 2 + 0.02, 0], shade: 0 }),
];

/** Hand saw standing on its teeth, handle towards +x. */
function sawParts() {
  const blade = new THREE.Shape();
  blade.moveTo(-0.34, 0.03);
  for (let i = 0; i < 12; i++) {
    blade.lineTo(-0.34 + i * 0.04 + 0.02, 0);
    blade.lineTo(-0.34 + (i + 1) * 0.04, 0.03);
  }
  blade.lineTo(0.14, 0.2);
  blade.lineTo(-0.34, 0.1);
  return [
    paint(new THREE.ExtrudeGeometry(blade, { depth: 0.016, bevelEnabled: false }), SILVER, { at: [0, 0, -0.008] }),
    paint(rbox(0.09, 0.22, 0.05, 0.02), AMBER, { at: [0.165, 0.11, 0] }),
    paint(ring(0.085, 0.026, Math.PI * 2, 20), AMBER, { at: [0.255, 0.11, 0] }),
  ];
}

/** Carpenter's trestle with its beam top at y 0.4. */
const sawhorseParts = (x: number, z: number) => [
  paint(rbox(0.68, 0.07, 0.12, 0.015), TIMBER, { at: [x, 0.365, z] }),
  ...[-0.27, 0.27].flatMap((dx) =>
    [-1, 1].map((side) =>
      paint(box(0.055, 0.37, 0.055), DARK_WOOD, { rot: [-side * 0.3, 0, 0], at: [x + dx, 0.173, z + side * 0.1] }),
    ),
  ),
  ...[-0.27, 0.27].map((dx) => paint(box(0.035, 0.04, 0.22), TIMBER, { at: [x + dx, 0.17, z] })),
];

/** A project drawing facing +z: blue paper with the plan of a house. */
const planParts = (at: Vec3, w: number, h: number) => [
  paint(box(w, h, 0.012), PAPER, { at, shade: 0 }),
  ...(
    [
      [0, -0.28, 0.6, 0.02],
      [0, 0.08, 0.6, 0.02],
      [-0.3, -0.1, 0.02, 0.38],
      [0.3, -0.1, 0.02, 0.38],
      [0.05, -0.1, 0.02, 0.38],
    ] as const
  ).map(([x, y, bw, bh]) => paint(box(w * bw, h * bh, 0.004), WHITE, { at: [at[0] + w * x, at[1] + h * y, at[2] + 0.008], shade: 0 })),
  ...[-1, 1].map((s) =>
    paint(box(w * 0.36, 0.012, 0.004), WHITE, { rot: [0, 0, -s * 0.5], at: [at[0] + s * w * 0.15, at[1] + h * 0.23, at[2] + 0.008], shade: 0 }),
  ),
];

/** Everything that never moves: timber frame, bench and plans, helmet rack, level, trestle and spare material. */
function furnitureParts() {
  const [hx, hy] = CONSTRUCTION_TARGETS.helmet.at;
  const benchX = (CONSTRUCTION_TARGETS.tape.at[0] + CONSTRUCTION_TARGETS.hammer.at[0]) / 2;
  const [, benchTop, benchZ] = CONSTRUCTION_TARGETS.tape.at;
  const [sx, , sz] = CONSTRUCTION_TARGETS.saw.at;
  return [
    // exposed timber frame on the back wall
    ...[-3.35, -1.15, 0.4, 2.55, 3.35].map((x) => paint(box(0.14, 2.6, 0.1), TIMBER, { at: [x, 1.3, -2.19] })),
    paint(box(7.1, 0.16, 0.14), DARK_WOOD, { at: [0, 2.5, -2.17] }),
    ...[-1, 1].map((s) => paint(box(0.09, 1.5, 0.06), TIMBER, { rot: [0, 0, s * 0.82], at: [s * 2.75, 1.85, -2.21] })),
    // bench with the project drawings
    paint(rbox(1.9, 0.07, 0.58, 0.015), WOOD, { at: [benchX, benchTop - 0.04, benchZ] }),
    ...[-0.87, 0.87].flatMap((dx) =>
      [-0.23, 0.23].map((dz) => paint(box(0.08, benchTop - 0.07, 0.08), DARK_WOOD, { at: [benchX + dx, (benchTop - 0.07) / 2, benchZ + dz] })),
    ),
    paint(box(1.74, 0.04, 0.44), TIMBER, { at: [benchX, 0.18, benchZ] }),
    paint(box(0.4, 0.004, 0.46), PAPER, { rot: [0, 0.08, 0], at: [benchX, benchTop - 0.003, benchZ], shade: 0 }),
    ...[-0.12, 0.02, 0.16].map((dz) => paint(box(0.3, 0.002, 0.012), WHITE, { rot: [0, 0.08, 0], at: [benchX, benchTop, benchZ + dz], shade: 0 })),
    ...[-0.5, 0.5].map((dx) => paint(cyl(0.042, 0.042, 0.44, 14), WHITE, { rot: [0, 0, HALF], at: [benchX + dx, benchTop + 0.04, benchZ - 0.25] })),
    ...planParts([0.95, 1.5, -2.235], 0.8, 0.58),
    // spirit level on the wall (decoration)
    paint(rbox(0.8, 0.09, 0.05, 0.012), YELLOW, { at: [-0.4, 1.72, -2.22] }),
    paint(rbox(0.16, 0.05, 0.02, 0.01), GREEN, { at: [-0.4, 1.72, -2.19], shade: 0 }),
    ...[-0.025, 0.025].map((dx) => paint(box(0.008, 0.05, 0.004), INK, { at: [-0.4 + dx, 1.72, -2.178], shade: 0 })),
    // helmet rack
    paint(box(0.72, 0.52, 0.04), DARK_WOOD, { at: [hx, hy + 0.28, -2.22] }),
    paint(cyl(0.025, 0.025, 0.2, 10), STEEL, { rot: [HALF, 0, 0], at: [hx, hy + 0.24, -2.11] }),
    // trestle under the saw
    ...sawhorseParts(sx, sz),
    // empty spare trestle by the door: no second pile to confuse with the targets
    ...sawhorseParts(2.15, 1.5),
  ];
}

/** Every merged, vertex-painted geometry of the work site, by name. */
export const CONSTRUCTION_GEOMETRY = {
  furniture: furnitureParts,
  helmet: helmetParts,
  stonePile: stonePileParts,
  stone: () => [stonePart([0, 0, 0], 0.12, 1)],
  brickPile: () => brickStack(0, 0),
  brick: () => [brickPart([0, 0, 0], '#dc5a1f')],
  lumber: lumberParts,
  board: () => [plankPart([0, 0, 0], '#e3b072')],
  tape: tapeParts,
  tapeCase: tapeCaseParts,
  blade: bladeParts,
  hammer: hammerParts,
  saw: sawParts,
};

/** One merged mesh, built once. Props never take taps: their Target's hit box does. */
export function ConstructionProp({ kind, ...props }: { kind: keyof typeof CONSTRUCTION_GEOMETRY } & ThreeElements['mesh']) {
  const geometry = once(`construction:${kind}`, () => merge(CONSTRUCTION_GEOMETRY[kind]()));
  return <mesh geometry={geometry} material={toyMaterial()} castShadow receiveShadow raycast={noRaycast} {...props} />;
}

/** Appears a little high and drops into place. */
function Settle({ children }: { children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useMapFrame((_, delta) => {
    if (ref.current) ref.current.position.y = THREE.MathUtils.damp(ref.current.position.y, 0, 5, Math.min(delta, 0.05));
  });
  return (
    <group ref={ref} position-y={DROP}>
      {children}
    </group>
  );
}

/** The top brick of the pile: it rises once taken and leaves for the wall. */
export function LooseBrick({ brickTaken, built }: ReturnType<typeof workshop>) {
  const ref = useRef<THREE.Group>(null);
  useMapFrame((_, delta) => {
    if (!ref.current) return;
    const y = LOOSE.brick[1] + (brickTaken ? LOOSE.brickLift : 0);
    ref.current.position.y = THREE.MathUtils.damp(ref.current.position.y, y, 5, Math.min(delta, 0.05));
  });
  return (
    <group ref={ref} position={LOOSE.brick}>
      <ConstructionProp kind="brick" visible={!built} />
    </group>
  );
}

/** The tape runs up from its case. */
function Blade() {
  const ref = useRef<THREE.Group>(null);
  useMapFrame((_, delta) => {
    if (ref.current) ref.current.scale.y = THREE.MathUtils.damp(ref.current.scale.y, 1, 2.5, Math.min(delta, 0.05));
  });
  return (
    <group ref={ref} position-y={TAPE.bladeBase} scale-y={0.05}>
      <ConstructionProp kind="blade" />
    </group>
  );
}

/** A few blows on the board, then it rests there. */
function Hammering() {
  const ref = useRef<THREE.Group>(null);
  const time = useRef(0);
  useMapFrame((_, delta) => {
    if (!ref.current) return;
    time.current += Math.min(delta, 0.05);
    ref.current.rotation.z = time.current < 2.5 ? Math.abs(Math.cos(time.current * 6)) * HAMMER.swing : 0;
  });
  return (
    <group ref={ref} position={HAMMER.pivot} rotation-z={HAMMER.swing}>
      <ConstructionProp kind="hammer" />
    </group>
  );
}

/** Brick maps repeated so one repeat of the shared texture is not squeezed onto a low wall. */
function useBrickMaps(rows: number) {
  const maps = useMemo(() => {
    const { brickColor, brickBump } = getCafeTextures();
    // the texture holds 8 rows of 4 bricks
    const clone = (source: THREE.Texture | null) => {
      if (!source) return null;
      const copy = source.clone();
      copy.repeat.set(1, rows / 8);
      copy.needsUpdate = true;
      return copy;
    };
    return { map: clone(brickColor), bumpMap: clone(brickBump) };
  }, [rows]);
  useEffect(
    () => () => {
      maps.map?.dispose();
      maps.bumpMap?.dispose();
    },
    [maps],
  );
  return maps;
}

function Bricks({ rows, y }: { rows: number; y: number }) {
  const maps = useBrickMaps(rows);
  const height = rows * WALL.course;
  return (
    <mesh position={[0, y + height / 2, 0]} castShadow receiveShadow raycast={noRaycast}>
      <boxGeometry args={[WALL.width, height, WALL.depth]} />
      <meshStandardMaterial color="#e8a387" {...maps} bumpScale={0.025} roughness={0.9} />
    </mesh>
  );
}

/** The wall and all that the visit adds to it, in the wall target's coordinates. */
export function Wall({ stonePlaced, built, measured, woodPlaced, hammering }: ReturnType<typeof workshop>) {
  return (
    <>
      <Bricks rows={WALL.courses} y={0} />
      {built && (
        <Settle>
          <Bricks rows={1} y={WALL.courses * WALL.course} />
        </Settle>
      )}
      {stonePlaced && (
        <group position={BUILT.stone}>
          <Settle>
            <ConstructionProp kind="stone" />
          </Settle>
        </group>
      )}
      {measured && (
        <group position={BUILT.tape}>
          <ConstructionProp kind="tapeCase" scale={TAPE.caseScale} />
          <Blade />
        </group>
      )}
      {woodPlaced && (
        <group position={BUILT.board}>
          <Settle>
            <ConstructionProp kind="board" />
          </Settle>
        </group>
      )}
      {hammering && <Hammering />}
    </>
  );
}
