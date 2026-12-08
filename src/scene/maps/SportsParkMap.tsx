import { memo, useEffect, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import {
  ballInGoal,
  ballInHoop,
  expectedTarget,
  homeScore,
  INITIAL,
  isRepeatTap,
  tap,
  type SportsState,
  type SportsTarget,
} from '../../domain/sportsParkVisit';
import type { AvatarStyle, SpeechKey, WorldMapId } from '../../domain/types';
import { playRewardFanfare } from '../../services/soundEngine';
import { PortalTrigger } from '../PortalTrigger';
import { SPORTS_EXIT, SPORTS_OBSTACLES, SPORTS_TARGETS, SPORTS_TOWN_RETURN } from '../sportsParkLayout';
import { MovingBall, Scoreboard, SportsGround, SportsProp, Stopwatch, Whistle } from '../sportsProps';
import { StylizedHumanoid } from '../StylizedCharacters';
import { WorldMapBase, type WorldMapBaseRenderApi } from '../WorldMapBase';
import { WORLD_MAP_REGISTRY, type AvatarPose } from '../worldNavigation';
import { HintMarker } from './bakeryProps';
import { Target } from './InteriorTarget';

const HINT_MS = 5000;
const WELCOME_MS = 600;

export interface SportsParkMapProps {
  visible: boolean;
  weather?: 'sunny' | 'rainy';
  avatarStyle?: AvatarStyle;
  avatarPoseRef?: MutableRefObject<AvatarPose>;
  teleportRequest?: { x: number; z: number; yaw: number; seq: number } | null;
  onExploreObject?: (key: SpeechKey) => void;
  onTravelToMap: (target: WorldMapId, spawn?: AvatarPose) => void;
}

export const SportsParkMap = memo(function SportsParkMap({
  visible,
  weather = 'sunny',
  avatarStyle,
  avatarPoseRef,
  teleportRequest,
  onExploreObject,
  onTravelToMap,
}: SportsParkMapProps) {
  const [game, setGame] = useState<SportsState>(INITIAL);
  const [hint, setHint] = useState(false);
  const [wrong, setWrong] = useState<{ target: SportsTarget; seq: number } | null>(null);
  // Taps read the ref so two quick taps never act on the same stale state.
  const gameRef = useRef(game);
  const waveRef = useRef(0);
  const welcomeRef = useRef(0);
  const lastTapRef = useRef<{ target: SportsTarget; at: number } | null>(null);
  const exploreRef = useRef(onExploreObject);
  exploreRef.current = onExploreObject;

  useEffect(() => {
    welcomeRef.current = window.setTimeout(() => {
      waveRef.current = 1.6;
      exploreRef.current?.('sports_welcome');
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

  const handleTap = (target: SportsTarget, api: WorldMapBaseRenderApi) => {
    window.clearTimeout(welcomeRef.current);
    const previous = gameRef.current;
    const { at, stand } = SPORTS_TARGETS[target];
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
  const [home, guests] = homeScore(game);

  return (
    <WorldMapBase
      config={WORLD_MAP_REGISTRY.sports_park}
      obstacles={SPORTS_OBSTACLES}
      visible={visible}
      weather={weather}
      avatarStyle={avatarStyle}
      avatarPoseRef={avatarPoseRef}
      teleportRequest={teleportRequest}
      walkSpeed={3.2}
      onExploreObject={onExploreObject}
    >
      {(api) => {
        const target = (id: SportsTarget, children?: ReactNode) => (
          <Target {...SPORTS_TARGETS[id]} id={id} shake={wrong?.target === id ? wrong.seq : 0} onTap={(t) => handleTap(t, api)}>
            {children}
          </Target>
        );
        return (
          <group name="Biome_SportsPark">
            <SportsGround onGroundClick={api.onGroundWalkClick} />

            {/* The coach, cap on and whistle in hand */}
            <StylizedHumanoid
              position={SPORTS_TARGETS.coach.at}
              scale={1.3}
              shirtColor="#dc2626"
              collarColor="#f8fafc"
              skinColor="#c58c5c"
              hairColor="#1f2937"
              hat="cap"
              hatColor="#1d4ed8"
              waveTimerRef={waveRef}
              blinkOffset={1}
              rightHandProp={<Whistle />}
            />
            {target('coach')}

            {target('cones', <SportsProp kind="cones" />)}
            {target('hurdle', <SportsProp kind="hurdle" />)}
            {target(
              'goal',
              <>
                <SportsProp kind="goal" />
                {/* on the spot, then in the back of the net */}
                <MovingBall kind="soccerBall" to={ballInGoal(game) ? [0.35, 0.11, -0.3] : [0, 0.11, 0.45]} />
              </>,
            )}
            {target(
              'hoop',
              <>
                <SportsProp kind="hoop" />
                {/* on the floor, then dropping through the net */}
                <MovingBall kind="basketball" to={ballInHoop(game) ? [0, 1.45, 0.4] : [-0.4, 0.1, 0.3]} />
              </>,
            )}
            {target('scoreboard', <Scoreboard home={home} guests={guests} won={marked === null} />)}
            {target('weights', <SportsProp kind="weights" />)}
            {target('bottle', <SportsProp kind="bottle" />)}
            {target('stopwatch', <Stopwatch />)}

            {hint && marked && <HintMarker {...SPORTS_TARGETS[marked]} />}

            <PortalTrigger
              {...SPORTS_EXIT}
              color="#14b8a6"
              avatarPoseRef={avatarPoseRef}
              enableProximity
              onEnter={() => onTravelToMap('town', { ...SPORTS_TOWN_RETURN })}
            />
          </group>
        );
      }}
    </WorldMapBase>
  );
});

export default SportsParkMap;
