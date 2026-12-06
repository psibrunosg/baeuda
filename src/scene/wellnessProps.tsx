import { useRef } from 'react';
import { type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { getCafeGeometries } from './cafeGeometries';
import { getCafeTextures } from './cafeTextures';
import { useMapFrame } from './mapVisibility';
import { Sign, signTexture, write } from './maps/stationSigns';
import { ball, box, cyl, lathe, merge, once, paint, ring, toyMaterial } from './toyKit';
import { treeCanopyGeometry, treeTrunkGeometry } from './toyProps';
import {
  WELLNESS_BANKS,
  WELLNESS_DECK,
  WELLNESS_PAVILION_AT,
  WELLNESS_POOL,
  WELLNESS_RIM,
  WELLNESS_ROOF_Y,
  WELLNESS_STONES,
  WELLNESS_TARGETS,
  WELLNESS_TEA_AT,
  WELLNESS_TOWN_DOOR,
  WELLNESS_TREES,
} from './wellnessLayout';
import { Scatter } from './wildlifeProps';

const noRaycast = () => null;
const HALF = Math.PI / 2;
const WOOD = '#8a5a35';
const DARK_WOOD = '#5b3a24';
const LIGHT_WOOD = '#d9a066';
const STONE = '#b9b2a4';
const LEAF = '#4d7c0f';
const MINT = '#34a853';
const POT = '#2f8f83';
const SILVER = '#dbe4ea';
/** Light enough that the 1.5x glow material passes the Bloom threshold, without burning out. */
const GLOW = '#ffe0a0';

const geo = (key: string, parts: () => THREE.BufferGeometry[]) => once(`wellness:${key}`, () => merge(parts()));

const darkWoodMaterial = () =>
  once('wellness:darkWood', () => {
    const { darkWoodColor, darkWoodBump } = getCafeTextures();
    return new THREE.MeshStandardMaterial({
      color: darkWoodColor ? '#ffffff' : DARK_WOOD,
      map: darkWoodColor,
      bumpMap: darkWoodBump,
      bumpScale: 0.01,
      roughness: 0.75,
    });
  });

const waterMaterial = () =>
  once('wellness:water', () => new THREE.MeshStandardMaterial({ color: '#6fb3c2', roughness: 0.12, metalness: 0.25 }));

function Toy({
  geometry,
  position,
  finish,
}: {
  geometry: THREE.BufferGeometry;
  position?: [number, number, number];
  finish?: 'gloss' | 'glow';
}) {
  return (
    <mesh
      geometry={geometry}
      material={toyMaterial(finish)}
      position={position}
      castShadow={finish !== 'glow'}
      receiveShadow
    />
  );
}

// ------------------------------------------------------------------ ground, pool, deck, stones and trees

const rimGeometry = () =>
  geo('poolRim', () => {
    const [w, d] = WELLNESS_POOL.size;
    return [
      paint(box(w + WELLNESS_RIM, 0.06, WELLNESS_RIM), STONE, { at: [0, 0.03, -d / 2] }),
      // the front edge stops at the deck, which would be cut by it
      ...WELLNESS_BANKS.map(([x0, x1]) =>
        paint(box(x1 - x0, 0.06, WELLNESS_RIM), STONE, { at: [(x0 + x1) / 2 - WELLNESS_POOL.at[0], 0.03, d / 2] }),
      ),
      ...[-w / 2, w / 2].map((x) => paint(box(WELLNESS_RIM, 0.06, d - WELLNESS_RIM), STONE, { at: [x, 0.03, 0] })),
    ];
  });

const deckGeometry = () =>
  geo('deck', () => {
    const [w, d] = WELLNESS_DECK.size;
    const n = 7;
    // the top of every plank is at y 0.05, where the mat and the teapot stand
    return Array.from({ length: n }, (_, i) =>
      paint(box(w, 0.05, d / n - 0.015), i % 2 ? '#b07b4c' : '#a06d42', {
        at: [0, 0.025, -d / 2 + (i + 0.5) * (d / n)],
        shade: 0,
      }),
    );
  });

const stoneGeometry = () => geo('stone', () => [paint(cyl(0.24, 0.27, 0.035, 9), STONE, { at: [0, 0.018, 0] })]);

const treeGeometry = () => geo('tree', () => [treeTrunkGeometry().clone(), treeCanopyGeometry().clone()]);

export function WellnessGround({ onGroundClick }: { onGroundClick: (e: ThreeEvent<MouseEvent>) => void }) {
  const [poolX, poolZ] = WELLNESS_POOL.at;
  const [deckX, deckZ] = WELLNESS_DECK.at;
  return (
    <>
      <mesh position={[0, -0.25, 0]} receiveShadow onClick={onGroundClick}>
        <boxGeometry args={[40, 0.5, 40]} />
        <meshStandardMaterial color="#7fa05a" roughness={0.95} />
      </mesh>
      {/* shallow reflecting pool: only water, nothing swims here */}
      <group position={[poolX, 0, poolZ]}>
        <mesh material={waterMaterial()} position={[0, 0.01, 0]} receiveShadow>
          <boxGeometry args={[WELLNESS_POOL.size[0], 0.02, WELLNESS_POOL.size[1]]} />
        </mesh>
        <Toy geometry={rimGeometry()} />
      </group>
      <mesh
        geometry={deckGeometry()}
        material={toyMaterial()}
        position={[deckX, 0, deckZ]}
        receiveShadow
        onClick={onGroundClick}
      />
      <Scatter geometry={stoneGeometry()} spots={WELLNESS_STONES} />
      <Scatter geometry={treeGeometry()} spots={WELLNESS_TREES} />
    </>
  );
}

// ------------------------------------------------------------------ pavilion, lanterns and progress lotus

const POSTS_X = [-2.6, -0.9, 0.9, 2.6];
const LANTERNS_X = [-1.75, 0, 1.75];

/** Posts, two long beams and open rafters; textured as dark wood. */
const pergolaGeometry = () =>
  geo('pergola', () => [
    ...POSTS_X.flatMap((x) =>
      [-0.45, 0.45].map((z) => paint(box(0.11, WELLNESS_ROOF_Y, 0.11), '#ffffff', { at: [x, WELLNESS_ROOF_Y / 2, z] })),
    ),
    ...[-0.45, 0.45].map((z) => paint(box(5.5, 0.1, 0.09), '#ffffff', { at: [0, WELLNESS_ROOF_Y, z] })),
    ...Array.from({ length: 9 }, (_, i) =>
      paint(box(0.07, 0.06, 1.2), '#ffffff', { at: [-2.6 + i * 0.65, WELLNESS_ROOF_Y + 0.08, 0] }),
    ),
  ]);

/** Leaves and small flowers over the beams, and vines winding down the outer posts. */
const vineGeometry = () =>
  geo('vines', () => [
    ...Array.from({ length: 34 }, (_, i) =>
      paint(ball(0.1 + (i % 3) * 0.02, 7, 5), i % 2 ? LEAF : '#65a30d', {
        scale: [1.35, 0.55, 1],
        at: [-2.65 + i * 0.16, WELLNESS_ROOF_Y + 0.11, ((i * 5) % 7) * 0.15 - 0.45],
      }),
    ),
    ...[-2.6, 2.6].flatMap((x) =>
      Array.from({ length: 7 }, (_, i) =>
        paint(ball(0.07, 6, 5), i % 2 ? LEAF : '#65a30d', {
          at: [x + (i % 2 ? 0.07 : -0.07), 0.25 + i * 0.15, 0.5],
        }),
      ),
    ),
    ...[-2.2, -1.1, -0.45, 0.55, 1.25, 2.3].map((x) =>
      paint(ball(0.045, 6, 5), '#f9a8d4', { at: [x, WELLNESS_ROOF_Y + 0.17, 0.46], shade: 0 }),
    ),
  ]);

/** Square paper lanterns on a cord: the frame and cord... */
const lanternFrameGeometry = () =>
  geo('lanternFrame', () => [
    paint(cyl(0.008, 0.008, 0.12, 5), DARK_WOOD, { at: [0, 0.15, 0] }),
    ...[0.09, -0.09].map((y) => paint(box(0.17, 0.03, 0.17), DARK_WOOD, { at: [0, y, 0] })),
  ]);
/** ...and the light inside. */
const lanternGlowGeometry = () => geo('lanternGlow', () => [paint(box(0.13, 0.16, 0.13), GLOW, { shade: 0 })]);

export function WellnessPavilion() {
  return (
    <group position={WELLNESS_PAVILION_AT}>
      <mesh geometry={pergolaGeometry()} material={darkWoodMaterial()} castShadow receiveShadow raycast={noRaycast} />
      <Toy geometry={vineGeometry()} />
      {LANTERNS_X.map((x) => (
        <group key={x} position={[x, WELLNESS_ROOF_Y - 0.25, 0.52]}>
          <Toy geometry={lanternFrameGeometry()} />
          <Toy geometry={lanternGlowGeometry()} finish="glow" />
        </group>
      ))}
    </group>
  );
}

const lotusGeometry = () =>
  geo('lotus', () => [
    paint(cyl(0.15, 0.15, 0.012, 12), LEAF, { at: [0, 0.006, 0] }),
    ...Array.from({ length: 7 }, (_, i) => {
      const a = (i / 7) * Math.PI * 2;
      return paint(ball(0.05, 6, 5), '#f9a8d4', {
        scale: [0.7, 1.5, 0.7],
        rot: [Math.cos(a) * 0.6, 0, -Math.sin(a) * 0.6],
        at: [Math.sin(a) * 0.07, 0.05, Math.cos(a) * 0.07],
      });
    }),
  ]);
const lotusLightGeometry = () => geo('lotusLight', () => [paint(ball(0.04, 8, 6), GLOW, { at: [0, 0.08, 0], shade: 0 })]);

/** In front of the pergola, between its posts. */
const LOTUS_X = [-1.9, -1.2, -0.25, 0.65, 1.55, 2.45];

/** One lit lotus floats on the pool for each request answered. */
export function ProgressLotus({ count }: { count: number }) {
  return (
    <>
      {LOTUS_X.slice(0, count).map((x) => (
        <group key={x} position={[x, 0.02, -2.15]}>
          <Toy geometry={lotusGeometry()} />
          <Toy geometry={lotusLightGeometry()} finish="glow" />
        </group>
      ))}
    </>
  );
}

// ------------------------------------------------------------------ yoga mat

/** [z, mat, inset, roll, roll core]: two mats side by side, one violet and one orange. */
const MATS = [
  [-0.26, '#8b5cf6', '#a78bfa', '#7c3aed', '#c4b5fd'],
  [0.26, '#ea580c', '#fb923c', '#c2410c', '#fdba74'],
] as const;

const matGeometry = () =>
  geo('mat', () =>
    MATS.flatMap(([z, mat, inset, roll, core]) => [
      paint(box(0.98, 0.025, 0.46), mat, { at: [-0.08, 0.013, z], shade: 0 }),
      paint(box(0.84, 0.008, 0.34), inset, { at: [-0.08, 0.027, z], shade: 0 }),
      // the rolled end
      paint(cyl(0.08, 0.08, 0.47, 14), roll, { rot: [HALF, 0, 0], at: [0.46, 0.08, z] }),
      paint(cyl(0.035, 0.035, 0.48, 10), core, { rot: [HALF, 0, 0], at: [0.46, 0.08, z] }),
    ]),
  );

export function YogaMat() {
  return <Toy geometry={matGeometry()} />;
}

// ------------------------------------------------------------------ teapot, cups and the mint tea

/** Where the finished cup stands, local to the teapot target. */
const TEA_LOCAL: [number, number, number] = [
  WELLNESS_TEA_AT[0] - WELLNESS_TARGETS.teapot.at[0],
  WELLNESS_TEA_AT[1] - WELLNESS_TARGETS.teapot.at[1],
  WELLNESS_TEA_AT[2] - WELLNESS_TARGETS.teapot.at[2],
];
const TABLE_TOP = TEA_LOCAL[1];

const teaTableGeometry = () =>
  geo('teaTable', () => [
    paint(box(1.08, 0.07, 0.76), LIGHT_WOOD, { at: [0, TABLE_TOP - 0.035, 0] }),
    ...[-0.45, 0.45].flatMap((x) =>
      [-0.3, 0.3].map((z) => paint(box(0.09, TABLE_TOP - 0.07, 0.09), WOOD, { at: [x, (TABLE_TOP - 0.07) / 2, z] })),
    ),
  ]);

/** Round belly, lid with a knob, a long spout to the west and the handle to the east. */
const teapotGeometry = () =>
  geo('teapot', () => [
    paint(
      lathe([[0, 0], [0.11, 0], [0.18, 0.05], [0.21, 0.13], [0.18, 0.23], [0.11, 0.28], [0.1, 0.3], [0, 0.3]], 20),
      POT,
    ),
    paint(lathe([[0.11, 0], [0.09, 0.035], [0.04, 0.055], [0, 0.058]], 16), '#3aa89a', { at: [0, 0.295, 0] }),
    paint(ball(0.035, 8, 6), '#f4d58d', { at: [0, 0.37, 0] }),
    paint(cyl(0.025, 0.055, 0.24, 10), POT, { rot: [0, 0, 0.85], at: [-0.24, 0.19, 0] }),
    paint(ring(0.1, 0.025, Math.PI, 16), POT, { rot: [0, 0, -HALF], at: [0.18, 0.15, 0] }),
  ]);

const ceramic = () => once('wellness:ceramic', () => new THREE.MeshStandardMaterial({ color: '#fdf6e3', roughness: 0.3 }));

/** Two clean cups, upside down: nothing is served yet. */
function EmptyCups() {
  const { mug, mugHandle } = getCafeGeometries();
  return (
    <>
      {([[0.4, 0.2], [0.15, 0.26]] as const).map(([x, z]) => (
        <group key={x} position={[x, TABLE_TOP + 0.172, z]} rotation={[Math.PI, 0, 0]}>
          <mesh geometry={mug} material={ceramic()} castShadow />
          <mesh geometry={mugHandle} material={ceramic()} />
        </group>
      ))}
    </>
  );
}

const mintGeometry = () =>
  geo('mintLeaves', () =>
    ([[-0.03, 0.4], [0.035, -0.6]] as const).map(([x, yaw]) =>
      paint(ball(0.045, 8, 6), MINT, { scale: [1.3, 0.25, 0.7], rot: [0, yaw, x * 8], at: [x, 0.19, 0] }),
    ),
  );

const steamGeometry = () => once('wellness:steam', () => ball(0.032, 8, 6));
const steamMaterial = () =>
  once(
    'wellness:steamMat',
    () => new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, depthWrite: false }),
  );

function MintTea() {
  const { mug, mugHandle, saucer } = getCafeGeometries();
  const steam = useRef<THREE.Group>(null);
  useMapFrame(({ clock }) => {
    steam.current?.children.forEach((puff, i) => {
      const p = (clock.elapsedTime * 0.45 + i / 3) % 1;
      puff.position.set(Math.sin(p * 5 + i * 2) * 0.03, 0.22 + p * 0.28, 0);
      puff.scale.setScalar(Math.sin(p * Math.PI) + 0.01);
    });
  });
  return (
    <group position={TEA_LOCAL} scale={1.35}>
      <mesh geometry={saucer} material={ceramic()} receiveShadow />
      <group position={[0, 0.012, 0]}>
        <mesh geometry={mug} material={ceramic()} castShadow />
        <mesh geometry={mugHandle} material={ceramic()} rotation={[0, Math.PI, 0]} />
        <mesh position={[0, 0.15, 0]} rotation={[-HALF, 0, 0]}>
          <circleGeometry args={[0.083, 20]} />
          <meshStandardMaterial color="#b7c94a" roughness={0.2} />
        </mesh>
      </group>
      <Toy geometry={mintGeometry()} />
      <group ref={steam}>
        {[0, 1, 2].map((i) => (
          <mesh key={i} geometry={steamGeometry()} material={steamMaterial()} raycast={noRaycast} />
        ))}
      </group>
    </group>
  );
}

export function TeaTable({ ready }: { ready: boolean }) {
  return (
    <>
      <Toy geometry={teaTableGeometry()} />
      <Toy geometry={teapotGeometry()} position={[0.14, TABLE_TOP, -0.1]} finish="gloss" />
      <EmptyCups />
      {ready && <MintTea />}
    </>
  );
}

// ------------------------------------------------------------------ talking bench

const benchGeometry = () =>
  geo('bench', () => [
    ...[0, 1, 2].map((i) => paint(box(1.14, 0.06, 0.14), i % 2 ? '#c08850' : LIGHT_WOOD, { at: [0, 0.34, -0.14 + i * 0.16] })),
    ...[0.54, 0.72].map((y) => paint(box(1.14, 0.13, 0.05), LIGHT_WOOD, { at: [0, y, -0.23] })),
    ...[-0.52, 0.52].flatMap((x) => [
      paint(box(0.08, 0.8, 0.08), DARK_WOOD, { at: [x, 0.4, -0.23] }),
      paint(box(0.08, 0.48, 0.08), DARK_WOOD, { at: [x, 0.24, 0.2] }),
      paint(box(0.1, 0.05, 0.52), WOOD, { at: [x, 0.5, 0] }),
    ]),
    // two cushions: room for two people to talk
    paint(box(0.4, 0.06, 0.36), '#f97362', { at: [-0.25, 0.4, 0.02] }),
    paint(box(0.4, 0.06, 0.36), '#38bdf8', { at: [0.25, 0.4, 0.02] }),
  ]);

export function TalkBench() {
  return <Toy geometry={benchGeometry()} />;
}

// ------------------------------------------------------------------ wind chimes

const CHIME_TOP = 1.4;
/** [x, length] of each tube. */
const TUBES: readonly (readonly [number, number])[] = [
  [-0.22, 0.46],
  [-0.11, 0.58],
  [0, 0.7],
  [0.11, 0.54],
  [0.22, 0.42],
];

const chimeStandGeometry = () =>
  geo('chimeStand', () => [
    ...[-0.37, 0.37].flatMap((x) => [
      paint(box(0.08, 1.6, 0.08), DARK_WOOD, { at: [x, 0.8, 0] }),
      paint(box(0.12, 0.07, 0.42), DARK_WOOD, { at: [x, 0.035, 0] }),
    ]),
    paint(box(0.9, 0.09, 0.1), WOOD, { at: [0, 1.6, 0] }),
    paint(box(0.6, 0.06, 0.12), LIGHT_WOOD, { at: [0, CHIME_TOP + 0.03, 0] }),
    ...[-0.2, 0.2].map((x) => paint(cyl(0.008, 0.008, 0.14, 5), DARK_WOOD, { at: [x, CHIME_TOP + 0.11, 0] })),
  ]);

/** A cord and a metal tube hanging from the origin, so it swings from the top. */
const tubeGeometry = (length: number) =>
  geo(`tube:${length}`, () => [
    paint(cyl(0.006, 0.006, 0.12, 4), DARK_WOOD, { at: [0, -0.06, 0] }),
    paint(cyl(0.032, 0.032, length, 10), SILVER, { at: [0, -0.12 - length / 2, 0], shade: 0.3 }),
  ]);

export function WindChimes() {
  const tubes = useRef<THREE.Group>(null);
  useMapFrame(({ clock }) => {
    tubes.current?.children.forEach((tube, i) => {
      tube.rotation.z = Math.sin(clock.elapsedTime * 2.1 + i * 1.3) * 0.11;
      tube.rotation.x = Math.sin(clock.elapsedTime * 1.4 + i * 0.8) * 0.08;
    });
  });
  return (
    <>
      <Toy geometry={chimeStandGeometry()} />
      <group ref={tubes}>
        {TUBES.map(([x, length]) => (
          <group key={x} position={[x, CHIME_TOP, 0]}>
            <Toy geometry={tubeGeometry(length)} finish="gloss" />
          </group>
        ))}
      </group>
    </>
  );
}

// ------------------------------------------------------------------ carp pond

/** Half sizes of the stone rim: the pond stays inside its 1.3 x 1.0 obstacle. */
const POND_R = [0.65, 0.5] as const;

const pondGeometry = () =>
  geo('pond', () => [
    ...Array.from({ length: 18 }, (_, i) => {
      const a = (i / 18) * Math.PI * 2;
      return paint(ball(0.09 + (i % 3) * 0.008, 8, 6), i % 2 ? STONE : '#9f988b', {
        scale: [1, 0.7, 1],
        at: [Math.cos(a) * (POND_R[0] - 0.11), 0.05, Math.sin(a) * (POND_R[1] - 0.11)],
      });
    }),
  ]);

const pondWaterGeometry = () => once('wellness:pondWater', () => cyl(1, 1, 0.04, 28).scale(0.56, 1, 0.42));

/** A koi seen from above, nose to +x. */
const carpGeometry = (body: string, patch: string) =>
  geo(`carp:${body}`, () => [
    paint(ball(0.06, 10, 8), body, { scale: [1.8, 0.55, 0.85], shade: 0 }),
    paint(ball(0.035, 8, 6), patch, { scale: [1.4, 0.5, 1], at: [0.02, 0.022, 0], shade: 0 }),
    paint(cyl(0, 0.05, 0.09, 3), body, { rot: [0, 0, -HALF], scale: [1, 0.3, 1], at: [-0.13, 0, 0], shade: 0 }),
  ]);

const CARP = [
  ['#f97316', '#ffffff'],
  ['#ffffff', '#ef4444'],
  ['#fbbf24', '#f97316'],
  ['#ef4444', '#fef3c7'],
] as const;

export function CarpPond() {
  const school = useRef<THREE.Group>(null);
  useMapFrame(({ clock }) => {
    school.current?.children.forEach((fish, i) => {
      const a = clock.elapsedTime * (0.55 + (i % 2) * 0.12) + (i * Math.PI) / 2;
      const rx = i % 2 ? 0.25 : 0.37;
      const rz = i % 2 ? 0.17 : 0.26;
      fish.position.set(Math.cos(a) * rx, 0.075, Math.sin(a) * rz);
      fish.rotation.y = Math.atan2(-Math.cos(a) * rz, -Math.sin(a) * rx);
    });
  });
  return (
    <>
      <mesh geometry={pondWaterGeometry()} material={waterMaterial()} position={[0, 0.035, 0]} receiveShadow />
      <Toy geometry={pondGeometry()} />
      <group ref={school}>
        {CARP.map(([body, patch]) => (
          <mesh key={body} geometry={carpGeometry(body, patch)} material={toyMaterial('gloss')} raycast={noRaycast} />
        ))}
      </group>
    </>
  );
}

// ------------------------------------------------------------------ herb bed

const SOIL_Y = 0.2;

const bedGeometry = () =>
  geo('herbBed', () => [
    paint(box(1.02, SOIL_Y - 0.02, 0.72), '#4a3020', { at: [0, (SOIL_Y - 0.02) / 2, 0] }),
    ...[-0.37, 0.37].map((z) => paint(box(1.1, SOIL_Y + 0.02, 0.06), WOOD, { at: [0, (SOIL_Y + 0.02) / 2, z] })),
    ...[-0.52, 0.52].map((x) => paint(box(0.06, SOIL_Y + 0.02, 0.68), WOOD, { at: [x, (SOIL_Y + 0.02) / 2, 0] })),
  ]);

/** A mint sprig: a stem and pairs of leaves. */
const sprigGeometry = () =>
  geo('sprig', () => [
    paint(cyl(0.012, 0.016, 0.2, 5), LEAF, { at: [0, 0.1, 0] }),
    ...Array.from({ length: 8 }, (_, i) => {
      const a = i * HALF + (i > 3 ? 0.7 : 0);
      const y = i > 3 ? 0.17 : 0.08;
      return paint(ball(0.05, 7, 5), i % 2 ? MINT : '#6cc06a', {
        scale: [1.3, 0.35, 0.8],
        rot: [0, -a, 0.35],
        at: [Math.cos(a) * 0.05, y, Math.sin(a) * 0.05],
      });
    }),
    paint(ball(0.035, 7, 5), '#86d17f', { at: [0, 0.21, 0] }),
  ]);

const SPRIGS: readonly (readonly [number, number, number])[] = [-0.38, -0.19, 0, 0.19, 0.38].flatMap((x, i) =>
  [-0.21, 0, 0.21].map((z, j) => [x + (j % 2) * 0.04, z, 0.85 + ((i + j) % 3) * 0.14] as const),
);

export function HerbBed() {
  return (
    <>
      <Toy geometry={bedGeometry()} />
      <group position={[0, SOIL_Y - 0.02, 0]}>
        <Scatter geometry={sprigGeometry()} spots={SPRIGS} />
      </group>
    </>
  );
}

// ------------------------------------------------------------------ the garden gate, in town

const gateParts = () => [
  ...[-0.62, 0.62].map((x) => paint(box(0.12, 1.2, 0.12), DARK_WOOD, { at: [x, 0.6, 0] })),
  paint(box(1.5, 0.36, 0.1), LEAF, { at: [0, 1.28, 0] }),
  // a pot of mint on the side away from the street
  paint(cyl(0.2, 0.15, 0.24, 12), POT, { at: [0.95, 0.12, 0] }),
  ...[-0.08, 0.08].map((x) => sprigGeometry().clone().translate(0.95 + x, 0.22, 0)),
];

/** Arch and mint pot behind the town portal. Decoration only: no collider. */
export function WellnessTownGate() {
  const [x, , z] = WELLNESS_TOWN_DOOR.position;
  const texture = signTexture('wellness:town', 512, 112, (c) => {
    c.fillStyle = LEAF;
    c.fillRect(0, 0, 512, 112);
    write(c, 'WELLNESS 🌿', 256, 58, 60, '#fff7e6');
  });
  return (
    <group position={[x, 0.04, z - 0.55]}>
      <mesh geometry={geo('townGate', gateParts)} material={toyMaterial()} castShadow raycast={noRaycast} />
      <Sign texture={texture} size={[1.4, 0.3]} fallback={LEAF} position={[0, 1.28, 0.056]} />
    </group>
  );
}
