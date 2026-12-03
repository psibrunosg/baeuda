import { memo, useEffect, useLayoutEffect, useMemo, useRef, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { useMapFrame as useFrame } from './mapVisibility';
import { StylizedHumanoid, type StylizedHumanoidProps } from './StylizedCharacters';
import { CROSSWALK_XS, carsHaveGreen, makeCars, mulberry32, scatterPlants, stepCars, type Car, type Plant, type Vec } from './cityLifeLogic';
import { npcBrains } from './npcBrains';
import { NpcDebugHud } from './NpcDebugHud';
import { npcChatKey, type NpcChatSpeechKey } from '../content/speech/npcChat';
import { AISLE_X, BAYS, makeSpots, stepParking, type Lot } from './parkingLogic';
import { POIS, buildTown, gameHour } from './npcTown';
import { emerge, makeVisitor, makeNpc, makePet, stepCat, stepDog, stepNpc, type CatMind, type World } from './npcSim';
import { BlobShadow, toyMaterial } from './toyKit';
import {
  PET_TAIL_PIVOT,
  birdBodyGeometry,
  birdWingGeometry,
  bushGeometry,
  carGeometry,
  flowerCenterGeometry,
  flowerHeadGeometry,
  flowerStemGeometry,
  petGeometry,
  trafficPoleGeometry,
  type CarStyle,
  type PetKind,
} from './toyProps';
import { cityBrains, critterStep, driveShare, type CritterState } from './cityBrains';
import type { Aabb, AvatarPose } from './worldNavigation';

const N_CARS = 14;

// ------------------------------------------------------------------ flora

function PlantBatch({ plants, kind }: { plants: Plant[]; kind: 'flower' | 'bush' }) {
  const headRef = useRef<THREE.InstancedMesh>(null);
  const stemRef = useRef<THREE.InstancedMesh>(null);
  const centerRef = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const d = new THREE.Object3D();
    const c = new THREE.Color();
    plants.forEach((p, i) => {
      const h = kind === 'flower' ? 0.13 * p.scale : 0.2 * p.scale;
      d.position.set(p.x, 0.01 + h, p.z);
      d.rotation.y = i * 1.7;
      d.scale.set(p.scale, kind === 'bush' ? p.scale * 0.8 : p.scale, p.scale);
      d.updateMatrix();
      headRef.current?.setMatrixAt(i, d.matrix);
      headRef.current?.setColorAt(i, c.set(p.color));
      if (kind === 'flower') {
        centerRef.current?.setMatrixAt(i, d.matrix);
        d.position.set(p.x, 0.01 + h / 2, p.z);
        d.scale.set(1, p.scale, 1);
        d.updateMatrix();
        stemRef.current?.setMatrixAt(i, d.matrix);
      }
    });
    for (const m of [headRef.current, stemRef.current, centerRef.current]) {
      if (!m) continue;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }, [plants, kind]);
  const n = plants.length;
  return (
    <>
      <instancedMesh
        ref={headRef}
        args={[kind === 'bush' ? bushGeometry() : flowerHeadGeometry(), toyMaterial(), n]}
        castShadow={kind === 'bush'}
      />
      {kind === 'flower' && (
        <>
          <instancedMesh ref={stemRef} args={[flowerStemGeometry(), toyMaterial(), n]} />
          <instancedMesh ref={centerRef} args={[flowerCenterGeometry(), toyMaterial(), n]} />
        </>
      )}
    </>
  );
}

// ------------------------------------------------------------------ traffic

const CAR_COLORS = ['#ef4444', '#3b82f6', '#facc15', '#10b981', '#f97316', '#a855f7', '#e5e7eb', '#14b8a6', '#ec4899', '#6366f1'];

function CarMesh({ color, style }: { color: string; style: CarStyle }) {
  const car = carGeometry(color, style);
  return (
    <group>
      <BlobShadow size={[1.2, 0.7]} y={-0.025} />
      {/* lowered so the tyres meet the road */}
      <mesh geometry={car.body} material={toyMaterial('gloss')} position-y={-0.028} castShadow />
      <mesh geometry={car.lights} material={toyMaterial('glow')} position-y={-0.028} />
    </group>
  );
}

function Traffic({ cars, people, avatarPoseRef }: { cars: Car[]; people: Vec[]; avatarPoseRef?: MutableRefObject<AvatarPose> }) {
  const refs = useRef<Array<THREE.Group | null>>([]);
  // one material per lamp colour, shared by every light so they switch together
  const lamps = useMemo(
    () => ({
      red: new THREE.MeshStandardMaterial({ color: '#7f1d1d', emissive: '#ef4444', emissiveIntensity: 0.05 }),
      green: new THREE.MeshStandardMaterial({ color: '#14532d', emissive: '#22c55e', emissiveIntensity: 1.6 }),
      walk: new THREE.MeshStandardMaterial({ color: '#0c4a6e', emissive: '#38bdf8', emissiveIntensity: 0.05 }),
    }),
    [],
  );
  const rand = useMemo(() => mulberry32(77), []);
  const brains = useMemo(cityBrains, []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const green = carsHaveGreen(state.clock.elapsedTime);
    // last slot of `people` is the player, so cars also yield to them
    const me = people[people.length - 1];
    if (avatarPoseRef) {
      me.x = avatarPoseRef.current.x;
      me.z = avatarPoseRef.current.z;
    }
    stepCars(cars, dt, { green, people, rand, driver: (g, v) => driveShare(brains.driver, g, v) });
    for (let i = 0; i < cars.length; i++) {
      const g = refs.current[i];
      if (!g) continue;
      const c = cars[i];
      g.visible = c.active;
      g.position.set(c.x, 0.07, c.z);
      g.rotation.y = c.yaw;
    }
    lamps.red.emissiveIntensity = green ? 0.05 : 1.6;
    lamps.green.emissiveIntensity = green ? 1.6 : 0.05;
    lamps.walk.emissiveIntensity = green ? 0.05 : 1.4;
  });

  return (
    <group name="Traffic">
      {cars.map((_, i) => (
        <group
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
        >
          <CarMesh color={CAR_COLORS[i % CAR_COLORS.length]} style={(i % 3) as CarStyle} />
        </group>
      ))}
      {/* Two extra zebras (x=0 already exists) */}
      {CROSSWALK_XS.filter((x) => x !== 0).flatMap((cx) =>
        [-0.45, -0.15, 0.15, 0.45].map((dx) => (
          <mesh key={`${cx}${dx}`} position={[cx + dx, 0.042, -0.5]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.16, 1.35]} />
            <meshStandardMaterial color="#f5ebd8" roughness={0.85} />
          </mesh>
        )),
      )}
      {/* A traffic light pair at every zebra, all on the same cycle; the pedestrian lamp faces the sidewalk */}
      {CROSSWALK_XS.flatMap((cx) =>
        [
          [cx - 1.35, -1.72, 0],
          [cx + 1.35, 0.78, Math.PI],
        ].map(([x, z, ry], i) => (
          <group key={`${cx}-${i}`} position={[x, 0.05, z]} rotation={[0, ry, 0]}>
            <mesh geometry={trafficPoleGeometry()} material={toyMaterial()} castShadow />
            <mesh position={[0, 1.17, 0.075]} material={lamps.red}>
              <sphereGeometry args={[0.045, 10, 8]} />
            </mesh>
            <mesh position={[0, 1.0, 0.075]} material={lamps.green}>
              <sphereGeometry args={[0.045, 10, 8]} />
            </mesh>
            <mesh position={[0.1, 0.78, 0]} material={lamps.walk}>
              <boxGeometry args={[0.07, 0.07, 0.05]} />
            </mesh>
          </group>
        )),
      )}
    </group>
  );
}

// ------------------------------------------------------------------ car park

function ParkingLot({ spots, rand }: { spots: Lot; rand: () => number }) {
  const refs = useRef<Array<THREE.Group | null>>([]);
  useFrame((_, delta) => {
    stepParking(spots, Math.min(delta, 0.05), rand);
    spots.forEach((sp, i) => {
      const g = refs.current[i];
      if (!g) return;
      g.visible = sp.state !== 'empty';
      g.position.set(sp.x, 0.07, sp.z);
      g.rotation.y = sp.yaw;
    });
  });
  return (
    <group name="Car_Park">
      <mesh position={[AISLE_X, 0.03, 9.9]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[3.7, 3.6]} />
        <meshStandardMaterial color="#5b6068" roughness={0.95} />
      </mesh>
      {BAYS.map((b, i) => (
        <mesh key={`l${i}`} position={[b.x, 0.036, b.z - 0.62]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.3, 0.05]} />
          <meshStandardMaterial color="#f5ebd8" roughness={0.9} />
        </mesh>
      ))}
      {BAYS.map((_, i) => (
        <group
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
        >
          <CarMesh color={CAR_COLORS[(i * 3 + 2) % CAR_COLORS.length]} style={(i % 3) as CarStyle} />
        </group>
      ))}
    </group>
  );
}

// ------------------------------------------------------------------ pets

function Pet({ kind, size }: { kind: PetKind; size: number }) {
  const tail = useRef<THREE.Mesh>(null);
  const pet = petGeometry(kind);
  useFrame((state) => {
    if (!tail.current) return;
    const t = state.clock.elapsedTime;
    tail.current.rotation.x = kind === 'dog' ? Math.sin(t * 9) * 0.5 : Math.sin(t * 2.4) * 0.28;
  });
  return (
    <group scale={size}>
      <BlobShadow size={[0.66, 0.4]} />
      <mesh geometry={pet.body} material={toyMaterial()} castShadow />
      <mesh ref={tail} geometry={pet.tail} material={toyMaterial()} position={[...PET_TAIL_PIVOT]} castShadow />
    </group>
  );
}

function Birds() {
  const brains = useMemo(cityBrains, []);
  const flock = useMemo<CritterState[]>(() => Array.from({ length: 6 }, (_, i) => ({ x: -2 + i, z: -5, th: i })), []);
  const refs = useRef<Array<THREE.Group | null>>([]);
  const wings = useRef<Array<THREE.Mesh | null>>([]);
  const N = 6;
  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const dt = Math.min(delta, 0.05);
    for (let i = 0; i < N; i++) {
      const g = refs.current[i];
      if (!g) continue;
      // each bird's neural net chases its orbit slot and sidesteps its nearest flock-mate
      const a = t * (0.35 + i * 0.03) + i * 1.9;
      const r = 5 + (i % 3) * 2.2;
      const b = flock[i];
      let mate: Vec | null = null;
      let md = 3;
      for (let j = 0; j < N; j++) {
        const d = j === i ? Infinity : Math.hypot(flock[j].x - b.x, flock[j].z - b.z);
        if (d < md) {
          md = d;
          mate = flock[j];
        }
      }
      critterStep(brains.critter, b, { x: -2 + Math.cos(a) * r, z: -5 + Math.sin(a) * r * 0.7 }, mate, 4.5, dt);
      g.position.set(b.x, 3.4 + Math.sin(t * 0.7 + i) * 0.3 + (i % 2) * 0.5, b.z);
      g.rotation.y = -b.th;
      const flap = Math.sin(t * 14 + i) * 0.7;
      const l = wings.current[i * 2];
      const rr = wings.current[i * 2 + 1];
      if (l) l.rotation.x = flap;
      if (rr) rr.rotation.x = -flap;
    }
  });
  return (
    <group name="Birds">
      {Array.from({ length: N }, (_, i) => (
        <group
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
        >
          <mesh geometry={birdBodyGeometry(i % 2 ? '#f5f1e8' : '#8fa3bd')} material={toyMaterial()} />
          {([1, -1] as const).map((s, k) => (
            <mesh
              key={s}
              ref={(el) => {
                wings.current[i * 2 + k] = el;
              }}
              geometry={birdWingGeometry(s)}
              material={toyMaterial()}
              position={[0, 0.025, s * 0.03]}
            />
          ))}
        </group>
      ))}
    </group>
  );
}

// ------------------------------------------------------------------ walkers

/** Looks of the ten residents; their homes and tastes live in npcTown.ts. */
const LOOKS: StylizedHumanoidProps[] = [
  { shirtColor: '#2563eb', hat: 'cap', hatColor: '#facc15' },
  { shirtColor: '#db2777', hat: 'sunhat', hatColor: '#fde68a', skinColor: '#c68642' },
  { shirtColor: '#16a34a', glasses: true, hairColor: '#78350f' },
  { shirtColor: '#7c3aed', hat: 'beret', hatColor: '#be123c', skinColor: '#8d5524' },
  { shirtColor: '#ea580c', hairColor: '#1f2937' },
  { shirtColor: '#0891b2', hat: 'cap', hatColor: '#e5e7eb', skinColor: '#c68642' },
  { shirtColor: '#be123c', glasses: true, skinColor: '#8d5524' },
  { shirtColor: '#4d7c0f', hairColor: '#a16207' },
  { shirtColor: '#6d28d9', hat: 'sunhat', hatColor: '#fecaca' },
  { shirtColor: '#0f766e', hairColor: '#374151', skinColor: '#c68642' },
];
const N_RESIDENTS = LOOKS.length;
const N_NPCS = N_RESIDENTS + BAYS.length; // + one driver per car park bay

const VISITOR_LOOKS: StylizedHumanoidProps[] = [
  { shirtColor: '#f59e0b', hat: 'cap', hatColor: '#1d4ed8' },
  { shirtColor: '#10b981', glasses: true },
  { shirtColor: '#ef4444', hat: 'beret', hatColor: '#111827', skinColor: '#8d5524' },
  { shirtColor: '#3b82f6', hairColor: '#a16207' },
  { shirtColor: '#d946ef', hat: 'sunhat', hatColor: '#fde68a', skinColor: '#c68642' },
  { shirtColor: '#14b8a6', hairColor: '#1f2937' },
];
const ALL_LOOKS = [...LOOKS, ...VISITOR_LOOKS];

function Pedestrians({
  cars,
  people,
  avatarPoseRef,
  weather,
  timeOfDay,
  spots,
  onNpcSay,
}: {
  spots: Lot;
  onNpcSay?: (key: NpcChatSpeechKey) => boolean | void;
  cars: Car[];
  people: Vec[];
  avatarPoseRef?: MutableRefObject<AvatarPose>;
  weather: 'sunny' | 'rainy';
  timeOfDay: 'day' | 'night';
}) {
  const refs = useRef<Array<THREE.Group | null>>([]);
  const dogRef = useRef<THREE.Group>(null);
  const catRef = useRef<THREE.Group>(null);
  const dev = useMemo(() => new URLSearchParams(location.search).get('dev') === '1', []);
  const bubbles = useRef<Array<THREE.Group | null>>([]);
  const sim = useMemo(() => {
    const town = buildTown();
    const b = cityBrains();
    const world: World = {
      town,
      brains: npcBrains(),
      critter: b.critter,
      cars,
      player: null,
      t: 0,
      hour: 8,
      rain: false,
      rand: mulberry32(2024),
    };
    const npcs = [...Array.from({ length: N_RESIDENTS }, (_, i) => makeNpc(i, town)), ...BAYS.map((_, i) => makeVisitor(i, town))];
    const prev = spots.map((sp) => sp.state);
    return { world, npcs, prev, dog: makePet(npcs[0].x - 0.5, npcs[0].z), cat: makePet(-3.4, -1.95), mind: { goal: { x: -3.4, z: -1.95 }, until: 0 } as CatMind };
  }, [cars, spots]);

  // ?dev=1: lets a tester read the NPCs and move the player from the console (window.__city)
  useEffect(() => {
    if (!new URLSearchParams(location.search).has('dev')) return;
    (window as unknown as { __city: unknown }).__city = { npcs: sim.npcs, spots, cars, player: avatarPoseRef, pois: sim.world.town.pois };
  }, [sim, cars, spots, avatarPoseRef]);

  useFrame((fs, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = fs.clock.elapsedTime;
    const { world, npcs, dog, cat, mind, prev } = sim;
    // a car that just parked lets its driver out; when the driver is back in, the car may leave
    spots.forEach((sp, i) => {
      const v = npcs[N_RESIDENTS + i];
      if (sp.state === 'parked' && prev[i] === 'arriving') {
        sp.hold = true;
        emerge(v, AISLE_X, BAYS[i].z, world);
      }
      if (sp.hold && v.state === 'gone') {
        sp.hold = false;
        sp.wait = 0.5;
      }
      prev[i] = sp.state;
    });
    world.t = t;
    world.hour = gameHour(t, timeOfDay === 'night');
    world.rain = weather === 'rainy';
    world.player = avatarPoseRef ? avatarPoseRef.current : null;
    for (let i = 0; i < npcs.length; i++) {
      const n = npcs[i];
      const was = n.state;
      stepNpc(n, npcs, world, dt);
      // a resident who has just stopped says where they are really going
      const bubble = bubbles.current[i];
      // `false` means the line was dropped (panel open, someone else talking): no bubble then
      if (was !== 'chat' && n.state === 'chat') {
        const heard = onNpcSay?.(npcChatKey(n.path.length ? POIS[n.goal].id : null, world.hour)) !== false;
        if (bubble) bubble.userData.heard = heard;
      }
      if (bubble) bubble.visible = n.state === 'chat' && bubble.userData.heard === true;
      const inside = n.state === 'inside' || n.state === 'gone';
      people[i].x = inside ? 99 : n.x;
      people[i].z = inside ? 99 : n.z;
      const g = refs.current[i];
      if (!g) continue;
      // they shrink into the shop door and grow back out of it
      const vis = (g.userData.vis = Math.max(0, Math.min(1, ((g.userData.vis as number | undefined) ?? 1) + (inside ? -dt * 2.5 : dt * 2.5))));
      g.visible = vis > 0.02;
      g.scale.setScalar(Math.max(vis, 0.01));
      g.position.set(n.x, 0.06 + (n.state === 'walk' && !n.waiting ? Math.abs(Math.sin(t * 7 + i)) * 0.025 : 0), n.z);
      g.rotation.y = Math.atan2(Math.cos(n.th), Math.sin(n.th));
    }
    // dog trails its owner's breadcrumbs, cat naps on kerb spots; both stay out of walls and water
    const sd = stepDog(dog, npcs[0], world, dt);
    if (dogRef.current) {
      dogRef.current.visible = npcs[0].state !== 'inside';
      dogRef.current.position.set(dog.x, 0.06 + Math.abs(Math.sin(t * 9)) * 0.02 * Math.min(1, sd), dog.z);
      dogRef.current.rotation.y = -dog.th;
    }
    const sc = stepCat(cat, mind, world, dt);
    if (catRef.current) {
      catRef.current.position.set(cat.x, 0.06 + Math.abs(Math.sin(t * 8)) * 0.01 * Math.min(1, sc), cat.z);
      catRef.current.rotation.y = -cat.th;
    }
  });

  return (
    <group name="Pedestrians_And_Pets">
      {dev && <NpcDebugHud npcs={sim.npcs} world={sim.world} />}
      {ALL_LOOKS.map((look, i) => (
        <group
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
        >
          <BlobShadow size={[0.55, 0.46]} />
          <StylizedHumanoid {...look} blinkOffset={i * 1.3} scale={0.85} />
          {/* marks who is talking; the words go in the subtitle pill */}
          <group
            ref={(el) => {
              bubbles.current[i] = el;
            }}
            position={[0, 1.45, 0]}
            visible={false}
          >
            <mesh scale={[1.35, 1, 1]}>
              <sphereGeometry args={[0.13, 12, 10]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
            <mesh position={[0, -0.15, 0]} rotation={[Math.PI, 0, 0]}>
              <coneGeometry args={[0.05, 0.1, 8]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
          </group>
        </group>
      ))}
      <group ref={dogRef} position={[-4, 0.06, -2]}>
        <Pet kind="dog" size={0.9} />
      </group>
      <group ref={catRef}>
        <Pet kind="cat" size={0.65} />
      </group>
      <Birds />
    </group>
  );
}

// ------------------------------------------------------------------ public

export const CityLife = memo(function CityLife({
  obstacles,
  avatarPoseRef,
  weather = 'sunny',
  timeOfDay = 'day',
  onNpcSay,
}: {
  obstacles: readonly Aabb[];
  onNpcSay?: (key: NpcChatSpeechKey) => boolean | void;
  avatarPoseRef?: MutableRefObject<AvatarPose>;
  weather?: 'sunny' | 'rainy';
  timeOfDay?: 'day' | 'night';
}) {
  const flowers = useMemo(() => scatterPlants('flower', 160, 11, obstacles), [obstacles]);
  const bushes = useMemo(() => scatterPlants('bush', 46, 23, obstacles), [obstacles]);
  const cars = useMemo(() => makeCars(N_CARS), []);
  const parkRand = useMemo(() => mulberry32(515), []);
  const spots = useMemo(() => makeSpots(parkRand), [parkRand]);
  // one entry per walker + the player (last), shared so cars can yield to everyone
  const people = useMemo<Vec[]>(() => Array.from({ length: N_NPCS + 1 }, () => ({ x: 99, z: 99 })), []);
  return (
    <group name="City_Life">
      <PlantBatch plants={flowers} kind="flower" />
      <PlantBatch plants={bushes} kind="bush" />
      <Traffic cars={cars} people={people} avatarPoseRef={avatarPoseRef} />
      <ParkingLot spots={spots} rand={parkRand} />
      <Pedestrians spots={spots} cars={cars} people={people} avatarPoseRef={avatarPoseRef} weather={weather} timeOfDay={timeOfDay} onNpcSay={onNpcSay} />
    </group>
  );
});
