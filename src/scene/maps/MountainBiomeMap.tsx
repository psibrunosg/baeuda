import { memo, useEffect, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import {
  expectedTarget,
  INITIAL,
  isRepeatTap,
  tap,
  type MountainState,
  type MountainTarget,
} from '../../domain/mountainVisit';
import type { AvatarStyle, SpeechKey, WorldMapId } from '../../domain/types';
import { playRewardFanfare } from '../../services/soundEngine';
import { MOUNTAIN_CAVE_MOUTH, MOUNTAIN_EXIT, MOUNTAIN_OBSTACLES, MOUNTAIN_TARGETS, MOUNTAIN_TOWN_RETURN, mountainBlocked } from '../mountainLayout';
import { Binoculars, Campfire, MountainProp, MountainStructure, TrailSign } from '../mountainProps';
import { PortalTrigger } from '../PortalTrigger';
import { WINTER_MOUNTAIN_DOOR } from '../winterLayout';
import { WinterTrailGate } from '../winterProps';
import { StylizedHumanoid } from '../StylizedCharacters';
import { WorldMapBase, type WorldMapBaseRenderApi } from '../WorldMapBase';
import { WORLD_MAP_REGISTRY, type AvatarPose } from '../worldNavigation';
import { HintMarker } from './bakeryProps';
import { Target } from './InteriorTarget';

const HINT_MS = 5000;
const WELCOME_MS = 600;

export interface MountainBiomeMapProps {
  visible: boolean;
  weather?: 'sunny' | 'rainy';
  avatarStyle?: AvatarStyle;
  avatarPoseRef?: MutableRefObject<AvatarPose>;
  teleportRequest?: { x: number; z: number; yaw: number; seq: number } | null;
  onExploreObject?: (key: SpeechKey) => void;
  onTravelToMap: (target: WorldMapId, spawn?: AvatarPose) => void;
}

export const MountainBiomeMap = memo(function MountainBiomeMap({
  visible,
  weather = 'sunny',
  avatarStyle,
  avatarPoseRef,
  teleportRequest,
  onExploreObject,
  onTravelToMap,
}: MountainBiomeMapProps) {
  const [game, setGame] = useState<MountainState>(INITIAL);
  const [hint, setHint] = useState(false);
  const [wrong, setWrong] = useState<{ target: MountainTarget; seq: number } | null>(null);
  // Taps read the ref so two quick taps never act on the same stale state.
  const gameRef = useRef(game);
  const waveRef = useRef(0);
  const welcomeRef = useRef(0);
  const lastTapRef = useRef<{ target: MountainTarget; at: number } | null>(null);
  const exploreRef = useRef(onExploreObject);
  exploreRef.current = onExploreObject;

  useEffect(() => {
    welcomeRef.current = window.setTimeout(() => {
      waveRef.current = 1.6;
      exploreRef.current?.('mountain_welcome');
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

  const handleTap = (target: MountainTarget, api: WorldMapBaseRenderApi) => {
    window.clearTimeout(welcomeRef.current);
    const previous = gameRef.current;
    const { at, stand } = MOUNTAIN_TARGETS[target];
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
      config={WORLD_MAP_REGISTRY.mountain}
      obstacles={MOUNTAIN_OBSTACLES}
      customBlocker={mountainBlocked}
      visible={visible}
      weather={weather}
      avatarStyle={avatarStyle}
      avatarPoseRef={avatarPoseRef}
      teleportRequest={teleportRequest}
      walkSpeed={3.2}
      onExploreObject={onExploreObject}
    >
      {(api) => {
        const target = (id: MountainTarget, children?: ReactNode) => (
          <Target
            {...MOUNTAIN_TARGETS[id]}
            id={id}
            shake={wrong?.target === id ? wrong.seq : 0}
            onTap={(t) => handleTap(t, api)}
          >
            {children}
          </Target>
        );
        return (
          <group name="Biome_Misty_Peak">
            <MountainStructure onGroundClick={api.onGroundWalkClick} />

            {/* The park ranger */}
            <StylizedHumanoid
              position={MOUNTAIN_TARGETS.ranger.at}
              scale={1.3}
              shirtColor="#4d7c0f"
              collarColor="#fde68a"
              skinColor="#a9714b"
              hat="sunhat"
              hatColor="#a16207"
              waveTimerRef={waveRef}
              blinkOffset={5}
            />
            {target('ranger')}

            {target('sign', <TrailSign />)}
            {target('viewpoint', <MountainProp kind="compass" />)}
            {target('binoculars', <Binoculars />)}
            {target('fire', <Campfire />)}
            {target('cabin', <MountainProp kind="cabin" />)}
            {target('backpack', <MountainProp kind="backpack" />)}

            {hint && marked && <HintMarker {...MOUNTAIN_TARGETS[marked]} />}

            <PortalTrigger
              position={MOUNTAIN_CAVE_MOUTH.trigger}
              radius={0.5}
              proximityRadius={0.5}
              color="#fbbf24"
              avatarPoseRef={avatarPoseRef}
              enableProximity
              onEnter={() => onTravelToMap('cavern')}
            />
            {/* East side of the trail's foot: the way on to the Snowy Alpine Village */}
            <WinterTrailGate />
            <PortalTrigger
              {...WINTER_MOUNTAIN_DOOR}
              color="#7dd3fc"
              avatarPoseRef={avatarPoseRef}
              enableProximity
              onEnter={() => onTravelToMap('winter_village')}
            />
            <PortalTrigger
              {...MOUNTAIN_EXIT}
              color="#84cc16"
              avatarPoseRef={avatarPoseRef}
              enableProximity
              onEnter={() => onTravelToMap('town', { ...MOUNTAIN_TOWN_RETURN })}
            />
          </group>
        );
      }}
    </WorldMapBase>
  );
});

export default MountainBiomeMap;
