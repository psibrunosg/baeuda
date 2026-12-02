import { memo, useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import * as THREE from 'three';
import {
  expectedTarget,
  INITIAL,
  isRepeatTap,
  journey,
  tap,
  type StationState,
  type StationTarget,
} from '../../domain/stationVisit';
import type { AvatarStyle, SpeechKey, WorldMapId } from '../../domain/types';
import { playRewardFanfare } from '../../services/soundEngine';
import { getCafeTextures } from '../cafeTextures';
import { PortalTrigger } from '../PortalTrigger';
import {
  STATION_AIRPORT_DOOR,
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
import { BoardText, PlateNumber, StationProp, StationStructure, TicketsSign, Train } from './stationProps';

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
  const [hint, setHint] = useState(false);
  const [wrong, setWrong] = useState<{ target: StationTarget; seq: number } | null>(null);
  // Taps read the ref so two quick taps never act on the same stale state.
  const gameRef = useRef(game);
  const waveRef = useRef(0);
  const welcomeRef = useRef(0);
  const lastTapRef = useRef<{ target: StationTarget; at: number } | null>(null);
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

  const marked = expectedTarget(game);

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
        return (
          <group name="Biome_Grand_Station">
            {/* Ground under everything, gravel under the tracks, marble platform in front of them */}
            <mesh position={[0, -0.3, -2]} receiveShadow>
              <boxGeometry args={[36.4, 0.5, 40]} />
              <meshStandardMaterial color="#8f7a63" bumpMap={textures.clayBump} bumpScale={0.015} roughness={0.95} />
            </mesh>
            <mesh position={[0, -0.035, -5.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <planeGeometry args={[36, 3.4]} />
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

            {/* A target stays while its object is away, so the tap still repeats the request */}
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

            {hint && marked && <HintMarker {...spot(marked)} />}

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
