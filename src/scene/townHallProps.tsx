import { useRef } from 'react';
import { type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { HALL_IDEAS, type HallIdea } from '../domain/townHallDebate';
import { getCafeTextures } from './cafeTextures';
import { useMapFrame } from './mapVisibility';
import { Sign, signTexture, write } from './maps/stationSigns';
import {
  HALL_CHAIRS,
  HALL_CIRCLE,
  HALL_CLOCK_AT,
  HALL_FACADE_Z,
  HALL_IDEA_SPOTS,
  HALL_PULPIT_AT,
  HALL_TARGETS,
  HALL_TOWN_BUILDING,
  HALL_TREES,
} from './townHallLayout';
import { ball, box, cyl, merge, once, paint, ring, toyMaterial } from './toyKit';
import { chairGeometry, treeCanopyGeometry, treeTrunkGeometry } from './toyProps';
import { Scatter } from './wildlifeProps';

const noRaycast = () => null;
const HALF = Math.PI / 2;
const MARBLE = '#ece7dc';
const MARBLE_DARK = '#c9c2b4';
const STONE = '#d8cfbd';
const WALNUT = '#5b3a24';
const WOOD = '#8a5a35';
const BRASS = '#d4a017';
const NAVY = '#1e3a5f';
const INK = '#1f2937';

// ------------------------------------------------------------------ neoclassical facade

/** A triangle prism `w` wide and `h` tall with its base at y. */
const pediment = (w: number, h: number, d: number, color: string, y: number, z: number) =>
  paint(cyl(1, 1, d, 3), color, { scale: [w / Math.sqrt(3), 1, h / 1.5], rot: [-HALF, 0, 0], at: [0, y + h / 3, z] });

/** Marble stairs towards +z, local to the facade; drawn with the marble texture. */
const stairsParts = () =>
  [0, 1, 2].map((i) => paint(box(5.6 - i * 0.3, 0.1, 1.1 - i * 0.28), i % 2 ? MARBLE_DARK : MARBLE, { at: [0, 0.05 + i * 0.1, 0.5 - i * 0.14] }));

/** Local to the facade: six columns, beam, pediment and the clock face. */
const facadeParts = () => [
  paint(box(5.2, 1.5, 0.4), STONE, { at: [0, 1.05, -0.4] }),
  // door and tall windows
  paint(box(0.6, 0.95, 0.06), WALNUT, { at: [0, 0.77, -0.18] }),
  paint(ball(0.035, 8, 6), BRASS, { at: [0.14, 0.75, -0.14] }),
  ...[-1.92, -0.96, 0.96, 1.92].map((x) => paint(box(0.4, 0.8, 0.06), '#4b6b88', { at: [x, 1.0, -0.18] })),
  ...[-2.4, -1.44, -0.48, 0.48, 1.44, 2.4].flatMap((x) => [
    paint(box(0.3, 0.08, 0.3), MARBLE_DARK, { at: [x, 0.34, 0.1] }),
    paint(cyl(0.1, 0.12, 1.35, 12), MARBLE, { at: [x, 1.05, 0.1], shade: 0.25 }),
    paint(box(0.3, 0.09, 0.3), MARBLE_DARK, { at: [x, 1.77, 0.1] }),
  ]),
  paint(box(5.5, 0.18, 0.75), MARBLE, { at: [0, 1.9, -0.18] }),
  pediment(5.7, 0.8, 0.6, MARBLE, 1.99, -0.1),
  paint(cyl(0.27, 0.27, 0.08, 24), '#fffdf5', { rot: [HALF, 0, 0], at: [0, HALL_CLOCK_AT[1], 0.25], shade: 0 }),
  paint(ring(0.28, 0.035, Math.PI * 2, 28), BRASS, { at: [0, HALL_CLOCK_AT[1], 0.29] }),
  ...Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2;
    return paint(ball(0.018, 6, 4), INK, { at: [Math.sin(a) * 0.21, HALL_CLOCK_AT[1] + Math.cos(a) * 0.21, 0.3], shade: 0 });
  }),
];

const handGeometry = (length: number, width: number) =>
  once(`hall:hand:${length}`, () => merge([paint(box(width, length, 0.015), INK, { at: [0, length / 2 - 0.02, 0], shade: 0 })]));

/** The civic clock's hands turn: a minute every second. */
function ClockHands() {
  const minute = useRef<THREE.Mesh>(null);
  const hour = useRef<THREE.Mesh>(null);
  useMapFrame((_, delta) => {
    const turn = Math.min(delta, 0.05) * (Math.PI / 30);
    if (minute.current) minute.current.rotation.z -= turn;
    if (hour.current) hour.current.rotation.z -= turn / 12;
  });
  return (
    <group position={[HALL_CLOCK_AT[0], HALL_CLOCK_AT[1], HALL_CLOCK_AT[2] - 0.03]}>
      <mesh ref={hour} geometry={handGeometry(0.14, 0.04)} material={toyMaterial()} rotation={[0, 0, 1.05]} raycast={noRaycast} />
      <mesh ref={minute} geometry={handGeometry(0.21, 0.025)} material={toyMaterial()} position={[0, 0, 0.018]} raycast={noRaycast} />
    </group>
  );
}

// ------------------------------------------------------------------ square furniture

/** The walnut body of the lectern: pale vertex colours, the dark wood texture gives the tone. */
const pulpitWoodParts = () => [
  paint(box(0.46, 0.07, 0.4), '#cccccc', { at: [0, 0.035, 0] }),
  paint(box(0.34, 0.7, 0.28), '#ffffff', { at: [0, 0.41, 0] }),
  paint(box(0.46, 0.07, 0.38), '#cccccc', { rot: [0.22, 0, 0], at: [0, 0.8, 0] }),
];

/** Brass plate and microphone. */
const pulpitParts = () => [
  paint(box(0.2, 0.2, 0.02), BRASS, { at: [0, 0.5, 0.15] }),
  paint(cyl(0.012, 0.012, 0.26, 6), BRASS, { rot: [-0.35, 0, 0], at: [-0.08, 0.95, -0.05] }),
  paint(ball(0.045, 10, 8), BRASS, { at: [-0.08, 1.08, -0.1] }),
];

/** Posts, back board and ledge of the proposal mural. */
const muralParts = () => [
  ...[-2.04, 2.04].map((x) => paint(box(0.1, 1.6, 0.1), WALNUT, { at: [x, 0.8, -0.08] })),
  paint(box(4.2, 1.0, 0.08), WOOD, { at: [0, 0.95, -0.08] }),
  paint(box(4.3, 0.08, 0.16), WALNUT, { at: [0, 1.5, -0.06] }),
];

/** A cloth-covered table with a ballot box; the slot is on top. */
const urnParts = () => [
  paint(box(0.62, 0.5, 0.42), NAVY, { at: [0, 0.25, 0] }),
  paint(box(0.68, 0.05, 0.48), MARBLE, { at: [0, 0.53, 0] }),
  paint(box(0.42, 0.34, 0.3), '#bfdbfe', { at: [0, 0.73, 0], shade: 0.1 }),
  paint(box(0.46, 0.05, 0.34), WALNUT, { at: [0, 0.925, 0] }),
  paint(box(0.22, 0.012, 0.035), INK, { at: [0, 0.955, 0], shade: 0 }),
];

const ballotParts = () => [paint(box(0.18, 0.2, 0.012), '#ffffff', { rot: [0, 0, 0.12], at: [0, 1.01, 0], shade: 0 })];

const easelParts = () => [
  ...[-0.38, 0.38].map((x) => paint(box(0.05, 0.56, 0.05), WALNUT, { at: [x, 0.28, -0.04] })),
  paint(box(1.06, 0.82, 0.05), WALNUT, { at: [0, 0.88, -0.02] }),
];

// ------------------------------------------------------------------ the ideas, once chosen

/** An empty paved plot, waiting for an idea. */
const plotParts = () => [paint(box(1.05, 0.03, 0.85), MARBLE_DARK, { at: [0, 0.015, 0], shade: 0 })];

const treeParts = () => [treeTrunkGeometry().clone(), treeCanopyGeometry().clone()];

const plantedParts = () => [
  paint(box(1.05, 0.18, 0.7), WOOD, { at: [0, 0.09, 0] }),
  paint(box(0.95, 0.04, 0.6), '#6b4423', { at: [0, 0.2, 0] }),
  ...[-0.28, 0.28].flatMap((x) => treeParts().map((part) => part.scale(0.62, 0.7, 0.62).translate(x, 0.18, 0))),
  ...[-0.4, 0, 0.4].map((x) => paint(ball(0.05, 8, 6), '#f472b6', { at: [x, 0.25, 0.26] })),
];

const stallParts = () => [
  paint(box(0.95, 0.42, 0.5), WOOD, { at: [0, 0.21, 0] }),
  ...[-0.45, 0.45].map((x) => paint(box(0.06, 1.1, 0.06), WALNUT, { at: [x, 0.55, -0.2] })),
  ...Array.from({ length: 6 }, (_, i) =>
    paint(box(0.18, 0.05, 0.65), i % 2 ? '#fdf6ea' : '#dc2626', { rot: [0.22, 0, 0], at: [-0.45 + i * 0.18, 1.12, 0], shade: 0 }),
  ),
  ...['#dc2626', '#f97316', '#fde047', '#65a30d', '#7c3aed'].map((color, i) =>
    paint(ball(0.09, 10, 8), color, { at: [-0.34 + i * 0.17, 0.5, 0.06] }),
  ),
];

const stageParts = () => [
  paint(box(1.05, 0.2, 0.75), WALNUT, { at: [0, 0.1, 0] }),
  paint(box(1.05, 0.03, 0.75), '#d9a066', { at: [0, 0.215, 0], shade: 0 }),
  paint(box(1.0, 0.7, 0.06), '#7c3aed', { at: [0, 0.57, -0.32] }),
  ...[-0.36, 0.36].flatMap((x) => [
    paint(box(0.2, 0.3, 0.18), INK, { at: [x, 0.38, -0.1] }),
    paint(cyl(0.06, 0.06, 0.02, 12), '#9ca3af', { rot: [HALF, 0, 0], at: [x, 0.36, 0] }),
  ]),
  paint(cyl(0.012, 0.012, 0.42, 6), BRASS, { at: [0, 0.44, 0.15] }),
  paint(ball(0.05, 10, 8), INK, { at: [0, 0.67, 0.15] }),
  // music notes on the backdrop
  ...[-0.22, 0.2].flatMap((x) => [
    paint(ball(0.055, 8, 6), '#fde047', { at: [x, 0.7, -0.27], shade: 0 }),
    paint(box(0.018, 0.18, 0.018), '#fde047', { at: [x + 0.045, 0.79, -0.27], shade: 0 }),
  ]),
];

export const HALL_GEOMETRY = {
  stairs: stairsParts,
  facade: facadeParts,
  pulpitWood: pulpitWoodParts,
  pulpit: pulpitParts,
  mural: muralParts,
  urn: urnParts,
  ballot: ballotParts,
  easel: easelParts,
  plot: plotParts,
  trees: plantedParts,
  market: stallParts,
  stage: stageParts,
} as const;

const geometryOf = (kind: keyof typeof HALL_GEOMETRY) => once(`hall:${kind}`, () => merge(HALL_GEOMETRY[kind]()));

export function HallProp({ kind }: { kind: keyof typeof HALL_GEOMETRY }) {
  return <mesh geometry={geometryOf(kind)} material={toyMaterial()} castShadow receiveShadow />;
}

const marbleMaterial = () =>
  once('hall:marble', () => {
    const { marbleColor, marbleBump } = getCafeTextures();
    return new THREE.MeshStandardMaterial({ vertexColors: true, map: marbleColor, bumpMap: marbleBump, bumpScale: 0.008, roughness: 0.8 });
  });

const walnutMaterial = () =>
  once('hall:walnut', () => {
    const { darkWoodColor, darkWoodBump } = getCafeTextures();
    const material = new THREE.MeshStandardMaterial({ vertexColors: true, map: darkWoodColor, bumpMap: darkWoodBump, bumpScale: 0.01, roughness: 0.7 });
    if (!darkWoodColor) material.color.set(WALNUT);
    return material;
  });

// ------------------------------------------------------------------ mural panels and speech cards

const IDEA_LOOK: Record<HallIdea, { icon: string; words: readonly string[] }> = {
  trees: { icon: '🌳', words: ['MORE', 'TREES'] },
  market: { icon: '🛍️', words: ['MARKET'] },
  stage: { icon: '🎵', words: ['MUSIC', 'STAGE'] },
};

/** One votable icon of the mural; local to its target. A chosen one gets a gold frame and a tick. */
export function IdeaPanel({ idea, chosen }: { idea: HallIdea; chosen: boolean }) {
  const { icon, words } = IDEA_LOOK[idea];
  const texture = signTexture(`hall:idea:${idea}`, 256, 256, (c) => {
    c.fillStyle = '#fef3c7';
    c.fillRect(0, 0, 256, 256);
    write(c, icon, 128, 68, 104, INK);
    words.forEach((word, i) => write(c, word, 128, words.length === 1 ? 184 : 160 + i * 62, 54, INK));
  });
  const tick = signTexture('hall:tick', 96, 96, (c) => {
    c.fillStyle = '#15803d';
    c.fillRect(0, 0, 96, 96);
    write(c, '✓', 48, 52, 76, '#ffffff');
  });
  return (
    <group position={[0, 0.98, 0.04]}>
      <Sign texture={texture} size={[0.82, 0.82]} fallback="#fef3c7" />
      {chosen && (
        <>
          <mesh
            geometry={once('hall:frame', () =>
              merge([
                ...[-0.45, 0.45].map((x) => paint(box(0.08, 0.98, 0.04), BRASS, { at: [x, 0, 0] })),
                ...[-0.45, 0.45].map((y) => paint(box(0.82, 0.08, 0.04), BRASS, { at: [0, y, 0] })),
              ]),
            )}
            material={toyMaterial('glow')}
            raycast={noRaycast}
          />
          <Sign texture={tick} size={[0.3, 0.3]} fallback="#15803d" position={[0.36, 0.38, 0.05]} />
        </>
      )}
    </group>
  );
}

/** Two short lines in big letters, so the card reads on a phone. */
export function SpeechCard({ lines, id }: { lines: readonly [string, string]; id: string }) {
  const texture = signTexture(`hall:card:${id}`, 256, 196, (c) => {
    c.fillStyle = '#fffdf5';
    c.fillRect(0, 0, 256, 196);
    write(c, lines[0], 128, 56, 80, INK);
    write(c, lines[1], 128, 142, 80, INK);
  });
  return (
    <>
      <HallProp kind="easel" />
      <Sign texture={texture} size={[0.99, 0.76]} fallback="#fffdf5" position={[0, 0.88, 0.012]} />
    </>
  );
}

/** A small name plate at a neighbour's feet. */
export function NamePlate({ name }: { name: string }) {
  const texture = signTexture(`hall:name:${name}`, 160, 64, (c) => {
    c.fillStyle = NAVY;
    c.fillRect(0, 0, 160, 64);
    write(c, name, 80, 34, 40, '#ffffff');
  });
  return <Sign texture={texture} size={[0.46, 0.18]} fallback={NAVY} position={[0, 0.1, 0.24]} />;
}

// ------------------------------------------------------------------ the square

const squareTreeGeometry = () => once('hall:squareTree', () => merge(treeParts()));

/** Rings of paving round the lectern, flush with the ground. */
const pavingGeometry = () =>
  once('hall:paving', () =>
    merge(
      [1.2, 2.3, 3.4, 4.5].map((r, i) =>
        paint(ring(r, 0.05, Math.PI * 2, 56), i % 2 ? MARBLE : MARBLE_DARK, {
          scale: [1, 1, 0.12],
          rot: [HALF, 0, 0],
          at: [HALL_CIRCLE[0], 0.008, HALL_CIRCLE[1]],
          shade: 0,
        }),
      ),
    ),
  );

/** Everything that does not change: ground, facade, mural, lectern, chairs and trees. */
export function CouncilSquare({ onGroundClick }: { onGroundClick: (e: ThreeEvent<MouseEvent>) => void }) {
  return (
    <>
      <mesh position={[0, -0.25, 0]} receiveShadow onClick={onGroundClick}>
        <boxGeometry args={[40, 0.5, 40]} />
        <meshStandardMaterial color="#bdb3a0" roughness={0.95} />
      </mesh>
      <mesh geometry={pavingGeometry()} material={toyMaterial()} receiveShadow raycast={noRaycast} />
      <group position={[0, 0, HALL_FACADE_Z]}>
        <mesh geometry={geometryOf('stairs')} material={marbleMaterial()} castShadow receiveShadow />
        <HallProp kind="facade" />
      </group>
      <ClockHands />
      <group position={[0, 0, HALL_TARGETS.market.at[2]]}>
        <HallProp kind="mural" />
      </group>
      <group position={HALL_PULPIT_AT}>
        <mesh geometry={geometryOf('pulpitWood')} material={walnutMaterial()} castShadow receiveShadow />
        <HallProp kind="pulpit" />
      </group>
      <Scatter geometry={chairGeometry(WALNUT, NAVY)} spots={HALL_CHAIRS} turn />
      <Scatter geometry={squareTreeGeometry()} spots={HALL_TREES} />
    </>
  );
}

/** The two plots; at the end the chosen ideas stand on them. */
export function IdeaPlots({ ideas, built }: { ideas: readonly HallIdea[]; built: boolean }) {
  const chosen = HALL_IDEAS.filter((idea) => ideas.includes(idea));
  return (
    <>
      {HALL_IDEA_SPOTS.map((at, i) => (
        <group key={i} position={at}>
          <HallProp kind={built && chosen[i] ? chosen[i] : 'plot'} />
        </group>
      ))}
    </>
  );
}

// ------------------------------------------------------------------ the town hall, in town

const townParts = () => [
  paint(box(2.3, 1.2, 0.8), STONE, { at: [0, 0.6, -0.08] }),
  paint(box(2.34, 0.08, 0.34), MARBLE_DARK, { at: [0, 0.04, 0.33] }),
  paint(box(0.38, 0.66, 0.05), WALNUT, { at: [0, 0.41, 0.34] }),
  ...[-0.82, -0.5, 0.5, 0.82].map((x) => paint(cyl(0.055, 0.065, 1.08, 10), MARBLE, { at: [x, 0.62, 0.4] })),
  paint(box(2.4, 0.26, 0.98), MARBLE, { at: [0, 1.29, 0] }),
  pediment(2.4, 0.5, 0.9, MARBLE, 1.42, 0),
  paint(cyl(0.13, 0.13, 0.04, 18), '#fffdf5', { rot: [HALF, 0, 0], at: [0, 1.6, 0.46], shade: 0 }),
  paint(ring(0.135, 0.02, Math.PI * 2, 18), BRASS, { at: [0, 1.6, 0.48] }),
  paint(box(0.018, 0.1, 0.012), INK, { at: [0, 1.64, 0.49], shade: 0 }),
  paint(box(0.08, 0.018, 0.012), INK, { at: [0.03, 1.6, 0.49], shade: 0 }),
];

/** The small facade behind the town portal, on its own lot. */
export function TownHallFacade() {
  const [x, z] = HALL_TOWN_BUILDING;
  const texture = signTexture('hall:town', 512, 64, (c) => {
    c.fillStyle = NAVY;
    c.fillRect(0, 0, 512, 64);
    write(c, 'TOWN HALL 🏛️', 256, 34, 46, '#fff7e6');
  });
  return (
    <group position={[x, 0.04, z]}>
      <mesh geometry={once('hall:town', () => merge(townParts()))} material={toyMaterial()} castShadow receiveShadow raycast={noRaycast} />
      <Sign texture={texture} size={[1.8, 0.22]} fallback={NAVY} position={[0, 1.29, 0.495]} />
    </group>
  );
}
