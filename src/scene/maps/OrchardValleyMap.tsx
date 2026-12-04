import { memo, useEffect, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import { ORCHARD_AUDIO_LINES } from '../../content/speech/orchard';
import {
  expectedTarget,
  INITIAL,
  isRepeatTap,
  juiceReady,
  promptKey,
  tap,
  type OrchardState,
  type OrchardTarget,
} from '../../domain/orchardVisit';
import type { AvatarStyle, SpeechKey, WorldMapId } from '../../domain/types';
import { playRewardFanfare } from '../../services/soundEngine';
import { ORCHARD_EXIT, ORCHARD_OBSTACLES, ORCHARD_TARGETS, orchardBlocked, ORCHARD_TOWN_RETURN } from '../orchardLayout';
import { OrchardGround, OrchardProp, PicnicPergola, Windmill } from '../orchardProps';
import { PortalTrigger } from '../PortalTrigger';
import { StylizedHumanoid } from '../StylizedCharacters';
import { AnimalSign } from '../wildlifeProps';
import { WorldMapBase, type WorldMapBaseRenderApi } from '../WorldMapBase';
import { WORLD_MAP_REGISTRY, type AvatarPose } from '../worldNavigation';
import { Basket, HintMarker } from './bakeryProps';
import { Target } from './InteriorTarget';

const HINT_MS = 5000;
const WELCOME_MS = 600;

export interface OrchardValleyMapProps {
  visible: boolean;
  weather?: 'sunny' | 'rainy';
  avatarStyle?: AvatarStyle;
  avatarPoseRef?: MutableRefObject<AvatarPose>;
  teleportRequest?: { x: number; z: number; yaw: number; seq: number } | null;
  onExploreObject?: (key: SpeechKey) => void;
  onTravelToMap: (target: WorldMapId, spawn?: AvatarPose) => void;
}

export const OrchardValleyMap = memo(function OrchardValleyMap({
  visible,
  weather = 'sunny',
  avatarStyle,
  avatarPoseRef,
  teleportRequest,
  onExploreObject,
  onTravelToMap,
}: OrchardValleyMapProps) {
  const [game, setGame] = useState<OrchardState>(INITIAL);
  const [hint, setHint] = useState(false);
  const [retold, setRetold] = useState(0);
  const [wrong, setWrong] = useState<{ target: OrchardTarget; seq: number } | null>(null);
  // Taps read the ref so two quick taps never act on the same stale state.
  const gameRef = useRef(game);
  const waveRef = useRef(0);
  const welcomeRef = useRef(0);
  const lastTapRef = useRef<{ target: OrchardTarget; at: number } | null>(null);
  const exploreRef = useRef(onExploreObject);
  exploreRef.current = onExploreObject;

  useEffect(() => {
    welcomeRef.current = window.setTimeout(() => {
      waveRef.current = 1.6;
      exploreRef.current?.('orchard_welcome');
    }, WELCOME_MS);
    return () => window.clearTimeout(welcomeRef.current);
    // Once per visit; only refs are read.
  }, []);

  // `game` keeps its identity unless there is progress, so wrong taps do not restart the wait.
  // Every question is a riddle: the hint waits for it to be heard to the end, also when asked again.
  useEffect(() => {
    setHint(false);
    const delay = HINT_MS + ORCHARD_AUDIO_LINES[promptKey(game)].fallbackDurationMs;
    const id = window.setTimeout(() => setHint(true), delay);
    return () => window.clearTimeout(id);
  }, [game, retold]);

  const handleTap = (target: OrchardTarget, api: WorldMapBaseRenderApi) => {
    window.clearTimeout(welcomeRef.current);
    const previous = gameRef.current;
    const { at, stand } = ORCHARD_TARGETS[target];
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
      config={WORLD_MAP_REGISTRY.orchard_valley}
      obstacles={ORCHARD_OBSTACLES}
      customBlocker={orchardBlocked}
      visible={visible}
      weather={weather}
      avatarStyle={avatarStyle}
      avatarPoseRef={avatarPoseRef}
      teleportRequest={teleportRequest}
      walkSpeed={3.2}
      onExploreObject={onExploreObject}
    >
      {(api) => {
        const target = (id: OrchardTarget, children?: ReactNode) => (
          <Target {...ORCHARD_TARGETS[id]} id={id} shake={wrong?.target === id ? wrong.seq : 0} onTap={(t) => handleTap(t, api)}>
            {children}
          </Target>
        );
        // the picture sign stands at the front corner on the path side, where no neighbour hides it
        const signed = (id: Exclude<OrchardTarget, 'guide'>, icon: string, children: ReactNode) => {
          const {
            at,
            hit: [w, , d],
          } = ORCHARD_TARGETS[id];
          return target(
            id,
            <>
              {children}
              <AnimalSign icon={icon} position={[-Math.sign(at[0]) * (w / 2 - 0.1), 0, d / 2]} />
            </>,
          );
        };
        return (
          <group name="Biome_OrchardValley">
            <OrchardGround onGroundClick={api.onGroundWalkClick} />
            <Windmill />
            <PicnicPergola juice={juiceReady(game)} />

            {/* The orchard farmer */}
            <StylizedHumanoid
              position={ORCHARD_TARGETS.guide.at}
              scale={1.3}
              shirtColor="#b91c1c"
              apronColor="#4d7c0f"
              skinColor="#c98d63"
              hat="sunhat"
              hatColor="#e6c280"
              waveTimerRef={waveRef}
              blinkOffset={2}
            />
            {target('guide')}

            {signed(
              'basket',
              '🧺',
              <group scale={1.3}>
                <Basket position={[0, 0, 0]} items={[]} done={false} />
                <OrchardProp kind="harvest" />
              </group>,
            )}
            {signed('apple', '🍎', <OrchardProp kind="apple" />)}
            {signed('lemon', '🍋', <OrchardProp kind="lemon" />)}
            {signed('orange', '🍊', <OrchardProp kind="orange" />)}
            {signed('blossom', '🌸', <OrchardProp kind="blossom" />)}
            {signed('press', '🧃', <OrchardProp kind="press" />)}

            {hint && marked && <HintMarker {...ORCHARD_TARGETS[marked]} />}

            <PortalTrigger
              {...ORCHARD_EXIT}
              color="#84cc16"
              avatarPoseRef={avatarPoseRef}
              enableProximity
              onEnter={() => onTravelToMap('town', { ...ORCHARD_TOWN_RETURN })}
            />
          </group>
        );
      }}
    </WorldMapBase>
  );
});

export default OrchardValleyMap;
