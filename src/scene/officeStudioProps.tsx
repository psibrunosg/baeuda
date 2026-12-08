import { useLayoutEffect, useRef } from 'react';
import { type ThreeElements } from '@react-three/fiber';
import * as THREE from 'three';
import { getCafeTextures } from './cafeTextures';
import { glowMaterial } from './maps/techShopProps';
import { OFFICE_CHAIRS, OFFICE_PODCAST_DESK, OFFICE_PROJECTOR_AT, OFFICE_TARGETS, OFFICE_WALL_Z } from './officeStudioLayout';
import { ball, box, cyl, merge, once, paint, rbox, ring, toyMaterial, type Vec3 } from './toyKit';

const noRaycast = () => null;
const HALF = Math.PI / 2;
const WOOD = '#c08a56';
const METAL = '#9aa5b1';
const BLACK = '#262b33';
const STICKY = ['#fde047', '#f9a8d4', '#86efac', '#7dd3fc'];

/** Rod between two points: chair base, lamp cords, the arrow on the whiteboard. */
function rod(from: Vec3, to: Vec3, radius: number, color: string) {
  const a = new THREE.Vector3(...from);
  const dir = new THREE.Vector3(...to).sub(a);
  const geo = cyl(radius, radius, dir.length(), 8);
  geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
  return paint(geo, color, { at: [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2], shade: 0 });
}

/** Laptop open towards `facing` (-1: the user sits on -z), base at table height. */
function laptop(x: number, z: number, facing: 1 | -1, y = 0.74) {
  const back = z - facing * 0.11;
  return [
    paint(box(0.34, 0.018, 0.24), '#4b5563', { at: [x, y + 0.009, z] }),
    paint(box(0.34, 0.22, 0.014), '#374151', { rot: [-facing * 0.25, 0, 0], at: [x, y + 0.12, back] }),
    paint(box(0.3, 0.18, 0.004), '#93c5fd', { rot: [-facing * 0.25, 0, 0], at: [x, y + 0.12, back + facing * 0.009], shade: 0 }),
  ];
}

/** Everything that never moves, in room coordinates: podcast desk and the frame of the glass partition. */
function furnitureParts() {
  const [dx, dy, dz] = OFFICE_PODCAST_DESK.at;
  const [w, d] = OFFICE_PODCAST_DESK.size;
  const [px, , pz] = OFFICE_TARGETS.notes.at;
  return [
    paint(box(w, 0.05, d), WOOD, { at: [dx, dy - 0.025, dz] }),
    ...[-1, 1].flatMap((sx) => [-1, 1].map((sz) => paint(box(0.05, dy - 0.05, 0.05), BLACK, { at: [dx + sx * (w / 2 - 0.05), (dy - 0.05) / 2, dz + sz * (d / 2 - 0.05)] }))),
    // partition: two posts, a top and a bottom rail
    ...[-0.8, 0.8].map((k) => paint(box(0.06, 1.65, 0.06), BLACK, { at: [px, 0.825, pz + k] })),
    ...[0.03, 1.62].map((y) => paint(box(0.06, 0.05, 1.66), BLACK, { at: [px, y, pz] })),
  ];
}

/** Long meeting table on black trestles, with laptops; origin at the table target. */
function tableParts() {
  return [
    paint(box(2.0, 0.05, 0.85), WOOD, { at: [0, 0.715, 0] }),
    ...[-0.85, 0.85].flatMap((x) => [
      paint(box(0.05, 0.69, 0.05), BLACK, { at: [x, 0.345, -0.32] }),
      paint(box(0.05, 0.69, 0.05), BLACK, { at: [x, 0.345, 0.32] }),
      paint(box(0.05, 0.05, 0.7), BLACK, { at: [x, 0.05, 0] }),
    ]),
    ...laptop(-0.65, -0.2, -1),
    ...laptop(0, 0.2, 1),
    ...laptop(0.65, -0.2, -1),
    // projector, lens towards the screen on the back wall
    ...(() => {
      const [x, y, z] = OFFICE_PROJECTOR_AT.map((v, i) => v - OFFICE_TARGETS.table.at[i]!) as [number, number, number];
      return [
        paint(box(0.26, 0.09, 0.22), '#e5e7eb', { at: [x, y + 0.045, z] }),
        paint(cyl(0.045, 0.05, 0.04, 14), BLACK, { rot: [HALF, 0, 0], at: [x + 0.06, y + 0.05, z - 0.12], shade: 0 }),
      ];
    })(),
  ];
}

/** Ergonomic office chair, backrest on -z, origin on the floor. */
function chairParts() {
  return [
    ...Array.from({ length: 5 }, (_, i) => {
      const a = (i * Math.PI * 2) / 5;
      const tip: Vec3 = [Math.cos(a) * 0.24, 0.05, Math.sin(a) * 0.24];
      return [rod([0, 0.08, 0], tip, 0.018, BLACK), paint(ball(0.03, 8, 6), BLACK, { at: [tip[0], 0.03, tip[2]] })];
    }).flat(),
    paint(cyl(0.03, 0.03, 0.34, 10), METAL, { at: [0, 0.25, 0] }),
    paint(rbox(0.44, 0.08, 0.42, 0.03), '#1f6f8b', { at: [0, 0.46, 0] }),
    paint(box(0.05, 0.22, 0.04), BLACK, { at: [0, 0.6, -0.2] }),
    paint(rbox(0.42, 0.42, 0.06, 0.025), '#1f6f8b', { rot: [-0.12, 0, 0], at: [0, 0.86, -0.23] }),
    ...[-1, 1].flatMap((s) => [
      paint(box(0.03, 0.18, 0.03), BLACK, { at: [s * 0.23, 0.57, -0.02] }),
      paint(box(0.06, 0.03, 0.24), BLACK, { at: [s * 0.23, 0.67, -0.02] }),
    ]),
  ];
}

/** Standing whiteboard with a bar chart, a rising arrow and a light bulb; origin at its feet. */
function whiteboardParts() {
  const bars = [0.18, 0.3, 0.44];
  return [
    ...[-0.6, 0.6].flatMap((x) => [
      paint(box(0.05, 1.62, 0.05), METAL, { at: [x, 0.81, 0] }),
      paint(box(0.06, 0.03, 0.4), METAL, { at: [x, 0.015, 0] }),
    ]),
    paint(box(1.25, 0.82, 0.03), '#f8fafc', { at: [0, 1.2, 0], shade: 0 }),
    ...[0.79, 1.61].map((y) => paint(box(1.3, 0.04, 0.05), METAL, { at: [0, y, 0] })),
    paint(box(0.5, 0.03, 0.08), METAL, { at: [0, 0.78, 0.05] }),
    // chart: bars on an axis, an arrow climbing over them
    paint(box(0.5, 0.012, 0.01), BLACK, { at: [-0.25, 0.88, 0.02], shade: 0 }),
    ...bars.map((h, i) => paint(box(0.1, h, 0.01), ['#60a5fa', '#34d399', '#f97316'][i]!, { at: [-0.42 + i * 0.16, 0.886 + h / 2, 0.02], shade: 0 })),
    rod([-0.48, 1.15, 0.025], [-0.06, 1.48, 0.025], 0.012, '#ef4444'),
    paint(cyl(0, 0.04, 0.08, 10), '#ef4444', { rot: [0, 0, -0.9], at: [-0.03, 1.5, 0.025], shade: 0 }),
    // the idea: a light bulb and its rays
    paint(ball(0.09, 14, 10), '#facc15', { scale: [1, 1.1, 0.2], at: [0.33, 1.25, 0.02], shade: 0 }),
    paint(box(0.06, 0.06, 0.015), '#64748b', { at: [0.33, 1.12, 0.02] }),
    ...[-0.7, 0, 0.7].map((a) => paint(box(0.012, 0.07, 0.01), '#f59e0b', { rot: [0, 0, a], at: [0.33 - Math.sin(a) * 0.17, 1.27 + Math.cos(a) * 0.17, 0.02], shade: 0 })),
  ];
}

/** Wall calendar with this month's grid and a ringed day; origin at its lower edge. */
function calendarParts() {
  const days = [];
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 5; col++) {
      const ringed = row === 2 && col === 3;
      days.push(paint(box(0.085, 0.085, 0.006), ringed ? '#ef4444' : '#e2e8f0', { at: [-0.22 + col * 0.11, 0.08 + row * 0.11, 0.012], shade: 0 }));
    }
  }
  return [
    paint(box(0.62, 0.66, 0.015), '#ffffff', { at: [0, 0.33, 0], shade: 0 }),
    paint(box(0.62, 0.13, 0.02), '#2563eb', { at: [0, 0.6, 0.004], shade: 0 }),
    ...[-0.18, 0.18].map((x) => paint(ring(0.025, 0.006, Math.PI * 2, 10), METAL, { at: [x, 0.67, 0.012] })),
    ...days,
  ];
}

/** Wall clock at five to five, with the deadline sticky note; origin under the clock. */
function clockParts() {
  const c = 0.27;
  return [
    paint(cyl(0.22, 0.22, 0.04, 32), '#ffffff', { rot: [HALF, 0, 0], at: [0, c, 0], shade: 0 }),
    paint(ring(0.22, 0.02, Math.PI * 2, 32), BLACK, { at: [0, c, 0.01] }),
    ...Array.from({ length: 12 }, (_, i) => {
      const a = (i * Math.PI) / 6;
      return paint(box(0.015, i % 3 ? 0.03 : 0.05, 0.01), BLACK, { rot: [0, 0, -a], at: [Math.sin(a) * 0.18, c + Math.cos(a) * 0.18, 0.025], shade: 0 });
    }),
    // hour hand near 5, minute hand at 11
    paint(box(0.022, 0.1, 0.01), BLACK, { rot: [0, 0, -2.5], at: [Math.sin(2.5) * 0.05, c + Math.cos(2.5) * 0.05, 0.03], shade: 0 }),
    paint(box(0.016, 0.15, 0.01), BLACK, { rot: [0, 0, 0.52], at: [-Math.sin(0.52) * 0.075, c + Math.cos(0.52) * 0.075, 0.035], shade: 0 }),
    paint(ball(0.02, 8, 6), '#ef4444', { at: [0, c, 0.04] }),
    paint(box(0.15, 0.15, 0.005), '#fb7185', { rot: [0, 0, 0.12], at: [0.2, 0.03, 0.012], shade: 0 }),
  ];
}

/** Pull-down projection screen showing a slide; origin at the screen's lower edge. */
function screenParts() {
  return [
    paint(cyl(0.035, 0.035, 1.42, 12), BLACK, { rot: [0, 0, HALF], at: [0, 0.93, 0.02] }),
    paint(box(1.3, 0.82, 0.012), '#f8fafc', { at: [0, 0.5, 0], shade: 0 }),
    paint(box(1.3, 0.03, 0.02), BLACK, { at: [0, 0.09, 0.004] }),
    // the slide: a title band, a pie and three lines of text
    paint(box(1.0, 0.1, 0.004), '#6366f1', { at: [0, 0.77, 0.008], shade: 0 }),
    paint(cyl(0.16, 0.16, 0.004, 24), '#f59e0b', { rot: [HALF, 0, 0], at: [-0.32, 0.45, 0.008], shade: 0 }),
    paint(cyl(0.16, 0.16, 0.006, 24), '#22c55e', { rot: [HALF, 0, 0], at: [-0.32, 0.45, 0.009], scale: [0.6, 1, 0.6], shade: 0 }),
    ...[0.56, 0.45, 0.34].map((y, i) => paint(box(0.5 - i * 0.1, 0.035, 0.004), '#94a3b8', { at: [0.2 - i * 0.05, y, 0.008], shade: 0 })),
  ];
}

/** The team's sticky notes on the glass, facing the room (+x); origin at the notes target. */
function notesParts() {
  const notes = [];
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 5; col++) {
      notes.push(
        paint(box(0.006, 0.13, 0.13), STICKY[(row * 5 + col) % STICKY.length]!, {
          rot: [((row + col) % 3 - 1) * 0.08, 0, 0],
          at: [0.035, 0.12 + row * 0.22 + (col % 2) * 0.03, -0.48 + col * 0.24],
          shade: 0,
        }),
      );
    }
  }
  return notes;
}

/** Linear pendant: long black housing on two cords; the light strip is drawn apart, glowing. */
const lampParts = () => [
  paint(box(1.6, 0.05, 0.1), BLACK, { at: [0, 0, 0] }),
  ...[-0.65, 0.65].map((x) => rod([x, 0.02, 0], [x, 0.6, 0], 0.005, BLACK)),
];

export const OFFICE_GEOMETRY = {
  furniture: furnitureParts,
  table: tableParts,
  chair: chairParts,
  whiteboard: whiteboardParts,
  calendar: calendarParts,
  clock: clockParts,
  screen: screenParts,
  notes: notesParts,
  lamp: lampParts,
};

/** One merged mesh, built once. Decoration never takes taps: the hit boxes of the targets do. */
export function OfficeProp({
  kind,
  gloss = false,
  ...props
}: { kind: keyof typeof OFFICE_GEOMETRY; gloss?: boolean } & ThreeElements['mesh']) {
  const geometry = once(`office:${kind}`, () => merge(OFFICE_GEOMETRY[kind]()));
  return <mesh geometry={geometry} material={toyMaterial(gloss ? 'gloss' : 'matte')} castShadow receiveShadow raycast={noRaycast} {...props} />;
}

/** All the chairs around the meeting table in one draw call. */
export function OfficeChairs() {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    OFFICE_CHAIRS.forEach(([x, z, yaw], i) => {
      dummy.position.set(x, 0, z);
      dummy.rotation.set(0, yaw, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, []);
  const geometry = once('office:chair', () => merge(chairParts()));
  return <instancedMesh ref={ref} args={[geometry, toyMaterial(), OFFICE_CHAIRS.length]} castShadow receiveShadow raycast={noRaycast} />;
}

/** Two linear pendants over the meeting table. */
export function OfficeLamps() {
  const [x, , z] = OFFICE_TARGETS.table.at;
  return (
    <>
      {[z - 0.2, z + 0.3].map((lz) => (
        <group key={lz} position={[x, 2.05, lz]}>
          <OfficeProp kind="lamp" castShadow={false} />
          <mesh position={[0, -0.027, 0]} material={glowMaterial('#fef3c7')} raycast={noRaycast}>
            <boxGeometry args={[1.5, 0.006, 0.07]} />
          </mesh>
        </group>
      ))}
    </>
  );
}

const glass = () =>
  once('office:glass', () => new THREE.MeshStandardMaterial({ color: '#cbeafe', transparent: true, opacity: 0.22, roughness: 0.08, depthWrite: false, side: THREE.DoubleSide }));

/** Glass pane of the partition holding the team notes. */
export function GlassPartition() {
  const [x, , z] = OFFICE_TARGETS.notes.at;
  return (
    <mesh position={[x, 0.83, z]} rotation={[0, HALF, 0]} material={glass()} raycast={noRaycast}>
      <planeGeometry args={[1.56, 1.56]} />
    </mesh>
  );
}

/** Brick maps cloned once, so the wall repeat does not change the shared brick texture. */
const brickMaps = () =>
  once('office:brick', () => {
    const { brickColor, brickBump } = getCafeTextures();
    const clone = (source: THREE.Texture | null) => {
      if (!source) return null;
      const copy = source.clone();
      copy.repeat.set(4, 2);
      copy.needsUpdate = true;
      return copy;
    };
    return { map: clone(brickColor), bumpMap: clone(brickBump) };
  });

/** Exposed-brick back wall of the loft. */
export function BrickWall() {
  return (
    <mesh position={[0, 1.3, OFFICE_WALL_Z - 0.1]} receiveShadow raycast={noRaycast}>
      <boxGeometry args={[7.3, 2.6, 0.2]} />
      <meshStandardMaterial color="#b65a3c" {...brickMaps()} bumpScale={0.02} roughness={0.88} />
    </mesh>
  );
}
