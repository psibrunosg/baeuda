import { useRef } from 'react';
import { type ThreeElements } from '@react-three/fiber';
import * as THREE from 'three';
import { CIVIC_TARGETS } from '../civicStationLayout';
import { useMapFrame } from '../mapVisibility';
import { ball, box, cyl, merge, once, paint, rbox, ring, toyMaterial } from '../toyKit';
import { pottedPlantGeometry } from '../toyProps';
import { Pop } from './petShopProps';
import { Sign, signTexture, write } from './stationSigns';

const noRaycast = () => null;
const HALF = Math.PI / 2;
const WOOD = '#c69a6d';
const DARK_WOOD = '#6b4226';
const STEEL = '#cbd5e1';
const WHITE = '#f8fafc';
const INK = '#1f2937';
const SLATE = '#334155';
const NAVY = '#1e3a8a';
const RED = '#dc2626';
const YELLOW = '#facc15';
const ORANGE = '#f97316';

/** Emissive strength of the truck's beacons when on: lifts both colours above the Bloom threshold (1.08). */
export const BEACON_GLOW = 6;
export const BEACON_COLORS = ['#ff3b3b', '#3b9bff'] as const;
/** Light bar on the cab roof, in the truck's own coordinates. */
export const BEACON = { y: 0.6, z: 0.24, dx: 0.12, r: 0.055 };
/** Arrows lie on their stand, tipped toward the learner. */
export const ARROW = { y: 0.17, tilt: 0.6 };
/** Turn of each arrow about y from the straight one, which points away from the learner. */
export const ARROW_YAW = { straight: 0, left: HALF, right: -HALF } as const;
export const CONE = { from: -0.15, to: 0.12 };
/** Where the pin lands on the wall map: Park Street. */
export const PIN = { x: 0.3, y: 0.34 };

/** Round-topped stand under a target. */
const stand = ([x, y, z]: readonly [number, number, number], r: number) => [
  paint(cyl(r, r - 0.02, 0.05, 24), WOOD, { at: [x, y - 0.025, z] }),
  paint(cyl(0.05, 0.08, y - 0.07, 12), DARK_WOOD, { at: [x, (y - 0.07) / 2 + 0.02, z] }),
  paint(cyl(0.22, 0.25, 0.04, 20), DARK_WOOD, { at: [x, 0.02, z] }),
];

/** Tall locker with helmets and jackets on hooks, against the back wall. */
const gearLocker = (x: number, z: number) => [
  ...[-0.34, 0.34].map((dx) => paint(box(0.04, 1.6, 0.32), SLATE, { at: [x + dx, 0.8, z] })),
  paint(box(0.7, 1.6, 0.02), '#475569', { at: [x, 0.8, z - 0.15] }),
  paint(box(0.7, 0.04, 0.32), SLATE, { at: [x, 1.6, z] }),
  paint(box(0.7, 0.04, 0.32), SLATE, { at: [x, 0.04, z] }),
  ...[-0.17, 0.17].flatMap((dx, i) => [
    paint(rbox(0.26, 0.62, 0.14, 0.04), i ? NAVY : RED, { at: [x + dx, 0.85, z - 0.02] }),
    paint(box(0.26, 0.05, 0.142), YELLOW, { at: [x + dx, 0.75, z - 0.02], shade: 0 }),
    paint(ball(0.12, 14, 9).scale(1, 0.7, 1), i ? NAVY : YELLOW, { at: [x + dx, 1.32, z] }),
    paint(box(0.2, 0.2, 0.18), '#0f172a', { at: [x + dx, 0.22, z] }),
  ]),
];

/** Everything that never moves: table, lost and found box, arrow and radio stands, lockers. */
function furnitureParts() {
  const { left, straight, right, radio } = CIVIC_TARGETS;
  return [
    // table under the lost and found box
    paint(rbox(2.1, 0.06, 0.66, 0.02), WOOD, { at: [0, 0.27, -0.65] }),
    ...[-0.95, 0.95].flatMap((x) =>
      [-0.9, -0.4].map((z) => paint(box(0.07, 0.24, 0.07), DARK_WOOD, { at: [x, 0.12, z] })),
    ),
    // open box: floor and four low walls, lower than the things inside
    paint(box(1.9, 0.02, 0.5), '#a16207', { at: [0, 0.31, -0.67] }),
    ...[-0.89, -0.45].map((z) => paint(box(1.9, 0.14, 0.02), '#ca8a04', { at: [0, 0.37, z] })),
    ...[-0.94, 0.94].map((x) => paint(box(0.02, 0.14, 0.46), '#ca8a04', { at: [x, 0.37, -0.67] })),
    ...stand(left.at, 0.35),
    ...stand(straight.at, 0.35),
    ...stand(right.at, 0.35),
    ...stand(radio.at, 0.28),
    ...gearLocker(-2.92, -2.04),
    ...gearLocker(2.92, -2.04),
  ];
}

/** Red school backpack with a white name tag; base at y 0. */
const backpackParts = () => [
  paint(rbox(0.34, 0.4, 0.2, 0.06, 2), RED, { at: [0, 0.21, 0] }),
  paint(rbox(0.26, 0.16, 0.06, 0.03), '#b91c1c', { at: [0, 0.14, 0.12] }),
  paint(ring(0.07, 0.018, Math.PI, 12), '#991b1b', { at: [0, 0.41, 0] }),
  ...[-0.1, 0.1].map((x) => paint(box(0.04, 0.32, 0.02), '#7f1d1d', { at: [x, 0.22, -0.11] })),
  // name tag on its string
  paint(box(0.012, 0.08, 0.012), INK, { at: [0.14, 0.34, 0.1] }),
  paint(box(0.12, 0.08, 0.01), WHITE, { at: [0.14, 0.27, 0.12], shade: 0 }),
];

/** Closed blue umbrella standing on its tip, the hooked handle up. */
const umbrellaParts = () => [
  paint(cyl(0.012, 0.012, 0.5, 8), STEEL, { at: [0, 0.25, 0] }),
  paint(cyl(0.025, 0.075, 0.34, 10), '#2563eb', { at: [0, 0.2, 0] }),
  paint(ring(0.05, 0.016, Math.PI, 12), INK, { rot: [0, 0, Math.PI], at: [0.05, 0.5, 0] }),
  paint(box(0.1, 0.02, 0.15), '#1d4ed8', { rot: [0, 0, 0.3], at: [0.06, 0.04, 0] }),
];

/** Wall map board; the map itself is a canvas sign in front of it. */
const mapBoardParts = () => [
  paint(rbox(1.14, 0.52, 0.04, 0.015), DARK_WOOD, { at: [0, 0.29, -0.04] }),
];

const pinParts = () => [
  paint(cyl(0.008, 0.008, 0.06, 6), STEEL, { rot: [HALF, 0, 0], at: [0, 0, 0.03] }),
  paint(ball(0.035, 12, 9), RED, { at: [0, 0, 0.065] }),
];

/** Arrow lying flat, pointing away from the learner (-z); centred on its own origin. */
const arrowParts = (color: string) => [
  paint(box(0.11, 0.03, 0.28), color, { at: [0, 0, 0.09] }),
  paint(cyl(0.16, 0.16, 0.03, 3).scale(1, 1, 0.9), color, { rot: [0, Math.PI, 0], at: [0, 0, -0.1] }),
];

const hydrantParts = () => [
  paint(cyl(0.17, 0.19, 0.06, 18), '#b91c1c', { at: [0, 0.03, 0] }),
  paint(cyl(0.12, 0.13, 0.4, 18), RED, { at: [0, 0.26, 0] }),
  paint(cyl(0.15, 0.15, 0.05, 18), '#b91c1c', { at: [0, 0.48, 0] }),
  paint(ball(0.12, 16, 10).scale(1, 0.7, 1), RED, { at: [0, 0.5, 0] }),
  paint(cyl(0.025, 0.035, 0.06, 8), YELLOW, { at: [0, 0.6, 0] }),
  ...[-1, 1].map((s) => paint(cyl(0.05, 0.05, 0.1, 12), YELLOW, { rot: [0, 0, HALF], at: [s * 0.16, 0.3, 0] })),
  paint(cyl(0.07, 0.07, 0.06, 14), YELLOW, { rot: [HALF, 0, 0], at: [0, 0.3, 0.14] }),
];

/** Water jumping out of the cap once the hydrant is found. */
const sprayParts = () =>
  [
    [0, 0.68, 0.0, 0.05],
    [0.07, 0.72, 0.03, 0.04],
    [-0.08, 0.71, -0.02, 0.04],
    [0.03, 0.76, -0.05, 0.035],
    [-0.04, 0.75, 0.06, 0.03],
  ].map(([x, y, z, r]) => paint(ball(r, 10, 7), '#7dd3fc', { at: [x, y, z], shade: 0 }));

const roadPlateParts = () => [
  paint(box(0.32, 0.02, 0.44), '#475569', { at: [CONE.to, 0.01, 0] }),
  ...[-0.13, 0.13].map((z) => paint(box(0.04, 0.022, 0.1), YELLOW, { at: [CONE.to, 0.012, z], shade: 0 })),
];

/** Traffic cone, base at y 0. */
const coneParts = () => [
  paint(box(0.22, 0.03, 0.22), ORANGE, { at: [0, 0.015, 0] }),
  paint(cyl(0.025, 0.09, 0.36, 16), ORANGE, { at: [0, 0.21, 0] }),
  paint(cyl(0.056, 0.07, 0.07, 16), WHITE, { at: [0, 0.2, 0], shade: 0 }),
];

/** Walkie-talkie standing in its charger; base at y 0. */
const radioParts = () => [
  paint(rbox(0.26, 0.05, 0.18, 0.015), SLATE, { at: [0, 0.025, 0] }),
  paint(rbox(0.13, 0.24, 0.07, 0.025), INK, { at: [0, 0.17, 0] }),
  paint(cyl(0.012, 0.012, 0.13, 8), INK, { at: [0.04, 0.35, 0] }),
  ...[0.12, 0.15, 0.18].map((y) => paint(box(0.08, 0.008, 0.004), '#64748b', { at: [0, y, 0.037], shade: 0 })),
  paint(box(0.07, 0.04, 0.004), '#86efac', { at: [0, 0.24, 0.037], shade: 0 }),
  paint(box(0.02, 0.05, 0.02), YELLOW, { at: [-0.075, 0.2, 0] }),
];

/** LED on top of the radio. */
export const RADIO_LED: [number, number, number] = [-0.03, 0.305, 0];

/** Toy fire truck, nose toward the learner (+z), base at y 0. */
const truckParts = () => [
  paint(box(0.5, 0.08, 1.0), INK, { at: [0, 0.11, 0] }),
  // pump body and cab
  paint(rbox(0.56, 0.34, 0.62, 0.04, 2), RED, { at: [0, 0.32, -0.17] }),
  paint(rbox(0.56, 0.4, 0.34, 0.05, 2), RED, { at: [0, 0.35, 0.3] }),
  paint(box(0.48, 0.16, 0.02), '#bae6fd', { at: [0, 0.44, 0.47], shade: 0 }),
  paint(box(0.58, 0.05, 0.98), WHITE, { at: [0, 0.22, 0.0], shade: 0 }),
  paint(box(0.5, 0.06, 0.04), STEEL, { at: [0, 0.15, 0.49] }),
  ...[-0.18, 0.18].map((x) => paint(cyl(0.035, 0.035, 0.02, 12), '#fef9c3', { rot: [HALF, 0, 0], at: [x, 0.25, 0.48], shade: 0 })),
  // wheels
  ...[-0.29, 0.29].flatMap((x) =>
    [-0.32, 0.02, 0.32].map((z) => paint(cyl(0.1, 0.1, 0.07, 16), '#111827', { rot: [0, 0, HALF], at: [x, 0.1, z] })),
  ),
  // ladder on top of the pump body
  ...[-0.13, 0.13].map((x) => paint(box(0.03, 0.03, 0.78), STEEL, { rot: [0.08, 0, 0], at: [x, 0.53, -0.12] })),
  ...[-0.42, -0.27, -0.12, 0.03, 0.18].map((z) => paint(box(0.26, 0.02, 0.02), STEEL, { at: [0, 0.53 - z * 0.08, z] })),
  // light bar base
  paint(box(0.36, 0.04, 0.1), INK, { at: [0, BEACON.y - 0.04, BEACON.z] }),
];

/** Every merged, vertex-painted geometry of the station, by name. */
export const CIVIC_GEOMETRY = {
  furniture: furnitureParts,
  backpack: backpackParts,
  umbrella: umbrellaParts,
  mapBoard: mapBoardParts,
  pin: pinParts,
  arrow: () => arrowParts('#2563eb'),
  arrowLit: () => arrowParts('#16a34a'),
  hydrant: hydrantParts,
  spray: sprayParts,
  roadPlate: roadPlateParts,
  cone: coneParts,
  radio: radioParts,
  truck: truckParts,
};

/** One merged mesh, built once. Moving or decorative parts never take taps. */
export function CivicProp({
  kind,
  gloss = false,
  ...props
}: { kind: keyof typeof CIVIC_GEOMETRY; gloss?: boolean } & ThreeElements['mesh']) {
  const geometry = once(`civic:${kind}`, () => merge(CIVIC_GEOMETRY[kind]()));
  return <mesh geometry={geometry} material={toyMaterial(gloss ? 'gloss' : 'matte')} castShadow receiveShadow raycast={noRaycast} {...props} />;
}

/** The backpack lifts out of the box once found. */
export function LostBackpack({ found }: { found: boolean }) {
  const ref = useRef<THREE.Group>(null);
  useMapFrame((_, delta) => {
    if (ref.current) ref.current.position.y = THREE.MathUtils.damp(ref.current.position.y, found ? 0.1 : 0, 6, Math.min(delta, 0.05));
  });
  return (
    <group ref={ref}>
      <CivicProp kind="backpack" gloss />
    </group>
  );
}

const mapTexture = () =>
  signTexture('civic:townMap', 512, 224, (c) => {
    c.fillStyle = '#dcfce7';
    c.fillRect(0, 0, 512, 224);
    c.fillStyle = '#93c5fd';
    c.fillRect(0, 186, 512, 38);
    c.fillStyle = WHITE;
    c.fillRect(0, 96, 512, 26); // Main Street, across
    c.fillRect(120, 0, 26, 186); // Hill Road, up
    c.fillRect(300, 20, 200, 22); // Park Street
    c.fillRect(300, 20, 22, 90);
    write(c, 'Main St', 400, 116, 24, INK);
    write(c, 'Hill Rd', 70, 60, 22, INK);
    write(c, 'Park St', 420, 74, 26, RED);
    c.fillStyle = '#16a34a';
    for (const [x, y] of [[220, 50], [250, 160], [60, 160], [420, 150]]) {
      c.beginPath();
      c.arc(x, y, 16, 0, Math.PI * 2);
      c.fill();
    }
  });

/** Town map on the back wall; the pin drops on Park Street once found. */
export function WallMap({ pinned }: { pinned: boolean }) {
  return (
    <>
      <CivicProp kind="mapBoard" />
      <Sign texture={mapTexture()} size={[1.06, 0.46]} fallback="#dcfce7" position={[0, 0.29, -0.015]} />
      <group position={[PIN.x, PIN.y, -0.015]}>
        <Pop show={pinned}>
          <CivicProp kind="pin" gloss />
        </Pop>
      </group>
    </>
  );
}

/** A direction arrow; it turns green once chosen. */
export function DirectionArrow({ dir, chosen }: { dir: keyof typeof ARROW_YAW; chosen: boolean }) {
  return (
    <group position={[0, ARROW.y, 0]} rotation={[ARROW.tilt, 0, 0]}>
      <CivicProp kind={chosen ? 'arrowLit' : 'arrow'} gloss rotation={[0, ARROW_YAW[dir], 0]} />
    </group>
  );
}

export function Hydrant({ open }: { open: boolean }) {
  return (
    <>
      <CivicProp kind="hydrant" gloss />
      <Pop show={open}>
        <CivicProp kind="spray" />
      </Pop>
    </>
  );
}

/** The cone slides onto the little street once placed. */
export function TrafficCone({ placed }: { placed: boolean }) {
  const ref = useRef<THREE.Group>(null);
  useMapFrame((_, delta) => {
    if (ref.current) ref.current.position.x = THREE.MathUtils.damp(ref.current.position.x, placed ? CONE.to : CONE.from, 6, Math.min(delta, 0.05));
  });
  return (
    <>
      <CivicProp kind="roadPlate" />
      <group ref={ref} position={[CONE.from, 0.02, 0]}>
        <CivicProp kind="cone" gloss />
      </group>
    </>
  );
}

/** The radio's LED blinks green once the team is called. */
export function Radio({ called }: { called: boolean }) {
  const led = useRef<THREE.Mesh>(null);
  useMapFrame(({ clock }) => {
    if (led.current) led.current.visible = called && clock.elapsedTime % 0.8 < 0.5;
  });
  return (
    <>
      <CivicProp kind="radio" gloss />
      <mesh ref={led} position={RADIO_LED} raycast={noRaycast} visible={false}>
        <sphereGeometry args={[0.018, 10, 8]} />
        <meshBasicMaterial color={[0.4, 2.4, 0.6]} />
      </mesh>
    </>
  );
}

/** Fire truck whose red and blue beacons flash in turn once switched on. */
export function FireTruck({ lightsOn }: { lightsOn: boolean }) {
  const beacons = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  useMapFrame(({ clock }) => {
    const phase = Math.floor(clock.elapsedTime * 4) % 2;
    beacons.current.forEach((m, i) => {
      if (m) m.emissiveIntensity = lightsOn && i === phase ? BEACON_GLOW : 0;
    });
  });
  return (
    <>
      <CivicProp kind="truck" gloss />
      {BEACON_COLORS.map((color, i) => (
        <mesh key={color} position={[(i ? 1 : -1) * BEACON.dx, BEACON.y, BEACON.z]} raycast={noRaycast}>
          <sphereGeometry args={[BEACON.r, 14, 10]} />
          <meshStandardMaterial
            ref={(m) => {
              beacons.current[i] = m;
            }}
            color={color}
            emissive={color}
            emissiveIntensity={0}
            roughness={0.3}
          />
        </mesh>
      ))}
    </>
  );
}

/** Plants in the two front corners. */
export function StationPlants() {
  return (
    <>
      {[-2.95, 2.95].map((x) => (
        <mesh key={x} geometry={pottedPlantGeometry()} material={toyMaterial()} position={[x, 0, 2.6]} scale={1.1} castShadow raycast={noRaycast} />
      ))}
    </>
  );
}
