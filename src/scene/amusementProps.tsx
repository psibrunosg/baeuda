import { useLayoutEffect, useRef } from 'react';
import { type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { PIER_DECK, PIER_PLANK_D, PIER_POSTS, PIER_RAIL_POSTS, PIER_TOWN_BUILDING, PIER_TOWN_DOOR } from './amusementLayout';
import { useMapFrame } from './mapVisibility';
import { Sign, signTexture, write } from './maps/stationSigns';
import { ball, box, cyl, merge, once, paint, ring, toyMaterial } from './toyKit';

export { AnswerCard } from './lakesideProps';

const noRaycast = () => null;
const HALF = Math.PI / 2;
const WOOD = '#b9854f';
const DARK_WOOD = '#6b4423';
const RED = '#dc2626';
const CREAM = '#fff7ed';
const BRASS = '#d4a017';
const NAVY = '#1e3a8a';
const SEA = '#2b8fb8';
const BULB_COLORS = ['#fde047', '#f472b6', '#7dd3fc', '#fb923c', '#a3e635'] as const;
const FLAG_COLORS = ['#ef4444', '#facc15', '#22d3ee', '#a855f7', '#22c55e'] as const;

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

/** Boards along x, from the town end to the sea, alternating shades. */
const PLANKS: readonly Spot[] = Array.from({ length: Math.round(PIER_DECK.size[1] / PIER_PLANK_D) }, (_, i) => ({
  p: [PIER_DECK.at[0], 0.03, PIER_DECK.at[1] - PIER_DECK.size[1] / 2 + PIER_PLANK_D / 2 + i * PIER_PLANK_D] as const,
  color: ['#c8935a', '#b9854f', '#d3a06a', '#a9774a'][i % 4]!,
}));
const plankGeometry = () => once('pier:plank', () => paint(box(PIER_DECK.size[0], 0.06, PIER_PLANK_D - 0.03), '#ffffff', { shade: 0 }));

/** Height of a string of bulbs between two posts, 2.55 at the posts, sagging 0.3 in the middle. */
const sag = (t: number) => 2.55 - 0.3 * Math.sin(t * Math.PI);
const BULB_COUNT = 8;

/** Strings run between neighbouring posts on the same side or the back. */
const spans = (): [readonly [number, number], readonly [number, number]][] => {
  const out: [readonly [number, number], readonly [number, number]][] = [];
  for (const side of [-5.2, 5.2]) {
    const zs = PIER_POSTS.filter(([x]) => x === side).map(([, z]) => z);
    zs.slice(1).forEach((z, i) => out.push([[side, zs[i]!], [side, z]]));
  }
  const back = PIER_POSTS.filter(([, z]) => z === -3.6).sort((a, b) => a[0] - b[0]);
  back.slice(1).forEach((q, i) => out.push([back[i]!, q]));
  return out;
};

const stringSpots = (count: number, offset: number): { p: readonly [number, number, number]; ry: number; k: number }[] =>
  spans().flatMap(([a, b], s) =>
    Array.from({ length: count }, (_, i) => {
      const t = (i + 0.5 + offset) / count;
      return {
        p: [a[0] + (b[0] - a[0]) * t, sag(t) - (offset ? 0.17 : 0), a[1] + (b[1] - a[1]) * t] as const,
        // the flags face away from the deck
        ry: a[0] === b[0] ? HALF : 0,
        k: s * count + i,
      };
    }),
  );

const BULBS: readonly Spot[] = stringSpots(BULB_COUNT, 0).map(({ p, k }) => ({ p, color: BULB_COLORS[k % BULB_COLORS.length]! }));
const FLAGS: readonly Spot[] = stringSpots(BULB_COUNT, 0.5).map(({ p, ry, k }) => ({ p, ry, color: FLAG_COLORS[k % FLAG_COLORS.length]! }));
const bulbGeometry = () => once('pier:bulb', () => paint(ball(0.065, 8, 6), '#ffffff', { shade: 0 }));
// a triangle hanging point down, seen from both sides
const flagGeometry = () => once('pier:flag', () => paint(new THREE.CircleGeometry(0.13, 3).rotateZ(Math.PI / 2 + Math.PI), '#ffffff', { shade: 0 }));
const flagMaterial = () => once('pier:flagMat', () => new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.85 }));

const lightPostParts = () => [
  ...PIER_POSTS.map(([x, z]) => paint(cyl(0.05, 0.06, 2.6, 8), DARK_WOOD, { at: [x, 1.3, z] })),
  ...PIER_POSTS.map(([x, z]) => paint(ball(0.09, 8, 6), BRASS, { at: [x, 2.62, z] })),
];

const railParts = () => {
  const [w, d] = PIER_DECK.size;
  const [cx, cz] = PIER_DECK.at;
  return [
    ...PIER_RAIL_POSTS.map(([x, z]) => paint(box(0.07, 0.6, 0.07), DARK_WOOD, { at: [x, 0.3, z] })),
    ...[-w / 2 + 0.1, w / 2 - 0.1].map((x) => paint(box(0.06, 0.05, d - 0.2), WOOD, { at: [cx + x, 0.62, cz] })),
    paint(box(w - 0.2, 0.05, 0.06), WOOD, { at: [cx, 0.62, cz - d / 2 + 0.0] }),
  ];
};

// ------------------------------------------------------------------ the Ferris wheel

const WHEEL_R = 1.1;
const WHEEL_HUB = 1.5;
const GONDOLAS = 8;
const GONDOLA_COLORS = ['#ef4444', '#facc15', '#22d3ee', '#f472b6'] as const;

const wheelFrameParts = () => {
  const foot = 0.95;
  const len = Math.hypot(foot, WHEEL_HUB);
  const tilt = Math.atan(foot / WHEEL_HUB);
  return [
    ...[-0.22, 0.22].flatMap((z) =>
      [-1, 1].map((s) => paint(box(0.11, len, 0.11), '#e5e7eb', { rot: [0, 0, s * tilt], at: [(s * foot) / 2, WHEEL_HUB / 2, z] })),
    ),
    ...[-1, 1].map((s) => paint(box(0.12, 0.1, 0.62), NAVY, { at: [s * foot, 0.05, 0] })),
    paint(cyl(0.14, 0.14, 0.7, 12), BRASS, { rot: [HALF, 0, 0], at: [0, WHEEL_HUB, 0] }),
    // the platform where people get on
    paint(box(1.4, 0.16, 0.9), '#9ca3af', { at: [0.1, 0.08, 0.75] }),
    paint(box(1.4, 0.02, 0.9), '#facc15', { at: [0.1, 0.17, 0.75], shade: 0 }),
  ];
};

const wheelRimParts = () => [
  ...[-0.18, 0.18].flatMap((z) => [
    paint(ring(WHEEL_R, 0.045, Math.PI * 2, 40), '#f8fafc', { at: [0, 0, z] }),
    ...[0, 1, 2, 3].map((i) => paint(box(WHEEL_R * 2, 0.035, 0.035), '#cbd5e1', { rot: [0, 0, (i * Math.PI) / 4], at: [0, 0, z] })),
  ]),
  paint(cyl(0.2, 0.2, 0.5, 14), '#f8fafc', { rot: [HALF, 0, 0] }),
];

const wheelLightParts = () => [
  ...Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2;
    return paint(ball(0.05, 6, 5), BULB_COLORS[i % BULB_COLORS.length]!, { at: [Math.cos(a) * WHEEL_R, Math.sin(a) * WHEEL_R, 0.23], shade: 0 });
  }),
  paint(ball(0.12, 8, 6), '#fde047', { at: [0, 0, 0.3], shade: 0 }),
];

const gondolaParts = (color: string) => [
  paint(cyl(0.015, 0.015, 0.24, 5), '#94a3b8', { at: [0, -0.12, 0] }),
  paint(box(0.4, 0.3, 0.3), color, { at: [0, -0.4, 0] }),
  paint(box(0.44, 0.06, 0.34), CREAM, { at: [0, -0.22, 0] }),
  paint(box(0.3, 0.14, 0.02), '#e0f2fe', { at: [0, -0.37, 0.155], shade: 0 }),
];

export function FerrisWheel({ fast }: { fast: boolean }) {
  const wheel = useRef<THREE.Group>(null);
  const seats = useRef<(THREE.Group | null)[]>([]);
  useMapFrame((_, delta) => {
    const g = wheel.current;
    if (!g) return;
    g.rotation.z -= Math.min(delta, 0.05) * (fast ? 0.7 : 0.25);
    for (const s of seats.current) if (s) s.rotation.z = -g.rotation.z;
  });
  return (
    <group>
      <mesh geometry={geometryOf('wheelFrame')} material={toyMaterial()} castShadow receiveShadow />
      <group ref={wheel} position={[0, WHEEL_HUB, 0]}>
        <mesh geometry={geometryOf('wheelRim')} material={toyMaterial()} castShadow raycast={noRaycast} />
        <mesh geometry={geometryOf('wheelLights')} material={toyMaterial('glow')} raycast={noRaycast} />
        {Array.from({ length: GONDOLAS }, (_, i) => {
          const a = (i / GONDOLAS) * Math.PI * 2;
          return (
            <group
              key={i}
              position={[Math.cos(a) * WHEEL_R, Math.sin(a) * WHEEL_R, 0]}
              ref={(g) => {
                seats.current[i] = g;
              }}
            >
              <mesh geometry={geometryOf(`gondola${i % 4}` as GeometryKey)} material={toyMaterial()} castShadow raycast={noRaycast} />
            </group>
          );
        })}
      </group>
    </group>
  );
}

// ------------------------------------------------------------------ the carousel

const CAROUSEL_R = 1.3;
const HORSES = 8;
const HORSE_COLORS = ['#f8fafc', '#fcd34d', '#fb7185', '#7dd3fc'] as const;
const WEDGES = 12;

const carouselBaseParts = () => [
  paint(cyl(CAROUSEL_R + 0.05, CAROUSEL_R + 0.1, 0.14, 24), '#7c3aed', { at: [0, 0.07, 0] }),
  paint(cyl(CAROUSEL_R, CAROUSEL_R, 0.04, 24), '#fde68a', { at: [0, 0.16, 0], shade: 0.05 }),
  paint(cyl(0.16, 0.16, 1.7, 12), BRASS, { at: [0, 0.99, 0] }),
];

const carouselTopParts = () => [
  paint(cyl(CAROUSEL_R + 0.05, CAROUSEL_R + 0.05, 0.12, 24), '#7c3aed', { at: [0, 1.62, 0] }),
  // a striped dome of twelve wedges
  ...Array.from({ length: WEDGES }, (_, i) =>
    paint(new THREE.CylinderGeometry(0.06, CAROUSEL_R + 0.12, 0.72, 1, 1, true, (i / WEDGES) * Math.PI * 2, (1 / WEDGES) * Math.PI * 2), i % 2 ? CREAM : RED, {
      at: [0, 2.04, 0],
    }),
  ),
  // scalloped edge: a bump over each stripe
  ...Array.from({ length: WEDGES }, (_, i) => {
    const a = ((i + 0.5) / WEDGES) * Math.PI * 2;
    return paint(ball(0.15, 8, 6), i % 2 ? RED : CREAM, { scale: [1, 0.6, 1], at: [Math.sin(a) * (CAROUSEL_R + 0.08), 1.7, Math.cos(a) * (CAROUSEL_R + 0.08)] });
  }),
  paint(cyl(0.03, 0.03, 0.3, 6), BRASS, { at: [0, 2.55, 0] }),
  paint(ball(0.09, 8, 6), BRASS, { at: [0, 2.72, 0] }),
];

const carouselLightParts = () =>
  Array.from({ length: 20 }, (_, i) => {
    const a = (i / 20) * Math.PI * 2;
    return paint(ball(0.04, 6, 5), BULB_COLORS[i % BULB_COLORS.length]!, { at: [Math.sin(a) * (CAROUSEL_R + 0.02), 1.52, Math.cos(a) * (CAROUSEL_R + 0.02)], shade: 0 });
  });

const polesParts = () =>
  Array.from({ length: HORSES }, (_, i) => {
    const a = (i / HORSES) * Math.PI * 2;
    return paint(cyl(0.025, 0.025, 1.4, 6), BRASS, { at: [Math.sin(a) * 0.85, 0.86, Math.cos(a) * 0.85] });
  });

/** A toy horse facing +x, its saddle on y 0.55. */
const horseParts = (color: string) => [
  paint(ball(0.2, 10, 8), color, { scale: [1.5, 0.75, 0.7], at: [0, 0.6, 0] }),
  paint(box(0.12, 0.34, 0.14), color, { rot: [0, 0, -0.5], at: [0.26, 0.82, 0] }),
  paint(box(0.24, 0.13, 0.12), color, { at: [0.43, 0.97, 0] }),
  paint(box(0.05, 0.1, 0.03), '#1f2937', { at: [0.5, 1.0, 0.07] }),
  paint(box(0.05, 0.13, 0.04), '#be185d', { rot: [0, 0, -0.2], at: [0.2, 0.93, 0] }),
  paint(box(0.2, 0.05, 0.2), '#7c3aed', { at: [0, 0.76, 0] }),
  paint(box(0.06, 0.28, 0.06), color, { rot: [0, 0, 0.5], at: [-0.34, 0.55, 0] }),
  ...[-0.17, 0.17].flatMap((x) => [-0.07, 0.07].map((z) => paint(box(0.05, 0.28, 0.05), color, { at: [x, 0.35, z] }))),
];

export function Carousel({ fast }: { fast: boolean }) {
  const spin = useRef<THREE.Group>(null);
  const horses = useRef<(THREE.Group | null)[]>([]);
  useMapFrame(({ clock }, delta) => {
    if (spin.current) spin.current.rotation.y += Math.min(delta, 0.05) * (fast ? 1.5 : 0.5);
    horses.current.forEach((h, i) => {
      if (h) h.position.y = 0.16 + Math.sin(clock.elapsedTime * 2.4 + i * 0.8) * 0.1;
    });
  });
  return (
    <group>
      <mesh geometry={geometryOf('carouselBase')} material={toyMaterial()} castShadow receiveShadow />
      <group ref={spin}>
        <mesh geometry={geometryOf('carouselTop')} material={toyMaterial()} castShadow raycast={noRaycast} />
        <mesh geometry={geometryOf('carouselLights')} material={toyMaterial('glow')} raycast={noRaycast} />
        <mesh geometry={geometryOf('poles')} material={toyMaterial()} castShadow raycast={noRaycast} />
        {Array.from({ length: HORSES }, (_, i) => {
          const a = (i / HORSES) * Math.PI * 2;
          return (
            <group
              key={i}
              position={[Math.sin(a) * 0.85, 0.16, Math.cos(a) * 0.85]}
              rotation={[0, a, 0]}
              ref={(h) => {
                horses.current[i] = h;
              }}
            >
              <mesh geometry={geometryOf(`horse${i % 4}` as GeometryKey)} material={toyMaterial()} castShadow raycast={noRaycast} />
            </group>
          );
        })}
      </group>
    </group>
  );
}

// ------------------------------------------------------------------ the stalls

/** A striped awning over a stall front: `w` wide, hanging out `d`, at height `y`. */
const awning = (w: number, d: number, y: number, z: number, a: string, b: string) =>
  Array.from({ length: 8 }, (_, i) => paint(box(w / 8, 0.05, d), i % 2 ? b : a, { rot: [0.3, 0, 0], at: [-w / 2 + (i + 0.5) * (w / 8), y, z] }));

const ticketBoothParts = () => [
  paint(box(1.0, 1.35, 0.7), '#f59e0b', { at: [0, 0.675, 0] }),
  paint(box(0.7, 0.4, 0.04), '#1f2937', { at: [0, 0.95, 0.36], shade: 0 }),
  paint(box(1.0, 0.06, 0.3), '#7c2d12', { at: [0, 0.74, 0.45] }),
  ...awning(1.14, 0.45, 1.48, 0.4, RED, CREAM),
  paint(box(1.06, 0.08, 0.76), '#7c2d12', { at: [0, 1.38, 0] }),
  // the tickets on the counter
  ...[-0.2, 0, 0.2].map((x, i) => paint(box(0.16, 0.012, 0.08), ['#fde047', '#7dd3fc', '#f9a8d4'][i]!, { rot: [0, 0.2 * (i - 1), 0], at: [x, 0.785, 0.46], shade: 0 })),
  // a bunch of balloons tied to the side
  ...[0, 1, 2, 3].map((i) => paint(ball(0.15, 8, 6), BULB_COLORS[i]!, { scale: [1, 1.15, 1], at: [0.7 + (i % 2) * 0.12, 1.75 + (i > 1 ? 0.15 : 0), (i % 3) * 0.06 - 0.06], shade: 0.3 })),
  paint(cyl(0.008, 0.008, 0.7, 4), '#e5e7eb', { at: [0.74, 1.3, 0] }),
];

const ringBoothParts = () => [
  // back wall with the prize shelves
  paint(box(1.7, 1.5, 0.08), '#0e7490', { at: [0, 0.75, -0.4] }),
  ...[0.55, 0.95].map((y) => paint(box(1.6, 0.04, 0.3), WOOD, { at: [0, y, -0.28] })),
  ...[0.55, 0.95].flatMap((y, row) =>
    Array.from({ length: 5 }, (_, i) =>
      [
        paint(ball(0.1, 8, 6), ['#b45309', '#fcd34d', '#fb7185', '#a78bfa', '#fdba74'][(i + row) % 5]!, { at: [-0.6 + i * 0.3, y + 0.12, -0.28] }),
        paint(ball(0.04, 6, 5), '#92400e', { at: [-0.6 + i * 0.3 - 0.07, y + 0.21, -0.28] }),
        paint(ball(0.04, 6, 5), '#92400e', { at: [-0.6 + i * 0.3 + 0.07, y + 0.21, -0.28] }),
      ],
    ).flat(),
  ),
  // the counter, the bottles to ring and the rings on it
  paint(box(1.7, 0.5, 0.45), '#be123c', { at: [0, 0.25, 0.3] }),
  paint(box(1.76, 0.06, 0.5), WOOD, { at: [0, 0.53, 0.3] }),
  ...Array.from({ length: 6 }, (_, i) => paint(cyl(0.035, 0.05, 0.26, 8), ['#22c55e', '#38bdf8', '#facc15'][i % 3]!, { at: [-0.65 + i * 0.26, 0.69, 0.2] })),
  ...Array.from({ length: 3 }, (_, i) => paint(ring(0.07, 0.014, Math.PI * 2, 12), '#f43f5e', { rot: [HALF, 0, 0], at: [-0.1 + i * 0.12, 0.575 + i * 0.015, 0.45] })),
  // posts and the awning
  ...[-0.82, 0.82].map((x) => paint(box(0.08, 1.7, 0.08), DARK_WOOD, { at: [x, 0.85, 0.5] })),
  ...awning(1.9, 0.7, 1.7, 0.2, '#0ea5e9', CREAM),
];

const iceCartParts = () => [
  paint(box(1.0, 0.5, 0.55), '#fbcfe8', { at: [0, 0.55, 0] }),
  paint(box(1.04, 0.06, 0.59), '#f472b6', { at: [0, 0.83, 0] }),
  paint(box(0.86, 0.22, 0.45), '#e0f2fe', { at: [0, 0.97, 0], shade: 0.05 }),
  ...[-0.5, 0.5].map((x) => paint(cyl(0.2, 0.2, 0.06, 14), '#374151', { rot: [HALF, 0, 0], at: [x, 0.2, 0.3] })),
  ...[-0.5, 0.5].map((x) => paint(cyl(0.2, 0.2, 0.06, 14), '#374151', { rot: [HALF, 0, 0], at: [x, 0.2, -0.3] })),
  paint(box(0.3, 0.06, 0.06), DARK_WOOD, { at: [-0.62, 0.7, 0] }),
  // the umbrella, striped
  paint(cyl(0.025, 0.025, 1.4, 6), '#e5e7eb', { at: [0, 1.5, -0.15] }),
  ...Array.from({ length: 8 }, (_, i) =>
    paint(new THREE.ConeGeometry(0.85, 0.34, 1, 1, true, (i / 8) * Math.PI * 2, (1 / 8) * Math.PI * 2), i % 2 ? CREAM : '#f472b6', { at: [0, 2.0, -0.15] }),
  ),
  // cones and scoops on the display
  ...[-0.28, 0, 0.28].flatMap((x, i) => [
    paint(new THREE.ConeGeometry(0.07, 0.2, 8), '#d97706', { rot: [Math.PI, 0, 0], at: [x, 1.18, 0] }),
    paint(ball(0.085, 8, 6), ['#fde68a', '#f9a8d4', '#a7f3d0'][i]!, { at: [x, 1.31, 0] }),
  ]),
];

/** A teddy bear, 0.9 tall: the prize. */
const teddyParts = () => [
  paint(ball(0.26, 12, 9), '#b45309', { scale: [1, 1.1, 0.9], at: [0, 0.34, 0] }),
  paint(ball(0.2, 12, 9), '#b45309', { at: [0, 0.78, 0] }),
  ...[-0.15, 0.15].flatMap((x) => [
    paint(ball(0.08, 8, 6), '#b45309', { at: [x, 0.95, 0] }),
    paint(ball(0.1, 8, 6), '#b45309', { at: [x * 1.9, 0.38, 0.05] }),
    paint(ball(0.1, 8, 6), '#b45309', { at: [x * 1.1, 0.07, 0.1] }),
    paint(ball(0.025, 6, 5), '#111827', { at: [x * 0.45, 0.82, 0.19], shade: 0 }),
  ]),
  paint(ball(0.08, 8, 6), '#fcd34d', { scale: [1, 0.8, 0.8], at: [0, 0.74, 0.17] }),
  paint(ball(0.03, 6, 5), '#111827', { at: [0, 0.76, 0.24], shade: 0 }),
  paint(box(0.4, 0.07, 0.04), '#ef4444', { at: [0, 0.57, 0.14] }),
];

// ------------------------------------------------------------------ the pier gate, in town

const gateParts = () => [
  ...[-0.62, 0.62].map((x) => paint(box(0.12, 1.5, 0.12), DARK_WOOD, { at: [x, 0.75, 0] })),
  paint(box(1.5, 0.4, 0.1), '#0ea5e9', { at: [0, 1.55, 0] }),
  paint(box(1.6, 0.06, 0.14), RED, { at: [0, 1.78, 0] }),
  ...Array.from({ length: 7 }, (_, i) => paint(ball(0.04, 6, 5), BULB_COLORS[i % 5]!, { at: [-0.6 + i * 0.2, 1.84, 0.02], shade: 0 })),
];

/** A ticket kiosk, local to PIER_TOWN_BUILDING; as wide and deep as its collider (±0.4, ±0.2). */
const townKioskParts = () => [
  paint(box(0.7, 0.8, 0.34), '#f59e0b', { at: [0, 0.4, 0] }),
  paint(box(0.4, 0.22, 0.02), '#1f2937', { at: [0, 0.52, 0.18], shade: 0 }),
  ...awning(0.8, 0.22, 0.93, 0.2, RED, CREAM),
  paint(box(0.74, 0.05, 0.38), '#7c2d12', { at: [0, 0.85, 0] }),
  paint(ball(0.1, 8, 6), '#ef4444', { scale: [1, 1.15, 1], at: [0.28, 1.2, 0] }),
  paint(ball(0.1, 8, 6), '#facc15', { scale: [1, 1.15, 1], at: [0.38, 1.12, 0] }),
];

export const PIER_GEOMETRY = {
  wheelFrame: wheelFrameParts,
  wheelRim: wheelRimParts,
  wheelLights: wheelLightParts,
  gondola0: () => gondolaParts(GONDOLA_COLORS[0]),
  gondola1: () => gondolaParts(GONDOLA_COLORS[1]),
  gondola2: () => gondolaParts(GONDOLA_COLORS[2]),
  gondola3: () => gondolaParts(GONDOLA_COLORS[3]),
  carouselBase: carouselBaseParts,
  carouselTop: carouselTopParts,
  carouselLights: carouselLightParts,
  poles: polesParts,
  horse0: () => horseParts(HORSE_COLORS[0]),
  horse1: () => horseParts(HORSE_COLORS[1]),
  horse2: () => horseParts(HORSE_COLORS[2]),
  horse3: () => horseParts(HORSE_COLORS[3]),
  ticketBooth: ticketBoothParts,
  ringBooth: ringBoothParts,
  iceCart: iceCartParts,
  teddy: teddyParts,
  lightPosts: lightPostParts,
  rails: railParts,
  gate: gateParts,
  townKiosk: townKioskParts,
} as const;

type GeometryKey = keyof typeof PIER_GEOMETRY;
const geometryOf = (kind: GeometryKey) => once(`pier:${kind}`, () => merge(PIER_GEOMETRY[kind]()));

export function PierProp({ kind }: { kind: GeometryKey }) {
  return <mesh geometry={geometryOf(kind)} material={toyMaterial()} castShadow receiveShadow />;
}

/** A sign over a stall: coloured plate, bold words. */
export function StallSign({ text, color, width = 0.9, position }: { text: string; color: string; width?: number; position: [number, number, number] }) {
  const texture = signTexture(`pier:sign:${text}`, 256, 72, (c) => {
    c.fillStyle = color;
    c.fillRect(0, 0, 256, 72);
    write(c, text, 128, 38, 44, '#ffffff');
  });
  return <Sign texture={texture} size={[width, width * (72 / 256)]} fallback={color} position={position} />;
}

/** The prize on the counter of the ring toss, once won. */
export function Teddy() {
  return (
    <group position={[0.1, 0.56, 0.52]} scale={0.5} rotation={[0, -0.25, 0]}>
      <PierProp kind="teddy" />
    </group>
  );
}

// ------------------------------------------------------------------ the pier

/** Everything that does not change: the sea, the deck and its planks, rails, lamp posts, bulbs and flags. */
export function PierGround({ onGroundClick }: { onGroundClick: (e: ThreeEvent<MouseEvent>) => void }) {
  const [w, d] = PIER_DECK.size;
  return (
    <>
      <mesh position={[0, -0.37, 0]} receiveShadow onClick={onGroundClick}>
        <boxGeometry args={[40, 0.5, 40]} />
        <meshPhysicalMaterial color={SEA} roughness={0.15} clearcoat={0.8} />
      </mesh>
      <mesh position={[PIER_DECK.at[0], -0.06, PIER_DECK.at[1]]} receiveShadow onClick={onGroundClick}>
        <boxGeometry args={[w, 0.12, d]} />
        <meshStandardMaterial color="#8a5a33" roughness={0.9} />
      </mesh>
      <Instances geometry={plankGeometry()} material={toyMaterial()} spots={PLANKS} shadow />
      <mesh geometry={geometryOf('rails')} material={toyMaterial()} castShadow raycast={noRaycast} />
      <mesh geometry={geometryOf('lightPosts')} material={toyMaterial()} castShadow raycast={noRaycast} />
      <Instances geometry={bulbGeometry()} material={toyMaterial('glow')} spots={BULBS} />
      <Instances geometry={flagGeometry()} material={flagMaterial()} spots={FLAGS} />
    </>
  );
}

/** Arch south of the town portal and the ticket kiosk beside it (that one has a collider). */
export function PierTownGate() {
  const [x, , z] = PIER_TOWN_DOOR.position;
  const texture = signTexture('pier:town', 512, 112, (c) => {
    c.fillStyle = '#0ea5e9';
    c.fillRect(0, 0, 512, 112);
    write(c, 'PIER & FUN 🎡', 256, 58, 56, '#fff7e6');
  });
  return (
    <>
      <group position={[x, 0.04, z + 0.5]}>
        <mesh geometry={geometryOf('gate')} material={toyMaterial()} castShadow raycast={noRaycast} />
        <Sign texture={texture} size={[1.4, 0.3]} fallback="#0ea5e9" position={[0, 1.55, 0.056]} />
      </group>
      <group position={[PIER_TOWN_BUILDING[0], 0.04, PIER_TOWN_BUILDING[1]]}>
        <mesh geometry={geometryOf('townKiosk')} material={toyMaterial()} castShadow raycast={noRaycast} />
      </group>
    </>
  );
}


