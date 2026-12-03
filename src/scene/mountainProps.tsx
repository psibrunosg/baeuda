import { useLayoutEffect, useRef } from 'react';
import { type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createFlameGeometry } from './cafeGeometries';
import { getCafeTextures } from './cafeTextures';
import { useMapFrame } from './mapVisibility';
import { Sign, signTexture, write } from './maps/stationSigns';
import {
  MOUNTAIN_CAVE_MOUTH,
  MOUNTAIN_CLIFF_Z,
  MOUNTAIN_DECK,
  MOUNTAIN_PINES,
  MOUNTAIN_ROCKS,
  MOUNTAIN_TOWN_DOOR,
} from './mountainLayout';
import { box, cyl, lathe, merge, once, paint, rbox, ring, toyMaterial, type Vec3 } from './toyKit';

const noRaycast = () => null;
const HALF = Math.PI / 2;
const WOOD = '#8a5a35';
const DARK_WOOD = '#5b3a24';
const STONE = '#9aa3ad';
const SNOW = '#f8fafc';
const INK = '#1f2937';
const RED = '#c2410c';
/** Depth of the valley floor. The cliff edge hides the first ~2.5 m of it, so the view starts around z -5.5. */
const VALLEY_Y = -2.5;

// ------------------------------------------------------------------ props (local coordinates)

const signParts = () => [
  paint(cyl(0.06, 0.08, 1.4, 8), DARK_WOOD, { at: [0, 0.7, 0] }),
  // two arrow boards: a plank with a point at one end
  ...(
    [
      [1.18, 1, 0.07],
      [0.82, -1, -0.07],
    ] as const
  ).flatMap(([y, side, x]) => [
    paint(box(0.86, 0.26, 0.07), WOOD, { at: [x, y, 0.07] }),
    paint(cyl(0.15, 0.15, 0.07, 3), WOOD, { rot: [HALF, side * HALF, 0], at: [x + side * 0.49, y, 0.07] }),
  ]),
];

const cabinParts = () => [
  paint(box(2.1, 1.0, 1.4), WOOD, { at: [0, 0.5, 0] }),
  // log courses on the front and the corners
  ...[0.12, 0.38, 0.64, 0.9].map((y) => paint(cyl(0.09, 0.09, 2.24, 8), '#9b683d', { rot: [0, 0, HALF], at: [0, y, 0.7] })),
  paint(box(0.42, 0.7, 0.06), DARK_WOOD, { at: [-0.45, 0.36, 0.79] }),
  paint(box(0.5, 0.4, 0.06), SNOW, { at: [0.45, 0.56, 0.79] }),
  paint(box(0.4, 0.3, 0.02), '#fcd34d', { at: [0.45, 0.56, 0.825], shade: 0 }),
  // steep roof with snow along the ridge, and the chimney
  ...[-1, 1].map((side) => paint(box(2.4, 0.1, 1.05), '#7f2d1d', { rot: [side * 0.72, 0, 0], at: [0, 1.32, side * 0.39] })),
  ...[-1, 1].map((side) => paint(box(2.42, 0.07, 0.42), SNOW, { rot: [side * 0.72, 0, 0], at: [0, 1.63, side * 0.17] })),
  paint(box(2.0, 0.34, 0.9), WOOD, { at: [0, 1.14, 0] }),
  paint(box(0.3, 0.75, 0.3), STONE, { at: [0.65, 1.52, -0.3] }),
  paint(box(0.38, 0.08, 0.38), INK, { at: [0.65, 1.91, -0.3] }),
];

const campfireParts = () => [
  ...Array.from({ length: 9 }, (_, i) => {
    const a = (i / 9) * Math.PI * 2;
    return paint(new THREE.DodecahedronGeometry(0.12), STONE, { at: [Math.cos(a) * 0.38, 0.07, Math.sin(a) * 0.38], rot: [a, a * 2, 0] });
  }),
  ...[0, 1, 2].map((i) => paint(cyl(0.065, 0.065, 0.56, 8), DARK_WOOD, { rot: [0, (i * Math.PI) / 3, HALF], at: [0, 0.07 + i * 0.015, 0] })),
];

const backpackParts = () => [
  paint(rbox(0.46, 0.56, 0.28, 0.1, 2), RED, { at: [-0.14, 0.3, 0] }),
  paint(rbox(0.48, 0.18, 0.3, 0.06), '#9a3412', { at: [-0.14, 0.54, 0] }),
  paint(rbox(0.32, 0.24, 0.1, 0.04), '#9a3412', { at: [-0.14, 0.2, 0.17] }),
  paint(ring(0.1, 0.022, Math.PI, 10), INK, { at: [-0.14, 0.61, 0] }),
  // bedroll on top
  paint(cyl(0.09, 0.09, 0.5, 12), '#2f6f4f', { rot: [0, 0, HALF], at: [-0.14, 0.7, -0.04] }),
  // the water bottle beside it
  paint(cyl(0.11, 0.11, 0.34, 14), '#64748b', { at: [0.28, 0.17, 0.08] }),
  paint(cyl(0.045, 0.06, 0.08, 10), INK, { at: [0.28, 0.38, 0.08] }),
];

/** Post of the panoramic binoculars; the brass is apart, with its own material. */
const standParts = () => [
  paint(cyl(0.2, 0.24, 0.07, 16), INK, { at: [0, 0.035, 0] }),
  paint(cyl(0.045, 0.06, 0.95, 10), '#475569', { at: [0, 0.54, 0] }),
];

const TUBE: ReadonlyArray<readonly [number, number]> = [
  [0, -0.24], [0.085, -0.24], [0.085, -0.17], [0.062, -0.15], [0.062, 0.1], [0.095, 0.15], [0.095, 0.24], [0, 0.24],
];

const brassGeometry = () =>
  once('mountain:brass', () =>
    // paint() only to un-index the parts so they merge; the brass material ignores the vertex colours
    merge(
      [
        // lathes turn around y: lay them flat, looking north into the valley
        ...[-0.11, 0.11].map((x) => lathe(TUBE, 16).rotateX(-HALF - 0.12).translate(x, 1.14, 0)),
        box(0.2, 0.06, 0.12).translate(0, 1.14, 0),
        cyl(0.05, 0.05, 0.12, 10).translate(0, 1.05, 0),
      ].map((g) => paint(g, '#ffffff')),
    ),
  );

const brassMaterial = () =>
  once('mountain:brassMaterial', () => new THREE.MeshStandardMaterial({ color: '#d4a348', metalness: 0.7, roughness: 0.28 }));

/** Faceted cone with a snow cap, standing on the valley floor. */
const peak = (x: number, z: number, radius: number, height: number, color: string) =>
  (
    [
      [radius, height, 0, color],
      [radius * 0.42, height * 0.4, height * 0.61, SNOW],
    ] as const
  ).map(([r, h, lift, tint]) => {
    const indexed = new THREE.ConeGeometry(r, h, 7);
    const cone = indexed.toNonIndexed();
    indexed.dispose();
    cone.computeVertexNormals();
    return paint(cone, tint, { at: [x, VALLEY_Y + lift + h / 2, z], shade: 0.1 });
  });

/** Everything far below or beyond the walkable ground: peaks, a lake and a tiny village in the view. */
const sceneryParts = () => [
  // low summits, seen from above: the learner is high up
  ...peak(-4.6, -8.4, 2.2, 1.9, '#64748b'),
  ...peak(5.0, -8.8, 2.4, 1.9, '#5b6b80'),
  ...peak(-11, -9, 3.2, 3.6, '#6b7a90'),
  ...peak(11.5, -9.5, 3.4, 3.4, '#64748b'),
  // the great peak behind everything
  ...peak(0.5, -17, 6.5, 8.5, '#55657c'),
  ...peak(-9, -16, 4.8, 6.4, '#6b7a90'),
  ...peak(9.5, -16.5, 5.0, 6.8, '#64748b'),
  paint(cyl(1.2, 1.2, 0.04, 20), '#38bdf8', { at: [0.4, VALLEY_Y + 0.03, -7.8], scale: [1.3, 1, 0.8], shade: 0 }),
  ...(
    [
      [-1.6, -6.4], [-0.9, -6.0], [1.4, -6.1], [2.2, -6.8], [-2.0, -7.3],
    ] as const
  ).flatMap(([x, z]) => [
    paint(box(0.28, 0.22, 0.24), '#fde8c8', { at: [x, VALLEY_Y + 0.11, z] }),
    paint(cyl(0, 0.24, 0.16, 4), RED, { rot: [0, Math.PI / 4, 0], at: [x, VALLEY_Y + 0.3, z] }),
  ]),
];

const caveParts = () => [
  ...(
    [
      [-1.05, 0.55, -0.1, 0.75], [1.05, 0.5, -0.1, 0.72], [-0.6, 1.3, -0.15, 0.62], [0.6, 1.35, -0.15, 0.6], [0, 1.65, -0.2, 0.68],
      [0, 0.7, -0.5, 0.85],
    ] as const
  ).map(([x, y, z, r], i) => paint(new THREE.DodecahedronGeometry(r), i % 2 ? '#7c8591' : '#6b7280', { at: [x, y, z], rot: [i, i * 1.7, 0] })),
  // the dark mouth, facing south
  paint(cyl(0.55, 0.55, 0.1, 16), '#0b1020', { rot: [HALF, 0, 0], at: [0, 0.45, 0.4], scale: [1, 1.35, 1], shade: 0 }),
];

const railParts = () => {
  const { minX, maxX, minZ } = MOUNTAIN_DECK;
  const sideEnd = -1.45;
  const posts: [number, number][] = [
    ...[minX, -1, 0, 1, maxX].map((x): [number, number] => [x, minZ]),
    [minX, -2.15], [minX, sideEnd], [maxX, -2.15], [maxX, sideEnd],
  ];
  return [
    ...posts.map(([x, z]) => paint(box(0.09, 0.62, 0.09), DARK_WOOD, { at: [x, 0.31, z] })),
    paint(box(maxX - minX + 0.1, 0.08, 0.1), WOOD, { at: [0, 0.64, minZ] }),
    ...[minX, maxX].map((x) => paint(box(0.1, 0.08, sideEnd - minZ), WOOD, { at: [x, 0.64, (sideEnd + minZ) / 2] })),
    // the pole of the wind flag
    paint(cyl(0.025, 0.025, 1.1, 8), INK, { at: [maxX, 1.1, minZ] }),
  ];
};

/** Compass rose that marks the viewpoint on the deck floor. */
const compassParts = () => [
  paint(cyl(0.42, 0.42, 0.012, 24), '#fde8c8', { at: [0, 0.006, 0], shade: 0 }),
  ...[0, 1].map((i) => paint(box(0.08, 0.014, 0.66), i ? DARK_WOOD : RED, { rot: [0, i * HALF, 0], at: [0, 0.008 + i * 0.002, 0], shade: 0 })),
];

export const MOUNTAIN_GEOMETRY = {
  sign: signParts,
  cabin: cabinParts,
  campfire: campfireParts,
  backpack: backpackParts,
  stand: standParts,
  scenery: sceneryParts,
  cave: caveParts,
  rails: railParts,
  compass: compassParts,
} as const;

const geometryOf = (kind: keyof typeof MOUNTAIN_GEOMETRY) => once(`mountain:${kind}`, () => merge(MOUNTAIN_GEOMETRY[kind]()));

export function MountainProp({ kind, position }: { kind: keyof typeof MOUNTAIN_GEOMETRY; position?: Vec3 }) {
  return <mesh geometry={geometryOf(kind)} material={toyMaterial()} position={position as [number, number, number]} castShadow receiveShadow />;
}

export function Binoculars() {
  return (
    <>
      <MountainProp kind="stand" />
      <mesh geometry={brassGeometry()} material={brassMaterial()} castShadow />
    </>
  );
}

export function TrailSign() {
  const board = (name: string, text: string) =>
    signTexture(name, 256, 64, (c) => {
      c.fillStyle = WOOD;
      c.fillRect(0, 0, 256, 64);
      write(c, text, 128, 34, 34, '#fff7e6');
    });
  return (
    <>
      <MountainProp kind="sign" />
      <Sign texture={board('mountain:trail', 'TRAIL ↑')} size={[0.8, 0.2]} fallback={WOOD} position={[0.07, 1.18, 0.11]} />
      <Sign texture={board('mountain:view', '← VIEW')} size={[0.8, 0.2]} fallback={WOOD} position={[-0.07, 0.82, 0.11]} />
    </>
  );
}

/** Above the Bloom threshold (1.08): only the fire glows. */
const flameMaterial = (name: string, color: string, intensity: number) =>
  once(`mountain:${name}`, () => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity, toneMapped: false }));

export function Campfire() {
  const flames = useRef<THREE.Group>(null);
  const flame = once('mountain:flame', createFlameGeometry);
  useMapFrame(({ clock }) => {
    const t = clock.elapsedTime;
    flames.current?.scale.set(1 + Math.sin(t * 11) * 0.06, 1 + Math.sin(t * 8) * 0.12 + Math.sin(t * 17) * 0.06, 1);
  });
  return (
    <>
      <MountainProp kind="campfire" />
      <mesh position={[0, 0.035, 0]} rotation={[-HALF, 0, 0]} material={flameMaterial('ember', '#c2410c', 1.4)}>
        <circleGeometry args={[0.28, 18]} />
      </mesh>
      <group ref={flames} position={[0, 0.1, 0]}>
        <mesh geometry={flame} material={flameMaterial('outerFlame', '#f97316', 1.6)} position={[0, 0.2, 0]} scale={1.6} />
        <mesh geometry={flame} material={flameMaterial('innerFlame', '#fde047', 1.9)} position={[0.07, 0.15, 0.12]} scale={1.0} />
      </group>
    </>
  );
}

/** The pennant that shows it is windy up here. */
export function WindFlag() {
  const ref = useRef<THREE.Group>(null);
  useMapFrame(({ clock }) => {
    if (ref.current) ref.current.rotation.y = Math.sin(clock.elapsedTime * 5) * 0.28;
  });
  return (
    <group ref={ref} position={[MOUNTAIN_DECK.maxX, 1.5, MOUNTAIN_DECK.minZ]}>
      <mesh position={[-0.26, 0, 0]} rotation={[0, 0, HALF]} scale={[1, 1, 0.12]} raycast={noRaycast}>
        <coneGeometry args={[0.15, 0.5, 4]} />
        <meshStandardMaterial color="#ef4444" roughness={0.7} />
      </mesh>
    </group>
  );
}

// ------------------------------------------------------------------ repeated and ground pieces

const pineGeometry = () =>
  once('mountain:pine', () =>
    merge([
      paint(cyl(0.09, 0.13, 0.5, 7), DARK_WOOD, { at: [0, 0.25, 0] }),
      paint(cyl(0, 0.62, 0.75, 8), '#1f5a45', { at: [0, 0.75, 0], shade: 0.3 }),
      paint(cyl(0, 0.48, 0.65, 8), '#276b52', { at: [0, 1.15, 0], shade: 0.3 }),
      paint(cyl(0, 0.32, 0.55, 8), '#3a7f66', { at: [0, 1.52, 0], shade: 0.3 }),
      paint(cyl(0, 0.11, 0.18, 8), SNOW, { at: [0, 1.75, 0], shade: 0 }),
    ]),
  );

const rockGeometry = () => once('mountain:rock', () => paint(new THREE.DodecahedronGeometry(0.45), STONE, { scale: [1.15, 0.75, 1], at: [0, 0.22, 0], shade: 0.35 }));

/** Tiny pines down in the valley share the draw call of the big ones. */
const VALLEY_PINES: readonly (readonly [number, number, number])[] = [
  [-3.0, -5.8, 0.4], [-2.6, -6.6, 0.35], [-0.2, -6.7, 0.3], [0.6, -6.0, 0.4], [3.0, -5.8, 0.35], [3.4, -7.4, 0.45],
  [-6.4, -6.0, 0.6], [-7.6, -7.4, 0.5], [7.0, -6.2, 0.6], [8.2, -7.8, 0.5], [2.2, -9.0, 0.4], [-1.4, -9.2, 0.45],
];

function Scatter({ geometry, spots }: { geometry: THREE.BufferGeometry; spots: readonly (readonly [number, number, number, number?])[] }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    spots.forEach(([x, z, s, y = 0], i) => {
      dummy.position.set(x, y, z);
      dummy.rotation.y = i * 2.4;
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [spots]);
  return <instancedMesh ref={ref} args={[geometry, toyMaterial(), spots.length]} castShadow receiveShadow raycast={noRaycast} />;
}

const PINE_SPOTS = [...MOUNTAIN_PINES, ...VALLEY_PINES.map(([x, z, s]) => [x, z, s, VALLEY_Y] as const)];

/** Corners of the zig-zag, from the foot of the trail up to the deck. */
const TRAIL: readonly (readonly [number, number])[] = [
  [0, 8.4], [1.1, 6.6], [-0.7, 4.6], [0.9, 2.2], [0, 0],
];

/** Flat stone slabs, whiter the higher they get. */
const trailGeometry = () =>
  once('mountain:trail', () => {
    const slabs: THREE.BufferGeometry[] = [];
    const low = new THREE.Color('#b9a58c');
    const high = new THREE.Color('#eef2f7');
    TRAIL.slice(1).forEach(([x, z], i) => {
      const [px, pz] = TRAIL[i];
      const count = Math.ceil(Math.hypot(x - px, z - pz) / 0.5);
      const yaw = Math.atan2(x - px, z - pz);
      for (let j = 0; j < count; j++) {
        const t = (j + 0.5) / count;
        const color = low.clone().lerp(high, (i + t) / (TRAIL.length - 1));
        slabs.push(
          paint(box(0.78 - (j % 2) * 0.14, 0.05, 0.4), color, {
            rot: [0, yaw + (j % 3) * 0.07 - 0.07, 0],
            at: [px + (x - px) * t, 0.025, pz + (z - pz) * t],
            shade: 0.25,
          }),
        );
      }
    });
    return merge(slabs);
  });

const deckGeometry = () =>
  once('mountain:deck', () => {
    const { minX, maxX, minZ, maxZ } = MOUNTAIN_DECK;
    const count = 9;
    const depth = (maxZ - minZ) / count;
    const planks = Array.from({ length: count }, (_, i) =>
      box(maxX - minX, 0.045, depth - 0.025).translate((minX + maxX) / 2, 0.025, minZ + depth * (i + 0.5)),
    );
    const merged = mergeGeometries(planks)!;
    planks.forEach((p) => p.dispose());
    return merged;
  });

const mapMaterial = (name: string, map: () => THREE.Texture | null, vertexColors: boolean) =>
  once(`mountain:${name}`, () => new THREE.MeshStandardMaterial({ map: map(), vertexColors, roughness: 0.85 }));

const MIST: readonly (readonly [number, number, number, number])[] = [
  // x, y, z, size
  [-6.5, -1.3, -5.6, 1.3], [-3.2, -1.6, -5.4, 0.9], [3.4, -1.5, -8.4, 1.2], [6.8, -1.1, -6.4, 1.4], [-3.0, -1.2, -10.5, 1.8],
  [4.4, -0.8, -11.5, 2.0], [-10.5, -1.0, -7.2, 1.5], [11, -1.3, -6.8, 1.3],
];

/** Soft local mist over the valley; the global fog of the game is left alone. */
function Mist() {
  const group = useRef<THREE.Group>(null);
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    MIST.forEach(([x, y, z, s], i) => {
      dummy.position.set(x, y, z);
      dummy.scale.set(s * 1.8, s * 0.28, s * 0.8);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, []);
  useMapFrame(({ clock }) => {
    if (group.current) group.current.position.x = Math.sin(clock.elapsedTime * 0.14) * 0.9;
  });
  return (
    <group ref={group}>
      <instancedMesh ref={ref} args={[undefined, undefined, MIST.length]} raycast={noRaycast}>
        <sphereGeometry args={[1, 12, 8]} />
        <meshBasicMaterial color="#f1f5f9" transparent opacity={0.32} depthWrite={false} />
      </instancedMesh>
    </group>
  );
}

export function MountainStructure({ onGroundClick }: { onGroundClick: (e: ThreeEvent<MouseEvent>) => void }) {
  const textures = getCafeTextures();
  const [caveX, , caveZ] = MOUNTAIN_CAVE_MOUTH.position;
  return (
    <>
      {/* The high ground ends in a cliff; the valley lies far below */}
      <mesh position={[0, VALLEY_Y / 2, MOUNTAIN_CLIFF_Z + 10]} receiveShadow onClick={onGroundClick}>
        <boxGeometry args={[48, -VALLEY_Y, 20]} />
        <meshStandardMaterial color="#8ea683" bumpMap={textures.clayBump} bumpScale={0.02} roughness={0.95} />
      </mesh>
      <mesh position={[0, VALLEY_Y - 0.25, MOUNTAIN_CLIFF_Z - 13]}>
        <boxGeometry args={[56, 0.5, 26]} />
        <meshStandardMaterial color="#5f8478" roughness={0.95} />
      </mesh>
      <MountainProp kind="scenery" />
      <Mist />

      <mesh geometry={trailGeometry()} material={mapMaterial('slabs', () => textures.cobblestoneColor, true)} receiveShadow onClick={onGroundClick} />
      <mesh geometry={deckGeometry()} material={mapMaterial('planks', () => textures.darkWoodColor, false)} receiveShadow onClick={onGroundClick} />
      <MountainProp kind="rails" />
      <WindFlag />

      <Scatter geometry={pineGeometry()} spots={PINE_SPOTS} />
      <Scatter geometry={rockGeometry()} spots={MOUNTAIN_ROCKS} />
      <MountainProp kind="cave" position={[caveX, 0, caveZ]} />
    </>
  );
}

// ------------------------------------------------------------------ the foot of the trail, in town

const gateParts = () => [
  ...[-0.72, 0.72].map((x) => paint(box(0.14, 1.2, 0.14), DARK_WOOD, { at: [x, 0.6, 0] })),
  paint(box(1.72, 0.36, 0.1), WOOD, { at: [0, 1.28, 0] }),
  // a little snowy peak behind the board top, so the camera does not see it over the letters
  paint(cyl(0, 0.2, 0.32, 6), '#64748b', { at: [0, 1.62, -0.12] }),
  paint(cyl(0, 0.09, 0.14, 6), SNOW, { at: [0, 1.72, -0.12], shade: 0 }),
  ...[-1.05, 1.05].map((x, i) => paint(new THREE.DodecahedronGeometry(0.22), STONE, { at: [x, 0.14, 0.1], rot: [i, i + 1, 0] })),
];

/** Wooden trail arch behind the town portal. Decoration only: no collider. */
export function MountainTownGate() {
  const [x, , z] = MOUNTAIN_TOWN_DOOR.position;
  const texture = signTexture('mountain:town', 512, 96, (c) => {
    c.fillStyle = WOOD;
    c.fillRect(0, 0, 512, 96);
    write(c, 'MISTY PEAK ↑', 256, 50, 56, '#fff7e6');
  });
  return (
    <group position={[x, 0.04, z - 0.55]}>
      <mesh geometry={once('mountain:townGate', () => merge(gateParts()))} material={toyMaterial()} castShadow />
      <Sign texture={texture} size={[1.6, 0.3]} fallback={WOOD} position={[0, 1.28, 0.056]} />
    </group>
  );
}
