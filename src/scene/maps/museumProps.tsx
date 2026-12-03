import { useLayoutEffect, useRef, type MutableRefObject } from 'react';
import { type ThreeElements } from '@react-three/fiber';
import * as THREE from 'three';
import { getCafeTextures } from '../cafeTextures';
import { StylizedHumanoid } from '../StylizedCharacters';
import { ball, box, cyl, lathe, merge, once, paint, ring, toyMaterial, type Vec3 } from '../toyKit';
import { Sign, signTexture, write } from './stationSigns';

const noRaycast = () => null;
const HALF = Math.PI / 2;
const BONE = '#cfae78';
const STONE = '#efe9dc';
const BRASS = '#c9a227';
const VELVET = '#9f1239';
const DARK = '#3b2f2a';

// ------------------------------------------------------------------ geometries

/** Side view along x, standing on the pedestal top (y 0), head to the west. */
const dinosaurParts = () => {
  const bone = (r: number, h: number, at: Vec3, rot: Vec3 = [0, 0, 0]) => paint(cyl(r * 0.8, r, h, 8), BONE, { at, rot });
  // spine: neck rising to the skull, back, tail falling to the tip
  const spine: [number, number][] = [
    [-0.72, 1.02], [-0.6, 0.92], [-0.48, 0.82], [-0.35, 0.76], [-0.2, 0.76], [-0.05, 0.76], [0.1, 0.74], [0.25, 0.7],
    [0.4, 0.62], [0.54, 0.52], [0.68, 0.43], [0.8, 0.36], [0.91, 0.31], [1.01, 0.29],
  ];
  return [
    ...spine.map(([x, y], i) => paint(ball(i > 8 ? 0.065 - (i - 8) * 0.008 : 0.07, 8, 6), BONE, { at: [x, y, 0] })),
    // skull with jaw, eye socket and teeth
    paint(box(0.34, 0.2, 0.2), BONE, { at: [-0.87, 1.12, 0] }),
    paint(box(0.28, 0.06, 0.16), BONE, { rot: [0, 0, 0.25], at: [-0.9, 0.94, 0] }),
    paint(ball(0.035, 8, 6), DARK, { at: [-0.82, 1.15, 0.1], shade: 0 }),
    ...[-1.0, -0.94, -0.88, -0.82].map((x) => paint(new THREE.ConeGeometry(0.016, 0.06, 6), '#fffbeb', { rot: [Math.PI, 0, 0], at: [x, 1.0, 0.07] })),
    // ribs
    ...[-0.3, -0.16, -0.02, 0.12].map((x) => paint(ring(0.2, 0.018, Math.PI, 14), BONE, { rot: [0, HALF, 0], at: [x, 0.55, 0] })),
    // legs, feet and little arms
    ...[-0.14, 0.14].flatMap((z) => [
      bone(0.05, 0.34, [0.24, 0.53, z], [0, 0, 0.45]),
      bone(0.04, 0.38, [0.22, 0.2, z], [0, 0, -0.4]),
      paint(box(0.24, 0.05, 0.08), BONE, { at: [0.08, 0.025, z] }),
      bone(0.025, 0.2, [-0.4, 0.62, z], [0, 0, -0.5]),
      bone(0.02, 0.14, [-0.5, 0.53, z], [0, 0, -1.3]),
    ]),
    // iron supports
    paint(cyl(0.015, 0.015, 0.74, 6), DARK, { at: [-0.35, 0.37, 0] }),
    paint(cyl(0.015, 0.015, 0.5, 6), DARK, { at: [0.55, 0.25, 0] }),
  ];
};

/** Ancient amphora: terracotta lathe, painted bands and two handles. Stands on y 0. */
const vaseParts = () => {
  const profile: [number, number][] = [
    [0.001, 0], [0.12, 0], [0.1, 0.04], [0.19, 0.17], [0.23, 0.3], [0.18, 0.42], [0.08, 0.5], [0.07, 0.6], [0.12, 0.65], [0.001, 0.64],
  ];
  return [
    paint(lathe(profile, 24), '#c2653a', { shade: 0.25 }),
    paint(cyl(0.233, 0.228, 0.07, 24), DARK, { at: [0, 0.3, 0], shade: 0 }),
    paint(ring(0.2, 0.012, Math.PI * 2, 24), '#f5d9a8', { rot: [HALF, 0, 0], at: [0, 0.39, 0], shade: 0 }),
    paint(ring(0.172, 0.012, Math.PI * 2, 24), DARK, { rot: [HALF, 0, 0], at: [0, 0.15, 0], shade: 0 }),
    ...[-1, 1].map((s) => paint(ring(0.09, 0.016, Math.PI, 12), '#c2653a', { rot: [0, 0, -s * HALF], at: [s * 0.09, 0.51, 0] })),
  ];
};

const plinthParts = (w: number, h: number, d: number) => [
  paint(box(w, h - 0.06, d), STONE, { at: [0, (h - 0.06) / 2, 0], shade: 0.2 }),
  paint(box(w + 0.06, 0.06, d + 0.06), '#d8cfba', { at: [0, h - 0.03, 0] }),
];

/** Audio guide post with its board and a pair of headphones on top. */
const guideParts = () => [
  paint(cyl(0.2, 0.24, 0.05, 20), BRASS, { at: [0, 0.025, 0] }),
  paint(cyl(0.035, 0.035, 0.8, 10), BRASS, { at: [0, 0.45, 0] }),
  paint(box(0.7, 0.52, 0.06), DARK, { at: [0, 1.08, 0] }),
  paint(ring(0.14, 0.022, Math.PI, 16), DARK, { at: [0, 1.36, 0] }),
  ...[-0.14, 0.14].map((x) => paint(box(0.07, 0.1, 0.08), VELVET, { at: [x, 1.36, 0] })),
];

const columnParts = () => [
  paint(box(0.4, 0.1, 0.4), '#d8cfba', { at: [0, 0.05, 0] }),
  paint(cyl(0.13, 0.16, 2.1, 12), STONE, { at: [0, 1.15, 0], shade: 0.2 }),
  paint(cyl(0.18, 0.14, 0.1, 12), '#d8cfba', { at: [0, 2.25, 0] }),
  paint(box(0.42, 0.1, 0.42), '#d8cfba', { at: [0, 2.35, 0] }),
];

const ammoniteParts = () => [
  ...[0.15, 0.105, 0.065, 0.032].map((r, i) => paint(ring(r, r * 0.28, Math.PI * 2, 18), i % 2 ? '#a8794f' : '#c9a06b', { at: [i * 0.012, 0.2, 0], shade: 0.1 })),
  paint(box(0.3, 0.04, 0.16), DARK, { at: [0, 0.02, 0] }),
];

/** Frame of one painting with its lamp, origin at the centre of the canvas. */
const frameParts = () => [
  ...[-0.5, 0.5].map((y) => paint(box(1.46, 0.08, 0.1), BRASS, { at: [0, y, 0] })),
  ...[-0.69, 0.69].map((x) => paint(box(0.08, 0.92, 0.1), BRASS, { at: [x, 0, 0] })),
  paint(box(0.04, 0.04, 0.22), DARK, { at: [0, 0.62, 0.08] }),
  paint(cyl(0.05, 0.05, 0.4, 10), BRASS, { rot: [0, 0, HALF], at: [0, 0.62, 0.2] }),
];

export const MUSEUM_GEOMETRY = {
  dinosaur: dinosaurParts,
  vase: vaseParts,
  dinosaurPlinth: () => plinthParts(2.2, 0.35, 0.7),
  vasePlinth: () => plinthParts(0.7, 0.65, 0.6),
  smallPlinth: () => plinthParts(0.6, 0.7, 0.6),
  guide: guideParts,
  column: columnParts,
  ammonite: ammoniteParts,
  frame: frameParts,
};
export type MuseumKind = keyof typeof MUSEUM_GEOMETRY;

/** One merged mesh, built once. Props never take taps: their Target's hit box does. */
export function MuseumProp({ kind, ...props }: { kind: MuseumKind } & ThreeElements['mesh']) {
  const geometry = once(`museum:${kind}`, () => merge(MUSEUM_GEOMETRY[kind]()));
  return <mesh geometry={geometry} material={toyMaterial()} castShadow receiveShadow raycast={noRaycast} {...props} />;
}

// ------------------------------------------------------------------ glass, paintings, placard

/** Glass of a vitrine: plain transparency, no transmission (a second render pass is too dear on phones). */
export function GlassCase({ size, y }: { size: [number, number, number]; y: number }) {
  const material = once('museum:glass', () => new THREE.MeshPhysicalMaterial({ color: '#dbeafe', transparent: true, opacity: 0.18, roughness: 0.04, clearcoat: 1, depthWrite: false }));
  return (
    <mesh position={[0, y + size[1] / 2, 0]} material={material} raycast={noRaycast}>
      <boxGeometry args={size} />
    </mesh>
  );
}

const rect = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) => {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
};
const disc = (c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) => {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
};
const triangle = (c: CanvasRenderingContext2D, points: [number, number][], color: string) => {
  c.fillStyle = color;
  c.beginPath();
  points.forEach(([x, y]) => c.lineTo(x, y));
  c.fill();
};

const PAINTINGS: Record<'sea' | 'castle', (c: CanvasRenderingContext2D) => void> = {
  sea: (c) => {
    rect(c, 0, 0, 512, 360, '#fdba74');
    disc(c, 360, 170, 60, '#fef08a');
    rect(c, 0, 180, 512, 180, '#0369a1');
    for (let i = 0; i < 60; i++) rect(c, (i * 97) % 480, 190 + ((i * 53) % 160), 40, 6, ['#38bdf8', '#7dd3fc', '#0ea5e9', '#2dd4bf'][i % 4]);
    // sailing boat
    rect(c, 110, 225, 110, 22, '#7c2d12');
    triangle(c, [[160, 110], [160, 220], [225, 220]], '#f8fafc');
  },
  castle: (c) => {
    rect(c, 0, 0, 512, 360, '#93c5fd');
    disc(c, 80, 70, 36, '#fef9c3');
    disc(c, 256, 520, 300, '#4d7c0f');
    rect(c, 170, 150, 170, 110, '#d6d3d1');
    for (const x of [140, 320]) {
      rect(c, x, 100, 55, 160, '#a8a29e');
      triangle(c, [[x - 8, 100], [x + 28, 45], [x + 63, 100]], '#b91c1c');
      rect(c, x + 20, 130, 14, 28, '#1f2937');
    }
    for (let x = 195; x < 320; x += 40) rect(c, x, 132, 22, 20, '#d6d3d1');
    disc(c, 255, 220, 24, '#5a3827');
    rect(c, 231, 220, 48, 40, '#5a3827');
  },
};

/** Framed painting with its lamp and a fake spot of light (additive cone, no real light). Origin: the target base. */
export function Painting({ kind }: { kind: 'sea' | 'castle' }) {
  const texture = signTexture(`museum:${kind}`, 512, 360, PAINTINGS[kind]);
  const spot = once('museum:spot', () => new THREE.MeshBasicMaterial({ color: '#fff3c4', transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false }));
  return (
    <group position={[0, 0.55, -0.32]}>
      <Sign texture={texture} size={[1.32, 0.94]} fallback={kind === 'sea' ? '#0369a1' : '#4d7c0f'} position={[0, 0, 0.02]} />
      <MuseumProp kind="frame" />
      <mesh position={[0, 0.2, 0.2]} material={spot} raycast={noRaycast}>
        <coneGeometry args={[0.55, 0.8, 20, 1, true]} />
      </mesh>
    </group>
  );
}

/** The audio guide placard; the light turns green once it is playing. */
export function AudioGuide({ playing }: { playing: boolean }) {
  const texture = signTexture('museum:guide', 256, 180, (c) => {
    rect(c, 0, 0, 256, 180, '#fef3c7');
    write(c, 'AUDIO', 128, 50, 48, DARK);
    write(c, 'GUIDE', 128, 105, 48, DARK);
    write(c, '▶ PRESS', 128, 152, 30, VELVET);
  });
  return (
    <>
      <MuseumProp kind="guide" />
      <Sign texture={texture} size={[0.62, 0.44]} fallback="#fef3c7" position={[0, 1.08, 0.035]} />
      <mesh position={[0.29, 1.37, 0.03]} raycast={noRaycast}>
        <sphereGeometry args={[0.04, 10, 8]} />
        <meshBasicMaterial color={playing ? '#22c55e' : '#ef4444'} />
      </mesh>
    </>
  );
}

// ------------------------------------------------------------------ room

/** Velvet ropes: runs of brass posts at the same z, in world coordinates. */
export const ROPE_RUNS: readonly { z: number; xs: readonly number[] }[] = [
  { z: -1.3, xs: [-1.1, 0, 1.1] },
  { z: -2.35, xs: [1.3, 2.5, 3.7, 4.9] },
];

export function VelvetRopes() {
  const posts = ROPE_RUNS.flatMap(({ z, xs }) => xs.map((x) => ({ x, z })));
  const spans = ROPE_RUNS.flatMap(({ z, xs }) => xs.slice(1).map((x, i) => ({ x: (x + xs[i]) / 2, z, length: x - xs[i] })));
  const postRef = useRef<THREE.InstancedMesh>(null);
  const ropeRef = useRef<THREE.InstancedMesh>(null);
  const post = once('museum:post', () =>
    merge([
      paint(cyl(0.03, 0.03, 0.55, 10), BRASS, { at: [0, 0.275, 0] }),
      paint(cyl(0.09, 0.11, 0.04, 14), BRASS, { at: [0, 0.02, 0] }),
      paint(ball(0.048, 10, 8), BRASS, { at: [0, 0.57, 0] }),
    ]),
  );
  // one sagging rope 1 m long, stretched in x to each span
  const rope = once('museum:rope', () => {
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.5, 0.52, 0), new THREE.Vector3(0, 0.3, 0), new THREE.Vector3(0.5, 0.52, 0));
    return new THREE.TubeGeometry(curve, 12, 0.024, 6);
  });
  const velvet = once('museum:velvet', () => new THREE.MeshStandardMaterial({ color: VELVET, roughness: 0.95 }));
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    posts.forEach((p, i) => postRef.current?.setMatrixAt(i, m.makeTranslation(p.x, 0, p.z)));
    spans.forEach((s, i) => ropeRef.current?.setMatrixAt(i, m.makeScale(s.length, 1, 1).setPosition(s.x, 0, s.z)));
    for (const mesh of [postRef.current, ropeRef.current]) if (mesh) mesh.instanceMatrix.needsUpdate = true;
    // static layout
  }, []);
  return (
    <>
      <instancedMesh ref={postRef} args={[post, toyMaterial('gloss'), posts.length]} castShadow frustumCulled={false} raycast={noRaycast} />
      <instancedMesh ref={ropeRef} args={[rope, velvet, spans.length]} frustumCulled={false} raycast={noRaycast} />
    </>
  );
}

/** Marble floor: 14 x 11 instanced slabs in two tones with the shared marble maps. Takes the walking taps. */
export function MarbleFloor({ onClick }: { onClick?: ThreeElements['mesh']['onClick'] }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const textures = getCafeTextures();
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const m = new THREE.Matrix4();
    const color = new THREE.Color();
    for (let i = 0; i < 154; i++) {
      const col = i % 14;
      const row = Math.floor(i / 14);
      mesh.setMatrixAt(i, m.makeTranslation(-5.2 + col * 0.8, 0, -3.2 + row * 0.8));
      mesh.setColorAt(i, color.set((col + row) % 2 ? '#c9bfae' : '#ffffff'));
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, []);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, 154]} receiveShadow frustumCulled={false} onClick={onClick}>
      <boxGeometry args={[0.8, 0.014, 0.8]} />
      <meshStandardMaterial map={textures.marbleColor} bumpMap={textures.marbleBump} bumpScale={0.006} roughness={0.25} />
    </instancedMesh>
  );
}

/** Columns and the small ammonite case: never take taps. */
export function Decor() {
  return (
    <>
      {([[-5.3, -2.9], [5.35, -2.9], [-5.3, -0.4], [5.35, -0.4]] as const).map(([x, z]) => (
        <MuseumProp key={`${x}:${z}`} kind="column" position={[x, 0, z]} />
      ))}
      <group position={[-5.0, 0, 1.6]}>
        <MuseumProp kind="smallPlinth" />
        <MuseumProp kind="ammonite" position={[0, 0.7, 0]} />
        <GlassCase size={[0.6, 0.55, 0.6]} y={0.7} />
      </group>
    </>
  );
}

/** The curator, facing the learner (west). */
export function Curator({ waveRef }: { waveRef: MutableRefObject<number> }) {
  return (
    <group rotation={[0, -HALF, 0]} scale={1.5}>
      <StylizedHumanoid
        shirtColor="#1e3a5f"
        collarColor="#f8fafc"
        skinColor="#a9714b"
        hairColor="#1c1917"
        glasses
        glassesColor={BRASS}
        waveTimerRef={waveRef}
        blinkOffset={1.7}
      />
    </group>
  );
}
