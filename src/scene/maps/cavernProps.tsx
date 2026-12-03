import { useLayoutEffect, useRef, type MutableRefObject } from 'react';
import { type ThreeElements } from '@react-three/fiber';
import * as THREE from 'three';
import { CAVERN_RIVER, CAVERN_TARGETS } from '../cavernLayout';
import { useMapFrame } from '../mapVisibility';
import { StylizedHumanoid } from '../StylizedCharacters';
import { box, cyl, once, ring, type Vec3 } from '../toyKit';

const noRaycast = () => null;
const HALF = Math.PI / 2;
const { z: RIVER_Z, halfWidth: RIVER_HALF, bridgeHalfWidth: BRIDGE_HALF } = CAVERN_RIVER;

export type CrystalColor = 'blue' | 'purple' | 'green' | 'red';
const CRYSTAL: Record<CrystalColor, string> = { blue: '#3b82f6', purple: '#a855f7', green: '#22c55e', red: '#ef4444' };

// ------------------------------------------------------------------ materials and the dark / lit mood

/** How much of their colour the dimmable materials keep before the lantern is lit. */
const DARK_LEVEL = 0.35;
const dimmables: { material: THREE.MeshStandardMaterial | THREE.MeshBasicMaterial; base: THREE.Color }[] = [];
const glows: { material: THREE.MeshStandardMaterial; lit: number }[] = [];

function dimmable<T extends THREE.MeshStandardMaterial | THREE.MeshBasicMaterial>(material: T): T {
  dimmables.push({ material, base: material.color.clone() });
  return material;
}

const rockMaterial = (color: string) =>
  once(`cavern:rock:${color}`, () => dimmable(new THREE.MeshStandardMaterial({ color, roughness: 0.95, flatShading: true })));
const solid = (color: string, roughness = 0.7, metalness = 0) =>
  once(`cavern:solid:${color}:${roughness}:${metalness}`, () => new THREE.MeshStandardMaterial({ color, roughness, metalness }));
const brass = () => solid('#c9a227', 0.3, 0.7);

/** Emissive strength that puts this colour at the wanted luminance (the global Bloom starts at 1.08). */
function intensityFor(color: string, luminance: number) {
  const c = new THREE.Color(color);
  return luminance / (0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b);
}

function glowMaterial(color: string, luminance: number, opacity = 1) {
  return once(`cavern:glow:${color}:${luminance}:${opacity}`, () => {
    const material = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      roughness: 0.15,
      flatShading: true,
      transparent: opacity < 1,
      opacity,
      depthWrite: opacity >= 1,
    });
    material.toneMapped = false;
    glows.push({ material, lit: intensityFor(color, luminance) });
    return material;
  });
}

function applyMood(k: number) {
  const dim = DARK_LEVEL + (1 - DARK_LEVEL) * k;
  for (const { material, base } of dimmables) material.color.copy(base).multiplyScalar(dim);
  for (const { material, lit } of glows) material.emissiveIntensity = lit * (0.08 + 0.92 * k);
}

const LIGHTS: readonly { at: [number, number, number]; color: string; lit: number }[] = [
  { at: [-2.4, 1.5, 2.0], color: '#ffb454', lit: 22 },
  { at: [1.4, 0.9, -0.9], color: '#38bdf8', lit: 14 },
  { at: [-2.6, 1.2, -2.3], color: '#c084fc', lit: 12 },
];

/** Fades the cave from dark to lit, and owns the few point lights (always mounted: no shader recompiles). */
export function CavernMood({ lit }: { lit: boolean }) {
  const level = useRef(lit ? 1 : 0);
  const lights = useRef<(THREE.PointLight | null)[]>([]);
  const apply = () => {
    applyMood(level.current);
    lights.current.forEach((light, i) => {
      if (light) light.intensity = LIGHTS[i].lit * (0.15 + 0.85 * level.current);
    });
  };
  // before the first frame: the shared materials may still hold the last visit's mood
  useLayoutEffect(apply, []);
  useMapFrame((_, delta) => {
    level.current = THREE.MathUtils.damp(level.current, lit ? 1 : 0, 3, Math.min(delta, 0.05));
    apply();
  });
  return (
    <>
      {LIGHTS.map((l, i) => (
        <pointLight
          key={l.color}
          ref={(light) => {
            lights.current[i] = light;
          }}
          position={l.at}
          color={l.color}
          distance={7}
          decay={2}
        />
      ))}
    </>
  );
}

// ------------------------------------------------------------------ shared geometries

const boulder = () => once('cavern:boulder', () => new THREE.DodecahedronGeometry(1, 0));
const spike = () => once('cavern:spike', () => new THREE.ConeGeometry(1, 1, 5).translate(0, 0.5, 0));
const shard = () => once('cavern:shard', () => new THREE.OctahedronGeometry(1, 0));
const unit = () => once('cavern:unit', () => box(1, 1, 1));

type MeshProps = ThreeElements['mesh'];
/** Decoration never takes taps, so it cannot block the floor behind it. */
const Mesh = (props: MeshProps) => <mesh raycast={noRaycast} {...props} />;
const Block = ({ size, ...props }: { size: Vec3 } & MeshProps) => <Mesh geometry={unit()} scale={[...size]} {...props} />;

interface Instance {
  at: Vec3;
  scale: Vec3;
  rot?: Vec3;
  color?: string;
}

function Instances({ items, geometry, material }: { items: readonly Instance[]; geometry: THREE.BufferGeometry; material: THREE.Material }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    items.forEach((item, i) => {
      dummy.position.set(...item.at);
      dummy.scale.set(...item.scale);
      dummy.rotation.set(...(item.rot ?? [0, 0, 0]));
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      if (item.color) mesh.setColorAt(i, color.set(item.color));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    // static layout
  }, []);
  return <instancedMesh ref={ref} args={[geometry, material, items.length]} frustumCulled={false} raycast={noRaycast} />;
}

// ------------------------------------------------------------------ room

/** Rock floor in two banks (they take the walking taps) with the river channel between them, and the bridge. */
export function CavernGround({ onClick }: { onClick?: MeshProps['onClick'] }) {
  const north = RIVER_Z - RIVER_HALF;
  const south = RIVER_Z + RIVER_HALF;
  return (
    <>
      {([[-3.6, north], [south, 5.0]] as const).map(([from, to]) => (
        <mesh key={from} geometry={unit()} material={rockMaterial('#4b4a63')} position={[0, -0.25, (from + to) / 2]} scale={[12.4, 0.5, to - from]} receiveShadow onClick={onClick} />
      ))}
      <Block size={[12.4, 0.1, RIVER_HALF * 2]} position={[0, -0.5, RIVER_Z]} material={rockMaterial('#23243a')} />
      {/* flat stone deck, level with the floor, overhanging the water */}
      {[-0.375, -0.125, 0.125, 0.375].map((dz) => (
        <mesh key={dz} geometry={unit()} material={rockMaterial('#9a94a8')} position={[0, -0.04, RIVER_Z + dz]} scale={[BRIDGE_HALF * 2, 0.09, 0.235]} receiveShadow onClick={onClick} />
      ))}
      {[-BRIDGE_HALF, BRIDGE_HALF].flatMap((x) =>
        [north, south].map((z) => (
          <Mesh key={`${x}:${z}`} geometry={boulder()} material={rockMaterial('#aaa3b8')} position={[x, 0.1, z]} scale={[0.12, 0.2, 0.12]} castShadow />
        )),
      )}
    </>
  );
}

export function River() {
  const ref = useRef<THREE.Mesh>(null);
  const water = once('cavern:water', () =>
    dimmable(new THREE.MeshPhysicalMaterial({ color: '#1d6f96', roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.08, transparent: true, opacity: 0.82 })),
  );
  useMapFrame(({ clock }) => {
    if (ref.current) ref.current.position.y = -0.3 + Math.sin(clock.elapsedTime * 1.6) * 0.012;
  });
  return <mesh ref={ref} geometry={unit()} material={water} position={[0, -0.3, RIVER_Z]} scale={[12.4, 0.03, RIVER_HALF * 2 - 0.02]} raycast={noRaycast} />;
}

/** Faceted walls, stalagmites, stalactites hanging from the back wall and small crystals: all instanced. */
export function CavernWalls() {
  const rocks: Instance[] = [
    ...Array.from({ length: 15 }, (_, i): Instance => ({ at: [-6 + i * 0.86, 0.55 + (i % 3) * 0.12, -3.85], scale: [0.7, 0.9 + (i % 4) * 0.22, 0.45], rot: [i * 0.7, i * 1.3, 0] })),
    ...[-6.25, 6.25].flatMap((x) => Array.from({ length: 9 }, (_, i): Instance => ({ at: [x, 0.2, -3 + i * 0.9], scale: [0.45, 0.5 + (i % 3) * 0.18, 0.6], rot: [i, i * 2.1, 0] }))),
  ];
  const spikes: Instance[] = [
    ...([[-5.2, -2.7], [-4.6, -3.0], [-1.2, -3.0], [0.9, -3.05], [4.7, -2.9], [5.3, -2.3], [-5.5, 3.2], [5.5, 3.4], [-5.5, 1.0]] as const).map(
      ([x, z], i): Instance => ({ at: [x, 0, z], scale: [0.16 + (i % 3) * 0.04, 0.45 + (i % 4) * 0.18, 0.16 + (i % 3) * 0.04] }),
    ),
    // upside down: stalactites
    ...Array.from({ length: 10 }, (_, i): Instance => ({ at: [-5.2 + i * 1.15, 2.1 + (i % 3) * 0.15, -3.45], scale: [0.14, 0.4 + (i % 3) * 0.22, 0.14], rot: [Math.PI, 0, 0] })),
  ];
  const small: Instance[] = (
    [
      [-5.0, 0.7, -3.35], [-4.3, 1.4, -3.4], [-1.7, 1.1, -3.4], [0.2, 0.6, -3.35], [1.2, 1.5, -3.4], [4.8, 1.0, -3.35],
      [-5.9, 0.7, -0.3], [-5.9, 0.6, 2.3], [5.9, 0.7, -2.0], [5.9, 0.6, 0.4], [-4.9, 0.12, 2.9], [4.9, 0.12, 3.0],
    ] as const
  ).map((at, i) => ({ at, scale: [0.07, 0.19, 0.07], rot: [0.3 - (i % 3) * 0.3, i, (i % 5) * 0.2 - 0.4], color: Object.values(CRYSTAL)[i % 4] }));
  return (
    <>
      <Block size={[12.6, 2.2, 0.3]} position={[0, 0.9, -3.85]} material={rockMaterial('#2c2b45')} />
      <Instances items={rocks} geometry={boulder()} material={rockMaterial('#3d3b59')} />
      <Instances items={spikes} geometry={spike()} material={rockMaterial('#6a6585')} />
      <Instances items={small} geometry={shard()} material={once('cavern:small', () => dimmable(new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85 })))} />
    </>
  );
}

const flame = () => glowMaterial('#ffb454', 1.4);

function HandLantern(props: ThreeElements['group']) {
  const glass = once('cavern:glass', () => new THREE.MeshPhysicalMaterial({ color: '#fef3c7', transparent: true, opacity: 0.28, roughness: 0.05, clearcoat: 1, depthWrite: false }));
  return (
    <group {...props}>
      <Mesh geometry={once('cavern:lantern:base', () => cyl(0.13, 0.15, 0.07, 10))} material={brass()} position={[0, 0.035, 0]} />
      <Mesh geometry={once('cavern:lantern:glass', () => cyl(0.09, 0.09, 0.2, 10))} material={glass} position={[0, 0.17, 0]} />
      {[0, 1, 2, 3].map((i) => (
        <Mesh key={i} geometry={once('cavern:lantern:bar', () => cyl(0.008, 0.008, 0.22, 5))} material={brass()} position={[Math.cos(i * HALF + 0.6) * 0.1, 0.17, Math.sin(i * HALF + 0.6) * 0.1]} />
      ))}
      <Mesh geometry={once('cavern:lantern:cap', () => cyl(0.04, 0.14, 0.08, 10))} material={brass()} position={[0, 0.31, 0]} />
      <Mesh geometry={once('cavern:lantern:handle', () => ring(0.09, 0.012, Math.PI, 14))} material={brass()} position={[0, 0.35, 0]} />
      <Mesh geometry={shard()} material={flame()} position={[0, 0.16, 0]} scale={[0.04, 0.08, 0.04]} />
    </group>
  );
}

/** The miner's brass lantern on its stump. */
export function MinerLantern() {
  return (
    <>
      <Mesh geometry={boulder()} material={rockMaterial('#7b7391')} position={[0, 0.2, 0]} scale={[0.34, 0.28, 0.34]} castShadow />
      <HandLantern position={[0, 0.43, 0]} scale={1.6} />
    </>
  );
}

/** Two curved stone horns with a lantern each. shortcut: open on top, a lintel would hide the spawn from the camera. */
export function EntranceArch() {
  const horn = once('cavern:arch', () => new THREE.TorusGeometry(0.75, 0.17, 5, 7, 1.15));
  return (
    <>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 1.15, 0, 3.55]} scale={[s, 1, 1]}>
          <Mesh geometry={horn} material={rockMaterial('#6a6585')} position={[-0.75, 0.15, 0]} castShadow />
          <Mesh geometry={boulder()} material={rockMaterial('#5a5575')} position={[0, 0.12, 0]} scale={0.27} />
          <HandLantern position={[0.24, 0.28, 0.1]} />
        </group>
      ))}
    </>
  );
}

const CLUSTER: readonly { at: Vec3; size: Vec3; rot: Vec3 }[] = [
  { at: [0, 0.34, 0], size: [0.16, 0.38, 0.16], rot: [0, 0.4, 0] },
  { at: [-0.18, 0.2, 0.05], size: [0.1, 0.24, 0.1], rot: [0.15, 0, 0.45] },
  { at: [0.18, 0.18, 0.03], size: [0.09, 0.22, 0.09], rot: [0.1, 0.8, -0.5] },
];

/** Translucent shell (keeps the colour readable) around a core bright enough to bloom. */
export function CrystalCluster({ color, ...props }: { color: CrystalColor } & ThreeElements['group']) {
  const shell = glowMaterial(CRYSTAL[color], 0.4, 0.6);
  const core = glowMaterial(CRYSTAL[color], 1.5);
  return (
    <group {...props}>
      {CLUSTER.map((c, i) => (
        <group key={i} position={[...c.at]} rotation={[...c.rot]} scale={[...c.size]}>
          <Mesh geometry={shard()} material={core} scale={0.5} />
          <Mesh geometry={shard()} material={shell} />
        </group>
      ))}
    </group>
  );
}

/** Rock in front of the purple crystal: only its tip and sides show. */
export function HidingRock() {
  return <Mesh geometry={boulder()} material={rockMaterial('#6a6585')} position={[-3.9, 0.22, 0.55]} scale={[0.5, 0.36, 0.3]} castShadow />;
}

/** Open chest with brass bands; the green crystal sits inside. */
export function OldChest() {
  const wood = solid('#7a4a2b', 0.85);
  const walls: [Vec3, Vec3][] = [
    [[0.9, 0.34, 0.07], [0, 0.21, 0.26]],
    [[0.9, 0.34, 0.07], [0, 0.21, -0.26]],
    [[0.07, 0.34, 0.5], [-0.42, 0.21, 0]],
    [[0.07, 0.34, 0.5], [0.42, 0.21, 0]],
    [[0.9, 0.06, 0.55], [0, 0.03, 0]],
  ];
  return (
    <>
      {walls.map(([size, at], i) => (
        <Block key={i} size={size} position={[...at]} material={wood} castShadow />
      ))}
      {[-0.28, 0.28].map((x) => (
        <Block key={x} size={[0.07, 0.36, 0.02]} position={[x, 0.21, 0.3]} material={brass()} />
      ))}
      <Block size={[0.11, 0.11, 0.03]} position={[0, 0.3, 0.31]} material={brass()} />
      {/* lid thrown back */}
      <Block size={[0.9, 0.07, 0.5]} position={[0, 0.58, -0.38]} rotation={[HALF * 0.8, 0, 0]} material={wood} />
      <CrystalCluster color="green" position={[0, 0.08, 0]} scale={0.85} />
    </>
  );
}

/** Smooth slab of wall with rings that ripple while the cave listens or answers. */
export function EchoWall({ active }: { active: boolean }) {
  const rings = useRef<THREE.Group>(null);
  const bright = once('cavern:echo:ring', () => {
    const m = new THREE.MeshBasicMaterial({ color: '#7dd3fc' });
    m.toneMapped = false;
    return m;
  });
  useMapFrame(({ clock }) => {
    rings.current?.children.forEach((child, i) => {
      child.scale.setScalar(active ? 0.35 + ((clock.elapsedTime * 0.8 + i / 3) % 1) * 0.9 : 0.5 + i * 0.25);
    });
  });
  const [, height] = CAVERN_TARGETS.echo.hit;
  return (
    <group position={[0, height / 2, -0.32]}>
      <Mesh geometry={once('cavern:echo:slab', () => new THREE.CylinderGeometry(1, 1, 0.2, 9).rotateX(HALF))} material={rockMaterial('#565273')} scale={[1.1, 0.75, 1]} />
      <group ref={rings} position={[0, 0, 0.13]}>
        {[0, 1, 2].map((i) => (
          <Mesh key={i} geometry={once('cavern:echo:torus', () => new THREE.TorusGeometry(0.55, 0.018, 5, 32))} material={active ? bright : rockMaterial('#8f89ab')} />
        ))}
      </group>
    </group>
  );
}

/** The geologist, facing the learner (west): helmet with a lamp, glasses and a rock hammer. */
export function Geologist({ waveRef }: { waveRef: MutableRefObject<number> }) {
  return (
    <group rotation={[0, -HALF, 0]} scale={1.5}>
      <StylizedHumanoid
        shirtColor="#8a6d3b"
        collarColor="#f5e6c8"
        skinColor="#c68a63"
        hairColor="#7c2d12"
        hat="hardhat"
        hatColor="#facc15"
        glasses
        glassesColor="#0f172a"
        waveTimerRef={waveRef}
        blinkOffset={0.9}
        // pushed out of the hand, otherwise it sits inside the torso
        rightHandProp={
          <group position={[0.07, 0, 0.09]}>
            <Block size={[0.025, 0.24, 0.025]} material={solid('#7a4a2b', 0.85)} />
            <Block size={[0.13, 0.05, 0.05]} position={[0, 0.12, 0]} material={solid('#9ca3af', 0.35, 0.6)} />
          </group>
        }
      />
      <Block size={[0.07, 0.055, 0.04]} position={[0, 0.8, 0.17]} material={solid('#374151', 0.4, 0.5)} />
      <Mesh geometry={shard()} material={flame()} position={[0, 0.8, 0.195]} scale={0.028} />
    </group>
  );
}
