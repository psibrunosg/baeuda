import { memo, useEffect, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import { RAINFOREST_AUDIO_LINES } from '../../content/speech/rainforest';
import {
  expectedTarget,
  INITIAL,
  isRepeatTap,
  promptKey,
  tap,
  type RainforestState,
  type RainforestTarget,
} from '../../domain/rainforestWalk';
import type { AvatarStyle, SpeechKey, WorldMapId } from '../../domain/types';
import { playRewardFanfare } from '../../services/soundEngine';
import { Binoculars } from '../mountainProps';
import { PortalTrigger } from '../PortalTrigger';
import { RAINFOREST_EXIT, RAINFOREST_OBSTACLES, RAINFOREST_TARGETS, RAINFOREST_TOWN_RETURN, rainforestBlocked } from '../rainforestLayout';
import { ClimateSign, Monkey, RainforestWorld, Stump, Toucan } from '../rainforestProps';
import { StylizedHumanoid } from '../StylizedCharacters';
import { AnimalSign } from '../wildlifeProps';
import { WorldMapBase, type WorldMapBaseRenderApi } from '../WorldMapBase';
import { WORLD_MAP_REGISTRY, type AvatarPose } from '../worldNavigation';
import { HintMarker } from './bakeryProps';
import { Target } from './InteriorTarget';

const HINT_MS = 5000;
const WELCOME_MS = 600;

export interface RainforestCanopyMapProps {
  visible: boolean;
  weather?: 'sunny' | 'rainy';
  avatarStyle?: AvatarStyle;
  avatarPoseRef?: MutableRefObject<AvatarPose>;
  teleportRequest?: { x: number; z: number; yaw: number; seq: number } | null;
  onExploreObject?: (key: SpeechKey) => void;
  onTravelToMap: (target: WorldMapId, spawn?: AvatarPose) => void;
}

export const RainforestCanopyMap = memo(function RainforestCanopyMap({
  visible,
  weather = 'sunny',
  avatarStyle,
  avatarPoseRef,
  teleportRequest,
  onExploreObject,
  onTravelToMap,
}: RainforestCanopyMapProps) {
  const [game, setGame] = useState<RainforestState>(INITIAL);
  const [hint, setHint] = useState(false);
  const [retold, setRetold] = useState(0);
  const [wrong, setWrong] = useState<{ target: RainforestTarget; seq: number } | null>(null);
  // Taps read the ref so two quick taps never act on the same stale state.
  const gameRef = useRef(game);
  const waveRef = useRef(0);
  const welcomeRef = useRef(0);
  const lastTapRef = useRef<{ target: RainforestTarget; at: number } | null>(null);
  const exploreRef = useRef(onExploreObject);
  exploreRef.current = onExploreObject;

  useEffect(() => {
    welcomeRef.current = window.setTimeout(() => {
      waveRef.current = 1.6;
      exploreRef.current?.('rainforest_welcome');
    }, WELCOME_MS);
    return () => window.clearTimeout(welcomeRef.current);
    // Once per visit; only refs are read.
  }, []);

  // `game` keeps its identity unless there is progress, so wrong taps do not restart the wait.
  // Every question is a riddle: the hint waits for it to be heard to the end, also when asked again.
  useEffect(() => {
    setHint(false);
    const delay = HINT_MS + RAINFOREST_AUDIO_LINES[promptKey(game)].fallbackDurationMs;
    const id = window.setTimeout(() => setHint(true), delay);
    return () => window.clearTimeout(id);
  }, [game, retold]);

  const handleTap = (target: RainforestTarget, api: WorldMapBaseRenderApi) => {
    window.clearTimeout(welcomeRef.current);
    const previous = gameRef.current;
    const { at, stand } = RAINFOREST_TARGETS[target];
    api.onWalkPoint(...stand);
    const wasDone = expectedTarget(previous) === null;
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
    const finished = !wasDone && expectedTarget(result.state) === null;
    waveRef.current = finished ? 2.8 : 1.6;
    api.onTriggerExplore(result.say, [at[0], 0.08, at[2]]);
    if (finished) playRewardFanfare();
  };

  const marked = expectedTarget(game);

  return (
    <WorldMapBase
      config={WORLD_MAP_REGISTRY.rainforest_canopy}
      obstacles={RAINFOREST_OBSTACLES}
      customBlocker={rainforestBlocked}
      visible={visible}
      weather={weather}
      avatarStyle={avatarStyle}
      avatarPoseRef={avatarPoseRef}
      teleportRequest={teleportRequest}
      walkSpeed={3.2}
      onExploreObject={onExploreObject}
    >
      {(api) => {
        const target = (id: RainforestTarget, children?: ReactNode) => (
          <Target {...RAINFOREST_TARGETS[id]} id={id} shake={wrong?.target === id ? wrong.seq : 0} onTap={(t) => handleTap(t, api)}>
            {children}
          </Target>
        );
        // a picture post at the front corner towards the middle; `post` moves it onto the deck for what hangs over the drop
        const signed = (id: Exclude<RainforestTarget, 'guide'>, icon: string, children: ReactNode, post?: [number, number, number]) => {
          const {
            at,
            hit: [w, , d],
          } = RAINFOREST_TARGETS[id];
          return target(
            id,
            <>
              {children}
              <AnimalSign icon={icon} position={post ?? [-Math.sign(at[0] - 0.4) * (w / 2 - 0.1), 0, d / 2]} />
            </>,
          );
        };
        return (
          <group name="Biome_RainforestCanopy">
            <RainforestWorld onGroundClick={api.onGroundWalkClick} />

            {/* The field researcher */}
            <StylizedHumanoid
              position={RAINFOREST_TARGETS.guide.at}
              scale={1.3}
              shirtColor="#65a30d"
              apronColor="#92400e"
              skinColor="#8d5a3b"
              hairColor="#1f2937"
              hat="sunhat"
              hatColor="#d6c28f"
              glasses
              waveTimerRef={waveRef}
              blinkOffset={1.2}
            />
            {target('guide')}

            {signed('binoculars', '🔭', <Binoculars />)}
            {signed('toucan', '🐦', <Toucan />, [0.3, 0, -0.45])}
            {target('tree')}
            {signed('climate', '🌡️', <ClimateSign />)}
            {signed('monkey', '🐒', <Monkey />)}
            {signed('stump', '🪓', <Stump />, [0.15, 0, 1.0])}

            {hint && marked && <HintMarker {...RAINFOREST_TARGETS[marked]} />}

            <PortalTrigger
              {...RAINFOREST_EXIT}
              color="#22c55e"
              avatarPoseRef={avatarPoseRef}
              enableProximity
              onEnter={() => onTravelToMap('town', { ...RAINFOREST_TOWN_RETURN })}
            />
          </group>
        );
      }}
    </WorldMapBase>
  );
});

export default RainforestCanopyMap;
