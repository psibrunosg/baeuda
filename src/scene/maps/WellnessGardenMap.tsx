import { memo, useEffect, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import { WELLNESS_AUDIO_LINES } from '../../content/speech/wellness';
import type { AvatarStyle, SpeechKey, WorldMapId } from '../../domain/types';
import {
  expectedTarget,
  INITIAL,
  isRepeatTap,
  promptKey,
  tap,
  teaReady,
  type WellnessState,
  type WellnessTarget,
} from '../../domain/wellnessVisit';
import { playRewardFanfare } from '../../services/soundEngine';
import { PortalTrigger } from '../PortalTrigger';
import { StylizedHumanoid } from '../StylizedCharacters';
import {
  WELLNESS_EXIT,
  WELLNESS_MAP_CONFIG,
  WELLNESS_OBSTACLES,
  WELLNESS_TARGETS,
  WELLNESS_TOWN_RETURN,
  wellnessBlocked,
} from '../wellnessLayout';
import {
  CarpPond,
  HerbBed,
  ProgressLotus,
  TalkBench,
  TeaTable,
  WellnessGround,
  WellnessPavilion,
  WindChimes,
  YogaMat,
} from '../wellnessProps';
import { WorldMapBase, type WorldMapBaseRenderApi } from '../WorldMapBase';
import type { AvatarPose, WorldMapConfig } from '../worldNavigation';
import { HintMarker } from './bakeryProps';
import { Target } from './InteriorTarget';

const HINT_MS = 5000;
const WELCOME_MS = 600;
// TODO(#35, wiring): use WORLD_MAP_REGISTRY.wellness_garden and drop the casts once the id and speech keys are registered.
const CONFIG: WorldMapConfig = { ...WELLNESS_MAP_CONFIG, id: WELLNESS_MAP_CONFIG.id as string as WorldMapId };

export interface WellnessGardenMapProps {
  visible: boolean;
  weather?: 'sunny' | 'rainy';
  avatarStyle?: AvatarStyle;
  avatarPoseRef?: MutableRefObject<AvatarPose>;
  teleportRequest?: { x: number; z: number; yaw: number; seq: number } | null;
  onExploreObject?: (key: SpeechKey) => void;
  onTravelToMap: (target: WorldMapId, spawn?: AvatarPose) => void;
}

export const WellnessGardenMap = memo(function WellnessGardenMap({
  visible,
  weather = 'sunny',
  avatarStyle,
  avatarPoseRef,
  teleportRequest,
  onExploreObject,
  onTravelToMap,
}: WellnessGardenMapProps) {
  const [game, setGame] = useState<WellnessState>(INITIAL);
  const [hint, setHint] = useState(false);
  const [retold, setRetold] = useState(0);
  const [wrong, setWrong] = useState<{ target: WellnessTarget; seq: number } | null>(null);
  // Taps read the ref so two quick taps never act on the same stale state.
  const gameRef = useRef(game);
  const waveRef = useRef(0);
  const welcomeRef = useRef(0);
  const lastTapRef = useRef<{ target: WellnessTarget; at: number } | null>(null);
  const exploreRef = useRef(onExploreObject);
  exploreRef.current = onExploreObject;

  useEffect(() => {
    welcomeRef.current = window.setTimeout(() => {
      waveRef.current = 1.6;
      exploreRef.current?.('wellness_welcome' as string as SpeechKey);
    }, WELCOME_MS);
    return () => window.clearTimeout(welcomeRef.current);
    // Once per visit; only refs are read.
  }, []);

  // `game` keeps its identity unless there is progress, so wrong taps do not restart the wait.
  // Every request is a riddle: the hint waits for it to be heard to the end, also when asked again.
  useEffect(() => {
    setHint(false);
    const delay = HINT_MS + WELLNESS_AUDIO_LINES[promptKey(game)].fallbackDurationMs;
    const id = window.setTimeout(() => setHint(true), delay);
    return () => window.clearTimeout(id);
  }, [game, retold]);

  const handleTap = (target: WellnessTarget, api: WorldMapBaseRenderApi) => {
    window.clearTimeout(welcomeRef.current);
    const previous = gameRef.current;
    const { at, stand } = WELLNESS_TARGETS[target];
    api.onWalkPoint(...stand);
    const wasDone = teaReady(previous);
    const now = performance.now();
    if (isRepeatTap(lastTapRef.current, target, wasDone, now)) return;
    lastTapRef.current = { target, at: now };
    const result = tap(previous, target);
    if (target === 'guide') setRetold((n) => n + 1);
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
    const finished = !wasDone && teaReady(result.state);
    waveRef.current = finished ? 2.8 : 1.6;
    api.onTriggerExplore(result.say as string as SpeechKey, [at[0], at[1] + 0.08, at[2]]);
    if (finished) playRewardFanfare();
  };

  const marked = expectedTarget(game);

  return (
    <WorldMapBase
      config={CONFIG}
      obstacles={WELLNESS_OBSTACLES}
      customBlocker={wellnessBlocked}
      visible={visible}
      weather={weather}
      avatarStyle={avatarStyle}
      avatarPoseRef={avatarPoseRef}
      teleportRequest={teleportRequest}
      walkSpeed={3.2}
      onExploreObject={onExploreObject}
    >
      {(api) => {
        const target = (id: WellnessTarget, children?: ReactNode) => (
          <Target {...WELLNESS_TARGETS[id]} id={id} shake={wrong?.target === id ? wrong.seq : 0} onTap={(t) => handleTap(t, api)}>
            {children}
          </Target>
        );
        return (
          <group name="Biome_WellnessGarden">
            <WellnessGround onGroundClick={api.onGroundWalkClick} />
            <WellnessPavilion />
            {/* the guide step is not a request, so it lights no lotus */}
            <ProgressLotus count={Math.max(0, game.step - 1)} />

            {/* Robin, the counsellor */}
            <StylizedHumanoid
              position={WELLNESS_TARGETS.guide.at}
              scale={1.3}
              shirtColor="#0f766e"
              apronColor="#fde68a"
              collarColor="#f0fdfa"
              skinColor="#e0a878"
              hairColor="#7c2d12"
              glasses
              waveTimerRef={waveRef}
              blinkOffset={1.4}
            />
            {target('guide')}

            {target('mat', <YogaMat />)}
            {target('teapot', <TeaTable ready={teaReady(game)} />)}
            {target('bench', <TalkBench />)}
            {target('chimes', <WindChimes />)}
            {target('pond', <CarpPond />)}
            {target('herbs', <HerbBed />)}

            {hint && marked && <HintMarker {...WELLNESS_TARGETS[marked]} />}

            <PortalTrigger
              {...WELLNESS_EXIT}
              color="#34d399"
              avatarPoseRef={avatarPoseRef}
              enableProximity
              onEnter={() => onTravelToMap('town', { ...WELLNESS_TOWN_RETURN })}
            />
          </group>
        );
      }}
    </WorldMapBase>
  );
});

export default WellnessGardenMap;
