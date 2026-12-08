import { useLayoutEffect, useRef } from 'react';
import { type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import {
  FESTIVAL_BUSHES,
  FESTIVAL_LEMONADE,
  FESTIVAL_POLE_HEIGHT,
  FESTIVAL_POLES,
  FESTIVAL_STAGE,
  FESTIVAL_TABLES,
  FESTIVAL_TABLE_SIZE,
  FESTIVAL_TOWN_DOOR,
  FESTIVAL_TOWN_GATE_DZ,
  FESTIVAL_TREES,
} from './festivalLayout';
import { getCafeTextures } from './cafeTextures';
import { useMapFrame } from './mapVisibility';
import { Sign, signTexture, write } from './maps/stationSigns';
import { box, ball, cyl, merge, once, paint, ring, toyMaterial } from './toyKit';
import { bushGeometry, treeCanopyGeometry, treeTrunkGeometry } from './toyProps';
import { Scatter } from './wildlifeProps';

const noRaycast = () => null;
const HALF = Math.PI / 2;
const WOOD = '#a9744a';
const DARK_WOOD = '#6b4423';
const INK = '#1f2937';
const CREAM = '#fff7e6';
const NIGHT_PURPLE = '#4c1d95';
export const LIGHT_COLORS = ['#fde68a', '#fb923c', '#f472b6', '#facc15', '#fca5a5', '#a5f3fc'] as const;
export const LANTERN_COLOR = '#fb923c';

/** Linear luminance, as the Bloom pass measures it (ExperienceCanvas: threshold 1.08). */
export const luminance = (c: THREE.Color) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
/** What every glowing light is raised to, whatever its hue, so pink and orange bloom like yellow. */
export const GLOW_LUMINANCE = 1.3;
export const glowColor = (hex: string) => {
  const c = new THREE.Color(hex);
  return c.multiplyScalar(GLOW_LUMINANCE / luminance(c));
};
const FLAG_COLORS = ['#ef4444', '#facc15', '#22c55e', '#3b82f6', '#ec4899', '#f97316'] as const;

// ------------------------------------------------------------------ the stage

const [STAGE_W, STAGE_D] = FESTIVAL_STAGE.size;
const DECK = FESTIVAL_STAGE.height;
/** The light arch: posts at ±ARCH_X on the front of the deck, ARCH_H tall, then a flat arc. */
const ARCH_X = STAGE_W / 2 - 0.1;
const ARCH_H = 2.0;
const ARCH_RISE = 0.8;
const archY = (x: number) => DECK + ARCH_H + ARCH_RISE * Math.sqrt(Math.max(0, 1 - (x / ARCH_X) ** 2));

const stageParts = () => [
  // planks on a dark skirt
  ...Array.from({ length: 9 }, (_, i) =>
    paint(box(STAGE_W, 0.06, STAGE_D / 9 - 0.01), i % 2 ? WOOD : '#96653f', { at: [0, DECK - 0.03, -STAGE_D / 2 + (i + 0.5) * (STAGE_D / 9)], shade: 0.1 }),
  ),
  paint(box(STAGE_W - 0.04, DECK - 0.06, STAGE_D - 0.04), '#3b2414', { at: [0, (DECK - 0.06) / 2, 0], shade: 0.3 }),
  // steps on the east side
  ...[1, 2].map((n) => paint(box(0.4, (DECK * n) / 3, 0.5), '#96653f', { at: [STAGE_W / 2 + 0.2, (DECK * n) / 6, 0.75 - n * 0.5] })),
  // curtain at the back
  paint(box(STAGE_W, 1.9, 0.08), NIGHT_PURPLE, { at: [0, DECK + 0.95, -STAGE_D / 2 + 0.05], shade: 0.35 }),
  ...Array.from({ length: 8 }, (_, i) => paint(box(0.05, 1.9, 0.1), '#5b21b6', { at: [-STAGE_W / 2 + 0.25 + i * 0.44, DECK + 0.95, -STAGE_D / 2 + 0.1] })),
  // the light arch
  ...[-1, 1].map((s) => paint(box(0.12, ARCH_H, 0.12), DARK_WOOD, { at: [s * ARCH_X, DECK + ARCH_H / 2, STAGE_D / 2 - 0.1] })),
  ...Array.from({ length: 14 }, (_, i) => {
    const x0 = -ARCH_X + (i * 2 * ARCH_X) / 14;
    const x1 = x0 + (2 * ARCH_X) / 14;
    const [y0, y1] = [archY(x0), archY(x1)];
    return paint(box(Math.hypot(x1 - x0, y1 - y0) + 0.02, 0.07, 0.07), DARK_WOOD, {
      rot: [0, 0, Math.atan2(y1 - y0, x1 - x0)],
      at: [(x0 + x1) / 2, (y0 + y1) / 2, STAGE_D / 2 - 0.1],
    });
  }),
];

/** A guitar standing on the base of its body, facing south. */
const guitarParts = () => [
  paint(ball(0.16, 12, 9), '#b45309', { scale: [1, 1.15, 0.35], at: [0, 0.15, 0] }),
  paint(ball(0.12, 12, 9), '#b45309', { scale: [1, 1.1, 0.35], at: [0, 0.38, 0] }),
  paint(box(0.05, 0.5, 0.03), DARK_WOOD, { at: [0, 0.7, 0] }),
  paint(cyl(0.04, 0.04, 0.02, 10), INK, { rot: [HALF, 0, 0], at: [0, 0.2, 0.06], shade: 0 }),
];

/** Drums, keyboard, microphone, amp and a guitar on its stand, on the deck. */
const instrumentParts = () => [
  // drum kit, west of centre at the back
  paint(cyl(0.28, 0.28, 0.3, 18), '#dc2626', { rot: [HALF, 0, 0], at: [-0.9, DECK + 0.3, -0.45], shade: 0.15 }),
  paint(cyl(0.29, 0.29, 0.02, 18), '#f8fafc', { rot: [HALF, 0, 0], at: [-0.9, DECK + 0.3, -0.29], shade: 0 }),
  paint(cyl(0.16, 0.16, 0.12, 14), '#dc2626', { at: [-0.45, DECK + 0.5, -0.35] }),
  paint(cyl(0.015, 0.015, 0.5, 6), '#9ca3af', { at: [-0.45, DECK + 0.22, -0.35] }),
  ...[-1.35, -0.4].map((x) => paint(cyl(0.015, 0.015, 0.85, 6), '#9ca3af', { at: [x, DECK + 0.42, -0.6] })),
  ...[-1.35, -0.4].map((x) => paint(cyl(0.2, 0.2, 0.015, 16), '#facc15', { rot: [0.25, 0, 0], at: [x, DECK + 0.86, -0.6], shade: 0 })),
  // keyboard on its stand, east
  ...[-0.25, 0.25].map((x) => paint(box(0.04, 0.7, 0.04), INK, { rot: [0, 0, x > 0 ? 0.35 : -0.35], at: [0.9 + x, DECK + 0.35, -0.3] })),
  paint(box(0.95, 0.08, 0.3), INK, { at: [0.9, DECK + 0.74, -0.3] }),
  paint(box(0.85, 0.02, 0.12), '#f8fafc', { at: [0.9, DECK + 0.79, -0.25], shade: 0 }),
  // microphone at the front
  paint(cyl(0.12, 0.14, 0.03, 14), INK, { at: [0, DECK + 0.015, 0.5] }),
  paint(cyl(0.015, 0.015, 1.2, 6), '#9ca3af', { at: [0, DECK + 0.6, 0.5] }),
  paint(ball(0.06, 10, 8), '#374151', { at: [0, DECK + 1.24, 0.5] }),
  // amp, east of the mic
  paint(box(0.5, 0.45, 0.3), INK, { at: [1.4, DECK + 0.225, 0.35] }),
  paint(box(0.42, 0.34, 0.02), '#4b5563', { at: [1.4, DECK + 0.23, 0.51], shade: 0 }),
  // a second guitar, standing west of the mic
  ...guitarParts().map((g) => g.translate(-1.5, DECK, -0.2)),
];

// ------------------------------------------------------------------ the stalls

/** Local to the counter front, the footprint behind it (north, -z). */
function stallParts(stripe: string, counter = WOOD) {
  return [
    paint(box(1.1, 0.9, 0.45), counter, { at: [0, 0.45, -0.25], shade: 0.25 }),
    paint(box(1.12, 0.12, 0.47), stripe, { at: [0, 0.8, -0.25], shade: 0 }),
    ...[-0.55, 0.55].flatMap((x) => [0.05, -0.45].map((z) => paint(box(0.06, 1.95, 0.06), DARK_WOOD, { at: [x, 0.975, z] }))),
  ];
}

/** A stall's striped awning, sloping down to the front, with a scalloped edge: drawn in fabric (see Awning). */
function awningParts(stripe: string) {
  return [
    ...Array.from({ length: 6 }, (_, i) =>
      paint(box(0.2, 0.04, 0.75), i % 2 ? CREAM : stripe, { rot: [-0.3, 0, 0], at: [-0.5 + i * 0.2, 2.0, -0.2], shade: 0 }),
    ),
    ...Array.from({ length: 6 }, (_, i) =>
      paint(ball(0.1, 10, 6), i % 2 ? CREAM : stripe, { scale: [1, 0.7, 0.3], at: [-0.5 + i * 0.2, 1.84, 0.16], shade: 0 }),
    ),
  ];
}

/** Paper lanterns: one on the counter, two hanging from the awning. The learner takes the one on the counter. */
const lanternStallParts = () => [
  ...stallParts('#f97316'),
  ...[-0.35, 0.35].flatMap((x) => [
    paint(cyl(0.006, 0.006, 0.25, 4), INK, { at: [x, 1.66, 0.02] }),
    paint(ball(0.13, 12, 9), x < 0 ? '#ef4444' : '#facc15', { scale: [1, 1.2, 1], at: [x, 1.42, 0.02] }),
  ]),
];

/** A paper lantern on its own: the one on the counter and the one Sam hangs on the stage. */
const paperLanternParts = () => [
  paint(ball(0.15, 14, 10), LANTERN_COLOR, { scale: [1, 1.2, 1], at: [0, 0.2, 0], shade: 0 }),
  ...[0.04, 0.36].map((y) => paint(cyl(0.07, 0.07, 0.03, 12), INK, { at: [0, y, 0], shade: 0 })),
  paint(ring(0.05, 0.008, Math.PI, 10), INK, { at: [0, 0.38, 0] }),
];

/** A cart with a glass case of popcorn and a holder of cotton candy. */
const popcornParts = () => [
  paint(box(1.0, 0.7, 0.5), '#dc2626', { at: [0, 0.5, -0.25], shade: 0.25 }),
  ...[-1, 1].map((s) => paint(box(0.18, 0.7, 0.51), CREAM, { at: [s * 0.25, 0.5, -0.25], shade: 0 })),
  ...[-0.35, 0.35].map((x) => paint(cyl(0.15, 0.15, 0.06, 14), INK, { rot: [0, 0, HALF], at: [x, 0.15, -0.25] })),
  // the glass case, full of popcorn
  paint(box(0.55, 0.5, 0.4), '#e0f2fe', { at: [-0.15, 1.1, -0.25], shade: 0 }),
  ...Array.from({ length: 12 }, (_, i) =>
    paint(ball(0.07, 7, 5), i % 3 ? '#fef9c3' : '#fde68a', { at: [-0.35 + (i % 4) * 0.13, 0.92 + Math.floor(i / 4) * 0.08, -0.2 - (i % 2) * 0.1], shade: 0 }),
  ),
  // cotton candy on sticks
  paint(cyl(0.08, 0.1, 0.15, 10), WOOD, { at: [0.32, 0.93, -0.2] }),
  ...[-0.06, 0.06].map((dx) => paint(cyl(0.008, 0.008, 0.35, 4), CREAM, { at: [0.32 + dx, 1.08, -0.2] })),
  ...[-0.06, 0.06].map((dx, i) => paint(ball(0.11, 10, 8), i ? '#f9a8d4' : '#c4b5fd', { at: [0.32 + dx, 1.3, -0.2], shade: 0 })),
  // the poles of its striped roof
  ...[-0.45, 0.45].map((x) => paint(box(0.05, 0.9, 0.05), '#9ca3af', { at: [x, 1.3, -0.45] })),
];
const popcornAwningParts = () =>
  Array.from({ length: 5 }, (_, i) => paint(box(0.22, 0.05, 0.7), i % 2 ? CREAM : '#dc2626', { rot: [-0.2, 0, 0], at: [-0.44 + i * 0.22, 1.8, -0.22], shade: 0 }));

/** The frame of the prize wheel; the wheel turns on its own. */
const wheelStallParts = () => [
  paint(box(1.0, 0.55, 0.4), '#7c3aed', { at: [0, 0.275, -0.25], shade: 0.25 }),
  paint(box(1.02, 0.08, 0.42), '#facc15', { at: [0, 0.55, -0.25], shade: 0 }),
  ...[-0.48, 0.48].map((x) => paint(box(0.08, 1.8, 0.08), DARK_WOOD, { at: [x, 0.9, -0.4] })),
  paint(box(1.04, 0.1, 0.1), DARK_WOOD, { at: [0, 1.82, -0.4] }),
  // the pointer on top of the wheel
  paint(cyl(0.08, 0, 0.16, 3), '#f8fafc', { at: [0, 1.66, -0.3] }),
  // prizes on the counter: teddy bears
  ...[-0.3, 0.3].flatMap((x) => [
    paint(ball(0.1, 10, 8), x < 0 ? '#f9a8d4' : '#93c5fd', { at: [x, 0.66, -0.25] }),
    paint(ball(0.07, 10, 8), x < 0 ? '#f9a8d4' : '#93c5fd', { at: [x, 0.8, -0.25] }),
  ]),
];

const WHEEL_R = 0.42;
/** Eight coloured wedges facing south, round its own centre. */
const wheelParts = () => [
  ...Array.from({ length: 8 }, (_, i) =>
    paint(new THREE.CylinderGeometry(WHEEL_R, WHEEL_R, 0.04, 4, 1, false, (i * Math.PI) / 4, Math.PI / 4), FLAG_COLORS[i % FLAG_COLORS.length], {
      rot: [HALF, 0, 0],
      shade: 0,
    }),
  ),
  paint(cyl(0.06, 0.06, 0.08, 12), '#facc15', { rot: [HALF, 0, 0] }),
  paint(ring(WHEEL_R, 0.02, Math.PI * 2, 32), '#f8fafc', {}),
];

const lemonadeParts = () => [
  ...stallParts('#facc15', '#fef3c7'),
  paint(cyl(0.12, 0.1, 0.3, 14), '#fde68a', { at: [-0.2, 1.05, -0.2] }),
  ...[0.1, 0.25, 0.4].map((x) => paint(ball(0.07, 9, 7), '#facc15', { scale: [1.2, 1, 1], at: [x, 0.97, -0.2] })),
];

// ------------------------------------------------------------------ picnic tables, poles, strings and bunting

const tableParts = () => {
  const [w, d] = FESTIVAL_TABLE_SIZE;
  return [
    paint(box(w, 0.06, 0.7), WOOD, { at: [0, 0.72, 0] }),
    ...[-1, 1].map((s) => paint(box(w, 0.05, 0.28), '#96653f', { at: [0, 0.42, s * (d / 2 - 0.14)] })),
    ...[-1, 1].flatMap((sx) => [
      paint(box(0.07, 0.72, 0.07), DARK_WOOD, { at: [sx * (w / 2 - 0.15), 0.36, 0] }),
      paint(box(0.07, 0.07, d - 0.1), DARK_WOOD, { at: [sx * (w / 2 - 0.15), 0.38, 0] }),
    ]),
    // a checked cloth and a jug
    paint(box(0.6, 0.012, 0.5), '#dc2626', { at: [0, 0.756, 0], shade: 0 }),
    paint(cyl(0.07, 0.08, 0.2, 12), '#bfdbfe', { at: [0.3, 0.85, 0.05] }),
  ];
};

const poleParts = () => [
  paint(cyl(0.06, 0.08, FESTIVAL_POLE_HEIGHT, 8), DARK_WOOD, { at: [0, FESTIVAL_POLE_HEIGHT / 2, 0] }),
  paint(cyl(0.18, 0.22, 0.12, 10), '#57534e', { at: [0, 0.06, 0] }),
];

const SAG = 0.55;
/** Pole tops in order round the fair; each string runs to the next. */
const strings = () =>
  FESTIVAL_POLES.map(([x, z], i) => {
    const [nx, nz] = FESTIVAL_POLES[(i + 1) % FESTIVAL_POLES.length]!;
    return { from: [x, z] as const, to: [nx, nz] as const };
  });
const stringPoint = (from: readonly [number, number], to: readonly [number, number], t: number) =>
  new THREE.Vector3(
    from[0] + (to[0] - from[0]) * t,
    FESTIVAL_POLE_HEIGHT - 0.1 - SAG * 4 * t * (1 - t),
    from[1] + (to[1] - from[1]) * t,
  );

/** The wires and the bunting hung on them; one triangle flag between every two lights. */
const buntingParts = () =>
  strings().flatMap(({ from, to }) => {
    const len = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const yaw = -Math.atan2(to[1] - from[1], to[0] - from[0]);
    const segments = Math.round(len / 0.5);
    const wire = Array.from({ length: segments }, (_, i) => {
      const a = stringPoint(from, to, i / segments);
      const b = stringPoint(from, to, (i + 1) / segments);
      const mid = a.clone().add(b).multiplyScalar(0.5);
      const pitch = Math.atan2(b.y - a.y, Math.hypot(b.x - a.x, b.z - a.z));
      return paint(box(a.distanceTo(b) + 0.01, 0.015, 0.015), INK, { rot: [0, yaw, pitch], at: [mid.x, mid.y, mid.z], shade: 0 });
    });
    const flags = Array.from({ length: segments }, (_, i) => {
      const p = stringPoint(from, to, (i + 0.5) / segments);
      // a three-sided cylinder stood on its side: a flag, one corner down
      // stand it up first, then turn it along the string (Euler order XYZ would turn it the other way round)
      return paint(cyl(0.13, 0.13, 0.01, 3).rotateX(HALF).rotateY(yaw), FLAG_COLORS[i % FLAG_COLORS.length], { at: [p.x, p.y - 0.11, p.z], shade: 0 });
    });
    return [...wire, ...flags];
  });

/** Every light: lanterns and bulbs along the strings and round the stage arch. [x, y, z, scale, colour index]. */
export function festivalLights(): readonly (readonly [number, number, number, number, number])[] {
  const out: [number, number, number, number, number][] = [];
  strings().forEach(({ from, to }) => {
    const segments = Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / 0.5);
    for (let i = 1; i < segments; i++) {
      const p = stringPoint(from, to, i / segments);
      // every other light is a lantern hanging a little lower
      const lantern = i % 2 === 0;
      out.push([p.x, p.y - (lantern ? 0.14 : 0.04), p.z, lantern ? 0.11 : 0.05, (i + out.length) % LIGHT_COLORS.length]);
    }
  });
  const [sx, sz] = FESTIVAL_STAGE.at;
  for (let i = 0; i <= 16; i++) {
    const x = -ARCH_X + (i * 2 * ARCH_X) / 16;
    out.push([sx + x, archY(x) + 0.07, sz + STAGE_D / 2 - 0.02, 0.055, i % 2 ? 0 : 3]);
  }
  return out;
}

const lightGeometry = () => once('festival:light', () => new THREE.SphereGeometry(1, 10, 8).scale(1, 1.2, 1));
// white: each instance colour carries its own glow (glowColor)
const lightMaterial = () => once('festival:lightMaterial', () => new THREE.MeshBasicMaterial({ toneMapped: false }));
/** The paper lantern's orange body raised to GLOW_LUMINANCE; its dark bands stay dark. */
export const LANTERN_GLOW = GLOW_LUMINANCE / luminance(new THREE.Color(LANTERN_COLOR));
const lanternMaterial = () =>
  once(
    'festival:lanternMaterial',
    () => new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(LANTERN_GLOW, LANTERN_GLOW, LANTERN_GLOW), toneMapped: false }),
  );
const awningMaterial = () =>
  once(
    'festival:awning',
    () =>
      new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.88, bumpMap: getCafeTextures().awningBump, bumpScale: 0.02 }),
  );

/** All the lanterns and bulbs of the fair in one draw call; they glow above the Bloom threshold. */
export function FestivalLights() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const lights = once('festival:lights', festivalLights);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    lights.forEach(([x, y, z, s, c], i) => {
      dummy.position.set(x, y, z);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, color.copy(glowColor(LIGHT_COLORS[c]!)));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [lights]);
  return <instancedMesh ref={ref} args={[lightGeometry(), lightMaterial(), lights.length]} raycast={noRaycast} />;
}

// ------------------------------------------------------------------ fireflies

/** [x, y, z, phase]: over the grass round the fair and under the trees, off the walks. */
const FIREFLIES: readonly (readonly [number, number, number, number])[] = Array.from({ length: 26 }, (_, i) => {
  const side = i % 2 ? 1 : -1;
  return [side * (5.2 + ((i * 37) % 23) / 10), 0.5 + ((i * 13) % 11) / 10, -5 + ((i * 29) % 120) / 10, i * 0.9] as const;
});

const fireflyMaterial = () =>
  once('festival:firefly', () => new THREE.MeshBasicMaterial({ color: new THREE.Color('#d9f99d').multiplyScalar(1.8), toneMapped: false }));

/** Soft fireflies drifting and pulsing; they stop when the map is hidden. */
export function Fireflies() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const dummy = useRef(new THREE.Object3D());
  useMapFrame(({ clock }) => {
    const mesh = ref.current;
    if (!mesh) return;
    const t = clock.elapsedTime;
    FIREFLIES.forEach(([x, y, z, phase], i) => {
      dummy.current.position.set(x + Math.sin(t * 0.4 + phase) * 0.5, y + Math.sin(t * 0.9 + phase) * 0.25, z + Math.cos(t * 0.35 + phase) * 0.5);
      dummy.current.scale.setScalar(0.035 * (0.6 + 0.4 * Math.max(0, Math.sin(t * 2 + phase * 2))));
      dummy.current.updateMatrix();
      mesh.setMatrixAt(i, dummy.current.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[lightGeometry(), fireflyMaterial(), FIREFLIES.length]} frustumCulled={false} raycast={noRaycast} />;
}

// ------------------------------------------------------------------ fireworks, once the night is ready

/** [x, y, z]: low over the stage, so they show under the top bar; they go off one after another. */
const BURSTS = [
  // low and in front of the stage: the follow camera looks steeply down and cuts anything higher
  [-1.8, 2.0, 0.2],
  [1.6, 2.2, -0.2],
  [0, 2.4, 0.4],
] as const;
const SPARKS = 14;
const BURST_SECONDS = 1.8;

/** Light fireworks: each burst's sparks fly out, droop and fade, in the glow colours of the fair. */
export function Fireworks() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const dummy = useRef(new THREE.Object3D());
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    for (let i = 0; i < BURSTS.length * SPARKS; i++) mesh.setColorAt(i, glowColor(LIGHT_COLORS[(Math.floor(i / SPARKS) * 2 + (i % 2)) % LIGHT_COLORS.length]!));
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, []);
  useMapFrame(({ clock }) => {
    const mesh = ref.current;
    if (!mesh) return;
    BURSTS.forEach(([x, y, z], b) => {
      const age = (clock.elapsedTime / BURST_SECONDS + b / BURSTS.length) % 1;
      const r = 1.1 * Math.sqrt(age);
      for (let i = 0; i < SPARKS; i++) {
        const a = (i / SPARKS) * Math.PI * 2;
        dummy.current.position.set(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8 - age * age * 0.9, z);
        dummy.current.scale.setScalar(0.11 * (1 - age));
        dummy.current.updateMatrix();
        mesh.setMatrixAt(b * SPARKS + i, dummy.current.matrix);
      }
    });
    mesh.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[lightGeometry(), lightMaterial(), BURSTS.length * SPARKS]} frustumCulled={false} raycast={noRaycast} />;
}

// ------------------------------------------------------------------ the town gate

const gateParts = () => [
  ...[-0.5, 0.5].map((x) => paint(box(0.1, 1.5, 0.1), DARK_WOOD, { at: [x, 0.75, 0] })),
  paint(box(1.2, 0.32, 0.08), NIGHT_PURPLE, { at: [0, 1.55, 0] }),
  // bunting under the sign
  ...Array.from({ length: 5 }, (_, i) =>
    paint(cyl(0.08, 0.08, 0.01, 3), FLAG_COLORS[i], { rot: [HALF, 0, 0], at: [-0.36 + i * 0.18, 1.3, 0.02], shade: 0 }),
  ),
];

const treeParts = () => [treeTrunkGeometry().clone(), treeCanopyGeometry().clone()];

export const FESTIVAL_GEOMETRY = {
  stage: stageParts,
  instruments: instrumentParts,
  lanternStall: lanternStallParts,
  paperLantern: paperLanternParts,
  popcorn: popcornParts,
  wheelStall: wheelStallParts,
  wheel: wheelParts,
  lemonade: lemonadeParts,
  lanternAwning: () => awningParts('#f97316'),
  popcornAwning: popcornAwningParts,
  lemonadeAwning: () => awningParts('#facc15'),
  table: tableParts,
  pole: poleParts,
  bunting: buntingParts,
  gate: gateParts,
  guitar: guitarParts,
  tree: treeParts,
} as const;

const geometryOf = (kind: keyof typeof FESTIVAL_GEOMETRY) => once(`festival:${kind}`, () => merge(FESTIVAL_GEOMETRY[kind]()));

export function FestivalProp({ kind }: { kind: keyof typeof FESTIVAL_GEOMETRY }) {
  return <mesh geometry={geometryOf(kind)} material={toyMaterial()} castShadow receiveShadow />;
}

/** A paper lantern that glows: on the stall counter, then on the stage once Sam has it. */
export function PaperLantern({ position }: { position: [number, number, number] }) {
  return <mesh geometry={geometryOf('paperLantern')} material={lanternMaterial()} position={position} raycast={noRaycast} />;
}

/** A stall and its fabric awning. */
export function Stall({ body, awning }: { body: keyof typeof FESTIVAL_GEOMETRY; awning: keyof typeof FESTIVAL_GEOMETRY }) {
  return (
    <>
      <FestivalProp kind={body} />
      <mesh geometry={geometryOf(awning)} material={awningMaterial()} castShadow raycast={noRaycast} />
    </>
  );
}

/** The lantern stall; its counter lantern goes once the learner has taken it. */
export function LanternStall({ taken }: { taken: boolean }) {
  return (
    <>
      <Stall body="lanternStall" awning="lanternAwning" />
      {!taken && <PaperLantern position={[0, 0.9, -0.2]} />}
    </>
  );
}

/** The prize wheel stall, its wheel always turning slowly. */
export function PrizeWheel() {
  const ref = useRef<THREE.Group>(null);
  useMapFrame((_, delta) => {
    if (ref.current) ref.current.rotation.z -= Math.min(delta, 0.05) * 1.4;
  });
  return (
    <>
      <FestivalProp kind="wheelStall" />
      <group ref={ref} position={[0, 1.2, -0.3]}>
        <mesh geometry={geometryOf('wheel')} material={toyMaterial()} castShadow raycast={noRaycast} />
      </group>
    </>
  );
}

/** A small guitar held across Sam's body, from his right hand. */
export function HeldGuitar() {
  return <mesh geometry={geometryOf('guitar')} material={toyMaterial()} rotation={[0, 0, 1.0]} position={[-0.12, -0.2, 0.08]} scale={0.6} raycast={noRaycast} />;
}

// ------------------------------------------------------------------ the grounds

/** Everything that does not change: grass, the fair floor, the stage, lemonade stall, tables, poles, bunting, trees. */
export function FestivalGround({ onGroundClick }: { onGroundClick: (e: ThreeEvent<MouseEvent>) => void }) {
  const [sx, sz] = FESTIVAL_STAGE.at;
  return (
    <>
      <mesh position={[0, -0.25, 0]} receiveShadow onClick={onGroundClick}>
        <boxGeometry args={[40, 0.5, 40]} />
        <meshStandardMaterial color="#4f7a43" roughness={0.95} />
      </mesh>
      {/* packed earth under the fair, from the stage down to the way in */}
      <mesh position={[0, 0.004, 2.4]} raycast={noRaycast} receiveShadow>
        <boxGeometry args={[9.6, 0.008, 11]} />
        <meshStandardMaterial color="#b89f7a" roughness={0.95} />
      </mesh>
      <group position={[sx, 0, sz]}>
        <FestivalProp kind="stage" />
        <FestivalProp kind="instruments" />
      </group>
      <group position={[FESTIVAL_LEMONADE[0], 0, FESTIVAL_LEMONADE[1]]}>
        <Stall body="lemonade" awning="lemonadeAwning" />
      </group>
      {FESTIVAL_TABLES.map(([x, z, yaw]) => (
        <group key={`${x}:${z}`} position={[x, 0, z]} rotation={[0, yaw, 0]}>
          <FestivalProp kind="table" />
        </group>
      ))}
      {FESTIVAL_POLES.map(([x, z]) => (
        <group key={`${x}:${z}`} position={[x, 0, z]}>
          <FestivalProp kind="pole" />
        </group>
      ))}
      <mesh geometry={geometryOf('bunting')} material={toyMaterial()} raycast={noRaycast} />
      <FestivalLights />
      <Fireflies />
      <Scatter geometry={geometryOf('tree')} spots={FESTIVAL_TREES} />
      <Scatter geometry={bushGeometry()} spots={FESTIVAL_BUSHES} />
    </>
  );
}

/** A small gate just behind the town portal, with a sign and two glowing lanterns; no collider. */
export function FestivalTownGate() {
  const [x, , z] = FESTIVAL_TOWN_DOOR.position;
  const texture = signTexture('festival:town', 448, 112, (c) => {
    c.fillStyle = NIGHT_PURPLE;
    c.fillRect(0, 0, 448, 112);
    write(c, 'FESTIVAL 🎪', 224, 58, 54, CREAM);
  });
  return (
    <group position={[x, 0.04, z + FESTIVAL_TOWN_GATE_DZ]}>
      <mesh geometry={geometryOf('gate')} material={toyMaterial()} castShadow raycast={noRaycast} />
      <Sign texture={texture} size={[1.12, 0.28]} fallback={NIGHT_PURPLE} position={[0, 1.55, 0.045]} />
      <PaperLantern position={[-0.5, 1.5, 0.08]} />
      <PaperLantern position={[0.5, 1.5, 0.08]} />
    </group>
  );
}
