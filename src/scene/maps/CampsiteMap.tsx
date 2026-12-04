import { memo, useEffect, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import { CAMPSITE_AUDIO_LINES } from '../../content/speech/campsite';
import {
  bagInTent,
  CAMP_STEPS,
  expectedTarget,
  fireLit,
  flashlightOn,
  hintDelayMs,
  INITIAL,
  isRepeatTap,
  promptKey,
  tap,
  type CampState,
  type CampTarget,
} from '../../domain/campsiteVisit';
import type { AvatarStyle, SpeechKey, WorldMapId } from '../../domain/types';
import { playRewardFanfare } from '../../services/soundEngine';
import {
  CAMP_EXIT,
  CAMP_OBSTACLES,
  CAMP_OBSTACLES_PITCHED,
  CAMPSITE_TOWN_RETURN,
  campsiteBlocked,
  campsiteBlockedPitched,
  campSpot,
} from '../campsiteLayout';
import { CampProp, CampsiteFire, CampsiteGround, CampSign, Canoe, Flashlight, LakeStars } from '../campsiteProps';
import { MountainProp } from '../mountainProps';
import { PortalTrigger } from '../PortalTrigger';
import { StylizedHumanoid } from '../StylizedCharacters';
import { WorldMapBase, type WorldMapBaseRenderApi } from '../WorldMapBase';
import { WORLD_MAP_REGISTRY, type AvatarPose } from '../worldNavigation';
import { HintMarker } from './bakeryProps';
import { Target } from './InteriorTarget';

const HINT_MS = 5000;
const WELCOME_MS = 600;

export interface CampsiteMapProps {
  visible: boolean;
  weather?: 'sunny' | 'rainy';
  avatarStyle?: AvatarStyle;
  avatarPoseRef?: MutableRefObject<AvatarPose>;
  teleportRequest?: { x: number; z: number; yaw: number; seq: number } | null;
  onExploreObject?: (key: SpeechKey) => void;
  onTravelToMap: (target: WorldMapId, spawn?: AvatarPose) => void;
}

export const CampsiteMap = memo(function CampsiteMap({
  visible,
  weather = 'sunny',
  avatarStyle,
  avatarPoseRef,
  teleportRequest,
  onExploreObject,
  onTravelToMap,
}: CampsiteMapProps) {
  const [game, setGame] = useState<CampState>(INITIAL);
  const [hint, setHint] = useState(false);
  const [retold, setRetold] = useState(0);
  const [wrong, setWrong] = useState<{ target: CampTarget; seq: number } | null>(null);
  // Taps read the ref so two quick taps never act on the same stale state.
  const gameRef = useRef(game);
  const waveRef = useRef(0);
  const welcomeRef = useRef(0);
  const lastTapRef = useRef<{ target: CampTarget; at: number } | null>(null);
  const exploreRef = useRef(onExploreObject);
  exploreRef.current = onExploreObject;

  useEffect(() => {
    welcomeRef.current = window.setTimeout(() => {
      waveRef.current = 1.6;
      exploreRef.current?.('camp_welcome');
    }, WELCOME_MS);
    return () => window.clearTimeout(welcomeRef.current);
    // Once per visit; only refs are read.
  }, []);

  // `game` keeps its identity unless there is progress, so wrong taps do not restart the wait.
  // `retold` does restart it: a story asked for again is heard to the end first.
  useEffect(() => {
    setHint(false);
    const delay = hintDelayMs(game, HINT_MS, CAMPSITE_AUDIO_LINES[promptKey(game)].fallbackDurationMs);
    const id = window.setTimeout(() => setHint(true), delay);
    return () => window.clearTimeout(id);
  }, [game, retold]);

  const handleTap = (target: CampTarget, api: WorldMapBaseRenderApi) => {
    window.clearTimeout(welcomeRef.current);
    const previous = gameRef.current;
    const { at, stand } = campSpot(target, bagInTent(previous));
    api.onWalkPoint(...stand);
    const wasDone = expectedTarget(previous) === null;
    const now = performance.now();
    if (isRepeatTap(lastTapRef.current, target, wasDone, now)) return;
    lastTapRef.current = { target, at: now };
    const result = tap(previous, target);
    if (target === 'guide' && CAMP_STEPS[previous.step]?.story) setRetold((n) => n + 1);
    gameRef.current = result.state;
    setGame(result.state);
    if (result.wrong) {
      setWrong((w) => ({ target, seq: (w?.seq ?? 0) + 1 }));
      setHint(true);
    } else if (result.state !== previous) {
      // the hint of the step just finished must not flash on the next answer
      setHint(false);
      setWrong(null);
    }
    const finished = !wasDone && expectedTarget(result.state) === null;
    waveRef.current = finished ? 2.8 : 1.6;
    api.onTriggerExplore(result.say, [at[0], 0.08, at[2]]);
    if (finished) playRewardFanfare();
  };

  const marked = expectedTarget(game);
  const pitched = bagInTent(game);
  const lit = fireLit(game);

  return (
    <WorldMapBase
      config={WORLD_MAP_REGISTRY.campsite}
      obstacles={bagInTent(game) ? CAMP_OBSTACLES_PITCHED : CAMP_OBSTACLES}
      customBlocker={bagInTent(game) ? campsiteBlockedPitched : campsiteBlocked}
      visible={visible}
      weather={weather}
      avatarStyle={avatarStyle}
      avatarPoseRef={avatarPoseRef}
      teleportRequest={teleportRequest}
      walkSpeed={3.2}
      onExploreObject={onExploreObject}
    >
      {(api) => {
        const target = (id: CampTarget, children?: ReactNode) => (
          <Target {...campSpot(id, pitched)} id={id} shake={wrong?.target === id ? wrong.seq : 0} onTap={(t) => handleTap(t, api)}>
            {children}
          </Target>
        );
        return (
          <group name="Biome_Campsite">
            <CampsiteGround onGroundClick={api.onGroundWalkClick} onWaterClick={() => handleTap('lake', api)} />

            {/* The forest guide */}
            <StylizedHumanoid
              position={campSpot('guide', pitched).at}
              scale={1.3}
              shirtColor="#a16207"
              collarColor="#fef3c7"
              skinColor="#8d5a3b"
              hat="sunhat"
              hatColor="#3f6212"
              waveTimerRef={waveRef}
              blinkOffset={2}
            />
            {target('guide')}

            {target('tent', <CampProp kind="tent" />)}
            {/* once in the tent the bag lies north to south, head inside */}
            {target(
              'sleeping_bag',
              <group rotation={[0, pitched ? -Math.PI / 2 : 0, 0]}>
                <CampProp kind="bag" />
              </group>,
            )}
            {target('flashlight', <Flashlight on={flashlightOn(game)} />)}
            {target('campfire', <CampsiteFire lit={lit} />)}
            {target('lake')}
            {lit && <LakeStars />}
            {target('canoe', <Canoe />)}
            {target('lantern', <CampProp kind="lantern" />)}
            {target('backpack', <MountainProp kind="backpack" />)}
            {target('sign', <CampSign />)}

            {hint && marked && <HintMarker {...campSpot(marked, pitched)} />}

            <PortalTrigger
              {...CAMP_EXIT}
              color="#84cc16"
              avatarPoseRef={avatarPoseRef}
              enableProximity
              onEnter={() => onTravelToMap('town', { ...CAMPSITE_TOWN_RETURN })}
            />
          </group>
        );
      }}
    </WorldMapBase>
  );
});

export default CampsiteMap;
