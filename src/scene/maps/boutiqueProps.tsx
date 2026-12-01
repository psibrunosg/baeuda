import { useRef } from 'react';
import { type ThreeElements } from '@react-three/fiber';
import * as THREE from 'three';
import { BOUTIQUE_TARGETS } from '../boutiqueLayout';
import { getCafeTextures } from '../cafeTextures';
import { useMapFrame } from '../mapVisibility';
import { ball, box, cyl, lathe, merge, once, paint, rbox, ring, tone, toyMaterial } from '../toyKit';
import { Pop } from './petShopProps';

const noRaycast = () => null;
const HALF = Math.PI / 2;
const WOOD = '#8b5a3c';
const DARK_WOOD = '#5c3a24';
const BRASS = '#d4a017';
const CREAM = '#fef3c7';
const WHITE = '#f8fafc';
const INK = '#1f2937';
const BLUE = '#2563eb';
const RED = '#dc2626';
const STRAW = '#facc15';
const TEAL = '#2f6f62';
const ROSE = '#e11d48';

/** Height of the brass rail of the coat rack. */
export const RAIL = 1.22;
/** Garment sizes (width and length): the big coat is clearly bigger than the small one. */
export const COATS = {
  bigCoat: { w: 0.66, h: 0.74, color: BLUE },
  smallCoat: { w: 0.42, h: 0.46, color: BLUE },
  redCoat: { w: 0.52, h: 0.62, color: RED },
} as const;
/** The curtain hangs from its right end: `open` is the share of its width left once drawn aside. */
export const CURTAIN = { anchor: [0.33, 0, 0.1] as [number, number, number], width: 0.66, open: 0.28 };
/** How far the cash drawer slides out. */
export const DRAWER = { z: 0.06, travel: 0.11 };
/** Top of the pole that holds the straw hat, in the hat stand's coordinates. */
export const STRAW_AT: [number, number, number] = [-0.14, 0.55, 0.05];

/** A coat seen from the front, shoulders at y 0 and hem at -h. */
function coat(w: number, h: number, color: string) {
  const trim = tone(color, 0.35);
  const dark = tone(color, -0.35);
  return [
    paint(rbox(w * 0.6, h, 0.12, 0.035), color, { at: [0, -h / 2, 0] }),
    paint(rbox(w * 0.68, h * 0.24, 0.13, 0.03), color, { at: [0, -h * 0.87, 0] }),
    ...[-1, 1].flatMap((s) => [
      paint(rbox(w * 0.17, h * 0.72, 0.1, 0.03), color, { rot: [0, 0, s * 0.2], at: [s * w * 0.38, -h * 0.39, 0] }),
      paint(box(w * 0.18, 0.035, 0.11), trim, { rot: [0, 0, s * 0.2], at: [s * w * 0.445, -h * 0.71, 0], shade: 0 }),
      paint(box(w * 0.09, h * 0.24, 0.012), trim, { rot: [0, 0, s * 0.55], at: [s * w * 0.09, -h * 0.12, 0.065], shade: 0 }),
      paint(box(w * 0.17, 0.018, 0.012), dark, { at: [s * w * 0.17, -h * 0.62, 0.067], shade: 0 }),
    ]),
    paint(box(0.012, h * 0.74, 0.006), dark, { at: [0, -h * 0.6, 0.064], shade: 0 }),
    ...[0.4, 0.58, 0.76].map((k) => paint(ball(0.018, 8, 6), CREAM, { at: [w * 0.06, -h * k, 0.07], shade: 0 })),
  ];
}

/** A coat on its wooden hanger, hung from the rail; coordinates of its own target. */
function hangingCoat(id: keyof typeof COATS) {
  const { w, h, color } = COATS[id];
  const top = RAIL - BOUTIQUE_TARGETS[id].at[1] - 0.1;
  return [
    ...coat(w, h, color),
    ...[-1, 1].map((s) => paint(box(w * 0.32, 0.025, 0.04), WOOD, { rot: [0, 0, -s * 0.28], at: [s * w * 0.15, 0.022, 0] })),
    paint(ring(0.035, 0.007, Math.PI * 1.4, 16), BRASS, { rot: [0, 0, -0.35], at: [0, 0.1, 0], shade: 0 }),
    paint(box(0.012, 0.045, 0.012), BRASS, { at: [0, 0.05, 0], shade: 0 }),
  ].map((part) => part.translate(0, top, 0));
}

const dome = (r: number) => new THREE.SphereGeometry(r, 16, 8, 0, Math.PI * 2, 0, HALF);

const strawHatParts = () => [
  paint(cyl(0.13, 0.138, 0.018, 24), STRAW, { at: [0, 0.009, 0] }),
  paint(cyl(0.07, 0.084, 0.075, 20), '#eab308', { at: [0, 0.052, 0] }),
  paint(cyl(0.082, 0.085, 0.022, 20), ROSE, { at: [0, 0.03, 0], shade: 0 }),
];

/** Display bench with three decorative hats; the straw hat is a mesh of its own, so it can leave. */
function hatStandParts() {
  const pole = (x: number, top: number, z: number) => [
    paint(cyl(0.018, 0.024, top - 0.2, 10), WOOD, { at: [x, (top + 0.2) / 2, z] }),
    paint(ball(0.035, 10, 8), DARK_WOOD, { at: [x, top - 0.02, z] }),
  ];
  return [
    paint(rbox(1.14, 0.05, 0.4, 0.015), WOOD, { at: [0, 0.18, 0] }),
    ...[-0.5, 0.5].flatMap((x) => [-0.14, 0.14].map((z) => paint(cyl(0.028, 0.02, 0.16, 8), DARK_WOOD, { at: [x, 0.08, z] }))),
    ...pole(-0.42, 0.44, 0),
    ...pole(STRAW_AT[0], STRAW_AT[1], STRAW_AT[2]),
    ...pole(0.15, 0.4, 0),
    ...pole(0.42, 0.5, 0),
    // beret
    paint(ball(0.115, 18, 10), '#be123c', { scale: [1, 0.42, 1], rot: [0, 0, 0.18], at: [-0.42, 0.47, 0] }),
    paint(cyl(0.008, 0.012, 0.035, 8), '#881337', { at: [-0.43, 0.525, 0] }),
    // cap, peak toward the customer
    paint(dome(0.092), TEAL, { at: [0.15, 0.4, 0] }),
    paint(rbox(0.12, 0.016, 0.09, 0.006), TEAL, { at: [0.15, 0.408, 0.11] }),
    paint(ball(0.014, 8, 6), CREAM, { at: [0.15, 0.495, 0] }),
    // beanie
    paint(dome(0.09), '#7c3aed', { scale: [1, 1.25, 1], at: [0.42, 0.5, 0] }),
    paint(cyl(0.095, 0.095, 0.04, 18), '#a78bfa', { at: [0.42, 0.505, 0] }),
    paint(ball(0.032, 10, 8), CREAM, { at: [0.42, 0.63, 0] }),
  ];
}

/** Striped scarf draped over the rail of its stand: two ends toward the customer. */
function scarfParts() {
  const rail = 0.53;
  const strip = (x: number, length: number, z: number) => [
    ...Array.from({ length: 6 }, (_, i) =>
      paint(box(0.19, length / 6, 0.028), i % 2 ? CREAM : ROSE, { at: [x, rail - (i + 0.5) * (length / 6), z], shade: 0 }),
    ),
    ...Array.from({ length: 6 }, (_, i) =>
      paint(box(0.014, 0.05, 0.014), ROSE, { at: [x + (i - 2.5) * 0.033, rail - length - 0.022, z], shade: 0 }),
    ),
  ];
  return [
    paint(rbox(0.42, 0.06, 0.13, 0.025), ROSE, { at: [0, rail + 0.012, 0] }),
    ...strip(-0.105, 0.42, 0.055),
    ...strip(0.105, 0.31, 0.055),
    ...strip(0, 0.24, -0.055),
  ];
}

const mirrorFrameParts = () => [
  paint(rbox(0.64, 0.05, 0.3, 0.015), DARK_WOOD, { at: [0, 0.025, 0] }),
  paint(box(0.58, 1.02, 0.03), DARK_WOOD, { at: [0, 0.57, -0.025] }),
  ...[-0.29, 0.29].map((x) => paint(rbox(0.05, 1.04, 0.06, 0.018), BRASS, { at: [x, 0.57, 0] })),
  ...[0.08, 1.07].map((y) => paint(rbox(0.63, 0.05, 0.065, 0.018), BRASS, { at: [0, y, 0] })),
  paint(ball(0.028, 10, 8), BRASS, { at: [0, 1.115, 0] }),
];

/** The learner as the mirror shows them: flat head, legs and the coat being tried on. */
function reflection(w: number, h: number) {
  const top = 0.72;
  const flat = (part: THREE.BufferGeometry) => part.scale(1, 1, 0.2);
  return [
    flat(paint(ball(0.095, 16, 12), '#f3c6a5', { at: [0, top + 0.11, 0] })),
    flat(paint(ball(0.1, 16, 8), '#4a2511', { scale: [1.02, 0.6, 1.1], at: [0, top + 0.16, 0] })),
    ...[-0.025, 0.025].map((x) => paint(ball(0.01, 6, 5), INK, { at: [x, top + 0.11, 0.024], shade: 0 })),
    ...[-0.06, 0.06].map((x) => flat(paint(box(0.065, top - h - 0.07, 0.08), '#334155', { at: [x, (top - h + 0.19) / 2, 0] }))),
    ...coat(w, h, BLUE).map((part) => flat(part).translate(0, top, 0)),
  ];
}

const registerParts = () => [
  paint(rbox(0.44, 0.14, 0.34, 0.025), TEAL, { at: [-0.08, 0.07, 0] }),
  ...[-1, 0, 1].flatMap((x) =>
    [0, 1].map((z) => paint(box(0.055, 0.025, 0.045), CREAM, { at: [-0.08 + x * 0.085, 0.148, 0.02 + z * 0.075], shade: 0 })),
  ),
  paint(box(0.05, 0.12, 0.04), INK, { at: [-0.08, 0.19, -0.1] }),
  paint(rbox(0.28, 0.15, 0.05, 0.015), INK, { rot: [-0.25, 0, 0], at: [-0.08, 0.29, -0.1] }),
  paint(box(0.23, 0.1, 0.008), '#86efac', { rot: [-0.25, 0, 0], at: [-0.08, 0.296, -0.072], shade: 0 }),
  // paper bag waiting for the clothes
  paint(box(0.18, 0.24, 0.14), '#f9a8d4', { at: [0.26, 0.12, 0] }),
  paint(ring(0.045, 0.009, Math.PI, 12), BRASS, { at: [0.26, 0.24, 0.05], shade: 0 }),
];

const drawerParts = () => [
  paint(box(0.36, 0.07, 0.22), '#1e453c', { at: [0, 0, 0] }),
  paint(box(0.09, 0.016, 0.012), BRASS, { at: [0, 0, 0.115], shade: 0 }),
  ...[-0.1, 0, 0.1].map((x) => paint(cyl(0.032, 0.032, 0.018, 14), STRAW, { at: [x, 0.045, 0.07] })),
];

const receiptParts = () => [
  paint(box(0.1, 0.14, 0.008), WHITE, { at: [0, 0.07, 0], shade: 0 }),
  ...[0.04, 0.07, 0.1].map((y) => paint(box(0.07, 0.008, 0.004), '#64748b', { at: [0, y, 0.006], shade: 0 })),
];

/** Dress form, spinning on its own pole. */
const mannequinParts = () => [
  paint(
    lathe([[0, 0.42], [0.25, 0.42], [0.2, 0.55], [0.1, 0.72], [0.14, 0.86], [0.12, 0.94], [0.04, 0.98], [0, 0.98]], 20),
    '#f472b6',
  ),
  paint(cyl(0.108, 0.108, 0.04, 20), CREAM, { at: [0, 0.72, 0] }),
  // a bow on the front, so the turning is visible
  ...[-1, 1].map((s) => paint(box(0.08, 0.05, 0.03), TEAL, { rot: [0, 0, s * 0.35], at: [s * 0.045, 0.72, 0.115], shade: 0 })),
  paint(cyl(0.025, 0.03, 0.07, 10), '#e7dac5', { at: [0, 1.01, 0] }),
  paint(ball(0.045, 12, 9), DARK_WOOD, { at: [0, 1.07, 0] }),
];

/** Back-wall panel moulding. */
const moulding = (x: number, y: number, w: number, h: number) => [
  ...[-1, 1].map((s) => paint(box(w, 0.035, 0.03), WHITE, { at: [x, y + (s * h) / 2, -2.19], shade: 0 })),
  ...[-1, 1].map((s) => paint(box(0.035, h, 0.03), WHITE, { at: [x + (s * w) / 2, y, -2.19], shade: 0 })),
];

/** Framed fashion sketch. */
const sketch = (x: number, y: number, color: string) => [
  paint(box(0.5, 0.62, 0.035), BRASS, { at: [x, y, -2.18] }),
  paint(box(0.42, 0.54, 0.012), CREAM, { at: [x, y, -2.158], shade: 0 }),
  ...coat(0.26, 0.28, color).map((part) => part.scale(1, 1, 0.1).translate(x, y + 0.13, -2.148)),
];

/** Everything that never moves: rack, fitting booth, counter, stands, wall decoration and shopping bags. */
function furnitureParts() {
  const { curtain, register, scarf } = BOUTIQUE_TARGETS;
  const [fx, , fz] = curtain.at;
  const [rx, counterTop, rz] = register.at;
  const [sx, , sz] = scarf.at;
  return [
    // wood and brass coat rack with a shoe shelf below
    ...[-1.28, 1.28].flatMap((x) => [
      paint(cyl(0.028, 0.032, RAIL, 10), WOOD, { at: [x, RAIL / 2, -1.7] }),
      paint(rbox(0.1, 0.05, 0.4, 0.015), DARK_WOOD, { at: [x, 0.025, -1.7] }),
      paint(ball(0.045, 10, 8), BRASS, { at: [x, RAIL, -1.7] }),
    ]),
    paint(cyl(0.016, 0.016, 2.56, 10), BRASS, { rot: [0, 0, HALF], at: [0, RAIL, -1.7] }),
    paint(box(2.56, 0.035, 0.3), WOOD, { at: [0, 0.12, -1.75] }),
    ...[-0.85, -0.65, -0.1, 0.1, 0.65, 0.85].map((x, i) =>
      paint(rbox(0.13, 0.08, 0.24, 0.035), [WHITE, DARK_WOOD, TEAL][Math.floor(i / 2)], { at: [x, 0.18, -1.74] }),
    ),
    // fitting room: back panel, sides, rod and pelmet
    paint(box(0.72, 1.42, 0.03), '#c4b5fd', { at: [fx, 0.71, -2.06] }),
    ...[-1, 1].flatMap((s) => [
      paint(box(0.025, 1.42, 0.52), '#ddd6fe', { at: [fx + s * 0.362, 0.71, -1.8] }),
      paint(cyl(0.022, 0.022, 1.46, 10), BRASS, { at: [fx + s * 0.35, 0.73, fz + 0.1] }),
    ]),
    paint(cyl(0.014, 0.014, 0.72, 10), BRASS, { rot: [0, 0, HALF], at: [fx, 1.43, fz + 0.1] }),
    paint(rbox(0.76, 0.08, 0.1, 0.025), TEAL, { at: [fx, 1.475, fz + 0.08] }),
    paint(box(0.5, 0.05, 0.24), WOOD, { at: [fx, 0.3, -1.88] }),
    ...[-0.2, 0.2].map((dx) => paint(box(0.04, 0.28, 0.2), DARK_WOOD, { at: [fx + dx, 0.14, -1.88] })),
    // counter
    paint(box(0.8, counterTop - 0.05, 0.54), '#f5d0c5', { at: [rx, (counterTop - 0.05) / 2, rz] }),
    paint(rbox(0.86, 0.05, 0.6, 0.018), DARK_WOOD, { at: [rx, counterTop - 0.025, rz] }),
    paint(box(0.82, 0.06, 0.02), BRASS, { at: [rx, 0.3, rz + 0.275] }),
    // scarf stand
    ...[-0.28, 0.28].flatMap((dx) => [
      paint(cyl(0.018, 0.022, 0.55, 10), WOOD, { at: [sx + dx, 0.275, sz] }),
      paint(rbox(0.09, 0.04, 0.3, 0.012), DARK_WOOD, { at: [sx + dx, 0.02, sz] }),
    ]),
    paint(cyl(0.016, 0.016, 0.58, 10), BRASS, { rot: [0, 0, HALF], at: [sx, 0.55, sz] }),
    // mannequin foot and pole
    paint(cyl(0.2, 0.23, 0.05, 20), DARK_WOOD, { at: [-2.15, 0.025, 1.5] }),
    paint(cyl(0.025, 0.025, 0.45, 10), BRASS, { at: [-2.15, 0.25, 1.5] }),
    // shopping bags on the other side
    ...(
      [
        [1.98, 1.45, 0.32, 0.36, TEAL],
        [2.34, 1.55, 0.26, 0.28, '#f472b6'],
        [2.16, 1.75, 0.2, 0.22, STRAW],
      ] as const
    ).flatMap(([x, z, w, h, color]) => [
      paint(box(w, h, w * 0.55), color, { at: [x, h / 2, z] }),
      paint(ring(w * 0.24, 0.011, Math.PI, 14), CREAM, { at: [x, h, z + w * 0.2], shade: 0 }),
    ]),
    // pastel panelled wall: mouldings, two sketches and a golden hanger sign
    ...moulding(-1.8, 1.7, 1.2, 0.9),
    ...moulding(0, 1.7, 1.9, 0.9),
    ...moulding(1.8, 2.05, 1.2, 0.6),
    ...sketch(-2.1, 1.7, RED),
    ...sketch(-1.48, 1.7, TEAL),
    ...[-1, 1].map((s) => paint(box(0.44, 0.04, 0.03), BRASS, { rot: [0, 0, -s * 0.42], at: [s * 0.2, 1.84, -2.17] })),
    paint(box(0.78, 0.04, 0.03), BRASS, { at: [0, 1.75, -2.17] }),
    paint(ring(0.09, 0.018, Math.PI * 1.5, 20), BRASS, { rot: [0, 0, -0.4], at: [0, 2.01, -2.17] }),
  ];
}

/** Every merged, vertex-painted geometry of the boutique, by name. */
export const BOUTIQUE_GEOMETRY = {
  furniture: furnitureParts,
  bigCoat: () => hangingCoat('bigCoat'),
  smallCoat: () => hangingCoat('smallCoat'),
  redCoat: () => hangingCoat('redCoat'),
  hatStand: hatStandParts,
  strawHat: strawHatParts,
  scarf: scarfParts,
  mirrorFrame: mirrorFrameParts,
  reflectionBig: () => reflection(0.46, 0.5),
  reflectionSmall: () => reflection(0.33, 0.34),
  register: registerParts,
  drawer: drawerParts,
  receipt: receiptParts,
  mannequin: mannequinParts,
};

/** Pleated cloth, hanging to the left of its anchor. Not vertex-painted: it has the fabric bump. */
export const curtainParts = () =>
  Array.from({ length: 8 }, (_, i) => new THREE.CylinderGeometry(0.048, 0.056, 1.34, 10).translate(-0.056 - i * 0.078, 0.73, 0));

/** One merged mesh, built once. Moving or decorative parts never take taps. */
export function BoutiqueProp({
  kind,
  gloss = false,
  ...props
}: { kind: keyof typeof BOUTIQUE_GEOMETRY; gloss?: boolean } & ThreeElements['mesh']) {
  const geometry = once(`boutique:${kind}`, () => merge(BOUTIQUE_GEOMETRY[kind]()));
  return <mesh geometry={geometry} material={toyMaterial(gloss ? 'gloss' : 'matte')} castShadow receiveShadow raycast={noRaycast} {...props} />;
}

export function HatStand({ taken }: { taken: boolean }) {
  return (
    <>
      <BoutiqueProp kind="hatStand" />
      <BoutiqueProp kind="strawHat" position={STRAW_AT} visible={!taken} />
    </>
  );
}

/**
 * Full-length mirror. There is no environment map, so a metal would render black: a pale, glossy,
 * faintly glowing pane with two glare streaks reads as glass.
 */
export function Mirror({ wearing }: { wearing: 'big' | 'small' | null }) {
  return (
    <>
      <BoutiqueProp kind="mirrorFrame" gloss />
      <mesh position={[0, 0.575, 0]} raycast={noRaycast}>
        <boxGeometry args={[0.53, 0.94, 0.012]} />
        <meshPhysicalMaterial
          color="#cfe8f5"
          emissive="#5b8fb0"
          emissiveIntensity={0.35}
          metalness={0.1}
          roughness={0.05}
          clearcoat={1}
          clearcoatRoughness={0.04}
        />
      </mesh>
      {[
        [-0.1, 0.8, 0.045],
        [0.02, 0.76, 0.018],
      ].map(([x, y, w]) => (
        <mesh key={x} position={[x, y, 0.009]} rotation={[0, 0, -0.65]} raycast={noRaycast}>
          <planeGeometry args={[w, 0.34]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.45} depthWrite={false} />
        </mesh>
      ))}
      {wearing && <BoutiqueProp kind={wearing === 'big' ? 'reflectionBig' : 'reflectionSmall'} position={[0, 0, 0.032]} />}
    </>
  );
}

/** The fitting-room curtain is drawn aside once tapped for the try-on. */
export function Curtain({ open }: { open: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const textures = getCafeTextures();
  useMapFrame((_, delta) => {
    if (!ref.current) return;
    ref.current.scale.x = THREE.MathUtils.damp(ref.current.scale.x, open ? CURTAIN.open : 1, 3.5, Math.min(delta, 0.05));
  });
  return (
    <group ref={ref} position={CURTAIN.anchor}>
      <mesh geometry={once('boutique:curtain', () => merge(curtainParts()))} castShadow receiveShadow raycast={noRaycast}>
        <meshStandardMaterial color="#9d2a5b" bumpMap={textures.awningBump} bumpScale={0.02} roughness={0.9} />
      </mesh>
    </group>
  );
}

/** The drawer slides out and a receipt appears once the learner pays. */
export function Register({ paid }: { paid: boolean }) {
  const drawer = useRef<THREE.Group>(null);
  useMapFrame((_, delta) => {
    if (!drawer.current) return;
    const goal = DRAWER.z + (paid ? DRAWER.travel : 0);
    drawer.current.position.z = THREE.MathUtils.damp(drawer.current.position.z, goal, 5, Math.min(delta, 0.05));
  });
  return (
    <>
      <group ref={drawer} position={[-0.08, 0.055, DRAWER.z]}>
        <BoutiqueProp kind="drawer" />
      </group>
      <BoutiqueProp kind="register" gloss />
      <group position={[-0.24, 0.14, -0.11]}>
        <Pop show={paid}>
          <BoutiqueProp kind="receipt" />
        </Pop>
      </group>
    </>
  );
}

export function Mannequin({ position }: { position: [number, number, number] }) {
  const ref = useRef<THREE.Group>(null);
  useMapFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += Math.min(delta, 0.05) * 0.7;
  });
  return (
    <group ref={ref} position={position}>
      <BoutiqueProp kind="mannequin" />
    </group>
  );
}
