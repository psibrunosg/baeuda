import { useRef } from 'react';
import { type ThreeElements } from '@react-three/fiber';
import * as THREE from 'three';
import type { NewsWeather } from '../domain/newsStudioVisit';
import { useMapFrame } from './mapVisibility';
import { glowMaterial } from './maps/techShopProps';
import { Sign, signTexture, write } from './maps/stationSigns';
import { NEWS_GLOBE_AT, NEWS_SIGN_AT, NEWS_TARGETS, NEWS_WINDOW } from './newsStudioLayout';
import { ball, box, cyl, merge, once, paint, rbox, ring, tone, toyMaterial, type Vec3 } from './toyKit';

const noRaycast = () => null;
const HALF = Math.PI / 2;
const WOOD = '#b98352';
const DARK_WOOD = '#5c3a26';
const METAL = '#aab4c0';
const BLACK = '#232a36';
const RED = '#dc2626';

/** Rod between two points: arm of the microphone and legs of the tripod. */
function rod(from: Vec3, to: Vec3, radius: number, color: string) {
  const a = new THREE.Vector3(...from);
  const b = new THREE.Vector3(...to);
  const dir = b.clone().sub(a);
  const geo = cyl(radius, radius, dir.length(), 8);
  geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
  return paint(geo, color, { at: [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2], shade: 0 });
}

/** Acoustic foam: a grid of shallow pyramids over the whole back wall, in two checkered tones. */
function foamParts() {
  const size = 0.28;
  const parts: THREE.BufferGeometry[] = [];
  for (let col = 0; col < 25; col++) {
    for (let row = 0; row < 9; row++) {
      const cone = new THREE.ConeGeometry(size * Math.SQRT1_2, 0.09, 4, 1, true);
      cone.rotateY(Math.PI / 4).rotateX(HALF);
      parts.push(
        paint(cone, (col + row) % 2 ? '#3b4661' : '#2c3550', { at: [-3.36 + col * size, 0.15 + row * size, -2.155] }),
      );
    }
  }
  return parts;
}

/** Everything that never moves: desk, globe table, headline stand and the booth frame. */
function furnitureParts() {
  const [dx, dy, dz] = NEWS_TARGETS.microphone.at;
  const [gx, gy, gz] = NEWS_GLOBE_AT;
  const cardsZ = NEWS_TARGETS.card_a.at[2];
  return [
    // broadcast desk
    paint(rbox(2.6, 0.06, 0.72, 0.02), WOOD, { at: [dx, dy - 0.03, dz] }),
    paint(box(2.4, 0.44, 0.05), '#1e3a5f', { at: [dx, 0.34, dz + 0.28] }),
    paint(box(2.4, 0.04, 0.06), '#f59e0b', { at: [dx, 0.42, dz + 0.29], shade: 0 }),
    ...[-1.22, 1.22].map((x) => paint(box(0.08, 0.56, 0.62), DARK_WOOD, { at: [x, 0.28, dz] })),
    // round table of the weather globe
    paint(cyl(0.32, 0.3, 0.05, 24), WOOD, { at: [gx, gy - 0.025, gz] }),
    paint(cyl(0.05, 0.08, gy - 0.07, 12), DARK_WOOD, { at: [gx, (gy - 0.03) / 2, gz] }),
    paint(cyl(0.24, 0.27, 0.05, 20), DARK_WOOD, { at: [gx, 0.025, gz] }),
    // posts carrying the three weather symbols
    ...(['sun', 'cloud', 'rain'] as const).map((id) => {
      const [x, y, z] = NEWS_TARGETS[id].at;
      return rod([gx + (x - gx) * 0.45, gy, z - 0.16], [x, y + 0.2, z - 0.06], 0.012, METAL);
    }),
    // headline panel on two legs
    paint(rbox(1.9, 0.94, 0.06, 0.02), '#e2e8f0', { at: [0, 1.02, cardsZ - 0.09] }),
    ...[-0.8, 0.8].map((x) => paint(box(0.07, 0.58, 0.07), METAL, { at: [x, 0.29, cardsZ - 0.09] })),
    // frame of the recording booth window
    ...[0.72, 1.88].map((y) => paint(box(1.64, 0.07, 0.09), METAL, { at: [-1.95, y, -2.04] })),
    ...[-2.74, -1.95, -1.16].map((x) => paint(box(0.07, 1.16, 0.09), METAL, { at: [x, 1.3, -2.04] })),
    // dark frame of the weather screen
    ...[-1, 1].map((s) =>
      paint(box(NEWS_WINDOW.width + 0.12, 0.07, 0.1), BLACK, {
        at: [NEWS_WINDOW.at[0], NEWS_WINDOW.at[1] + (s * NEWS_WINDOW.height) / 2, -2.04],
      }),
    ),
    ...[-0.5, 0.5].map((k) =>
      paint(box(0.05, NEWS_WINDOW.height, 0.08), BLACK, {
        at: [NEWS_WINDOW.at[0] + k * NEWS_WINDOW.width, NEWS_WINDOW.at[1], -2.04],
      }),
    ),
    // housing of the sign
    paint(rbox(0.86, 0.33, 0.08, 0.03), BLACK, { at: [NEWS_SIGN_AT[0], NEWS_SIGN_AT[1], NEWS_SIGN_AT[2] - 0.045] }),
    // small mixer beside the microphone
    paint(rbox(0.3, 0.07, 0.18, 0.015), BLACK, { at: [0.42, dy + 0.035, dz - 0.2] }),
  ];
}

/** Headphones resting on a stand, base on the desk. */
const headphonesParts = () => [
  paint(cyl(0.13, 0.15, 0.03, 20), BLACK, { at: [0, 0.015, 0] }),
  paint(cyl(0.02, 0.02, 0.3, 10), METAL, { at: [0, 0.18, -0.04] }),
  paint(ring(0.19, 0.028, Math.PI, 24), '#334155', { at: [0, 0.22, 0] }),
  ...[-1, 1].flatMap((s) => [
    paint(cyl(0.1, 0.1, 0.08, 20), '#f97316', { rot: [0, 0, HALF], at: [s * 0.19, 0.19, 0] }),
    paint(ring(0.07, 0.03, Math.PI * 2, 18), BLACK, { rot: [0, HALF, 0], at: [s * 0.14, 0.19, 0] }),
  ]),
];

/** Studio microphone on a jointed arm clamped to the back of the desk. */
const microphoneParts = () => [
  paint(box(0.1, 0.06, 0.1), BLACK, { at: [-0.24, 0.03, -0.18] }),
  rod([-0.24, 0.04, -0.18], [-0.3, 0.44, -0.1], 0.018, METAL),
  rod([-0.3, 0.44, -0.1], [-0.12, 0.66, 0], 0.018, METAL),
  rod([-0.12, 0.66, 0], [0.02, 0.56, 0.08], 0.016, METAL),
  ...(
    [
      [-0.3, 0.44, -0.1],
      [-0.12, 0.66, 0],
    ] as const
  ).map((at) => paint(ball(0.035, 10, 8), BLACK, { at })),
  paint(cyl(0.085, 0.085, 0.2, 18), BLACK, { at: [0.04, 0.45, 0.09] }),
  paint(ball(0.085, 16, 12), METAL, { at: [0.04, 0.35, 0.09] }),
  paint(ring(0.09, 0.012, Math.PI * 2, 20), '#f59e0b', { rot: [HALF, 0, 0], at: [0.04, 0.42, 0.09] }),
];

/** Second jointed microphone on a floor stand, decoration only; origin on the floor. */
const spareMicParts = () => [
  paint(cyl(0.11, 0.13, 0.03, 18), BLACK, { at: [0, 0.015, 0] }),
  rod([0, 0.03, 0], [0, 0.62, 0], 0.018, METAL),
  rod([0, 0.62, 0], [0.05, 0.9, 0], 0.016, METAL),
  rod([0.05, 0.9, 0], [-0.07, 0.99, 0.02], 0.014, METAL),
  ...(
    [
      [0, 0.62, 0],
      [0.05, 0.9, 0],
    ] as const
  ).map((at) => paint(ball(0.03, 10, 8), BLACK, { at })),
  paint(cyl(0.055, 0.055, 0.13, 16), BLACK, { at: [-0.07, 0.93, 0.02] }),
  paint(ball(0.055, 14, 10), METAL, { at: [-0.07, 0.865, 0.02] }),
  paint(ring(0.06, 0.01, Math.PI * 2, 18), '#f59e0b', { rot: [HALF, 0, 0], at: [-0.07, 0.91, 0.02] }),
];

/** Big red push button in its box. */
const buttonParts = () => [
  paint(rbox(0.44, 0.1, 0.34, 0.025), '#facc15', { at: [0, 0.05, 0] }),
  paint(cyl(0.13, 0.14, 0.04, 24), BLACK, { at: [0, 0.115, 0] }),
  paint(cyl(0.1, 0.11, 0.07, 24), RED, { at: [0, 0.16, 0], shade: 0 }),
  paint(ball(0.1, 20, 10), RED, { at: [0, 0.19, 0], scale: [1, 0.45, 1], shade: 0 }),
];

/** Television camera on a tripod, lens turned to the desk. */
const cameraParts = () => [
  rod([-0.26, 0, 0.14], [0, 0.78, 0], 0.022, BLACK),
  rod([0.26, 0, 0.14], [0, 0.78, 0], 0.022, BLACK),
  rod([0, 0, -0.26], [0, 0.78, 0], 0.022, BLACK),
  paint(cyl(0.05, 0.06, 0.12, 12), METAL, { at: [0, 0.81, 0] }),
  paint(rbox(0.3, 0.28, 0.44, 0.04), '#475569', { at: [0, 1.01, 0] }),
  paint(cyl(0.1, 0.085, 0.18, 20), BLACK, { rot: [HALF, 0, 0], at: [0, 1.01, 0.31] }),
  paint(cyl(0.075, 0.075, 0.02, 20), '#7dd3fc', { rot: [HALF, 0, 0], at: [0, 1.01, 0.405], shade: 0 }),
  paint(rbox(0.12, 0.1, 0.2, 0.025), BLACK, { at: [-0.06, 1.2, -0.06] }),
  paint(box(0.03, 0.04, 0.03), RED, { at: [0.09, 1.17, 0.18], shade: 0 }),
];

/** Turning globe, centre at the origin. */
const globeParts = () => [
  paint(ball(0.17, 24, 18), '#2f7fd1', {}),
  ...[
    [0.1, 0.06, 0.12],
    [-0.12, -0.03, 0.09],
    [0.02, -0.08, -0.14],
    [-0.06, 0.12, -0.09],
    [0.15, -0.02, -0.04],
  ].map(([x, y, z]) => paint(ball(0.07, 12, 8), '#4ade80', { at: [x!, y!, z!], scale: [1, 0.85, 1] })),
];

const cloudBalls = (color: string, y: number) =>
  (
    [
      [-0.12, 0, 0.085],
      [0, 0.05, 0.12],
      [0.13, 0, 0.09],
      [0.02, -0.02, 0.09],
    ] as const
  ).map(([x, dy, r]) => paint(ball(r, 14, 10), color, { at: [x, y + dy, 0], scale: [1, 0.9, 0.7] }));

/** Weather symbols, base at the origin of their target. */
const sunParts = () => [
  paint(ball(0.12, 18, 14), '#facc15', { at: [0, 0.25, 0], scale: [1, 1, 0.55], shade: 0 }),
  ...Array.from({ length: 8 }, (_, i) => {
    const a = (i * Math.PI) / 4;
    return paint(box(0.04, 0.09, 0.04), '#f59e0b', {
      rot: [0, 0, a - HALF],
      at: [Math.cos(a) * 0.19, 0.25 + Math.sin(a) * 0.19, 0],
      shade: 0,
    });
  }),
];
const cloudParts = () => cloudBalls('#f8fafc', 0.25);
const rainParts = () => [
  ...cloudBalls('#94a3b8', 0.32),
  ...[-0.11, 0, 0.11].map((x, i) =>
    paint(box(0.028, 0.11, 0.028), '#38bdf8', { rot: [0, 0, -0.3], at: [x, 0.1 + (i % 2) * 0.04, 0], shade: 0 }),
  ),
];

/** Rooftops seen through the window, origin at the middle of its lower edge. */
const skylineParts = () =>
  [0.26, 0.4, 0.22, 0.34, 0.28].flatMap((h, i) => {
    const x = -0.58 + i * 0.29;
    return [
      paint(box(0.26, h, 0.02), i % 2 ? '#8b5e4a' : '#57708f', { at: [x, h / 2, 0] }),
      paint(box(0.05, 0.06, 0.005), '#fde68a', { at: [x, h - 0.09, 0.015], shade: 0 }),
    ];
  });

const windowCloudParts = () => [...cloudBalls('#e2e8f0', 0).map((g) => g.scale(1.3, 1, 0.2))];

/** Every merged, vertex-painted geometry of the studio, by name. */
export const NEWS_GEOMETRY = {
  foam: foamParts,
  furniture: furnitureParts,
  headphones: headphonesParts,
  microphone: microphoneParts,
  spareMic: spareMicParts,
  button: buttonParts,
  camera: cameraParts,
  globe: globeParts,
  sun: sunParts,
  cloud: cloudParts,
  rain: rainParts,
  skyline: skylineParts,
  windowCloud: windowCloudParts,
};

/** One merged mesh, built once. Decoration never takes taps: the hit boxes of the targets do. */
export function NewsProp({
  kind,
  gloss = false,
  ...props
}: { kind: keyof typeof NEWS_GEOMETRY; gloss?: boolean } & ThreeElements['mesh']) {
  const geometry = once(`news:${kind}`, () => merge(NEWS_GEOMETRY[kind]()));
  return (
    <mesh geometry={geometry} material={toyMaterial(gloss ? 'gloss' : 'matte')} castShadow receiveShadow raycast={noRaycast} {...props} />
  );
}

export function WeatherGlobe() {
  const ref = useRef<THREE.Group>(null);
  useMapFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += Math.min(delta, 0.05) * 0.5;
  });
  const [x, y, z] = NEWS_GLOBE_AT;
  return (
    <group ref={ref} position={[x, y + 0.17, z]}>
      <NewsProp kind="globe" gloss />
    </group>
  );
}

const glass = () =>
  once('news:glass', () => new THREE.MeshStandardMaterial({ color: '#bae6fd', transparent: true, opacity: 0.2, roughness: 0.08, depthWrite: false }));

/** Recording booth: a dim room with its own little mixer light behind the glass. */
export function Booth() {
  return (
    <>
      <mesh position={[-1.95, 1.3, -2.08]} raycast={noRaycast}>
        <planeGeometry args={[1.58, 1.12]} />
        <meshStandardMaterial color="#141a28" roughness={1} />
      </mesh>
      {['#4ade80', '#facc15', '#38bdf8'].map((color, i) => (
        <mesh key={color} position={[-2.5 + i * 0.09, 0.84, -2.06]} material={glowMaterial(color)} raycast={noRaycast}>
          <boxGeometry args={[0.035, 0.035, 0.01]} />
        </mesh>
      ))}
      <mesh position={[-1.95, 1.3, -2.015]} material={glass()} raycast={noRaycast}>
        <planeGeometry args={[1.58, 1.12]} />
      </mesh>
    </>
  );
}

/** LEDs of the desk mixer. */
export function MixerLights() {
  const [x, y, z] = NEWS_TARGETS.microphone.at;
  return (
    <>
      {['#4ade80', '#4ade80', '#facc15'].map((color, i) => (
        <mesh key={i} position={[x + 0.34 + i * 0.08, y + 0.075, z - 0.2]} material={glowMaterial(color)} raycast={noRaycast}>
          <boxGeometry args={[0.035, 0.012, 0.035]} />
        </mesh>
      ))}
    </>
  );
}

const signMaterial = (lit: boolean) =>
  once(`news:onair:${lit}`, () => {
    const map = signTexture('news:onair', 256, 96, (c) => write(c, 'ON AIR', 128, 50, 56, '#ffffff'));
    return new THREE.MeshBasicMaterial({
      map,
      // lit: pushed over the Bloom threshold; off: a dull red you can still read
      color: lit ? glowMaterial(RED).color : new THREE.Color('#6b3b3b'),
      transparent: true,
    });
  });

export function OnAirSign({ lit }: { lit: boolean }) {
  return (
    <mesh position={NEWS_SIGN_AT} material={signMaterial(lit)} raycast={noRaycast}>
      <planeGeometry args={[0.78, 0.29]} />
    </mesh>
  );
}

const DROPS = Array.from({ length: 36 }, (_, i) => ({
  x: (((i * 17) % 36) / 35 - 0.5) * (NEWS_WINDOW.width - 0.1),
  offset: ((i * 11) % 36) / 36,
}));

function WindowRain() {
  const ref = useRef<THREE.InstancedMesh>(null);
  useMapFrame(({ clock }) => {
    const mesh = ref.current;
    if (!mesh) return;
    const dummy = once('news:dropDummy', () => new THREE.Object3D());
    const fall = NEWS_WINDOW.height - 0.1;
    DROPS.forEach(({ x, offset }, i) => {
      dummy.position.set(x, fall / 2 - ((offset + clock.elapsedTime * 1.3) % 1) * fall, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, DROPS.length]} position={[0, 0, 0.05]} frustumCulled={false} raycast={noRaycast}>
      <boxGeometry args={[0.012, 0.09, 0.005]} />
      <meshBasicMaterial color="#e0f2fe" />
    </instancedMesh>
  );
}

/** The town's weather: blue sky and sun, or grey sky, clouds and rain. */
export function StreetWindow({ weather }: { weather: NewsWeather }) {
  const { at, width, height } = NEWS_WINDOW;
  const rainy = weather === 'rainy';
  return (
    <group position={at}>
      <mesh raycast={noRaycast}>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial color={rainy ? '#64748b' : '#7cc8f8'} />
      </mesh>
      <NewsProp kind="skyline" position={[0, -height / 2, 0.012]} castShadow={false} />
      {rainy ? (
        <>
          <NewsProp kind="windowCloud" position={[-0.4, 0.24, 0.035]} castShadow={false} />
          <NewsProp kind="windowCloud" position={[0.36, 0.28, 0.035]} castShadow={false} />
          <WindowRain />
        </>
      ) : (
        <mesh position={[0.42, 0.22, 0.02]} material={glowMaterial('#fde047')} raycast={noRaycast}>
          <circleGeometry args={[0.14, 28]} />
        </mesh>
      )}
    </group>
  );
}

const cardTexture = (icon: string) =>
  signTexture(`news:card:${icon}`, 128, 128, (c) => {
    c.fillStyle = '#fef3c7';
    c.fillRect(0, 0, 128, 128);
    write(c, icon, 64, 70, 80, BLACK);
  });

const bandTexture = (text: string, background: string) =>
  signTexture(`news:band:${text}`, 256, 64, (c) => {
    c.fillStyle = background;
    c.fillRect(0, 0, 256, 64);
    write(c, text, 128, 34, 38, '#ffffff');
  });

/** One card of the headline panel, base at the origin; the band tells when the story happened. */
export function HeadlineCard({ icon, band }: { icon: string; band?: 'now' | 'yesterday' }) {
  return (
    <group>
      <mesh geometry={once('news:cardBack', () => paint(rbox(0.74, 0.76, 0.04, 0.015), tone(RED, -0.1), { at: [0, 0.4, -0.04] }))} material={toyMaterial()} />
      <Sign texture={cardTexture(icon)} size={[0.66, 0.68]} fallback="#fef3c7" position={[0, 0.4, 0]} />
      {band && (
        <Sign
          texture={band === 'now' ? bandTexture('JUST NOW', '#15803d') : bandTexture('YESTERDAY', '#64748b')}
          size={[0.68, 0.17]}
          fallback={band === 'now' ? '#15803d' : '#64748b'}
          position={[0, 0.13, 0.02]}
        />
      )}
    </group>
  );
}
