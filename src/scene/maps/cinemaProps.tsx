import { useLayoutEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { type ThreeElements } from '@react-three/fiber';
import * as THREE from 'three';
import { getCafeTextures } from '../cafeTextures';
import { CINEMA_PARTITION, CINEMA_TARGETS, MY_SEAT, ROW_Z, SEAT_PITCH, SEAT_ROWS, SEAT_X0, SEATS_PER_ROW } from '../cinemaLayout';
import { useMapFrame } from '../mapVisibility';
import { StylizedHumanoid } from '../StylizedCharacters';
import { ball, box, cyl, lathe, merge, once, paint, pill, ring, toyMaterial, type Vec3 } from '../toyKit';
import { pottedPlantGeometry } from '../toyProps';
import { Sign, signTexture, write } from './stationSigns';

const noRaycast = () => null;
const HALF = Math.PI / 2;
const VELVET = '#9f1239';
const DEEP_RED = '#7f1d1d';
const GOLD = '#d4a017';
const DARK = '#1f1418';
const KERNEL = '#fef3c7';
const at = (v: Vec3) => v as [number, number, number];

/** Where the pieces sit, in their target's coordinates; the tests keep each inside its target's hit box. */
export const POSTER_X = [-0.48, 0, 0.48] as const;
export const POSTER_Y = 1.1;
export const BUCKET_AT: Vec3 = [0.36, 0.77, 0.12];
export const SEAT_BUCKET_AT: Vec3 = [0, 0.32, -0.04];
export const SCREEN_FACE = { y: 0.66, z: -0.085, w: 2.84, h: 1.12 };

// ------------------------------------------------------------------ pieces in their target's coordinates

/** Poster stand: two legs, a dark board with three gold frames and a "now showing" header. */
const posterStandParts = () => [
  ...[-0.7, 0.7].flatMap((x) => [
    paint(box(0.05, 1.55, 0.05), DARK, { at: [x, 0.775, 0] }),
    paint(box(0.08, 0.04, 0.5), DARK, { at: [x, 0.02, 0] }),
  ]),
  paint(box(1.44, 0.82, 0.04), DARK, { at: [0, POSTER_Y, -0.04] }),
  ...POSTER_X.map((x) => paint(box(0.44, 0.66, 0.02), GOLD, { at: [x, POSTER_Y, -0.01] })),
  paint(box(1.46, 0.16, 0.05), DEEP_RED, { at: [0, 1.66, -0.02] }),
  paint(box(1.5, 0.03, 0.07), GOLD, { at: [0, 1.755, -0.02] }),
];
/** Glowing frame round the funny movie once it is chosen. */
const chosenParts = () => {
  const [x, y] = [POSTER_X[0], POSTER_Y];
  return [
    paint(box(0.5, 0.03, 0.02), '#fde047', { at: [x, y + 0.345, 0.012], shade: 0 }),
    paint(box(0.5, 0.03, 0.02), '#fde047', { at: [x, y - 0.345, 0.012], shade: 0 }),
    paint(box(0.03, 0.72, 0.02), '#fde047', { at: [x - 0.235, y, 0.012], shade: 0 }),
    paint(box(0.03, 0.72, 0.02), '#fde047', { at: [x + 0.235, y, 0.012], shade: 0 }),
  ];
};

/** Art-deco box office: burgundy base with a gold band, glass booth above and a stepped roof. */
const boothParts = () => [
  paint(box(1.2, 0.9, 0.7), DEEP_RED, { at: [0, 0.45, -0.05] }),
  paint(box(1.22, 0.05, 0.72), GOLD, { at: [0, 0.92, -0.05] }),
  ...[-0.3, 0, 0.3].map((x) => paint(box(0.04, 0.8, 0.02), GOLD, { at: [x, 0.42, 0.305] })),
  paint(box(1.1, 0.04, 0.2), GOLD, { at: [0, 0.95, 0.33] }),
  paint(box(1.1, 0.4, 0.03), DARK, { at: [0, 1.15, -0.36] }),
  ...[-0.57, 0.57].flatMap((x) => [-0.3, 0.3].map((z) => paint(box(0.06, 0.42, 0.06), GOLD, { at: [x, 1.16, z] }))),
  paint(box(1.26, 0.07, 0.76), DEEP_RED, { at: [0, 1.385, -0.05] }),
  paint(box(0.8, 0.06, 0.5), GOLD, { at: [0, 1.45, -0.05] }),
  paint(box(0.36, 0.05, 0.3), DEEP_RED, { at: [0, 1.505, -0.05] }),
  // ticket roll and its dispenser behind the glass
  paint(box(0.2, 0.12, 0.14), '#9ca3af', { at: [0.25, 1.03, 0.05] }),
  paint(cyl(0.05, 0.05, 0.1, 14), '#fb923c', { rot: [0, 0, HALF], at: [0.25, 1.13, 0.05] }),
];
/** The learner's ticket, waiting on the counter. */
const boughtTicketParts = () => [
  paint(box(0.2, 0.008, 0.09), '#fb923c', { rot: [0, 0.3, 0], at: [-0.2, 0.976, 0.34], shade: 0 }),
  paint(box(0.012, 0.009, 0.09), '#fff7ed', { rot: [0, 0.3, 0], at: [-0.16, 0.978, 0.35], shade: 0 }),
];

/** Striped paper bucket, origin at its foot. */
const bucketParts = () => {
  const n = 12;
  return Array.from({ length: n }, (_, i) =>
    paint(new THREE.CylinderGeometry(0.09, 0.065, 0.22, 2, 1, true, (i / n) * Math.PI * 2, (Math.PI * 2) / n), i % 2 ? '#ffffff' : '#dc2626', {
      at: [0, 0.11, 0],
    }),
  ).concat([paint(cyl(0.065, 0.065, 0.01, 14), '#dc2626', { at: [0, 0.005, 0] })]);
};
/** A heap of popcorn, origin at the base of the heap. */
const heap = (r: number, n: number, seed: number) =>
  Array.from({ length: n }, (_, i) => {
    const a = i * 2.4 + seed;
    const d = r * Math.sqrt((i + 0.5) / n);
    return paint(ball(0.028, 7, 5), i % 5 ? KERNEL : '#fde68a', { at: [Math.cos(a) * d, 0.02 + (1 - d / r) * r * 0.5, Math.sin(a) * d] });
  });
const bucketFullParts = () => heap(0.075, 14, 0.3).map((g) => g.translate(0, 0.22, 0));

/** Red popcorn cart on wheels; the glass of the machine is drawn on its own. */
const cartParts = () => [
  paint(box(0.95, 0.62, 0.6), '#dc2626', { at: [0, 0.42, 0] }),
  ...[-0.36, -0.12, 0.12, 0.36].map((x) => paint(box(0.08, 0.6, 0.01), '#ffffff', { at: [x, 0.42, 0.305] })),
  paint(box(1.0, 0.04, 0.64), GOLD, { at: [0, 0.75, 0] }),
  ...[-0.4, 0.4].flatMap((x) => [-0.2, 0.2].map((z) => paint(cyl(0.1, 0.1, 0.04, 14), '#111827', { rot: [0, 0, HALF], at: [x, 0.1, z] }))),
  // the machine: red base and roof, gold corner posts, a kettle hanging inside
  paint(box(0.52, 0.04, 0.38), DEEP_RED, { at: [-0.1, 0.79, -0.05] }),
  ...[-0.34, 0.14].flatMap((x) => [-0.22, 0.12].map((z) => paint(box(0.03, 0.5, 0.03), GOLD, { at: [x, 1.04, z] }))),
  paint(box(0.56, 0.06, 0.42), DEEP_RED, { at: [-0.1, 1.3, -0.05] }),
  paint(new THREE.ConeGeometry(0.16, 0.1, 4), GOLD, { rot: [0, Math.PI / 4, 0], at: [-0.1, 1.38, -0.05] }),
  paint(cyl(0.012, 0.012, 0.08, 6), '#9ca3af', { at: [-0.1, 1.23, -0.05] }),
  paint(cyl(0.07, 0.06, 0.07, 14), '#cbd5e1', { at: [-0.1, 1.16, -0.05] }),
  ...heap(0.2, 26, 1).map((g) => g.scale(1, 1, 0.65).translate(-0.1, 0.81, -0.05)),
];

/** One velvet seat, facing -z (the screen), origin on the floor. Also the instanced seat of the rows. */
const seatParts = () => [
  paint(box(0.3, 0.22, 0.28), DARK, { at: [0, 0.11, 0] }),
  paint(box(0.4, 0.1, 0.38), VELVET, { at: [0, 0.27, -0.02] }),
  paint(box(0.42, 0.5, 0.1), VELVET, { rot: [-0.12, 0, 0], at: [0, 0.52, 0.17] }),
  ...[-0.225, 0.225].map((x) => paint(box(0.05, 0.08, 0.36), DARK, { at: [x, 0.4, 0] })),
];
/** Gold number plate on the back of the visit seat. */
const seatPlateParts = () => [paint(box(0.24, 0.12, 0.012), GOLD, { rot: [-0.12, 0, 0], at: [0, 0.62, 0.232] })];
/** Warm glow along the top of the seat once the learner sits. */
const seatGlowParts = () => [paint(box(0.44, 0.035, 0.12), '#fde047', { rot: [-0.12, 0, 0], at: [0, 0.79, 0.2], shade: 0 })];

/** Dark frame with a thin gold rim round the screen (origin at the screen's bottom centre). */
const screenParts = () => [
  paint(box(3.04, 1.28, 0.06), DARK, { at: [0, 0.66, -0.12] }),
  paint(box(3.04, 0.035, 0.06), GOLD, { at: [0, 1.29, -0.1] }),
  paint(box(3.04, 0.035, 0.06), GOLD, { at: [0, 0.035, -0.1] }),
  ...[-1.5, 1.5].map((x) => paint(box(0.035, 1.26, 0.06), GOLD, { at: [x, 0.66, -0.1] })),
];

/** Vintage projector on its pedestal, lens to -z; the reels spin on their own. */
const projectorParts = () => [
  paint(cyl(0.16, 0.24, 0.85, 16), '#374151', { at: [0, 0.425, 0] }),
  paint(box(0.34, 0.3, 0.5), '#1f2937', { at: [0, 1.0, 0] }),
  paint(box(0.36, 0.04, 0.52), GOLD, { at: [0, 0.86, 0] }),
  paint(cyl(0.065, 0.075, 0.16, 16), '#111827', { rot: [HALF, 0, 0], at: [0, 1.02, -0.32] }),
  paint(ring(0.07, 0.012, Math.PI * 2, 18), GOLD, { at: [0, 1.02, -0.4] }),
  paint(cyl(0.05, 0.05, 0.14, 10), '#4b5563', { at: [0, 1.2, 0.16] }),
  ...[-0.12, 0.18].map((z) => paint(box(0.03, 0.16, 0.03), '#4b5563', { at: [0, 1.22, z] })),
];
const reelParts = () => [
  paint(cyl(0.16, 0.16, 0.035, 22), '#9ca3af', { rot: [0, 0, HALF] }),
  ...[0, 1, 2].map((i) => paint(cyl(0.035, 0.035, 0.04, 10), '#1f2937', { rot: [0, 0, HALF], at: [0, Math.cos((i * 2 * Math.PI) / 3) * 0.09, Math.sin((i * 2 * Math.PI) / 3) * 0.09] })),
  paint(cyl(0.025, 0.025, 0.05, 10), GOLD, { rot: [0, 0, HALF] }),
];

/** Every merged, vertex-painted geometry of the cinema, by name. */
export const CINEMA_GEOMETRY = {
  posterStand: posterStandParts,
  chosen: chosenParts,
  booth: boothParts,
  boughtTicket: boughtTicketParts,
  bucket: bucketParts,
  bucketFull: bucketFullParts,
  cart: cartParts,
  seat: seatParts,
  seatPlate: seatPlateParts,
  seatGlow: seatGlowParts,
  screen: screenParts,
  projector: projectorParts,
  reel: reelParts,
};
export type CinemaKind = keyof typeof CINEMA_GEOMETRY;

const geometryOf = (kind: CinemaKind) => once(`cinema:${kind}`, () => merge(CINEMA_GEOMETRY[kind]()));

/** One merged mesh, built once. Props never take taps: their Target's hit box does. */
export function CinemaProp({ kind, finish, ...props }: { kind: CinemaKind; finish?: 'matte' | 'gloss' | 'glow' } & ThreeElements['mesh']) {
  return <mesh geometry={geometryOf(kind)} material={toyMaterial(finish)} castShadow receiveShadow raycast={noRaycast} {...props} />;
}

// ------------------------------------------------------------------ canvas art

type Draw = (c: CanvasRenderingContext2D) => void;
const face = (c: CanvasRenderingContext2D, x: number, y: number, r: number, mood: 'laugh' | 'flat') => {
  c.fillStyle = '#fde68a';
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#1f2937';
  for (const s of [-1, 1]) {
    c.beginPath();
    c.arc(x + s * r * 0.35, y - r * 0.2, r * 0.1, 0, Math.PI * 2);
    c.fill();
  }
  c.beginPath();
  if (mood === 'laugh') {
    c.arc(x, y + r * 0.1, r * 0.5, 0, Math.PI);
    c.fill();
  } else c.fillRect(x - r * 0.4, y + r * 0.35, r * 0.8, r * 0.08);
};

/** Funny, exciting and boring: one poster each, so the three words have a picture. */
const POSTERS: readonly { name: string; draw: Draw }[] = [
  {
    name: 'funny',
    draw: (c) => {
      c.fillStyle = '#facc15';
      c.fillRect(0, 0, 128, 192);
      face(c, 64, 84, 34, 'laugh');
      write(c, 'LAUGH', 64, 22, 22, '#7f1d1d');
      write(c, 'PARTY', 64, 140, 22, '#7f1d1d');
      write(c, 'So funny!', 64, 172, 15, '#1f2937');
    },
  },
  {
    name: 'exciting',
    draw: (c) => {
      c.fillStyle = '#1e1b4b';
      c.fillRect(0, 0, 128, 192);
      c.fillStyle = '#ffffff';
      for (let i = 0; i < 18; i++) c.fillRect((i * 53) % 128, (i * 37) % 120, 2, 2);
      c.fillStyle = '#e5e7eb';
      c.beginPath();
      c.moveTo(64, 40);
      c.lineTo(82, 110);
      c.lineTo(46, 110);
      c.fill();
      c.fillStyle = '#f97316';
      c.beginPath();
      c.moveTo(52, 110);
      c.lineTo(64, 136);
      c.lineTo(76, 110);
      c.fill();
      write(c, 'SPACE RACE', 64, 22, 18, '#38bdf8');
      write(c, 'So exciting!', 64, 172, 15, '#fde68a');
    },
  },
  {
    name: 'boring',
    draw: (c) => {
      c.fillStyle = '#9ca3af';
      c.fillRect(0, 0, 128, 192);
      c.fillStyle = '#6b7280';
      c.fillRect(20, 50, 88, 70);
      face(c, 64, 85, 20, 'flat');
      write(c, 'THE GREY', 64, 18, 17, '#374151');
      write(c, 'WALL', 64, 36, 17, '#374151');
      write(c, 'Boring...', 64, 172, 15, '#374151');
    },
  },
];

const posterTexture = (i: number) => signTexture(`cinema-poster-${POSTERS[i].name}`, 128, 192, POSTERS[i].draw);

const titleCard = () =>
  signTexture('cinema-title', 512, 200, (c) => {
    c.fillStyle = '#450a0a';
    c.fillRect(0, 0, 512, 200);
    write(c, 'LAUGH PARTY', 256, 82, 56, '#fde68a');
    write(c, 'NEXT SHOW 7:00', 256, 146, 30, '#fca5a5');
  });
const endCard = () =>
  signTexture('cinema-end', 512, 200, (c) => {
    c.fillStyle = '#0f0a0a';
    c.fillRect(0, 0, 512, 200);
    write(c, 'THE END', 256, 86, 60, '#f5f5f4');
    write(c, '★★★★★', 256, 150, 34, '#facc15');
  });
/** A wide strip of cartoon that pans across the screen while the movie plays. */
const filmStrip = () => {
  const texture = signTexture('cinema-film', 1024, 200, (c) => {
    const sky = c.createLinearGradient(0, 0, 0, 200);
    sky.addColorStop(0, '#7dd3fc');
    sky.addColorStop(1, '#e0f2fe');
    c.fillStyle = sky;
    c.fillRect(0, 0, 1024, 200);
    c.fillStyle = '#4ade80';
    for (let x = 0; x < 1024; x += 256) {
      c.beginPath();
      c.ellipse(x + 128, 210, 170, 70, 0, 0, Math.PI * 2);
      c.fill();
    }
    for (let x = 0; x < 1024; x += 256) {
      face(c, x + 90, 110 + ((x / 256) % 2) * 14, 30, 'laugh');
      write(c, 'HA HA!', x + 190, 60, 28, '#be123c');
    }
    c.fillStyle = '#facc15';
    c.beginPath();
    c.arc(960, 40, 22, 0, Math.PI * 2);
    c.fill();
  });
  if (texture) {
    texture.wrapS = THREE.RepeatWrapping;
    texture.repeat.set(0.5, 1);
  }
  return texture;
};

// ------------------------------------------------------------------ the pieces that change

export function PosterStand({ chosen }: { chosen: boolean }) {
  const header = signTexture('cinema-now-showing', 512, 56, (c) => {
    c.fillStyle = DEEP_RED;
    c.fillRect(0, 0, 512, 56);
    write(c, 'NOW SHOWING', 256, 30, 38, '#fde68a');
  });
  return (
    <>
      <CinemaProp kind="posterStand" />
      {POSTER_X.map((x, i) => (
        <Sign key={x} texture={posterTexture(i)} size={[0.4, 0.6]} fallback="#facc15" position={[x, POSTER_Y, 0.002]} />
      ))}
      <Sign texture={header} size={[1.36, 0.14]} fallback={DEEP_RED} position={[0, 1.66, 0.006]} />
      <CinemaProp kind="chosen" finish="glow" visible={chosen} />
    </>
  );
}

const glass = () =>
  once('cinema:glass', () =>
    // no transmission: it costs an extra render pass on phones
    new THREE.MeshPhysicalMaterial({ color: '#f0f9ff', roughness: 0.05, transparent: true, opacity: 0.35, depthWrite: false }),
  );

export function BoxOffice({ bought }: { bought: boolean }) {
  const sign = signTexture('cinema-tickets', 512, 100, (c) => {
    c.fillStyle = DARK;
    c.fillRect(0, 0, 512, 100);
    write(c, 'TICKETS', 256, 54, 64, '#fde68a');
  });
  return (
    <>
      <CinemaProp kind="booth" />
      <mesh material={glass()} position={[0, 1.16, -0.03]} raycast={noRaycast}>
        <boxGeometry args={[1.08, 0.4, 0.6]} />
      </mesh>
      <Sign texture={sign} size={[0.84, 0.17]} fallback={DARK} position={[0, 0.66, 0.317]} />
      <CinemaProp kind="boughtTicket" finish="glow" visible={bought} />
    </>
  );
}

/** Popcorn machine with kernels that pop inside the glass, and the striped bucket on the cart. */
export function PopcornCart({ bought }: { bought: boolean }) {
  const popRef = useRef<THREE.Group>(null);
  useMapFrame(({ clock }) => {
    popRef.current?.children.forEach((k, i) => {
      const t = (clock.elapsedTime * 1.3 + i * 0.37) % 1;
      k.position.y = 0.9 + Math.sin(t * Math.PI) * 0.25;
    });
  });
  const sign = signTexture('cinema-popcorn', 256, 64, (c) => {
    c.fillStyle = DEEP_RED;
    c.fillRect(0, 0, 256, 64);
    write(c, 'POPCORN', 128, 34, 40, '#fde68a');
  });
  return (
    <>
      <CinemaProp kind="cart" />
      <mesh material={glass()} position={[-0.1, 1.04, -0.05]} raycast={noRaycast}>
        <boxGeometry args={[0.46, 0.44, 0.32]} />
      </mesh>
      <group ref={popRef}>
        {[-0.2, -0.12, -0.03, 0.04].map((x, i) => (
          <mesh key={x} geometry={once('cinema:kernel', () => ball(0.028, 7, 5))} position={[x, 0.9, -0.1 + (i % 2) * 0.08]} raycast={noRaycast}>
            <meshStandardMaterial color={KERNEL} />
          </mesh>
        ))}
      </group>
      <Sign texture={sign} size={[0.4, 0.1]} fallback={DEEP_RED} position={[-0.1, 1.3, 0.165]} />
      <group position={at(BUCKET_AT)}>
        <CinemaProp kind="bucket" />
        <CinemaProp kind="bucketFull" visible={!bought} />
      </group>
    </>
  );
}

/** The visit seat, C5: its number on the back, and the popcorn on it once the learner sits. */
export function MySeat({ seated }: { seated: boolean }) {
  const plate = signTexture('cinema-seat-c5', 128, 64, (c) => {
    c.fillStyle = GOLD;
    c.fillRect(0, 0, 128, 64);
    write(c, `${SEAT_ROWS[MY_SEAT.row]}${MY_SEAT.number}`, 64, 34, 44, DARK);
  });
  return (
    <>
      <CinemaProp kind="seat" />
      <CinemaProp kind="seatPlate" />
      <Sign texture={plate} size={[0.21, 0.105]} fallback={GOLD} position={[0, 0.62, 0.24]} rotation={[-0.12, 0, 0]} />
      <CinemaProp kind="seatGlow" finish="glow" visible={seated} />
      <group position={at(SEAT_BUCKET_AT)} visible={seated}>
        <CinemaProp kind="bucket" />
        <CinemaProp kind="bucketFull" />
      </group>
    </>
  );
}

/** All the other seats of rows A to C in one instanced mesh, with the row letters at the west aisle. */
export function SeatRows() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const spots = useMemo(
    () =>
      ROW_Z.flatMap((z, row) =>
        Array.from({ length: SEATS_PER_ROW }, (_, i) => [SEAT_X0 + i * SEAT_PITCH, z, row, i + 1] as const),
      ).filter(([, , row, n]) => row !== MY_SEAT.row || n !== MY_SEAT.number),
    [],
  );
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const m = new THREE.Matrix4();
    spots.forEach(([x, z], i) => mesh.setMatrixAt(i, m.makeTranslation(x, 0, z)));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [spots]);
  return (
    <>
      <instancedMesh ref={ref} args={[geometryOf('seat'), toyMaterial(), spots.length]} castShadow receiveShadow raycast={noRaycast} />
      {SEAT_ROWS.map((row, i) => (
        <Sign
          key={row}
          texture={signTexture(`cinema-row-${row}`, 64, 64, (c) => {
            c.fillStyle = GOLD;
            c.fillRect(0, 0, 64, 64);
            write(c, row, 32, 34, 46, DARK);
          })}
          size={[0.22, 0.22]}
          fallback={GOLD}
          position={[SEAT_X0 - 0.3, 0.5, ROW_Z[i] + 0.1]}
        />
      ))}
    </>
  );
}

/** The screen: a title card, the movie panning while it plays, then "The end". */
export function MovieScreen({ playing, over }: { playing: boolean; over: boolean }) {
  const film = useMemo(filmStrip, []);
  const matRef = useRef<THREE.MeshBasicMaterial>(null);
  // the flicker leaves its last shade behind: back to white once the movie ends
  useLayoutEffect(() => {
    if (over) matRef.current?.color.set('#ffffff');
  }, [over]);
  useMapFrame(({ clock }) => {
    if (!playing || over || !film || !matRef.current) return;
    film.offset.x = (clock.elapsedTime * 0.06) % 1;
    matRef.current.color.setScalar(0.92 + Math.sin(clock.elapsedTime * 23) * 0.04);
  });
  const map = over ? endCard() : playing ? film : titleCard();
  return (
    <>
      <CinemaProp kind="screen" />
      <mesh position={[0, SCREEN_FACE.y, SCREEN_FACE.z]} raycast={noRaycast}>
        <planeGeometry args={[SCREEN_FACE.w, SCREEN_FACE.h]} />
        <meshBasicMaterial ref={matRef} map={map} color={map ? '#ffffff' : '#f5f5f4'} toneMapped={false} />
      </mesh>
    </>
  );
}

/** Sam the usher: burgundy jacket with gold buttons, a bow tie and a torch. */
export function Usher({ waveRef }: { waveRef: MutableRefObject<number> }) {
  const extras = once('cinema:usherExtras', () =>
    merge([
      ...[0.48, 0.42, 0.36].map((y) => paint(ball(0.012, 8, 6), GOLD, { at: [0, y, 0.135], shade: 0 })),
      ...[-1, 1].map((s) => paint(new THREE.ConeGeometry(0.025, 0.05, 8), '#111827', { rot: [0, 0, s * HALF], at: [s * 0.025, 0.535, 0.13] })),
    ]),
  );
  return (
    <group position={[0, 0.05, 0]} scale={1.6}>
      <StylizedHumanoid
        shirtColor={DEEP_RED}
        collarColor="#f8fafc"
        skinColor="#8d5a3b"
        hairColor="#1c1917"
        waveTimerRef={waveRef}
        blinkOffset={0.9}
        leftHandProp={<mesh geometry={once('cinema:torch', () => paint(pill(0.025, 0.1), '#374151'))} material={toyMaterial()} raycast={noRaycast} />}
      />
      <mesh geometry={extras} material={toyMaterial()} raycast={noRaycast} />
    </group>
  );
}

/** The projector at the back with its spinning reels and the light beam to the screen. */
export function Projector({ position, playing }: { position: Vec3; playing: boolean }) {
  const reels = useRef<THREE.Group>(null);
  useMapFrame((_, delta) => {
    if (!playing) return;
    reels.current?.children.forEach((r, i) => (r.rotation.x -= Math.min(delta, 0.05) * (i ? 3 : 2.4)));
  });
  const { sunbeamAlpha } = getCafeTextures();
  // a cone from the lens to the centre of the screen, apex at the lens
  const beam = useMemo(() => {
    const lens = new THREE.Vector3(position[0], position[1] + 1.02, position[2] - 0.4);
    const [sx, sy, sz] = CINEMA_TARGETS.screen.at;
    const screen = new THREE.Vector3(sx, sy + SCREEN_FACE.y, sz + SCREEN_FACE.z);
    const dir = screen.clone().sub(lens);
    const length = dir.length();
    const quaternion = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.normalize());
    const centre = lens.clone().add(dir.multiplyScalar(length / 2));
    return { length, quaternion, centre };
  }, [position]);
  return (
    <>
      <group position={at(position)}>
        <CinemaProp kind="projector" finish="gloss" />
        <group ref={reels}>
          {[-0.12, 0.18].map((z) => (
            <CinemaProp key={z} kind="reel" position={[0, 1.38, z]} />
          ))}
        </group>
      </group>
      <mesh position={beam.centre} quaternion={beam.quaternion} renderOrder={4} raycast={noRaycast}>
        <coneGeometry args={[0.75, beam.length, 24, 1, true]} />
        <meshBasicMaterial
          map={sunbeamAlpha}
          color={sunbeamAlpha ? '#ffffff' : '#fff7d6'}
          transparent
          opacity={playing ? 0.9 : 0.35}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
    </>
  );
}

// ------------------------------------------------------------------ the room

/** Back wall (art-deco foyer, dark auditorium), the stage with heavy curtains, sconces and the partition. */
export function CinemaWalls() {
  const [sx] = CINEMA_TARGETS.screen.at;
  const trim = once('cinema:walls', () =>
    merge([
      // foyer: gold deco stripes and fan sconces
      ...[-5.2, -3.7, -1.9, -0.3].map((x) => paint(box(0.05, 2.3, 0.04), GOLD, { at: [x, 1.15, -3.38] })),
      paint(box(5.9, 0.08, 0.06), GOLD, { at: [-2.8, 2.3, -3.37] }),
      paint(box(5.9, 0.6, 0.08), DEEP_RED, { at: [-2.8, 0.3, -3.37] }),
      // the stage under the screen
      paint(box(3.7, 0.12, 0.42), '#3f1d1d', { at: [sx, 0.06, -3.2] }),
      paint(box(3.7, 0.02, 0.44), GOLD, { at: [sx, 0.125, -3.2] }),
      // heavy curtains either side of the screen, pleat by pleat, and the valance across the top
      ...[-1, 1].flatMap((s) =>
        Array.from({ length: 4 }, (_, i) =>
          paint(pill(0.06, 2.1, 8), i % 2 ? VELVET : '#881337', { at: [sx + s * (1.62 + i * 0.09), 1.15, -3.3 + (i % 2) * 0.03] }),
        ),
      ),
      paint(box(3.8, 0.28, 0.12), VELVET, { at: [sx, 2.18, -3.28] }),
      ...Array.from({ length: 9 }, (_, i) => paint(ball(0.13, 10, 8), '#881337', { scale: [1, 0.55, 0.6], at: [sx - 1.7 + i * 0.425, 2.03, -3.24] })),
      paint(box(3.8, 0.04, 0.14), GOLD, { at: [sx, 2.33, -3.28] }),
      // the partition between foyer and auditorium, with a curtain at its open end
      paint(box(0.14, 0.95, CINEMA_PARTITION.maxZ - CINEMA_PARTITION.minZ), DEEP_RED, {
        at: [CINEMA_PARTITION.x, 0.475, (CINEMA_PARTITION.minZ + CINEMA_PARTITION.maxZ) / 2],
      }),
      paint(box(0.2, 0.05, CINEMA_PARTITION.maxZ - CINEMA_PARTITION.minZ), GOLD, {
        at: [CINEMA_PARTITION.x, 0.97, (CINEMA_PARTITION.minZ + CINEMA_PARTITION.maxZ) / 2],
      }),
    ]),
  );
  const sconces = once('cinema:sconces', () =>
    merge(
      [-4.45, -2.8, -1.1].flatMap((x) => [
        paint(lathe([[0, 0], [0.14, 0.18], [0.02, 0.18]], 10), '#fde68a', { rot: [HALF, 0, 0], scale: [1, 1, 0.5], at: [x, 1.95, -3.36], shade: 0 }),
      ]),
    ),
  );
  return (
    <>
      <mesh position={[-2.8, 1.2, -3.43]} receiveShadow raycast={noRaycast}>
        <boxGeometry args={[5.9, 2.4, 0.06]} />
        <meshStandardMaterial color="#4a1d2e" roughness={0.85} />
      </mesh>
      <mesh position={[2.95, 1.2, -3.43]} receiveShadow raycast={noRaycast}>
        <boxGeometry args={[5.6, 2.4, 0.06]} />
        <meshStandardMaterial color={DARK} roughness={0.95} />
      </mesh>
      <mesh geometry={trim} material={toyMaterial()} castShadow raycast={noRaycast} />
      <mesh geometry={sconces} material={toyMaterial('glow')} raycast={noRaycast} />
    </>
  );
}

export const Plant = ({ position }: { position: Vec3 }) => (
  <mesh geometry={pottedPlantGeometry()} material={toyMaterial()} position={at(position)} castShadow raycast={noRaycast} />
);
