import { memo, useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import * as THREE from 'three';
import {
  concourseProps,
  expectedConcourseTarget,
  expectedTarget,
  INITIAL,
  INITIAL_CONCOURSE,
  isRepeatTap,
  journey,
  tap,
  tapConcourse,
  type ConcourseState,
  type StationAnyTarget,
  type StationConcourseTarget,
  type StationState,
  type StationTarget,
} from '../../domain/stationVisit';
import type { AvatarStyle, SpeechKey, WorldMapId } from '../../domain/types';
import { playRewardFanfare } from '../../services/soundEngine';
import { getCafeTextures } from '../cafeTextures';
import { PortalTrigger } from '../PortalTrigger';
import {
  STATION_AIRPORT_DOOR,
  STATION_CONCOURSE_TARGETS,
  STATION_EXIT,
  STATION_OBSTACLES,
  STATION_TARGETS,
  STATION_TOWN_RETURN,
  STATION_TRAIN_WAITING,
} from '../stationLayout';
import { StylizedHumanoid } from '../StylizedCharacters';
import { once } from '../toyKit';
import { WorldMapBase, type WorldMapBaseRenderApi } from '../WorldMapBase';
import { WORLD_MAP_REGISTRY, type AvatarPose } from '../worldNavigation';
import { HintMarker } from './bakeryProps';
import { Target } from './InteriorTarget';
import {
  BoardText,
  CafeCartProp,
  KioskProp,
  LockerProp,
  NewsstandProp,
  PlateNumber,
  RailMapProp,
  StationProp,
  StationSignal,
  StationStructure,
  TicketsSign,
  Train,
  TrolleyProp,
  TurnstileProp,
  VendingProp,
} from './stationProps';

const HINT_MS = 5000;
const WELCOME_MS = 600;

/** A plane whose marble repeats every few metres, without cloning the shared texture. */
const platformFloor = () =>
  once('station:floor', () => {
    const geometry = new THREE.PlaneGeometry(36, 20);
    const uv = geometry.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6, uv.getY(i) * 6);
    return geometry;
  });

export interface StationBiomeMapProps {
  visible: boolean;
  weather?: 'sunny' | 'rainy';
  avatarStyle?: AvatarStyle;
  avatarPoseRef?: MutableRefObject<AvatarPose>;
  teleportRequest?: { x: number; z: number; yaw: number; seq: number } | null;
  onExploreObject?: (key: SpeechKey) => void;
  onTravelToMap: (target: WorldMapId, spawn?: AvatarPose) => void;
}

export const StationBiomeMap = memo(function StationBiomeMap({
  visible,
  weather = 'sunny',
  avatarStyle,
  avatarPoseRef,
  teleportRequest,
  onExploreObject,
  onTravelToMap,
}: StationBiomeMapProps) {
  const textures = useMemo(() => getCafeTextures(), []);

  const [game, setGame] = useState<StationState>(INITIAL);
  const [concourse, setConcourse] = useState<ConcourseState>(INITIAL_CONCOURSE);
  const [hint, setHint] = useState(false);
  const [wrong, setWrong] = useState<{ target: StationTarget; seq: number } | null>(null);
  // Taps read refs so two quick taps never act on stale state.
  const gameRef = useRef(game);
  const concourseRef = useRef(concourse);
  const waveRef = useRef(0);
  const claireWaveRef = useRef(0);
  const baristaWaveRef = useRef(0);
  const welcomeRef = useRef(0);
  const lastTapRef = useRef<{ target: StationAnyTarget; at: number } | null>(null);
  const exploreRef = useRef(onExploreObject);
  exploreRef.current = onExploreObject;

  useEffect(() => {
    welcomeRef.current = window.setTimeout(() => {
      waveRef.current = 1.6;
      exploreRef.current?.('station_welcome');
    }, WELCOME_MS);
    return () => window.clearTimeout(welcomeRef.current);
    // Once per visit; only refs are read.
  }, []);

  // `game` keeps its identity unless there is progress, so wrong taps do not restart the wait.
  useEffect(() => {
    setHint(false);
    const id = window.setTimeout(() => setHint(true), HINT_MS);
    return () => window.clearTimeout(id);
  }, [game]);

  const shown = journey(game);
  const concourseShown = concourseProps(concourse);
  // the train's hit box goes with the train
  const spot = (id: StationTarget, arrived = shown.trainArrived) =>
    id === 'train' && !arrived ? STATION_TRAIN_WAITING : STATION_TARGETS[id];

  const handleTap = (target: StationTarget, api: WorldMapBaseRenderApi) => {
    window.clearTimeout(welcomeRef.current);
    const previous = gameRef.current;
    const { at, stand } = spot(target, journey(previous).trainArrived);
    api.onWalkPoint(...stand);
    const wasDone = expectedTarget(previous) === null;
    const now = performance.now();
    if (isRepeatTap(lastTapRef.current, target, wasDone, now)) return;
    lastTapRef.current = { target, at: now };
    const result = tap(previous, target);
    gameRef.current = result.state;
    setGame(result.state);
    if (result.wrong) {
      setWrong((w) => ({ target, seq: (w?.seq ?? 0) + 1 }));
      setHint(true);
    } else if (result.state !== previous) {
      // or an object that comes back to its place would wobble again as it mounts
      setWrong(null);
    }
    const finished = !wasDone && expectedTarget(result.state) === null;
    waveRef.current = finished ? 2.8 : 1.6;
    api.onTriggerExplore(result.say, [at[0], 0.08, at[2]]);
    if (finished) playRewardFanfare();
  };

  const handleConcourseTap = (target: StationConcourseTarget, api: WorldMapBaseRenderApi) => {
    window.clearTimeout(welcomeRef.current);
    const { at, stand } = STATION_CONCOURSE_TARGETS[target];
    api.onWalkPoint(...stand);
    const now = performance.now();
    if (isRepeatTap(lastTapRef.current, target, false, now)) return;
    lastTapRef.current = { target, at: now };
    const previous = concourseRef.current;
    const result = tapConcourse(previous, target);
    concourseRef.current = result.state;
    setConcourse(result.state);
    if (result.claireSpoke) claireWaveRef.current = result.completedErrand ? 2.6 : 1.5;
    if (target === 'cafe_cart') baristaWaveRef.current = 1.8;
    api.onTriggerExplore(result.say, [at[0], 0.08, at[2]]);
    if (result.completedErrand) playRewardFanfare();
  };

  const marked = expectedTarget(game);
  const concourseMarked = expectedConcourseTarget(concourse);

  return (
    <WorldMapBase
      config={WORLD_MAP_REGISTRY.station}
      obstacles={STATION_OBSTACLES}
      visible={visible}
      weather={weather}
      avatarStyle={avatarStyle}
      avatarPoseRef={avatarPoseRef}
      teleportRequest={teleportRequest}
      walkSpeed={3.2}
      onExploreObject={onExploreObject}
    >
      {(api) => {
        const target = (id: StationTarget, children?: ReactNode) => (
          <Target
            {...spot(id)}
            id={id}
            // the hanging clock and the plates stay still: a wobble would swing them off their posts
            shake={wrong?.target === id && id !== 'clock' && !id.startsWith('platform') ? wrong.seq : 0}
            onTap={(t) => handleTap(t, api)}
          >
            {children}
          </Target>
        );
        const amenity = (id: StationConcourseTarget, children?: ReactNode) => (
          <Target<StationConcourseTarget>
            {...STATION_CONCOURSE_TARGETS[id]}
            id={id}
            shake={0}
            onTap={(t) => handleConcourseTap(t, api)}
          >
            {children}
          </Target>
        );
        return (
          <group name="Biome_Grand_Station">
            {/* Ground under everything, gravel ballast under both tracks, marble concourse in front of them */}
            <mesh position={[0, -0.3, -2]} receiveShadow>
              <boxGeometry args={[36.4, 0.5, 40]} />
              <meshStandardMaterial color="#8f7a63" bumpMap={textures.clayBump} bumpScale={0.015} roughness={0.95} />
            </mesh>
            <mesh position={[0, -0.035, -5.35]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <planeGeometry args={[36, 4.7]} />
              <meshStandardMaterial color="#7d7468" bumpMap={textures.cobblestoneBump} bumpScale={0.03} roughness={1} />
            </mesh>
            <mesh
              geometry={platformFloor()}
              position={[0, 0, 6.5]}
              rotation={[-Math.PI / 2, 0, 0]}
              receiveShadow
              onClick={api.onGroundWalkClick}
            >
              <meshStandardMaterial
                color="#e6dccb"
                map={textures.marbleColor}
                bumpMap={textures.marbleBump}
                bumpScale={0.008}
                roughness={0.75}
              />
            </mesh>

            <StationStructure />
            <StationSignal clear={shown.trainArrived} />
            <Train arrived={shown.trainArrived} />

            {/* The stationmaster, whistle in hand */}
            <StylizedHumanoid
              position={STATION_TARGETS.stationmaster.at}
              scale={1.3}
              shirtColor="#1e3a8a"
              collarColor="#facc15"
              skinColor="#d99a6c"
              mustacheColor="#4b2e1e"
              hat="postal"
              hatColor="#172554"
              waveTimerRef={waveRef}
              blinkOffset={5}
              // forward of the hand, or the torso hides it
              rightHandProp={<StationProp kind="whistle" position={[0.05, -0.02, 0.11]} />}
            />
            {target('stationmaster')}

            {/* Claire, a waiting traveler in the south concourse with a 4-step departure errand */}
            <StylizedHumanoid
              position={STATION_CONCOURSE_TARGETS.traveler.at}
              scale={1.26}
              shirtColor="#c2593f"
              collarColor="#f3e8d0"
              skinColor="#f1c29b"
              hairColor="#4a2c18"
              hat="beret"
              hatColor="#9f1239"
              glasses
              waveTimerRef={claireWaveRef}
              blinkOffset={11}
            />
            {amenity('traveler')}

            {/* Marco, the barista tending the platform espresso & croissant trolley */}
            <group position={[6.36, 0.02, 4.65]} rotation={[0, -0.28, 0]}>
              <StylizedHumanoid
                scale={1.24}
                shirtColor="#f3e8d0"
                apronColor="#1f5c4a"
                collarColor="#d4a017"
                skinColor="#d99a6c"
                hairColor="#292524"
                hat="cap"
                hatColor="#1f5c4a"
                waveTimerRef={baristaWaveRef}
                blinkOffset={17}
              />
            </group>

            {/* Core boarding targets */}
            {target(
              'tickets',
              <>
                <StationProp kind="booth" />
                <TicketsSign />
                <StationProp kind="ticket" visible={!shown.ticketTaken} />
              </>,
            )}
            {target('suitcase', <StationProp kind="suitcase" visible={!shown.suitcaseTaken} />)}
            {(['departures', 'arrivals'] as const).map((id) => (
              <group key={id}>
                {target(
                  id,
                  <>
                    <StationProp kind="board" />
                    <BoardText kind={id} />
                  </>,
                )}
              </group>
            ))}
            {target('clock', <StationProp kind="clock" />)}
            {([1, 2] as const).map((n) => (
              <group key={n}>
                {target(
                  `platform${n}`,
                  <>
                    <StationProp kind="plate" />
                    <PlateNumber number={n} />
                  </>,
                )}
              </group>
            ))}
            {target('train')}
            {target('bench', <StationProp kind="bench" />)}

            {/* Concourse interactive amenities */}
            {amenity('turnstile', <TurnstileProp open={concourseShown.gateOpen} />)}
            {amenity('kiosk', <KioskProp printed={concourseShown.passPrinted} />)}
            {amenity('locker', <LockerProp open={concourseShown.lockerOpen} />)}
            {amenity('trolley', <TrolleyProp rockSeq={concourseShown.trolleyRock} />)}
            {amenity('map', <RailMapProp lit={concourseShown.mapLit} />)}
            {amenity('vending', <VendingProp dispensed={concourseShown.bottleDispensed} />)}
            {amenity('newsstand', <NewsstandProp turns={concourseShown.rackTurns} />)}
            {amenity('cafe_cart', <CafeCartProp served={concourseShown.coffeeServed} />)}

            {hint && marked && <HintMarker {...spot(marked)} />}
            {concourseMarked && <HintMarker {...STATION_CONCOURSE_TARGETS[concourseMarked]} />}

            <PortalTrigger
              {...STATION_EXIT}
              color="#38bdf8"
              avatarPoseRef={avatarPoseRef}
              enableProximity
              onEnter={() => onTravelToMap('town', { ...STATION_TOWN_RETURN })}
            />
            <PortalTrigger
              {...STATION_AIRPORT_DOOR}
              color="#f59e0b"
              avatarPoseRef={avatarPoseRef}
              enableProximity
              onEnter={() => onTravelToMap('airport')}
            />
          </group>
        );
      }}
    </WorldMapBase>
  );
});

export default StationBiomeMap;
