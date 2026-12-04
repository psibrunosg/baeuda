import { useLayoutEffect, useRef } from 'react';
import { type ThreeElements } from '@react-three/fiber';
import * as THREE from 'three';
import { BEACH_TARGETS, HUT_AT, NORTH_PIER, PALMS, ROCKS, SAILBOAT_SPOTS, SOUTH_JETTY } from '../beachLayout';
import { getCafeTextures } from '../cafeTextures';
import { useMapFrame } from '../mapVisibility';
import { hullParts } from '../rowboat';
import { ball, box, cyl, lathe, merge, once, paint, pill, rbox, ring, toyMaterial, type Vec3 } from '../toyKit';
import type { Aabb } from '../worldNavigation';

const noRaycast = () => null;
const HALF = Math.PI / 2;
const WHITE = '#f8fafc';
const RED = '#dc2626';
const WOOD = '#b47b4e';
const DARK_WOOD = '#6b4226';
const IRON = '#27313f';
const SAND = '#f2d9a2';
const LEAF = '#2f9e57';

/** Heights of the lighthouse: top of the gallery and centre of the beam. */
export const GALLERY_Y = 2.86;
export const BEAM_Y = 3.28;

// ------------------------------------------------------------------ targets (local coordinates)

/** Rock base, five stripes, door, windows and the railed gallery; the lamp is separate. */
function towerParts() {
  const radius = (y: number) => 0.6 - (y - 0.26) * 0.074;
  return [
    paint(cyl(0.68, 0.75, 0.28, 12), '#8f98a3', { at: [0, 0.14, 0] }),
    ...Array.from({ length: 5 }, (_, i) => {
      const [a, b] = [0.26 + i * 0.5, 0.26 + (i + 1) * 0.5];
      return paint(lathe([[radius(a), a], [radius(b), b]], 28), i % 2 ? WHITE : RED, { shade: 0.06 });
    }),
    paint(rbox(0.28, 0.5, 0.1, 0.03), DARK_WOOD, { at: [0, 0.52, radius(0.52) - 0.03] }),
    ...[1.5, 2.45].map((y) => paint(rbox(0.16, 0.2, 0.08, 0.03), '#1e3a8a', { at: [0, y, radius(y) - 0.025] })),
    paint(cyl(0.6, 0.5, 0.12, 24), IRON, { at: [0, GALLERY_Y - 0.06, 0] }),
    paint(ring(0.57, 0.018, Math.PI * 2, 32), IRON, { rot: [HALF, 0, 0], at: [0, GALLERY_Y + 0.22, 0] }),
    ...Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * Math.PI * 2;
      return paint(cyl(0.012, 0.012, 0.22, 6), IRON, { at: [Math.cos(a) * 0.57, GALLERY_Y + 0.11, Math.sin(a) * 0.57] });
    }),
    paint(cyl(0.34, 0.36, 0.1, 16), WHITE, { at: [0, GALLERY_Y + 0.05, 0] }),
  ];
}

/** Ribs and finial that turn with the glass dome. */
const lampFrameParts = () => [
  ...Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * Math.PI * 2;
    return paint(box(0.04, 0.45, 0.04), IRON, { at: [Math.cos(a) * 0.3, 3.18, Math.sin(a) * 0.3] });
  }),
  ...[0, 1, 2].map((i) => paint(ring(0.352, 0.014, Math.PI, 24), RED, { rot: [0, (i * Math.PI) / 3, 0], at: [0, 3.42, 0] })),
  paint(cyl(0.38, 0.38, 0.05, 24), RED, { at: [0, 3.42, 0] }),
  paint(ball(0.07, 10, 8), RED, { at: [0, 3.82, 0] }),
];

/** An easel with a painted map: blue sea all around one green and yellow island. */
function mapParts() {
  const TILT = 0.45;
  const blob = (color: string, r: number, x: number, y: number, z: number) =>
    paint(cyl(r, r, 0.014, 18), color, { rot: [HALF, 0, 0], at: [x, y, z], shade: 0 });
  const board = [
    paint(rbox(1.14, 0.78, 0.05, 0.02), WOOD),
    paint(box(1.02, 0.66, 0.012), '#38bdf8', { at: [0, 0, 0.026], shade: 0 }),
    blob(SAND, 0.2, -0.08, 0.0, 0.034),
    blob(SAND, 0.15, 0.13, -0.04, 0.034),
    blob(LEAF, 0.13, -0.08, 0.02, 0.042),
    blob(LEAF, 0.09, 0.12, -0.03, 0.042),
    paint(box(0.04, 0.14, 0.015), WHITE, { at: [0.0, 0.09, 0.052], shade: 0 }),
    paint(box(0.042, 0.035, 0.016), RED, { at: [0.0, 0.09, 0.054], shade: 0 }),
    paint(ball(0.025, 8, 6), '#fde047', { at: [0.0, 0.175, 0.052], shade: 0 }),
    ...[[-0.34, 0.18], [0.34, 0.14], [-0.3, -0.2], [0.3, -0.22]].map(([x, y]) =>
      paint(ring(0.05, 0.009, Math.PI, 10), WHITE, { at: [x, y, 0.036], shade: 0 }),
    ),
  ];
  board.forEach((part) => part.rotateX(-TILT).translate(0, 0.72, 0));
  return [...board, ...[-0.42, 0.42].map((x) => paint(box(0.07, 0.66, 0.07), DARK_WOOD, { at: [x, 0.33, -0.04] }))];
}

/** A heap of sand with a bucket and a spade. */
const sandParts = () => [
  paint(ball(0.5, 20, 10), '#e9bd6b', { scale: [1.05, 0.2, 0.8], at: [-0.04, 0.005, 0] }),
  paint(ball(0.24, 14, 8), '#f0c878', { scale: [1, 0.75, 0.9], at: [-0.2, 0.08, -0.05] }),
  paint(cyl(0.14, 0.11, 0.24, 16), RED, { at: [0.38, 0.17, 0.16] }),
  paint(ring(0.13, 0.012, Math.PI, 16), WHITE, { at: [0.38, 0.29, 0.16] }),
  paint(cyl(0.02, 0.02, 0.34, 8), '#2563eb', { rot: [0, 0, 0.5], at: [-0.4, 0.2, 0.22] }),
  paint(rbox(0.13, 0.12, 0.03, 0.02), '#2563eb', { rot: [0, 0, 0.5], at: [-0.32, 0.07, 0.22] }),
];

/** Three curling crests with white foam. */
const waveParts = () =>
  (
    [
      [-0.46, 0.34, 0.05],
      [0.1, 0.42, -0.08],
      [0.55, 0.26, 0.1],
    ] as const
  ).flatMap(([x, r, z]) => [
    paint(ring(r, 0.12, Math.PI, 20), '#0369a1', { at: [x, 0, z] }),
    paint(ring(r + 0.09, 0.045, Math.PI * 0.8, 20), WHITE, { rot: [0, 0, 0.3], at: [x, 0, z + 0.04], shade: 0 }),
    paint(ball(0.08, 10, 8), WHITE, { at: [x - r, r * 0.45, z + 0.08], shade: 0 }),
  ]);

/** Red and white life ring hung on a post. */
const ringParts = () => [
  paint(box(0.09, 0.82, 0.09), DARK_WOOD, { at: [0, 0.41, -0.1] }),
  ...Array.from({ length: 8 }, (_, i) =>
    paint(new THREE.TorusGeometry(0.23, 0.075, 10, 6, Math.PI / 4), i % 2 ? WHITE : RED, {
      rot: [0, 0, (i * Math.PI) / 4],
      at: [0, 0.55, 0],
      shade: 0.05,
    }),
  ),
];

/** One scallop: a flat dome with ridges fanning from its hinge. */
const shell = (x: number, z: number, r: number, turn: number, color: string) => {
  const parts = [
    paint(new THREE.SphereGeometry(r, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), color, { scale: [1, 0.45, 1] }),
    ...[-0.8, -0.4, 0, 0.4, 0.8].map((a) =>
      paint(pill(r * 0.06, r * 1.3, 6), WHITE, {
        rot: [HALF - 0.2, a, 0],
        at: [Math.sin(a) * r * 0.35, r * 0.38, Math.cos(a) * r * 0.35],
      }),
    ),
    paint(box(r * 0.7, r * 0.18, r * 0.3), color, { at: [0, r * 0.1, -r * 0.95] }),
  ];
  parts.forEach((part) => part.rotateY(turn).translate(x, 0, z));
  return parts;
};
const shellsParts = () => [
  ...shell(-0.22, 0.04, 0.16, 0.5, '#f9a8d4'),
  ...shell(0.12, -0.06, 0.13, -0.7, '#fdba74'),
  ...shell(0.3, 0.12, 0.09, 2.2, '#e9d5ff'),
  ...Array.from({ length: 5 }, (_, i) => {
    const a = (i / 5) * Math.PI * 2;
    return paint(new THREE.ConeGeometry(0.035, 0.13, 8), '#fb7185', {
      rot: [HALF, 0, -a],
      at: [-0.02 + Math.sin(a) * 0.065, 0.035, 0.18 + Math.cos(a) * 0.065],
    });
  }),
];

/** Striped beach chair and the pole of the umbrella; the canopy has its own fabric. */
const chairParts = () => [
  ...[-0.1, 0.04, 0.18].map((z, i) => paint(box(0.46, 0.04, 0.13), i % 2 ? WHITE : '#0ea5e9', { at: [-0.36, 0.26, z] })),
  ...[0, 1, 2].map((i) =>
    paint(box(0.46, 0.14, 0.04), i % 2 ? WHITE : '#0ea5e9', { rot: [-0.45, 0, 0], at: [-0.36, 0.33 + i * 0.13, -0.19 - i * 0.063] }),
  ),
  ...[-0.61, -0.11].flatMap((x) => [
    paint(box(0.05, 0.34, 0.05), WOOD, { rot: [0.45, 0, 0], at: [x, 0.14, 0.18] }),
    paint(box(0.05, 0.7, 0.05), WOOD, { rot: [-0.45, 0, 0], at: [x, 0.3, -0.18] }),
  ]),
  paint(cyl(0.025, 0.025, 1.5, 10), WHITE, { at: [0.2, 0.75, 0] }),
];

function umbrellaParts() {
  return Array.from({ length: 8 }, (_, i) =>
    paint(
      new THREE.ConeGeometry(0.5, 0.3, 2, 1, true, (i * Math.PI) / 4, Math.PI / 4),
      i % 2 ? WHITE : '#f97316',
      { at: [0.2, 1.47, 0], shade: 0.1 },
    ),
  ).concat(paint(ball(0.035, 8, 6), '#f97316', { at: [0.2, 1.62, 0] }));
}

/** The sailing boat that comes in: red hull, mast, white sail and pennant. */
function sailboatParts() {
  const sail = new THREE.Shape();
  sail.moveTo(0, 0);
  sail.lineTo(0.62, 0);
  sail.lineTo(0, 1.02);
  sail.closePath();
  return [
    ...hullParts(1.46, 0.72, RED, WHITE),
    paint(cyl(0.028, 0.032, 1.4, 10), DARK_WOOD, { at: [-0.08, 0.9, 0] }),
    paint(new THREE.ExtrudeGeometry(sail, { depth: 0.02, bevelEnabled: false }), WHITE, { at: [-0.04, 0.46, -0.01], shade: 0.08 }),
    paint(box(0.24, 0.12, 0.02), '#facc15', { at: [-0.22, 1.52, 0] }),
  ];
}

/** Keeper's beard, in the head's own coordinates (under the mouth and along the jaw). */
const beardParts = () => [
  paint(ball(0.085, 14, 10), '#e5e7eb', { scale: [1.15, 0.7, 0.7], at: [0, -0.11, 0.08] }),
  paint(ball(0.052, 12, 8), '#e5e7eb', { at: [0, -0.148, 0.08] }),
  ...[-1, 1].map((s) => paint(ball(0.04, 10, 8), '#e5e7eb', { scale: [0.8, 1.35, 1], at: [s * 0.1, -0.07, 0.075] })),
];

// ------------------------------------------------------------------ scenery (world coordinates)

/** Boards and mooring posts of a walkway. */
const walkway = ({ minX, maxX, minZ, maxZ }: Aabb) => {
  const boards = Math.round((maxZ - minZ) / 0.3);
  const depth = (maxZ - minZ) / boards;
  const x = (minX + maxX) / 2;
  return [
    ...Array.from({ length: boards }, (_, i) =>
      paint(box(maxX - minX + 0.16, 0.09, depth - 0.03), i % 2 ? WOOD : '#a76f45', { at: [x, -0.005, minZ + (i + 0.5) * depth] }),
    ),
    ...[minX - 0.06, maxX + 0.06].flatMap((px) =>
      [minZ + 0.1, (minZ + maxZ) / 2, maxZ - 0.1].map((pz) => paint(cyl(0.07, 0.08, 0.55, 10), DARK_WOOD, { at: [px, 0, pz] })),
    ),
  ];
};
const walkwayParts = () => [...walkway(NORTH_PIER), ...walkway(SOUTH_JETTY)];

/** The keeper's hut and the green patches under it and the palms. */
function sceneryParts() {
  const [hx, , hz] = HUT_AT;
  const gable = new THREE.Shape();
  gable.moveTo(-0.9, 0);
  gable.lineTo(0.9, 0);
  gable.lineTo(0, 0.55);
  gable.closePath();
  return [
    paint(rbox(1.5, 0.92, 1.1, 0.04), '#fdf6ea', { at: [hx, 0.46, hz] }),
    paint(new THREE.ExtrudeGeometry(gable, { depth: 1.3, bevelEnabled: false }), '#b4452f', { at: [hx, 0.9, hz - 0.65] }),
    paint(rbox(0.18, 0.4, 0.18, 0.02), '#8f98a3', { at: [hx - 0.4, 1.35, hz - 0.2] }),
    paint(rbox(0.34, 0.6, 0.06, 0.02), '#1e6f8f', { at: [hx + 0.32, 0.3, hz + 0.55] }),
    paint(ball(0.025, 8, 6), '#eab308', { at: [hx + 0.42, 0.3, hz + 0.59] }),
    paint(rbox(0.36, 0.3, 0.05, 0.02), DARK_WOOD, { at: [hx - 0.34, 0.55, hz + 0.55] }),
    paint(box(0.28, 0.22, 0.04), '#bae6fd', { at: [hx - 0.34, 0.55, hz + 0.57], shade: 0 }),
    ...[...PALMS.map(([x, z]) => [x, z, 0.55] as const), [hx, hz, 1.25] as const].map(([x, z, r]) =>
      paint(cyl(r, r, 0.012, 20), '#8fbf5a', { at: [x, 0.002, z], shade: 0 }),
    ),
  ];
}

// ------------------------------------------------------------------ instanced

/** A leaning, ringed trunk. */
const palmTrunkParts = () =>
  Array.from({ length: 6 }, (_, i) =>
    paint(cyl(0.085 - i * 0.006, 0.1 - i * 0.006, 0.34, 10), i % 2 ? '#a1754a' : '#8a603c', {
      rot: [0, 0, -0.05 * i],
      at: [0.0075 * i * i, 0.17 + i * 0.32, 0],
    }),
  );
const palmCrownParts = () => {
  const [x, y] = [0.2, 1.98];
  const leaves = Array.from({ length: 7 }, (_, i) => {
    const turn = (i / 7) * Math.PI * 2;
    const leaf = [
      paint(new THREE.ConeGeometry(0.15, 0.6, 4), LEAF, { scale: [1, 1, 0.22], rot: [HALF, 0, 0], at: [0, 0.02, 0.28] }),
      paint(new THREE.ConeGeometry(0.1, 0.45, 4), '#3fb568', { scale: [1, 1, 0.22], rot: [HALF + 0.55, 0, 0], at: [0, -0.1, 0.68] }),
    ];
    leaf.forEach((part) => part.rotateY(turn).translate(x, y, 0));
    return leaf;
  });
  return [...leaves.flat(), ...[-0.07, 0.07].map((dx) => paint(ball(0.08, 10, 8), '#6b4226', { at: [x + dx, y - 0.1, 0.06] }))];
};
const rockParts = () => [paint(new THREE.DodecahedronGeometry(0.4), '#9aa3ad', { scale: [1.15, 0.7, 1], at: [0, 0.08, 0], shade: 0.35 })];

/** Every merged, vertex-painted geometry of the island, by name. */
export const BEACH_GEOMETRY = {
  tower: towerParts,
  lampFrame: lampFrameParts,
  map: mapParts,
  sand: sandParts,
  wave: waveParts,
  ring: ringParts,
  shells: shellsParts,
  chair: chairParts,
  umbrella: umbrellaParts,
  sailboat: sailboatParts,
  beard: beardParts,
  walkway: walkwayParts,
  scenery: sceneryParts,
  palmTrunk: palmTrunkParts,
  palmCrown: palmCrownParts,
  rock: rockParts,
};

export const beachGeometry = (kind: keyof typeof BEACH_GEOMETRY) => once(`beach:${kind}`, () => merge(BEACH_GEOMETRY[kind]()));

/** One merged mesh, built once. Props never take taps: their Target's hit box does. */
export function BeachProp({ kind, ...props }: { kind: keyof typeof BEACH_GEOMETRY } & ThreeElements['mesh']) {
  return <mesh geometry={beachGeometry(kind)} material={toyMaterial()} castShadow receiveShadow raycast={noRaycast} {...props} />;
}

function Instances({ kind, at }: { kind: keyof typeof BEACH_GEOMETRY; at: readonly Vec3[] }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    // [x, z, scale], each turned a different way
    at.forEach(([x, z, scale], i) => {
      dummy.position.set(x, 0, z);
      dummy.rotation.y = i * 2.4;
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [at]);
  return <instancedMesh ref={ref} args={[beachGeometry(kind), toyMaterial(), at.length]} castShadow receiveShadow raycast={noRaycast} />;
}

export function BeachNature() {
  return (
    <>
      <BeachProp kind="scenery" />
      <Instances kind="palmTrunk" at={PALMS} />
      <Instances kind="palmCrown" at={PALMS} />
      <Instances kind="rock" at={ROCKS} />
    </>
  );
}

/** Umbrella canopy with the woven bump of the shop awnings. */
export function Umbrella() {
  const material = once(
    'beach:canopy',
    () =>
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        side: THREE.DoubleSide,
        roughness: 0.85,
        bumpMap: getCafeTextures().awningBump,
        bumpScale: 0.02,
      }),
  );
  return <mesh geometry={beachGeometry('umbrella')} material={material} castShadow raycast={noRaycast} />;
}

/** The wave swells and rolls. */
export function Wave() {
  const ref = useRef<THREE.Group>(null);
  useMapFrame(({ clock }) => {
    if (!ref.current) return;
    const swell = Math.sin(clock.elapsedTime * 2.2);
    ref.current.scale.y = 1 + swell * 0.22;
    ref.current.position.z = swell * 0.07;
  });
  return (
    <group ref={ref}>
      <BeachProp kind="wave" />
    </group>
  );
}

/** The sailing boat waits far out and glides closer when the visit moves it. */
export function Sailboat({ spot }: { spot: keyof typeof SAILBOAT_SPOTS }) {
  const ref = useRef<THREE.Group>(null);
  const [x, , z] = SAILBOAT_SPOTS[spot].at;
  // The base ContactShadows re-captures on the first frame after any re-render, and would leave the boat's
  // shadow on the sea after it sails on: stay hidden for that frame (it runs before ours).
  useLayoutEffect(() => {
    if (ref.current) ref.current.visible = false;
  });
  useMapFrame(({ clock }, delta) => {
    const boat = ref.current;
    if (!boat) return;
    boat.visible = true;
    const dt = Math.min(delta, 0.05);
    boat.position.x = THREE.MathUtils.damp(boat.position.x, x, 2, dt);
    boat.position.z = THREE.MathUtils.damp(boat.position.z, z, 2, dt);
    boat.position.y = SAILBOAT_SPOTS.far.at[1] + Math.sin(clock.elapsedTime * 1.4) * 0.03;
    boat.rotation.z = Math.sin(clock.elapsedTime * 1.1) * 0.04;
  });
  return (
    // a constant position: a re-render must not send the boat back to where it started
    <group ref={ref} position={SAILBOAT_SPOTS.far.at}>
      <BeachProp kind="sailboat" />
    </group>
  );
}

/** Lantern room: once lit, the glass dome glows past the bloom threshold, turns, and throws two soft beams. */
export function LighthouseLamp({ lit }: { lit: boolean }) {
  const turnRef = useRef<THREE.Group>(null);
  const beamRef = useRef<THREE.Group>(null);
  // same as the boat: keep the beam out of the ContactShadows capture that follows a re-render
  useLayoutEffect(() => {
    if (beamRef.current) beamRef.current.visible = false;
  });
  useMapFrame((_, delta) => {
    if (beamRef.current) beamRef.current.visible = lit;
    if (!lit) return;
    const dt = Math.min(delta, 0.05);
    if (turnRef.current) turnRef.current.rotation.y += dt * 0.7;
    if (beamRef.current) beamRef.current.rotation.y += dt * 0.7;
  });

  const glass = lit
    ? once('beach:lamp:on', () => new THREE.MeshStandardMaterial({ color: '#fff3c4', emissive: '#ffcc55', emissiveIntensity: 2.6 }))
    : once('beach:lamp:off', () => new THREE.MeshStandardMaterial({ color: '#9fc4d6', roughness: 0.15, metalness: 0.2 }));
  const lantern = once('beach:lamp:lantern', () => new THREE.CylinderGeometry(0.28, 0.28, 0.44, 12));
  const dome = once('beach:lamp:dome', () => new THREE.SphereGeometry(0.35, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2));
  const beam = once('beach:beam', () =>
    // apex at the lamp, opening towards +x and tipped a little down to the sea
    new THREE.ConeGeometry(0.75, 6.5, 20, 1, true).translate(0, -3.25, 0).rotateZ(HALF - 0.16),
  );
  const light = once(
    'beach:beam:material',
    () =>
      new THREE.MeshBasicMaterial({
        color: '#ffe9a3',
        transparent: true,
        opacity: 0.17,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      }),
  );
  return (
    <>
      <group ref={turnRef}>
        <mesh geometry={lantern} material={glass} position={[0, 3.18, 0]} raycast={noRaycast} />
        <mesh geometry={dome} material={glass} position={[0, 3.44, 0]} raycast={noRaycast} />
        <BeachProp kind="lampFrame" />
      </group>
      <group ref={beamRef} position={[0, BEAM_Y, 0]} visible={false}>
        {[0, Math.PI].map((turn) => (
          <mesh key={turn} geometry={beam} material={light} rotation={[0, turn, 0]} raycast={noRaycast} />
        ))}
      </group>
    </>
  );
}

/** A mesh beard that breathes with the humanoid's head (same idle motion as StylizedHumanoid). */
export function Beard({ at, scale, blinkOffset }: { at: [number, number, number]; scale: number; blinkOffset: number }) {
  const rootRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  useMapFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (rootRef.current) {
      rootRef.current.position.y = Math.sin(t * 2.1 + blinkOffset) * 0.011;
      rootRef.current.rotation.z = Math.sin(t * 1.05 + blinkOffset) * 0.018;
    }
    if (headRef.current) headRef.current.rotation.y = Math.sin(t * 0.85 + blinkOffset) * 0.06;
  });
  return (
    <group position={at} scale={scale}>
      <group ref={rootRef}>
        <group ref={headRef} position={[0, 0.68, 0]}>
          <BeachProp kind="beard" />
        </group>
      </group>
    </group>
  );
}

export const KEEPER = { ...BEACH_TARGETS.keeper, scale: 1.3, blinkOffset: 3 };
