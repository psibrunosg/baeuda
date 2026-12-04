import { useLayoutEffect, useRef } from 'react';
import { type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { CAMP_BUSHES, CAMP_PINES, CAMP_ROCKS, CAMP_SHORE_Z, CAMPSITE_TOWN_DOOR } from './campsiteLayout';
import { useMapFrame } from './mapVisibility';
import { Sign, signTexture, write } from './maps/stationSigns';
import { Campfire, MountainProp } from './mountainProps';
import { hullParts } from './rowboat';
import { box, cyl, merge, once, paint, pill, rbox, ring, toyMaterial } from './toyKit';
import { bushGeometry } from './toyProps';

const noRaycast = () => null;
const HALF = Math.PI / 2;
const WOOD = '#8a5a35';
const DARK_WOOD = '#5b3a24';
const CANVAS = '#d97706';
const BRASS = '#d4a348';
const INK = '#1f2937';

// ------------------------------------------------------------------ props (local coordinates)

/** A triangular prism of radius `r` and length `d` along z, apex up, with flat faces. */
export function prism(r: number, d: number): THREE.BufferGeometry {
  const geometry = cyl(r, r, d, 3).rotateX(-HALF).toNonIndexed();
  geometry.computeVertexNormals();
  return geometry;
}

const TENT_R = 0.8;
const tentParts = () => [
  paint(prism(TENT_R, 1.2), CANVAS, { at: [0, TENT_R / 2, 0] }),
  // the open door, the ridge pole and the ground sheet
  paint(prism(0.56, 0.02), '#451a03', { at: [0, 0.28, 0.6], shade: 0 }),
  paint(cyl(0.025, 0.025, 1.34, 8), DARK_WOOD, { rot: [HALF, 0, 0], at: [0, TENT_R * 1.5, 0] }),
  paint(box(1.5, 0.03, 1.28), '#7c2d12', { at: [0, 0.015, 0] }),
];

/** Lies along x, pillow at the west end. */
const bagParts = () => [
  paint(pill(0.22, 0.6), '#2563eb', { rot: [0, 0, HALF], scale: [1, 0.55, 1], at: [0.04, 0.13, 0] }),
  paint(rbox(0.26, 0.12, 0.34, 0.05, 2), '#f8fafc', { at: [-0.37, 0.2, 0] }),
  ...[-0.04, 0.22].map((x) => paint(box(0.05, 0.04, 0.45), '#facc15', { at: [x, 0.24, 0], shade: 0 })),
];

const stump = (h: number) => paint(cyl(0.2, 0.24, h, 10), WOOD, { at: [0, h / 2, 0] });

const flashlightParts = () => [
  stump(0.35),
  paint(cyl(0.075, 0.075, 0.38, 12), '#dc2626', { rot: [0, 0, HALF], at: [-0.04, 0.44, 0] }),
  paint(cyl(0.13, 0.08, 0.14, 14), '#334155', { rot: [0, 0, -HALF], at: [0.22, 0.44, 0] }),
  paint(box(0.09, 0.03, 0.05), INK, { at: [-0.06, 0.525, 0], shade: 0 }),
];

const lanternParts = () => [
  stump(0.28),
  paint(cyl(0.15, 0.17, 0.07, 14), BRASS, { at: [0, 0.32, 0] }),
  paint(cyl(0.1, 0.1, 0.24, 14), '#fef3c7', { at: [0, 0.475, 0], shade: 0 }),
  ...[0, 1, 2, 3].map((i) =>
    paint(box(0.018, 0.25, 0.018), BRASS, { at: [Math.cos(i * HALF) * 0.11, 0.475, Math.sin(i * HALF) * 0.11] }),
  ),
  paint(cyl(0.05, 0.16, 0.1, 14), BRASS, { at: [0, 0.65, 0] }),
  paint(ring(0.1, 0.014, Math.PI, 12), BRASS, { at: [0, 0.68, 0] }),
];

const canoeParts = () => [
  ...hullParts(1.9, 0.56, '#b91c1c', '#fde68a'),
  ...[-0.45, 0.4].map((x) => paint(box(0.1, 0.035, 0.46), WOOD, { at: [x, 0.27, 0] })),
  paint(cyl(0.018, 0.018, 1.1, 8), '#d9a066', { rot: [0, 0.2, HALF], at: [0, 0.36, 0] }),
  paint(box(0.24, 0.02, 0.12), '#d9a066', { rot: [0, 0.2, 0], at: [0.6, 0.36, -0.122] }),
];

const log = (length: number, at: [number, number, number], yaw: number) => [
  paint(cyl(0.14, 0.14, length, 10), DARK_WOOD, { rot: [0, yaw, HALF], at }),
  paint(cyl(0.105, 0.105, length + 0.01, 10), '#d9a066', { rot: [0, yaw, HALF], at, shade: 0 }),
];

/** Two logs to sit on, east and north of the fire (local to the campfire). */
const seatParts = () => [...log(0.9, [0.9, 0.14, 0], HALF), ...log(0.9, [0, 0.14, -0.92], 0)];

export const CAMP_GEOMETRY = {
  tent: tentParts,
  bag: bagParts,
  flashlight: flashlightParts,
  lantern: lanternParts,
  canoe: canoeParts,
  seats: seatParts,
} as const;

const geometryOf = (kind: keyof typeof CAMP_GEOMETRY) => once(`camp:${kind}`, () => merge(CAMP_GEOMETRY[kind]()));

export function CampProp({ kind }: { kind: keyof typeof CAMP_GEOMETRY }) {
  return <mesh geometry={geometryOf(kind)} material={toyMaterial()} castShadow receiveShadow />;
}

/** Above the Bloom threshold (1.08), so a lit thing glows. */
const glow = (name: string, color: string, intensity: number) =>
  once(`camp:${name}`, () => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity, toneMapped: false }));

export function Flashlight({ on }: { on: boolean }) {
  // turned south-east so the camera sees the lens
  return (
    <group rotation={[0, -0.9, 0]}>
      <CampProp kind="flashlight" />
      <mesh position={[0.295, 0.44, 0]} rotation={[0, HALF, 0]} material={on ? glow('beam', '#fef08a', 1.8) : glow('lens', '#cbd5e1', 0.15)}>
        <circleGeometry args={[0.11, 16]} />
      </mesh>
    </group>
  );
}

/** Cold stones and wood until the learner lights it. */
export function CampsiteFire({ lit }: { lit: boolean }) {
  return (
    <>
      {lit ? <Campfire /> : <MountainProp kind="campfire" />}
      <CampProp kind="seats" />
    </>
  );
}

/** An anchored canoe, rocking by the shore. */
export function Canoe() {
  const ref = useRef<THREE.Group>(null);
  useMapFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime;
    ref.current.position.y = Math.sin(t * 1.6) * 0.02;
    ref.current.rotation.x = Math.sin(t * 1.3) * 0.05;
  });
  return (
    <group ref={ref}>
      <CampProp kind="canoe" />
    </group>
  );
}

function Board({ text, position }: { text: string; position: [number, number, number] }) {
  const texture = signTexture(`camp:${text}`, 256, 64, (c) => {
    c.fillStyle = WOOD;
    c.fillRect(0, 0, 256, 64);
    write(c, text, 128, 34, 34, '#fff7e6');
  });
  return <Sign texture={texture} size={[0.8, 0.2]} fallback={WOOD} position={position} />;
}

export function CampSign() {
  return (
    <>
      <MountainProp kind="sign" />
      <Board text="FOREST ↑" position={[0.07, 1.18, 0.11]} />
      <Board text="← TRAIL" position={[-0.07, 0.82, 0.11]} />
    </>
  );
}

// ------------------------------------------------------------------ the lake and its stars

/** [x, z]: on the water around the lake target, clear of the canoe. */
const STARS: readonly (readonly [number, number])[] = [
  [-2.6, -2.5], [-2.0, -3.2], [-1.5, -2.3], [-1.1, -2.9], [-0.7, -2.4], [-0.3, -3.4], [0.0, -2.7], [0.5, -2.2],
  [0.8, -3.1], [-1.7, -3.8], [0.2, -4.0], [1.2, -3.7], [-2.9, -3.6], [2.6, -3.4],
];

const starGeometry = () => once('camp:star', () => new THREE.OctahedronGeometry(0.07).scale(1, 0.25, 1));
const starMaterial = () =>
  once('camp:starMaterial', () => new THREE.MeshBasicMaterial({ color: new THREE.Color('#fef9c3').multiplyScalar(2), toneMapped: false }));

/** The stars the guide saw: they twinkle on the water once the fire is lit. */
export function LakeStars() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const dummy = useRef(new THREE.Object3D());
  useMapFrame(({ clock }) => {
    const mesh = ref.current;
    if (!mesh) return;
    STARS.forEach(([x, z], i) => {
      dummy.current.position.set(x, 0.05, z);
      dummy.current.scale.setScalar(0.8 + Math.sin(clock.elapsedTime * 3 + i * 1.7) * 0.4);
      dummy.current.updateMatrix();
      mesh.setMatrixAt(i, dummy.current.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[starGeometry(), starMaterial(), STARS.length]} frustumCulled={false} raycast={noRaycast} />;
}

// ------------------------------------------------------------------ ground, trail, pines, bushes and rocks

const pineGeometry = () =>
  once('camp:pine', () =>
    merge([
      paint(cyl(0.09, 0.13, 0.5, 7), DARK_WOOD, { at: [0, 0.25, 0] }),
      paint(cyl(0, 0.62, 0.75, 8), '#1f5a45', { at: [0, 0.75, 0], shade: 0.3 }),
      paint(cyl(0, 0.48, 0.65, 8), '#276b52', { at: [0, 1.15, 0], shade: 0.3 }),
      paint(cyl(0, 0.32, 0.55, 8), '#3a7f66', { at: [0, 1.52, 0], shade: 0.3 }),
    ]),
  );

const rockGeometry = () =>
  once('camp:rock', () => paint(new THREE.DodecahedronGeometry(0.45), '#8b949e', { scale: [1.15, 0.75, 1], at: [0, 0.22, 0], shade: 0.35 }));

function Scatter({ geometry, spots, tint, y = 0 }: { geometry: THREE.BufferGeometry; spots: typeof CAMP_PINES; tint?: string; y?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    spots.forEach(([x, z, s], i) => {
      dummy.position.set(x, y * s, z);
      dummy.rotation.y = i * 2.4;
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      if (tint) mesh.setColorAt(i, color.set(tint));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [spots, tint, y]);
  return <instancedMesh ref={ref} args={[geometry, toyMaterial(), spots.length]} castShadow receiveShadow raycast={noRaycast} />;
}

/** Flat stones from the way in up to the open middle of the camp. */
const trailGeometry = () =>
  once('camp:trail', () =>
    merge(
      Array.from({ length: 12 }, (_, i) =>
        paint(box(0.8 - (i % 2) * 0.14, 0.04, 0.34), i % 2 ? '#b9a58c' : '#a8957c', {
          rot: [0, (i % 3) * 0.1 - 0.1, 0],
          at: [-1.7 + Math.min(i, 6) * 0.28, 0.02, 6.7 - i * 0.4],
          shade: 0.2,
        }),
      ),
    ),
  );

export function CampsiteGround({
  onGroundClick,
  onWaterClick,
}: {
  onGroundClick: (e: ThreeEvent<MouseEvent>) => void;
  onWaterClick: () => void;
}) {
  return (
    <>
      <mesh position={[0, -0.25, 0]} receiveShadow onClick={onGroundClick}>
        <boxGeometry args={[40, 0.5, 40]} />
        <meshStandardMaterial color="#5f8f55" roughness={0.95} />
      </mesh>
      {/* sandy shore, then the water: every drop of it (and the stars on it) answers as the lake */}
      <mesh position={[0, 0.008, CAMP_SHORE_Z]} raycast={noRaycast} receiveShadow>
        <boxGeometry args={[11.4, 0.016, 0.4]} />
        <meshStandardMaterial color="#d6cab6" roughness={0.9} />
      </mesh>
      <mesh
        position={[0, 0.012, CAMP_SHORE_Z - 1.75]}
        onClick={(e) => {
          e.stopPropagation();
          onWaterClick();
        }}
      >
        <boxGeometry args={[11, 0.024, 3.3]} />
        <meshPhysicalMaterial color="#1d4e89" roughness={0.12} clearcoat={0.9} />
      </mesh>
      <mesh geometry={trailGeometry()} material={toyMaterial()} receiveShadow onClick={onGroundClick} />
      <Scatter geometry={pineGeometry()} spots={CAMP_PINES} />
      <Scatter geometry={bushGeometry()} spots={CAMP_BUSHES} tint="#4d7c4a" y={0.18} />
      <Scatter geometry={rockGeometry()} spots={CAMP_ROCKS} />
    </>
  );
}

// ------------------------------------------------------------------ the camp gate, in town

const gateParts = () => [
  ...[-0.72, 0.72].map((x) => paint(box(0.14, 1.2, 0.14), DARK_WOOD, { at: [x, 0.6, 0] })),
  paint(box(1.72, 0.36, 0.1), '#3f6212', { at: [0, 1.28, 0] }),
  // a little tent beside the arch
  paint(prism(0.45, 0.6), CANVAS, { at: [1.25, 0.225, 0] }),
  paint(prism(0.3, 0.02), '#451a03', { at: [1.25, 0.15, 0.3], shade: 0 }),
];

/** Arch and tent behind the town portal. Decoration only: no collider. */
export function CampsiteTownGate() {
  const [x, , z] = CAMPSITE_TOWN_DOOR.position;
  const texture = signTexture('camp:town', 512, 96, (c) => {
    c.fillStyle = '#3f6212';
    c.fillRect(0, 0, 512, 96);
    write(c, 'CAMPSITE ⛺', 256, 50, 60, '#fff7e6');
  });
  return (
    <group position={[x, 0.04, z - 0.55]}>
      <mesh geometry={once('camp:townGate', () => merge(gateParts()))} material={toyMaterial()} castShadow />
      <Sign texture={texture} size={[1.6, 0.3]} fallback="#3f6212" position={[0, 1.28, 0.056]} />
    </group>
  );
}
