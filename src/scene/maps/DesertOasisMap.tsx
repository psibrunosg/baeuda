import { memo, useEffect, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import { DESERT_AUDIO_LINES } from '../../content/speech/desert';
import {
  expectedTarget,
  INITIAL,
  isRepeatTap,
  promptKey,
  tap,
  type DesertState,
  type DesertTarget,
} from '../../domain/desertVisit';
import type { AvatarStyle, SpeechKey, WorldMapId } from '../../domain/types';
import { playRewardFanfare } from '../../services/soundEngine';
import { DESERT_EXIT, DESERT_OBSTACLES, DESERT_TARGETS, desertBlocked, DESERT_TOWN_RETURN } from '../desertLayout';
import { CanyonArch, DesertCompass, DesertGround, DesertProp, DesertSpring, ExpeditionTent } from '../desertProps';
import { PortalTrigger } from '../PortalTrigger';
import { StylizedHumanoid } from '../StylizedCharacters';
import { AnimalSign } from '../wildlifeProps';
import { WorldMapBase, type WorldMapBaseRenderApi } from '../WorldMapBase';
import { WORLD_MAP_REGISTRY, type AvatarPose } from '../worldNavigation';
import { HintMarker } from './bakeryProps';
import { Target } from './InteriorTarget';

const HINT_MS = 5000;
const WELCOME_MS = 600;

export interface DesertOasisMapProps {
  visible: boolean;
  weather?: 'sunny' | 'rainy';
  avatarStyle?: AvatarStyle;
  avatarPoseRef?: MutableRefObject<AvatarPose>;
  teleportRequest?: { x: number; z: number; yaw: number; seq: number } | null;
  onExploreObject?: (key: SpeechKey) => void;
  onTravelToMap: (target: WorldMapId, spawn?: AvatarPose) => void;
}

export const DesertOasisMap = memo(function DesertOasisMap({
  visible,
  weather = 'sunny',
  avatarStyle,
  avatarPoseRef,
  teleportRequest,
  onExploreObject,
  onTravelToMap,
}: DesertOasisMapProps) {
  const [game, setGame] = useState<DesertState>(INITIAL);
  const [hint, setHint] = useState(false);
  const [retold, setRetold] = useState(0);
  const [wrong, setWrong] = useState<{ target: DesertTarget; seq: number } | null>(null);
  // Taps read the ref so two quick taps never act on the same stale state.
  const gameRef = useRef(game);
  const waveRef = useRef(0);
  const welcomeRef = useRef(0);
  const lastTapRef = useRef<{ target: DesertTarget; at: number } | null>(null);
  const exploreRef = useRef(onExploreObject);
  exploreRef.current = onExploreObject;

  useEffect(() => {
    welcomeRef.current = window.setTimeout(() => {
      waveRef.current = 1.6;
      exploreRef.current?.('desert_welcome');
    }, WELCOME_MS);
    return () => window.clearTimeout(welcomeRef.current);
    // Once per visit; only refs are read.
  }, []);

  // `game` keeps its identity unless there is progress, so wrong taps do not restart the wait.
  // The hint waits for the request to be heard to the end, also when asked again.
  useEffect(() => {
    setHint(false);
    const delay = HINT_MS + DESERT_AUDIO_LINES[promptKey(game)].fallbackDurationMs;
    const id = window.setTimeout(() => setHint(true), delay);
    return () => window.clearTimeout(id);
  }, [game, retold]);

  const handleTap = (target: DesertTarget, api: WorldMapBaseRenderApi) => {
    window.clearTimeout(welcomeRef.current);
    const previous = gameRef.current;
    const { at, stand } = DESERT_TARGETS[target];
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
      config={WORLD_MAP_REGISTRY.desert_oasis}
      obstacles={DESERT_OBSTACLES}
      customBlocker={desertBlocked}
      visible={visible}
      weather={weather}
      avatarStyle={avatarStyle}
      avatarPoseRef={avatarPoseRef}
      teleportRequest={teleportRequest}
      walkSpeed={3.2}
      onExploreObject={onExploreObject}
    >
      {(api) => {
        const target = (id: DesertTarget, children?: ReactNode) => (
          <Target {...DESERT_TARGETS[id]} id={id} shake={wrong?.target === id ? wrong.seq : 0} onTap={(t) => handleTap(t, api)}>
            {children}
          </Target>
        );
        // the picture sign stands at the front corner on the path side, where no neighbour hides it
        const signed = (id: Exclude<DesertTarget, 'guide'>, icon: string, children: ReactNode) => {
          const {
            at,
            hit: [w, , d],
          } = DESERT_TARGETS[id];
          return target(
            id,
            <>
              {children}
              <AnimalSign icon={icon} position={[-Math.sign(at[0]) * (w / 2 - 0.1), 0, d / 2]} />
            </>,
          );
        };
        return (
          <group name="Biome_DesertOasis">
            <DesertGround onGroundClick={api.onGroundWalkClick} />
            <CanyonArch />
            <ExpeditionTent />

            {/* The archaeologist, guide of the expedition */}
            <StylizedHumanoid
              position={DESERT_TARGETS.guide.at}
              scale={1.3}
              shirtColor="#d6c29a"
              apronColor="#78716c"
              skinColor="#8d5a3b"
              hairColor="#1c1917"
              hat="sunhat"
              hatColor="#a16207"
              glasses
              waveTimerRef={waveRef}
              blinkOffset={1}
            />
            {target('guide')}

            {signed('map', '🗺️', <DesertProp kind="map" />)}
            {signed('compass', '🧭', <DesertCompass />)}
            {signed('oasis', '💧', <DesertSpring />)}
            {signed('palm', '🌴', <DesertProp kind="shade" />)}
            {signed('ruins', '🏛️', <DesertProp kind="ruins" />)}

            {hint && marked && <HintMarker {...DESERT_TARGETS[marked]} />}

            <PortalTrigger
              {...DESERT_EXIT}
              color="#f59e0b"
              avatarPoseRef={avatarPoseRef}
              enableProximity
              onEnter={() => onTravelToMap('town', { ...DESERT_TOWN_RETURN })}
            />
          </group>
        );
      }}
    </WorldMapBase>
  );
});

export default DesertOasisMap;
