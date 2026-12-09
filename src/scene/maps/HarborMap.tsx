import { memo, useEffect, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import { HARBOR_AUDIO_LINES, type HarborSpeechKey } from '../../content/speech/harbor';
import { expectedTarget, INITIAL, isDone, isRepeatTap, progress, tap, type HarborState, type HarborTarget } from '../../domain/harborVisit';
import type { AvatarStyle, SpeechKey, WorldMapId } from '../../domain/types';
import { playRewardFanfare } from '../../services/soundEngine';
import { HARBOR_EXIT, HARBOR_OBSTACLES, HARBOR_TARGETS, HARBOR_TOWN_RETURN, harborBlocked } from '../harborLayout';
import { Boat, CompassRose, FishStall, HarborGround, HarborProp, WeatherBoard, anchorGeometry } from '../harborProps';
import { PortalTrigger } from '../PortalTrigger';
import { StylizedHumanoid } from '../StylizedCharacters';
import { NamePlate } from '../townHallProps';
import { toyMaterial } from '../toyKit';
import { WorldMapBase, type WorldMapBaseRenderApi } from '../WorldMapBase';
import { WORLD_MAP_REGISTRY, type AvatarPose } from '../worldNavigation';
import { HintMarker } from './bakeryProps';
import { Target } from './InteriorTarget';

const HINT_MS = 5000;
const WELCOME_MS = 600;
const SCALE = 1.3;

export interface HarborMapProps {
  visible: boolean;
  weather?: 'sunny' | 'rainy';
  avatarStyle?: AvatarStyle;
  avatarPoseRef?: MutableRefObject<AvatarPose>;
  teleportRequest?: { x: number; z: number; yaw: number; seq: number } | null;
  onExploreObject?: (key: SpeechKey) => void;
  onTravelToMap: (target: WorldMapId, spawn?: AvatarPose) => void;
}

export const HarborMap = memo(function HarborMap({
  visible,
  weather = 'sunny',
  avatarStyle,
  avatarPoseRef,
  teleportRequest,
  onExploreObject,
  onTravelToMap,
}: HarborMapProps) {
  const [game, setGame] = useState<HarborState>(INITIAL);
  const [hint, setHint] = useState(false);
  const [retold, setRetold] = useState(0);
  const [wrong, setWrong] = useState<{ target: HarborTarget; seq: number } | null>(null);
  // Taps read the ref so two quick taps never act on the same stale state.
  const gameRef = useRef(game);
  const sayRef = useRef<HarborSpeechKey>('harbor_welcome');
  const wave = useRef(0);
  const welcomeRef = useRef(0);
  const lastTapRef = useRef<{ target: HarborTarget; at: number } | null>(null);
  const exploreRef = useRef(onExploreObject);
  exploreRef.current = onExploreObject;

  useEffect(() => {
    welcomeRef.current = window.setTimeout(() => {
      wave.current = 1.6;
      exploreRef.current?.('harbor_welcome');
    }, WELCOME_MS);
    return () => window.clearTimeout(welcomeRef.current);
    // Once per visit; only refs are read.
  }, []);

  // `game` keeps its identity unless there is progress, so wrong taps do not restart the wait.
  // The hint waits for the last line to be heard to the end, also when it is asked again.
  useEffect(() => {
    setHint(false);
    const delay = HINT_MS + HARBOR_AUDIO_LINES[sayRef.current].fallbackDurationMs;
    const id = window.setTimeout(() => setHint(true), delay);
    return () => window.clearTimeout(id);
  }, [game, retold]);

  const handleTap = (target: HarborTarget, api: WorldMapBaseRenderApi) => {
    window.clearTimeout(welcomeRef.current);
    const previous = gameRef.current;
    const { at, stand } = HARBOR_TARGETS[target];
    api.onWalkPoint(...stand);
    const wasDone = isDone(previous);
    const now = performance.now();
    if (isRepeatTap(lastTapRef.current, target, wasDone, now)) return;
    lastTapRef.current = { target, at: now };
    const result = tap(previous, target);
    sayRef.current = result.say;
    gameRef.current = result.state;
    setGame(result.state);
    if (result.wrong) {
      setWrong((w) => ({ target, seq: (w?.seq ?? 0) + 1 }));
      setHint(true);
    } else if (result.state !== previous) {
      // the hint of the step just finished must not flash on the next answer
      setHint(false);
      setWrong(null);
    } else {
      setRetold((n) => n + 1);
    }
    const finished = !wasDone && isDone(result.state);
    wave.current = finished ? 2.8 : 1.6;
    api.onTriggerExplore(result.say, [at[0], 0.08, at[2]]);
    if (finished) playRewardFanfare();
  };

  const next = expectedTarget(game);
  const shown = progress(game);

  return (
    <WorldMapBase
      config={WORLD_MAP_REGISTRY.harbor}
      obstacles={HARBOR_OBSTACLES}
      customBlocker={harborBlocked}
      visible={visible}
      weather={weather}
      avatarStyle={avatarStyle}
      avatarPoseRef={avatarPoseRef}
      teleportRequest={teleportRequest}
      walkSpeed={3.2}
      onExploreObject={onExploreObject}
    >
      {(api) => {
        const target = (id: HarborTarget, children?: ReactNode) => (
          <Target {...HARBOR_TARGETS[id]} id={id} shake={wrong?.target === id ? wrong.seq : 0} onTap={(t) => handleTap(t, api)}>
            {children}
          </Target>
        );
        return (
          <group name="Biome_Harbor">
            <HarborGround onGroundClick={api.onGroundWalkClick} />

            <StylizedHumanoid
              shirtColor="#0e7490"
              hat="cap"
              hatColor="#1e3a8a"
              hairColor="#7c2d12"
              skinColor="#c68863"
              position={HARBOR_TARGETS.captain.at}
              scale={SCALE}
              waveTimerRef={wave}
            />
            {target('captain', <NamePlate name="Marta" />)}

            {/* each step done shows in the harbor: the anchor goes aboard, the fish leave the slab, the red boat sails */}
            {target('boatWest', <Boat color="boatBlue" phase={1.3} />)}
            {target('boatEast', <Boat color="boatRed" sails={shown.sailed} anchorAboard={shown.anchorUp} />)}
            {!shown.anchorUp &&
              target('anchor', <mesh geometry={anchorGeometry()} material={toyMaterial()} castShadow />)}
            {target('board', <WeatherBoard />)}
            {target('fish', <FishStall taken={shown.fishTaken} />)}
            {target('net', <HarborProp kind="net" />)}
            {target('compass', <CompassRose />)}

            {hint && next && <HintMarker {...HARBOR_TARGETS[next]} />}

            <PortalTrigger
              {...HARBOR_EXIT}
              color="#38bdf8"
              avatarPoseRef={avatarPoseRef}
              enableProximity
              onEnter={() => onTravelToMap('town', { ...HARBOR_TOWN_RETURN })}
            />
          </group>
        );
      }}
    </WorldMapBase>
  );
});

export default HarborMap;
