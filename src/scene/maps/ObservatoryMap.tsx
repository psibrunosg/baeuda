import { memo, useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import {
  expectedTarget,
  INITIAL,
  isRepeatTap,
  progress,
  tap,
  type ObservatoryState,
  type ObservatoryTarget,
} from '../../domain/observatoryVisit';
import type { AvatarStyle, SpeechKey, WorldMapId } from '../../domain/types';
import { playRewardFanfare } from '../../services/soundEngine';
import { getCafeTextures } from '../cafeTextures';
import { OBSERVATORY_DIVIDER, OBSERVATORY_EXIT, OBSERVATORY_OBSTACLES, OBSERVATORY_TARGETS, OBSERVATORY_TOWN_RETURN } from '../observatoryLayout';
import { PortalTrigger } from '../PortalTrigger';
import { toyMaterial } from '../toyKit';
import { WorldMapBase, type WorldMapBaseRenderApi } from '../WorldMapBase';
import { WORLD_MAP_REGISTRY, type AvatarPose } from '../worldNavigation';
import { HintMarker } from './bakeryProps';
import { Target } from './InteriorTarget';
import { Astronomer, Dome, GardenBed, Greenhouse, ObservatoryProp, PlantPot, Seeds, SkyBody, StarChart, Telescope, WateringCan } from './observatoryProps';

const HINT_MS = 5000;
const WELCOME_MS = 600;
const noRaycast = () => null;

export interface ObservatoryMapProps {
  visible: boolean;
  avatarStyle?: AvatarStyle;
  avatarPoseRef?: MutableRefObject<AvatarPose>;
  teleportRequest?: { x: number; z: number; yaw: number; seq: number } | null;
  /** Receives every spoken line, `observatory_done` last: the app turns that one into the reward. */
  onExploreObject?: (key: SpeechKey) => void;
  onTravelToMap: (target: WorldMapId, spawn?: AvatarPose) => void;
}

export const ObservatoryMap = memo(function ObservatoryMap({
  visible,
  avatarStyle,
  avatarPoseRef,
  teleportRequest,
  onExploreObject,
  onTravelToMap,
}: ObservatoryMapProps) {
  const textures = useMemo(() => getCafeTextures(), []);

  const [game, setGame] = useState<ObservatoryState>(INITIAL);
  const [hint, setHint] = useState(false);
  const [wrong, setWrong] = useState<{ target: ObservatoryTarget; seq: number } | null>(null);
  // Taps read the ref so two quick taps never act on the same stale state.
  const gameRef = useRef(game);
  const waveRef = useRef(0);
  const welcomeRef = useRef(0);
  const lastTapRef = useRef<{ target: ObservatoryTarget; at: number } | null>(null);
  const exploreRef = useRef(onExploreObject);
  exploreRef.current = onExploreObject;

  useEffect(() => {
    welcomeRef.current = window.setTimeout(() => {
      waveRef.current = 1.6;
      exploreRef.current?.('observatory_welcome');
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

  const handleTap = (target: ObservatoryTarget, explore: WorldMapBaseRenderApi['onTriggerExplore']) => {
    window.clearTimeout(welcomeRef.current);
    const previous = gameRef.current;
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
    const [x, y, z] = OBSERVATORY_TARGETS[target].at;
    waveRef.current = finished ? 2.8 : 1.6;
    explore(result.say, [x, y + 0.02, z]);
    if (finished) playRewardFanfare();
  };

  const marked = expectedTarget(game);
  const shown = progress(game);

  return (
    <WorldMapBase
      config={WORLD_MAP_REGISTRY.observatory}
      obstacles={OBSERVATORY_OBSTACLES}
      visible={visible}
      avatarStyle={avatarStyle}
      avatarPoseRef={avatarPoseRef}
      teleportRequest={teleportRequest}
      walkSpeed={2.8}
      onExploreObject={onExploreObject}
    >
      {({ onGroundWalkClick, onTriggerExplore }) => {
        const target = (id: ObservatoryTarget, children: ReactNode) => (
          <Target
            {...OBSERVATORY_TARGETS[id]}
            id={id}
            // Nova stays still: a wobble would swing her out of her box
            shake={wrong?.target === id && id !== 'astronomer' ? wrong.seq : 0}
            onTap={(t) => handleTap(t, onTriggerExplore)}
          >
            {children}
          </Target>
        );
        return (
          <group name="Interior_Observatory">
            {/* Stone greenhouse floor (west) and dark floor under the dome (east) */}
            {(
              [
                [-2.9, '#b9ab93'],
                [2.9, '#4b3a52'],
              ] as const
            ).map(([x, color]) => (
              <mesh key={x} position={[x, 0, 0.4]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow onClick={onGroundWalkClick}>
                <planeGeometry args={[5.8, 8.4]} />
                <meshStandardMaterial color={color} bumpMap={textures.plasterBump} bumpScale={0.01} roughness={0.9} />
              </mesh>
            ))}

            {/* Back: low walls, brick under the glass and navy in front of the dome */}
            <mesh position={[-2.92, 0.3, -3.4]} receiveShadow>
              <boxGeometry args={[5.86, 0.6, 0.12]} />
              <meshStandardMaterial color="#a5563b" bumpMap={textures.plasterBump} bumpScale={0.02} roughness={0.9} />
            </mesh>
            <mesh position={[2.92, 0.3, -3.4]} receiveShadow>
              <boxGeometry args={[5.86, 0.6, 0.12]} />
              <meshStandardMaterial color="#1d2750" roughness={0.9} />
            </mesh>
            <mesh position={[5.75, 0.45, 0.4]} castShadow receiveShadow>
              <boxGeometry args={[0.2, 0.9, 7.8]} />
              <meshStandardMaterial color="#64748b" roughness={0.5} metalness={0.4} />
            </mesh>

            <Greenhouse />
            <Dome />

            {/* Low glass partition; taps pass through it */}
            <mesh
              position={[OBSERVATORY_DIVIDER.x, 0.55, (OBSERVATORY_DIVIDER.minZ + OBSERVATORY_DIVIDER.maxZ) / 2]}
              raycast={noRaycast}
            >
              <boxGeometry args={[OBSERVATORY_DIVIDER.halfX * 2, 1.1, OBSERVATORY_DIVIDER.maxZ - OBSERVATORY_DIVIDER.minZ]} />
              <meshPhysicalMaterial color="#bfeede" transparent opacity={0.3} roughness={0.05} depthWrite={false} />
            </mesh>

            <ObservatoryProp kind="globe" position={[5.15, 0, 3.4]} material={toyMaterial('gloss')} />

            {target('bed', <GardenBed />)}
            {target('plant', <PlantPot planted={shown.seedPlanted} watered={shown.watered} grown={shown.grown} />)}
            {target('seeds', <Seeds inHand={shown.seedInHand} />)}
            {target('can', <WateringCan />)}
            {target('astronomer', <Astronomer waveRef={waveRef} />)}
            {target('planet', <SkyBody kind="planet" found={shown.planetFound} />)}
            {target('telescope', <Telescope aimed={shown.telescopeAimed} />)}
            {target('star', <SkyBody kind="star" found={shown.starFound} />)}
            {target('chart', <StarChart shown={shown.constellationShown} />)}

            {hint && marked && <HintMarker {...OBSERVATORY_TARGETS[marked]} />}

            {/* Doormat and exit back to the street */}
            <mesh position={[0, 0.02, OBSERVATORY_EXIT.position[2]]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <planeGeometry args={[1.4, 0.9]} />
              <meshStandardMaterial color="#334155" roughness={1} />
            </mesh>
            <PortalTrigger
              {...OBSERVATORY_EXIT}
              color="#fbbf24"
              avatarPoseRef={avatarPoseRef}
              enableProximity
              onEnter={() => onTravelToMap('town', { ...OBSERVATORY_TOWN_RETURN })}
            />
          </group>
        );
      }}
    </WorldMapBase>
  );
});

export default ObservatoryMap;
