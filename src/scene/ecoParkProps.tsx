import { useLayoutEffect, useRef } from 'react';
import { type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type { EcoBin } from '../domain/ecoParkVisit';
import { ECO_PARK_TOWN_DOOR, ECO_TARGETS, ECO_TREES, ECO_WASTE_AT } from './ecoParkLayout';
import { useMapFrame } from './mapVisibility';
import { Sign, signTexture, write } from './maps/stationSigns';
import { box, cyl, lathe, merge, once, paint, rbox, ring, toyMaterial, type Vec3 } from './toyKit';
import { flowerCenterGeometry, flowerHeadGeometry, flowerStemGeometry, treeCanopyGeometry, treeTrunkGeometry } from './toyProps';

const noRaycast = () => null;
const HALF = Math.PI / 2;
const WOOD = '#9a6a40';
const DARK_WOOD = '#5b3a24';
const STEEL = '#cbd5e1';
const SOIL = '#4a3222';
const LEAF = '#4d9a4a';

/** Brazilian recycling colours. */
export const BIN_COLORS: Record<EcoBin, string> = { paper: '#2563eb', plastic: '#dc2626', glass: '#16a34a', organic: '#8b5a2b' };

const binParts = (color: string) => () => [
  paint(rbox(0.62, 0.72, 0.5, 0.06, 2), color, { at: [0, 0.4, 0] }),
  paint(rbox(0.7, 0.1, 0.58, 0.03), color, { at: [0, 0.82, 0], shade: 0 }),
  paint(box(0.3, 0.02, 0.14), '#111827', { at: [0, 0.875, 0], shade: 0 }),
  ...[-0.22, 0.22].map((x) => paint(cyl(0.06, 0.06, 0.06, 10), '#1f2937', { rot: [0, 0, HALF], at: [x, 0.06, -0.22] })),
];

const turbineParts = () => [
  paint(cyl(0.28, 0.34, 0.12, 16), '#64748b', { at: [0, 0.06, 0] }),
  paint(cyl(0.06, 0.12, 2.2, 12), '#f1f5f9', { at: [0, 1.15, 0] }),
  paint(rbox(0.22, 0.2, 0.4, 0.08, 2), '#e2e8f0', { at: [0, 2.28, 0] }),
];

const bladeParts = () => [
  ...[0, 1, 2].map((i) =>
    paint(box(0.14, 0.78, 0.03).translate(0, 0.45, 0), '#f8fafc', { rot: [0, 0, (i * Math.PI * 2) / 3], shade: 0 }),
  ),
  paint(cyl(0.09, 0.09, 0.1, 12), '#ef4444', { rot: [HALF, 0, 0], shade: 0 }),
];

const panelFrameParts = () => [
  ...[-0.45, 0.45].map((x) => paint(box(0.07, 0.6, 0.07), STEEL, { at: [x, 0.3, -0.1] })),
  paint(box(1.34, 0.05, 0.86), STEEL, { rot: [0.55, 0, 0], at: [0, 0.65, 0] }),
];

const canParts = () => [
  paint(cyl(0.18, 0.2, 0.32, 16), '#0d9488', { at: [0, 0.17, 0] }),
  paint(cyl(0.03, 0.045, 0.4, 8), '#0d9488', { rot: [0, 0, 0.95], at: [-0.28, 0.28, 0] }),
  paint(cyl(0.08, 0.045, 0.06, 10), '#99f6e4', { rot: [0, 0, 0.95], at: [-0.45, 0.4, 0] }),
  paint(ring(0.13, 0.025, Math.PI, 12), '#0f766e', { at: [0.04, 0.33, 0] }),
];

const composterParts = () => [
  ...[0.14, 0.32, 0.5, 0.68].map((y) => paint(box(0.8, 0.14, 0.68), WOOD, { at: [0, y, 0] })),
  paint(box(0.88, 0.08, 0.76), DARK_WOOD, { rot: [-0.18, 0, 0], at: [0, 0.82, 0] }),
  paint(box(0.36, 0.12, 0.05), SOIL, { at: [0, 0.14, 0.34], shade: 0 }),
];

const gardenParts = () => [
  ...[-0.42, 0.42].map((z) => paint(box(1.8, 0.28, 0.08), WOOD, { at: [0, 0.14, z] })),
  ...[-0.86, 0.86].map((x) => paint(box(0.08, 0.28, 0.76), DARK_WOOD, { at: [x, 0.14, 0] })),
  paint(box(1.66, 0.22, 0.78), SOIL, { at: [0, 0.13, 0], shade: 0 }),
];

/** The vegetables, standing on the soil; they grow once watered. */
const cropParts = () =>
  [-0.6, -0.2, 0.2, 0.6].flatMap((x, i) =>
    [-0.18, 0.18].flatMap((z) => [
      paint(new THREE.SphereGeometry(0.11, 8, 6), LEAF, { at: [x, 0.05, z], scale: [1, 0.8, 1] }),
      paint(new THREE.SphereGeometry(0.05, 8, 6), i % 2 ? '#ef4444' : '#f97316', { at: [x + 0.06, 0.1, z + 0.06] }),
    ]),
  );

const paperParts = () => [
  paint(box(0.46, 0.34, 0.05), '#f8fafc', { shade: 0 }),
  ...[0.1, 0.02, -0.06, -0.12].map((y, i) => paint(box(i ? 0.36 : 0.4, i ? 0.025 : 0.06, 0.01), '#334155', { at: [0, y, 0.031], shade: 0 })),
];

const bottleParts = () => [
  paint(lathe([[0, -0.25], [0.11, -0.25], [0.11, 0.08], [0.045, 0.18], [0.045, 0.24], [0, 0.24]], 14), '#7dd3fc'),
  paint(cyl(0.055, 0.055, 0.06, 12), '#dc2626', { at: [0, 0.27, 0] }),
  paint(cyl(0.114, 0.114, 0.12, 14), '#f8fafc', { at: [0, -0.05, 0], shade: 0 }),
];

const jarParts = () => [
  paint(lathe([[0, -0.2], [0.15, -0.2], [0.16, 0.08], [0.11, 0.14], [0.11, 0.18], [0, 0.18]], 14), '#99f6c4'),
  paint(cyl(0.125, 0.125, 0.07, 14), '#a16207', { at: [0, 0.21, 0] }),
];

/** An open banana peel: three flaps around the stalk. */
const peelParts = () => [
  paint(new THREE.SphereGeometry(0.09, 10, 8), '#fde047', { scale: [1, 1.2, 1] }),
  ...[0, 1, 2].map((i) =>
    paint(box(0.09, 0.3, 0.03).translate(0, -0.15, 0).rotateX(-0.9), i % 2 ? '#facc15' : '#eab308', { rot: [0, (i * Math.PI * 2) / 3, 0] }),
  ),
  paint(cyl(0.025, 0.035, 0.09, 6), '#713f12', { at: [0, 0.14, 0] }),
];

export const ECO_GEOMETRY = {
  paperBin: binParts(BIN_COLORS.paper),
  plasticBin: binParts(BIN_COLORS.plastic),
  glassBin: binParts(BIN_COLORS.glass),
  organicBin: binParts(BIN_COLORS.organic),
  turbine: turbineParts,
  blades: bladeParts,
  panelFrame: panelFrameParts,
  can: canParts,
  composter: composterParts,
  garden: gardenParts,
  crops: cropParts,
  paperWaste: paperParts,
  plasticWaste: bottleParts,
  glassWaste: jarParts,
  organicWaste: peelParts,
} as const;

const geometryOf = (kind: keyof typeof ECO_GEOMETRY) => once(`eco:${kind}`, () => merge(ECO_GEOMETRY[kind]()));

export function EcoProp({ kind }: { kind: keyof typeof ECO_GEOMETRY }) {
  return <mesh geometry={geometryOf(kind)} material={toyMaterial()} castShadow receiveShadow />;
}

function Label({ text, color, width, position }: { text: string; color: string; width: number; position: Vec3 }) {
  const texture = signTexture(`eco:${text}`, 256, 72, (c) => {
    c.fillStyle = '#fff7e6';
    c.fillRect(0, 0, 256, 72);
    write(c, text, 128, 38, 44, color);
  });
  return <Sign texture={texture} size={[width, width * 0.28]} fallback="#fff7e6" position={position as [number, number, number]} />;
}

export function RecycleBin({ kind }: { kind: EcoBin }) {
  return (
    <>
      <EcoProp kind={`${kind}Bin`} />
      <Label text={kind.toUpperCase()} color={BIN_COLORS[kind]} width={0.56} position={[0, 0.5, 0.262]} />
    </>
  );
}

/** The piece of waste to sort, swaying above the bins. */
export function FloatingWaste({ kind }: { kind: EcoBin }) {
  const ref = useRef<THREE.Group>(null);
  useMapFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime;
    ref.current.rotation.y = Math.sin(t * 1.3) * 0.7;
    ref.current.position.y = ECO_WASTE_AT[1] + Math.sin(t * 2.4) * 0.08;
  });
  return (
    <group ref={ref} position={ECO_WASTE_AT} scale={1.25}>
      <mesh geometry={geometryOf(`${kind}Waste`)} material={toyMaterial('gloss')} raycast={noRaycast} castShadow />
    </group>
  );
}

export function WindTurbine() {
  const blades = useRef<THREE.Mesh>(null);
  useMapFrame((_, delta) => {
    if (blades.current) blades.current.rotation.z -= Math.min(delta, 0.05) * 1.8;
  });
  return (
    <>
      <EcoProp kind="turbine" />
      <mesh ref={blades} geometry={geometryOf('blades')} material={toyMaterial()} position={[0, 2.28, 0.25]} castShadow />
    </>
  );
}

const solarMaterial = () =>
  once(
    'eco:solar',
    () => new THREE.MeshPhysicalMaterial({ color: '#1d4ed8', metalness: 0.6, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08 }),
  );
const cellGeometry = () => once('eco:cell', () => new THREE.BoxGeometry(0.29, 0.02, 0.36));

export function SolarPanel() {
  return (
    <>
      <EcoProp kind="panelFrame" />
      <group position={[0, 0.65, 0]} rotation={[0.55, 0, 0]}>
        {[-0.48, -0.16, 0.16, 0.48].flatMap((x) =>
          [-0.2, 0.2].map((z) => <mesh key={`${x}:${z}`} geometry={cellGeometry()} material={solarMaterial()} position={[x, 0.035, z]} />),
        )}
      </group>
    </>
  );
}

export function Garden({ watered }: { watered: boolean }) {
  const crops = useRef<THREE.Mesh>(null);
  useMapFrame((_, delta) => {
    if (!crops.current) return;
    crops.current.scale.y = THREE.MathUtils.damp(crops.current.scale.y, watered ? 1.9 : 1, 3, Math.min(delta, 0.05));
  });
  return (
    <>
      <EcoProp kind="garden" />
      <mesh ref={crops} geometry={geometryOf('crops')} material={toyMaterial()} position={[0, 0.24, 0]} castShadow />
    </>
  );
}

// ------------------------------------------------------------------ ground, boardwalk, trees and flowers

const FLOWER_COLORS = ['#f472b6', '#fbbf24', '#f87171', '#c084fc', '#fb923c', '#60a5fa'];

/** [x, z]: a strip behind the bins, a bed south of the garden and one on the east side. */
const FLOWERS: readonly (readonly [number, number])[] = [
  ...Array.from({ length: 26 }, (_, i): [number, number] => [-3.3 + i * 0.26, -2.3 - (i % 3) * 0.18]),
  ...Array.from({ length: 12 }, (_, i): [number, number] => [0.6 + i * 0.15, 4.2 + (i % 2) * 0.16]),
  ...Array.from({ length: 10 }, (_, i): [number, number] => [3.8 + (i % 3) * 0.2, 0.2 + i * 0.22]),
];

/** The flowers open wider when the garden has been watered. */
function Flowers({ bloom }: { bloom: boolean }) {
  const heads = useRef<THREE.InstancedMesh>(null);
  const centers = useRef<THREE.InstancedMesh>(null);
  const stems = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const scale = bloom ? 1.6 : 1;
    FLOWERS.forEach(([x, z], i) => {
      dummy.rotation.y = i * 2.4;
      dummy.scale.setScalar(scale);
      dummy.position.set(x, 0.14 * scale, z);
      dummy.updateMatrix();
      heads.current?.setMatrixAt(i, dummy.matrix);
      centers.current?.setMatrixAt(i, dummy.matrix);
      dummy.position.y = 0.07 * scale;
      dummy.updateMatrix();
      stems.current?.setMatrixAt(i, dummy.matrix);
      heads.current?.setColorAt(i, color.set(FLOWER_COLORS[i % FLOWER_COLORS.length]));
    });
    for (const mesh of [heads.current, centers.current, stems.current]) {
      if (!mesh) continue;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
  }, [bloom]);
  const n = FLOWERS.length;
  return (
    <>
      <instancedMesh ref={heads} args={[flowerHeadGeometry(), toyMaterial(), n]} raycast={noRaycast} />
      <instancedMesh ref={centers} args={[flowerCenterGeometry(), toyMaterial(), n]} raycast={noRaycast} />
      <instancedMesh ref={stems} args={[flowerStemGeometry(), toyMaterial(), n]} raycast={noRaycast} />
    </>
  );
}

/** Boardwalk planks as [x, z, width]: the way in from the gate, and the open middle. */
const PLANKS: readonly (readonly [number, number, number])[] = [
  ...Array.from({ length: 10 }, (_, i): [number, number, number] => [-1.7 + Math.min(i, 6) * 0.28, 6.8 - i * 0.42, 1.0]),
  ...Array.from({ length: 7 }, (_, i): [number, number, number] => [0, 2.6 - i * 0.42, 2.0]),
];

const boardwalkGeometry = () =>
  once('eco:boardwalk', () =>
    merge(PLANKS.map(([x, z, w], i) => paint(box(w - (i % 2) * 0.08, 0.04, 0.36), i % 2 ? WOOD : '#b0804f', { at: [x, 0.02, z], shade: 0.2 }))),
  );

export function EcoParkGround({ onGroundClick, bloom }: { onGroundClick: (e: ThreeEvent<MouseEvent>) => void; bloom: boolean }) {
  return (
    <>
      <mesh position={[0, -0.25, 0]} receiveShadow onClick={onGroundClick}>
        <boxGeometry args={[40, 0.5, 40]} />
        <meshStandardMaterial color="#8fbf6f" roughness={0.95} />
      </mesh>
      <mesh geometry={boardwalkGeometry()} material={toyMaterial()} receiveShadow onClick={onGroundClick} />
      <Flowers bloom={bloom} />
      {ECO_TREES.map(([x, z, s]) => (
        <group key={`${x}:${z}`} position={[x, 0, z]} scale={s}>
          <mesh geometry={treeTrunkGeometry()} material={toyMaterial()} castShadow raycast={noRaycast} />
          <mesh geometry={treeCanopyGeometry()} material={toyMaterial()} castShadow raycast={noRaycast} />
        </group>
      ))}
      {/* the rest of the solar station and a second turbine, behind the bins */}
      {[-3.4, -1.9].map((x) => (
        <group key={x} position={[x, 0, -3.9]}>
          <SolarPanel />
        </group>
      ))}
      <group position={[3.2, 0, -3.9]} scale={0.85}>
        <WindTurbine />
      </group>
      <Label text="COMPOST" color={SOIL} width={0.6} position={[ECO_TARGETS.composter.at[0], 0.45, ECO_TARGETS.composter.at[2] + 0.35]} />
    </>
  );
}

// ------------------------------------------------------------------ the park gate, in town

const gateParts = () => [
  ...[-0.72, 0.72].flatMap((x) => [
    paint(box(0.14, 1.2, 0.14), DARK_WOOD, { at: [x, 0.6, 0] }),
    paint(new THREE.SphereGeometry(0.2, 10, 8), LEAF, { at: [x, 1.6, 0] }),
  ]),
  paint(box(1.72, 0.36, 0.1), '#15803d', { at: [0, 1.28, 0] }),
];

/** Garden arch behind the town portal. Decoration only: no collider. */
export function EcoParkTownGate() {
  const [x, , z] = ECO_PARK_TOWN_DOOR.position;
  const texture = signTexture('eco:town', 512, 96, (c) => {
    c.fillStyle = '#15803d';
    c.fillRect(0, 0, 512, 96);
    write(c, 'ECO PARK ♻', 256, 50, 60, '#fff7e6');
  });
  return (
    <group position={[x, 0.04, z - 0.55]}>
      <mesh geometry={once('eco:townGate', () => merge(gateParts()))} material={toyMaterial()} castShadow />
      <Sign texture={texture} size={[1.6, 0.3]} fallback="#15803d" position={[0, 1.28, 0.056]} />
    </group>
  );
}
