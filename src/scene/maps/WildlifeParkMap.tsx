import { memo, useEffect, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import { WILDLIFE_AUDIO_LINES } from '../../content/speech/wildlife';
import type { AvatarStyle, SpeechKey, WorldMapId } from '../../domain/types';
import {
  expectedTarget,
  INITIAL,
  isRepeatTap,
  promptKey,
  tap,
  turtleSafe,
  type WildState,
  type WildTarget,
} from '../../domain/wildlifeVisit';
import { playRewardFanfare } from '../../services/soundEngine';
import { PortalTrigger } from '../PortalTrigger';
import { StylizedHumanoid } from '../StylizedCharacters';
import { WorldMapBase, type WorldMapBaseRenderApi } from '../WorldMapBase';
import { WILD_EXIT, WILD_OBSTACLES, WILD_TARGETS, wildlifeBlocked, WILDLIFE_TOWN_RETURN } from '../wildlifeLayout';
import { Alive, AnimalSign, WildlifeGround, WildProp } from '../wildlifeProps';
import { WORLD_MAP_REGISTRY, type AvatarPose } from '../worldNavigation';
import { HintMarker } from './bakeryProps';
import { Target } from './InteriorTarget';

const HINT_MS = 5000;
const WELCOME_MS = 600;

export interface WildlifeParkMapProps {
  visible: boolean;
  weather?: 'sunny' | 'rainy';
  avatarStyle?: AvatarStyle;
  avatarPoseRef?: MutableRefObject<AvatarPose>;
  teleportRequest?: { x: number; z: number; yaw: number; seq: number } | null;
  onExploreObject?: (key: SpeechKey) => void;
  onTravelToMap: (target: WorldMapId, spawn?: AvatarPose) => void;
}

export const WildlifeParkMap = memo(function WildlifeParkMap({
  visible,
  weather = 'sunny',
  avatarStyle,
  avatarPoseRef,
  teleportRequest,
  onExploreObject,
  onTravelToMap,
}: WildlifeParkMapProps) {
  const [game, setGame] = useState<WildState>(INITIAL);
  const [hint, setHint] = useState(false);
  const [retold, setRetold] = useState(0);
  const [wrong, setWrong] = useState<{ target: WildTarget; seq: number } | null>(null);
  // Taps read the ref so two quick taps never act on the same stale state.
  const gameRef = useRef(game);
  const waveRef = useRef(0);
  const welcomeRef = useRef(0);
  const lastTapRef = useRef<{ target: WildTarget; at: number } | null>(null);
  const exploreRef = useRef(onExploreObject);
  exploreRef.current = onExploreObject;

  useEffect(() => {
    welcomeRef.current = window.setTimeout(() => {
      waveRef.current = 1.6;
      exploreRef.current?.('wild_welcome');
    }, WELCOME_MS);
    return () => window.clearTimeout(welcomeRef.current);
    // Once per visit; only refs are read.
  }, []);

  // `game` keeps its identity unless there is progress, so wrong taps do not restart the wait.
  // Every question is a riddle: the hint waits for it to be heard to the end, also when asked again.
  useEffect(() => {
    setHint(false);
    const delay = HINT_MS + WILDLIFE_AUDIO_LINES[promptKey(game)].fallbackDurationMs;
    const id = window.setTimeout(() => setHint(true), delay);
    return () => window.clearTimeout(id);
  }, [game, retold]);

  const handleTap = (target: WildTarget, api: WorldMapBaseRenderApi) => {
    window.clearTimeout(welcomeRef.current);
    const previous = gameRef.current;
    const { at, stand } = WILD_TARGETS[target];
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
      config={WORLD_MAP_REGISTRY.wildlife_park}
      obstacles={WILD_OBSTACLES}
      customBlocker={wildlifeBlocked}
      visible={visible}
      weather={weather}
      avatarStyle={avatarStyle}
      avatarPoseRef={avatarPoseRef}
      teleportRequest={teleportRequest}
      walkSpeed={3.2}
      onExploreObject={onExploreObject}
    >
      {(api) => {
        const target = (id: WildTarget, children?: ReactNode) => (
          <Target {...WILD_TARGETS[id]} id={id} shake={wrong?.target === id ? wrong.seq : 0} onTap={(t) => handleTap(t, api)}>
            {children}
          </Target>
        );
        // `yaw` turns the animal towards the boardwalk; its picture sign stays facing the camera
        const animal = (id: Exclude<WildTarget, 'guide' | 'bamboo'>, icon: string, phase: number, yaw: number) => {
          const [w, , d] = WILD_TARGETS[id].hit;
          return target(
            id,
            <>
              <group rotation={[0, yaw, 0]}>
                <Alive phase={phase}>
                  <WildProp kind={id} />
                </Alive>
              </group>
              <AnimalSign icon={icon} position={[w / 2 - 0.1, 0, d / 2]} />
            </>,
          );
        };
        return (
          <group name="Biome_WildlifePark">
            <WildlifeGround onGroundClick={api.onGroundWalkClick} />

            {/* The ranger biologist */}
            <StylizedHumanoid
              position={WILD_TARGETS.guide.at}
              scale={1.3}
              shirtColor="#78716c"
              collarColor="#fef3c7"
              skinColor="#c98d63"
              hat="sunhat"
              hatColor="#a16207"
              waveTimerRef={waveRef}
              blinkOffset={1}
            />
            {target('guide')}

            {animal('giraffe', '🦒', 0, -0.25)}
            {animal('elephant', '🐘', 1.3, Math.PI + 0.35)}
            {animal('zebra', '🦓', 2.1, Math.PI + 0.2)}
            {animal('panda', '🐼', 3.0, 0.25)}
            {animal('flamingo', '🦩', 4.2, 0)}
            {animal('turtle', '🐢', 5.1, Math.PI + 0.5)}
            {target('bamboo', <WildProp kind="bamboo" />)}
            {turtleSafe(game) && (
              <group position={WILD_TARGETS.turtle.at}>
                <WildProp kind="nest" />
              </group>
            )}

            {hint && marked && <HintMarker {...WILD_TARGETS[marked]} />}

            <PortalTrigger
              {...WILD_EXIT}
              color="#84cc16"
              avatarPoseRef={avatarPoseRef}
              enableProximity
              onEnter={() => onTravelToMap('town', { ...WILDLIFE_TOWN_RETURN })}
            />
          </group>
        );
      }}
    </WorldMapBase>
  );
});

export default WildlifeParkMap;
