import { useLayoutEffect, useRef } from 'react';
import { type ThreeElements } from '@react-three/fiber';
import * as THREE from 'three';
import { AIRPORT_WALL_Z } from '../airportLayout';
import { useMapFrame } from '../mapVisibility';
import { box, cyl, merge, once, paint, rbox, ring, toyMaterial, type ToyFinish, type Vec3 } from '../toyKit';
import { Sign, signTexture, write } from './stationSigns';

const noRaycast = () => null;
const HALF = Math.PI / 2;
const WHITE = '#f8fafc';
const SILVER = '#cbd5e1';
const INK = '#1f2937';
const STEEL = '#8b97a8';
const BLUE = '#1d4ed8';
const SKY = '#38bdf8';
const YELLOW = '#facc15';
const RED = '#dc2626';
const GREEN = '#16a34a';

/** The belt carries bags east, from the scale to the hatch. Local x of the target. */
export const BELT = { from: -0.15, to: 0.85, speed: 0.35, y: 0.3 };
/** Where the learner's suitcase waits on the scale. */
export const SCALE_BAG: Vec3 = [-0.55, 0.34, 0];
const CHAIR_XS = [-0.96, -0.48, 0, 0.48, 0.96];
export const CHAIRS: readonly Vec3[] = CHAIR_XS.map((x) => [x, 0, 0]);

// ------------------------------------------------------------------ targets (local coordinates)

/** Check-in counter: front stripe, monitor, passport on the top, pylon behind it for the sign. */
const deskParts = () => [
  paint(rbox(1.4, 0.88, 0.56, 0.04), WHITE, { at: [0, 0.44, 0] }),
  paint(box(1.3, 0.1, 0.02), BLUE, { at: [0, 0.6, 0.285], shade: 0 }),
  paint(rbox(1.5, 0.06, 0.66, 0.02), INK, { at: [0, 0.91, 0] }),
  paint(box(0.44, 0.3, 0.04), INK, { rot: [-0.25, 0, 0], at: [-0.35, 1.14, -0.1] }),
  paint(box(0.44, 0.24, 0.01), SKY, { rot: [-0.25, 0, 0], at: [-0.35, 1.14, -0.075], shade: 0 }),
  paint(cyl(0.025, 0.025, 0.2, 8), STEEL, { at: [-0.35, 1.0, -0.12] }),
  // the passport, closed, on the counter
  paint(box(0.14, 0.02, 0.2), '#1e3a8a', { rot: [0, 0.3, 0], at: [0.3, 0.95, 0.1] }),
  paint(cyl(0.035, 0.035, 0.005, 12), YELLOW, { rot: [0, 0.3, 0], at: [0.3, 0.963, 0.1], shade: 0 }),
  ...[-0.62, 0.62].map((x) => paint(cyl(0.025, 0.025, 0.45, 8), STEEL, { at: [x, 1.15, -0.25] })),
  paint(box(1.3, 0.3, 0.06), BLUE, { at: [0, 1.32, -0.25] }),
];

const BAGS = {
  // [width, height, depth, colour, strap]
  user: [0.34, 0.24, 0.17, '#0ea5e9', RED],
  brown: [0.3, 0.2, 0.15, '#9a5b32', '#6b4226'],
  green: [0.26, 0.2, 0.14, '#16a34a', INK],
} as const;

/** A suitcase standing on its base: shell, strap, handle and sticker. */
const bagParts = (kind: keyof typeof BAGS) => {
  const [w, h, d, color, strap] = BAGS[kind];
  return [
    paint(rbox(w, h, d, 0.04), color, { at: [0, h / 2, 0] }),
    paint(box(0.04, h + 0.01, d + 0.01), strap, { at: [w * 0.22, h / 2, 0], shade: 0 }),
    paint(ring(0.05, 0.011, Math.PI, 10), INK, { at: [0, h, 0] }),
    paint(cyl(0.04, 0.04, 0.008, 10), YELLOW, { rot: [HALF, 0, 0], at: [-w * 0.2, h * 0.55, d / 2 + 0.003], shade: 0 }),
  ];
};

/** Belt table and scale: platform on the left, rollers and rails on the right. */
const beltParts = () => [
  paint(rbox(1.8, 0.26, 0.62, 0.05), STEEL, { at: [0, 0.13, 0] }),
  paint(box(BELT.to - BELT.from, 0.04, 0.46), '#374151', { at: [(BELT.from + BELT.to) / 2, 0.28, 0] }),
  ...[-0.27, 0.27].map((z) => paint(box(BELT.to - BELT.from + 0.04, 0.07, 0.04), SILVER, { at: [(BELT.from + BELT.to) / 2, 0.335, z] })),
  // the scale
  paint(box(0.7, 0.08, 0.5), SILVER, { at: [-0.55, 0.3, 0] }),
  paint(box(0.06, 0.4, 0.06), INK, { at: [-0.55, 0.5, -0.24] }),
  paint(box(0.34, 0.2, 0.04), INK, { rot: [-0.3, 0, 0], at: [-0.55, 0.74, -0.24] }),
  paint(box(0.26, 0.1, 0.01), GREEN, { rot: [-0.3, 0, 0], at: [-0.55, 0.75, -0.215], shade: 0 }),
  // the hatch at the end of the belt
  paint(box(0.04, 0.4, 0.5), INK, { at: [0.88, 0.5, 0] }),
];

/** Seat-choice kiosk: foot, pole and a screen leaning back; the picture is a canvas plane. */
const panelParts = () => [
  paint(cyl(0.22, 0.26, 0.06, 18), INK, { at: [0, 0.03, 0] }),
  paint(cyl(0.035, 0.035, 0.7, 8), STEEL, { at: [0, 0.4, 0] }),
  paint(box(0.72, 0.5, 0.06), BLUE, { rot: [-PANEL_TILT, 0, 0], at: [0, 1.0, 0] }),
];
const PANEL_TILT = 0.3;

/** Walk-through metal detector: two posts, a lintel and a light. */
const archParts = () => [
  paint(box(1.5, 0.04, 0.7), '#4b5563', { at: [0, 0.02, 0] }),
  ...[-0.58, 0.58].map((x) => paint(box(0.16, 1.5, 0.3), SILVER, { at: [x, 0.79, 0] })),
  paint(rbox(1.5, 0.22, 0.34, 0.05), SILVER, { at: [0, 1.55, 0] }),
  paint(box(1.0, 0.1, 0.02), INK, { at: [0, 1.55, 0.175], shade: 0 }),
  paint(cyl(0.05, 0.05, 0.02, 14), GREEN, { rot: [HALF, 0, 0], at: [0, 1.55, 0.19], shade: 0 }),
  // grey tray table beside it
  paint(box(0.04, 0.5, 0.04), STEEL, { at: [0.74, 0.27, 0.3] }),
];

/** Gate counter and its display on a pole. */
const gateParts = () => [
  paint(rbox(1.3, 0.76, 0.42, 0.04), WHITE, { at: [0, 0.38, 0.02] }),
  paint(box(1.3, 0.1, 0.02), SKY, { at: [0, 0.55, 0.235], shade: 0 }),
  paint(rbox(1.4, 0.06, 0.5, 0.02), INK, { at: [0, 0.79, 0.02] }),
  paint(cyl(0.025, 0.025, 0.75, 8), STEEL, { at: [0, 1.14, -0.12] }),
  paint(box(1.3, 0.5, 0.06), INK, { at: [0, 1.4, -0.12] }),
];

const chairParts = () => [
  paint(rbox(0.4, 0.08, 0.4, 0.03), BLUE, { at: [0, 0.42, 0] }),
  paint(rbox(0.4, 0.4, 0.07, 0.025), BLUE, { rot: [-0.1, 0, 0], at: [0, 0.66, -0.18] }),
];
const chairBeamParts = () => [
  paint(box(2.4, 0.05, 0.1), STEEL, { at: [0, 0.3, -0.02] }),
  ...[-1.1, 0, 1.1].map((x) => paint(box(0.06, 0.3, 0.06), STEEL, { at: [x, 0.15, -0.02] })),
];

/** Wall pictograms: a plane and a suitcase on blue and yellow squares. */
const pictoPlaneParts = () => [
  paint(box(0.76, 0.76, 0.04), BLUE, { shade: 0 }),
  paint(cyl(0.05, 0.05, 0.5, 10), WHITE, { rot: [0, 0, -0.8], at: [0, 0, 0.03], shade: 0 }),
  paint(box(0.42, 0.07, 0.01), WHITE, { rot: [0, 0, 0.78], at: [-0.03, 0.03, 0.03], shade: 0 }),
  paint(box(0.2, 0.05, 0.01), WHITE, { rot: [0, 0, 0.78], at: [-0.17, -0.17, 0.03], shade: 0 }),
];
const pictoBagParts = () => [
  paint(box(0.76, 0.76, 0.04), YELLOW, { shade: 0 }),
  paint(box(0.34, 0.4, 0.02), INK, { at: [0, -0.04, 0.03], shade: 0 }),
  paint(ring(0.09, 0.025, Math.PI, 10), INK, { at: [0, 0.16, 0.03], shade: 0 }),
];

// ------------------------------------------------------------------ scenery (world coordinates)

const WALL = { height: 2.7, panes: 8, width: 20.4 };

function sceneryParts() {
  const mullions = Array.from({ length: WALL.panes + 1 }, (_, i) => -WALL.width / 2 + (i * WALL.width) / WALL.panes);
  return [
    // wall: base strip, top beam and the frames between the glass panes
    paint(box(WALL.width, 0.3, 0.22), WHITE, { at: [0, 0.15, AIRPORT_WALL_Z] }),
    paint(box(WALL.width, 0.16, 0.22), STEEL, { at: [0, WALL.height, AIRPORT_WALL_Z] }),
    ...mullions.map((x) => paint(box(0.1, WALL.height, 0.12), STEEL, { at: [x, WALL.height / 2, AIRPORT_WALL_Z] })),
    // taxi line on the apron
    paint(box(20, 0.01, 0.1), YELLOW, { at: [0, 0.0, -6.7], shade: 0 }),
    // blue guide line down the hall, in front of the counters
    paint(box(19, 0.01, 0.08), SKY, { at: [0, 0.006, 0.2], shade: 0 }),
    // west gate back to the station
    ...[-0.85, 0.85].map((z) => paint(box(0.18, 1.1, 0.18), BLUE, { at: [-9.8, 0.55, z] })),
    paint(box(0.12, 0.12, 1.88), BLUE, { at: [-9.8, 1.16, 0] }),
  ];
}

/** Parked airliner, nose to the east, seen through the glass. */
function planeParts() {
  const z = -5.6;
  const y = 1.25;
  return [
    paint(cyl(0.85, 0.85, 7.4, 20), WHITE, { rot: [0, 0, HALF], at: [3.4, y, z] }),
    paint(new THREE.ConeGeometry(0.85, 1.4, 20), WHITE, { rot: [0, 0, -HALF], at: [7.8, y, z] }),
    paint(new THREE.ConeGeometry(0.85, 1.6, 20), WHITE, { rot: [0, 0, HALF], at: [-0.9, y + 0.05, z] }),
    paint(box(7.2, 0.12, 0.3), BLUE, { at: [3.4, y - 0.25, z + 0.7], shade: 0 }),
    ...Array.from({ length: 14 }, (_, i) => paint(box(0.2, 0.22, 0.04), '#0f172a', { at: [0.8 + i * 0.42, y + 0.2, z + 0.82], shade: 0 })),
    // wings sweep back, engines hang under them
    ...[-1, 1].flatMap((s) => [
      paint(box(1.7, 0.1, 2.0), SILVER, { rot: [0, -s * 0.5, 0], at: [3.7, y - 0.35, z + s * 1.15] }),
      paint(cyl(0.3, 0.3, 1.0, 14), STEEL, { rot: [0, 0, HALF], at: [4.4, y - 0.85, z + s * 1.4] }),
      paint(box(0.9, 0.1, 1.0), SILVER, { rot: [0, -s * 0.4, 0], at: [-0.2, y + 0.1, z + s * 0.55] }),
    ]),
    // tail fin and wheels
    paint(box(1.3, 1.5, 0.1), BLUE, { rot: [0, 0, 0.45], at: [-0.4, y + 1.2, z] }),
    ...[[6.2, 0], [3.3, -0.4], [3.3, 0.4]].map(([x, dz]) => paint(cyl(0.2, 0.2, 0.14, 12), INK, { rot: [HALF, 0, 0], at: [x, 0.22, z + dz] })),
    paint(cyl(0.04, 0.04, 0.5, 8), STEEL, { at: [6.2, 0.55, z] }),
    paint(cyl(0.04, 0.04, 0.5, 8), STEEL, { at: [3.3, 0.55, z] }),
  ];
}

/** Every merged, vertex-painted geometry of the airport, by name. */
export const AIRPORT_GEOMETRY = {
  scenery: sceneryParts,
  plane: planeParts,
  desk: deskParts,
  belt: beltParts,
  bagUser: () => bagParts('user'),
  bagBrown: () => bagParts('brown'),
  bagGreen: () => bagParts('green'),
  panel: panelParts,
  arch: archParts,
  gate: gateParts,
  chair: chairParts,
  chairBeam: chairBeamParts,
  pictoPlane: pictoPlaneParts,
  pictoBag: pictoBagParts,
};
export type AirportGeometryKind = keyof typeof AIRPORT_GEOMETRY;

const geometryOf = (kind: AirportGeometryKind) => once(`airport:${kind}`, () => merge(AIRPORT_GEOMETRY[kind]()));

/** One merged mesh, built once. Props never take taps: their Target's hit box does. */
export function AirportProp({ kind, ...props }: { kind: AirportGeometryKind } & ThreeElements['mesh']) {
  return <mesh geometry={geometryOf(kind)} material={toyMaterial()} castShadow receiveShadow raycast={noRaycast} {...props} />;
}

function Instances({ kind, at, finish }: { kind: AirportGeometryKind; at: readonly Vec3[]; finish?: ToyFinish }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const matrix = new THREE.Matrix4();
    at.forEach((p, i) => mesh.setMatrixAt(i, matrix.makeTranslation(...p)));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [at]);
  return <instancedMesh ref={ref} args={[geometryOf(kind), toyMaterial(finish), at.length]} castShadow receiveShadow raycast={noRaycast} />;
}

/** The row of boarding chairs: one InstancedMesh and a shared beam. */
export function BoardingChairs() {
  return (
    <>
      <AirportProp kind="chairBeam" />
      <Instances kind="chair" at={CHAIRS} />
    </>
  );
}

/** Glass wall panes (transparent) and the airliner behind them. */
export function AirportStructure() {
  const glass = once('airport:glass', () => new THREE.MeshStandardMaterial({ color: '#bfe6ff', transparent: true, opacity: 0.16, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false }));
  return (
    <>
      <AirportProp kind="scenery" />
      <AirportProp kind="plane" />
      <mesh position={[0, WALL.height / 2, AIRPORT_WALL_Z]} material={glass} raycast={noRaycast}>
        <planeGeometry args={[WALL.width, WALL.height]} />
      </mesh>
    </>
  );
}

const BELT_SPAN = BELT.to - BELT.from;
const BELT_BAGS = ['bagBrown', 'bagGreen', 'bagUser'] as const;

/** Bags ride the belt in a loop; the learner's own bag joins once weighed (until then it waits on the scale). */
export function BeltBags({ weighed }: { weighed: boolean }) {
  const refs = useRef<(THREE.Group | null)[]>([]);
  useMapFrame(({ clock }) => {
    refs.current.forEach((group, i) => {
      if (!group) return;
      const t = (clock.elapsedTime * BELT.speed) / BELT_SPAN + i / BELT_BAGS.length;
      group.position.x = BELT.from + 0.15 + (t % 1) * (BELT_SPAN - 0.3);
    });
  });
  return (
    <>
      {BELT_BAGS.map((kind, i) => (
        <group key={kind} ref={(g) => void (refs.current[i] = g)} position={[BELT.from + 0.15, BELT.y, 0]} visible={kind !== 'bagUser' || weighed}>
          <AirportProp kind={kind} />
        </group>
      ))}
      <AirportProp kind="bagUser" position={SCALE_BAG} visible={!weighed} />
    </>
  );
}

// ------------------------------------------------------------------ signs (canvas text, no font download)

export function CheckInSign() {
  const texture = signTexture('airport-checkin', 512, 100, (c) => {
    c.fillStyle = BLUE;
    c.fillRect(0, 0, 512, 100);
    write(c, 'CHECK-IN', 256, 54, 78, WHITE);
  });
  return <Sign texture={texture} size={[1.24, 0.24]} fallback={BLUE} position={[0, 1.32, -0.215]} />;
}

export function SeatPanelSign({ seat }: { seat: 'window' | 'aisle' }) {
  const isWindow = seat === 'window';
  const texture = signTexture(`airport-${seat}`, 288, 200, (c) => {
    c.fillStyle = '#eff6ff';
    c.fillRect(0, 0, 288, 200);
    // three seats in a row, the highlighted one by the window or by the lane
    [0, 1, 2].forEach((i) => {
      c.fillStyle = (isWindow ? i === 0 : i === 2) ? GREEN : '#94a3b8';
      c.fillRect(48 + i * 70, 78, 56, 56);
    });
    c.fillStyle = isWindow ? SKY : YELLOW;
    c.fillRect(isWindow ? 18 : 258, 66, 12, 80);
    write(c, isWindow ? 'WINDOW' : 'AISLE', 144, 36, 46, BLUE);
    write(c, isWindow ? 'A' : 'C', 76 + (isWindow ? 0 : 140), 168, 30, INK);
  });
  const lift = 0.035;
  return (
    <Sign
      texture={texture}
      size={[0.64, 0.44]}
      fallback="#eff6ff"
      position={[0, 1.0 + lift * Math.sin(PANEL_TILT), lift * Math.cos(PANEL_TILT)]}
      rotation={[-PANEL_TILT, 0, 0]}
    />
  );
}

/** Gate 4: DELAYED until the visit calls the flight, then BOARDING. */
export function GateSign({ open }: { open: boolean }) {
  const texture = signTexture(`airport-gate-${open}`, 512, 208, (c) => {
    c.fillStyle = '#0f172a';
    c.fillRect(0, 0, 512, 208);
    write(c, 'GATE 4', 256, 66, 96, YELLOW);
    write(c, open ? 'BOARDING' : 'DELAYED', 256, 152, 70, open ? '#4ade80' : '#f87171');
  });
  return <Sign texture={texture} size={[1.24, 0.46]} fallback="#0f172a" position={[0, 1.4, -0.088]} />;
}

export function ExitSign() {
  const texture = signTexture('airport-exit', 256, 100, (c) => {
    c.fillStyle = GREEN;
    c.fillRect(0, 0, 256, 100);
    write(c, 'EXIT', 128, 54, 70, WHITE);
  });
  return <Sign texture={texture} size={[0.7, 0.27]} fallback={GREEN} position={[-9.8, 1.5, 0.96]} />;
}

