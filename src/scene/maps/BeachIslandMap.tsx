import { memo, useEffect, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import {
  expectedTarget,
  INITIAL,
  isRepeatTap,
  tap,
  voyage,
  type LighthouseState,
  type LighthouseTarget,
} from '../../domain/lighthouseVisit';
import type { AvatarStyle, SpeechKey, WorldMapId } from '../../domain/types';
import { playRewardFanfare } from '../../services/soundEngine';
import {
  beachBlocked,
  BEACH_EXIT,
  BEACH_TARGETS,
  BEACH_TOWN_RETURN,
  ISLAND,
  SAILBOAT_SPOTS,
} from '../beachLayout';
import { getCafeTextures } from '../cafeTextures';
import { PortalTrigger } from '../PortalTrigger';
import { Rowboat } from '../rowboat';
import { StylizedHumanoid } from '../StylizedCharacters';
import { toyMaterial } from '../toyKit';
import { WorldMapBase, type WorldMapBaseRenderApi } from '../WorldMapBase';
import { WORLD_MAP_REGISTRY, type AvatarPose } from '../worldNavigation';
import {
  Beard,
  BeachNature,
  beachGeometry,
  BeachProp,
  KEEPER,
  LighthouseLamp,
  Sailboat,
  Umbrella,
  Wave,
} from './beachProps';
import { HintMarker } from './bakeryProps';
import { Target } from './InteriorTarget';

const HINT_MS = 5000;
const WELCOME_MS = 600;
const NO_BOXES: [] = [];
/** The sand shows half a metre beyond where the avatar may walk. */
const SHORE = { rx: ISLAND.rx + 0.5, rz: ISLAND.rz + 0.5 };

export interface BeachIslandMapProps {
  visible: boolean;
  weather?: 'sunny' | 'rainy';
  avatarStyle?: AvatarStyle;
  avatarPoseRef?: MutableRefObject<AvatarPose>;
  teleportRequest?: { x: number; z: number; yaw: number; seq: number } | null;
  onExploreObject?: (key: SpeechKey) => void;
  onTravelToMap: (target: WorldMapId, spawn?: AvatarPose) => void;
}

export const BeachIslandMap = memo(function BeachIslandMap({
  visible,
  weather = 'sunny',
  avatarStyle,
  avatarPoseRef,
  teleportRequest,
  onExploreObject,
  onTravelToMap,
}: BeachIslandMapProps) {
  const textures = getCafeTextures();

  const [game, setGame] = useState<LighthouseState>(INITIAL);
  const [hint, setHint] = useState(false);
  const [wrong, setWrong] = useState<{ target: LighthouseTarget; seq: number } | null>(null);
  // Taps read the ref so two quick taps never act on the same stale state.
  const gameRef = useRef(game);
  const waveRef = useRef(0);
  const welcomeRef = useRef(0);
  const lastTapRef = useRef<{ target: LighthouseTarget; at: number } | null>(null);
  const exploreRef = useRef(onExploreObject);
  exploreRef.current = onExploreObject;

  useEffect(() => {
    welcomeRef.current = window.setTimeout(() => {
      waveRef.current = 1.6;
      exploreRef.current?.('lighthouse_welcome');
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

  const shown = voyage(game);
  // the boat's hit box goes with the boat
  const spot = (id: LighthouseTarget, boat = shown.boat) => (id === 'boat' ? SAILBOAT_SPOTS[boat] : BEACH_TARGETS[id]);

  const handleTap = (target: LighthouseTarget, api: WorldMapBaseRenderApi) => {
    window.clearTimeout(welcomeRef.current);
    const previous = gameRef.current;
    const { at, stand } = spot(target, voyage(previous).boat);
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
      config={WORLD_MAP_REGISTRY.beach_island}
      obstacles={NO_BOXES}
      customBlocker={beachBlocked}
      visible={visible}
      weather={weather}
      avatarStyle={avatarStyle}
      avatarPoseRef={avatarPoseRef}
      teleportRequest={teleportRequest}
      walkSpeed={3.2}
      onExploreObject={onExploreObject}
    >
      {(api) => {
        const target = (id: LighthouseTarget, children?: ReactNode) => (
          <Target
            {...spot(id)}
            id={id}
            // a wobbling tower would look like it is falling
            shake={wrong?.target === id && id !== 'lighthouse' ? wrong.seq : 0}
            onTap={(t) => handleTap(t, api)}
          >
            {children}
          </Target>
        );
        return (
          <group name="Biome_Lighthouse_Island">
            {/* Turquoise sea, wet rim and the sand itself */}
            <mesh position={[0, -0.12, -4]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <planeGeometry args={[80, 70]} />
              <meshPhysicalMaterial color="#14b8c4" roughness={0.16} clearcoat={0.9} clearcoatRoughness={0.1} />
            </mesh>
            <mesh position={[ISLAND.x, -0.28, ISLAND.z]} scale={[SHORE.rx + 0.35, 1, SHORE.rz + 0.35]} receiveShadow>
              <cylinderGeometry args={[1, 1.03, 0.36, 64]} />
              <meshStandardMaterial color="#d6b477" roughness={0.75} />
            </mesh>
            <mesh
              position={[ISLAND.x, -0.2, ISLAND.z]}
              scale={[SHORE.rx, 1, SHORE.rz]}
              receiveShadow
              onClick={api.onGroundWalkClick}
            >
              <cylinderGeometry args={[1, 1.02, 0.4, 64]} />
              <meshStandardMaterial color="#f2d9a2" bumpMap={textures.clayBump} bumpScale={0.02} roughness={0.95} />
            </mesh>
            <mesh geometry={beachGeometry('walkway')} material={toyMaterial()} receiveShadow onClick={api.onGroundWalkClick} />

            <BeachNature />

            {/* The lighthouse keeper */}
            <StylizedHumanoid
              position={KEEPER.at}
              scale={KEEPER.scale}
              blinkOffset={KEEPER.blinkOffset}
              shirtColor="#facc15"
              collarColor="#1e3a8a"
              skinColor="#d99a6c"
              hairColor="#d1d5db"
              mustacheColor="#e5e7eb"
              hat="postal"
              hatColor="#f8fafc"
              waveTimerRef={waveRef}
            />
            <Beard at={KEEPER.at} scale={KEEPER.scale} blinkOffset={KEEPER.blinkOffset} />
            {target('keeper')}

            {target('island', <BeachProp kind="map" />)}
            {target('sand', <BeachProp kind="sand" />)}
            {target('wave', <Wave />)}
            {target(
              'lighthouse',
              <>
                <BeachProp kind="tower" />
                <LighthouseLamp lit={shown.lit} />
              </>,
            )}
            {target('rowboat', <Rowboat rotationY={Math.PI / 2} />)}
            {target('ring', <BeachProp kind="ring" />)}
            {target('shells', <BeachProp kind="shells" />)}
            {target(
              'chair',
              <>
                <BeachProp kind="chair" />
                <Umbrella />
              </>,
            )}
            <Sailboat spot={shown.boat} />
            {target('boat')}

            {hint && marked && <HintMarker {...spot(marked)} />}

            <PortalTrigger
              {...BEACH_EXIT}
              color="#38bdf8"
              avatarPoseRef={avatarPoseRef}
              enableProximity
              onEnter={() => onTravelToMap('town', { ...BEACH_TOWN_RETURN })}
            />
          </group>
        );
      }}
    </WorldMapBase>
  );
});

export default BeachIslandMap;
