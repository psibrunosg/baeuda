import { memo, useEffect, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import { CASTLE_AUDIO_LINES, type CastleSpeechKey } from '../../content/speech/castle';
import { expectedTarget, INITIAL, isDone, isRepeatTap, progress, tap, type CastleState, type CastleTarget } from '../../domain/castleVisit';
import type { AvatarStyle, SpeechKey, WorldMapId } from '../../domain/types';
import { playRewardFanfare } from '../../services/soundEngine';
import { CASTLE_EXIT, CASTLE_OBSTACLES, CASTLE_TARGETS, CASTLE_TOWN_RETURN, castleBlocked } from '../castleLayout';
import { CastleGround, CastleProp, Drawbridge, Plaque, TowerBanner } from '../castleProps';
import { PortalTrigger } from '../PortalTrigger';
import { StylizedHumanoid } from '../StylizedCharacters';
import { NamePlate } from '../townHallProps';
import { WorldMapBase, type WorldMapBaseRenderApi } from '../WorldMapBase';
import { WORLD_MAP_REGISTRY, type AvatarPose } from '../worldNavigation';
import { HintMarker } from './bakeryProps';
import { Target } from './InteriorTarget';

const HINT_MS = 5000;
const WELCOME_MS = 600;
const SCALE = 1.3;

export interface CastleCourtyardMapProps {
  visible: boolean;
  weather?: 'sunny' | 'rainy';
  avatarStyle?: AvatarStyle;
  avatarPoseRef?: MutableRefObject<AvatarPose>;
  teleportRequest?: { x: number; z: number; yaw: number; seq: number } | null;
  onExploreObject?: (key: SpeechKey) => void;
  onTravelToMap: (target: WorldMapId, spawn?: AvatarPose) => void;
}

export const CastleCourtyardMap = memo(function CastleCourtyardMap({
  visible,
  weather = 'sunny',
  avatarStyle,
  avatarPoseRef,
  teleportRequest,
  onExploreObject,
  onTravelToMap,
}: CastleCourtyardMapProps) {
  const [game, setGame] = useState<CastleState>(INITIAL);
  const [hint, setHint] = useState(false);
  const [retold, setRetold] = useState(0);
  const [wrong, setWrong] = useState<{ target: CastleTarget; seq: number } | null>(null);
  // Taps read the ref so two quick taps never act on the same stale state.
  const gameRef = useRef(game);
  const sayRef = useRef<CastleSpeechKey>('castle_welcome');
  const wave = useRef(0);
  const welcomeRef = useRef(0);
  const lastTapRef = useRef<{ target: CastleTarget; at: number } | null>(null);
  const exploreRef = useRef(onExploreObject);
  exploreRef.current = onExploreObject;

  useEffect(() => {
    welcomeRef.current = window.setTimeout(() => {
      wave.current = 1.6;
      exploreRef.current?.('castle_welcome');
    }, WELCOME_MS);
    return () => window.clearTimeout(welcomeRef.current);
    // Once per visit; only refs are read.
  }, []);

  // `game` keeps its identity unless there is progress, so wrong taps do not restart the wait.
  // The hint waits for the last line to be heard to the end, also when it is asked again.
  useEffect(() => {
    setHint(false);
    const delay = HINT_MS + CASTLE_AUDIO_LINES[sayRef.current].fallbackDurationMs;
    const id = window.setTimeout(() => setHint(true), delay);
    return () => window.clearTimeout(id);
  }, [game, retold]);

  const handleTap = (target: CastleTarget, api: WorldMapBaseRenderApi) => {
    window.clearTimeout(welcomeRef.current);
    const previous = gameRef.current;
    const { at, stand } = CASTLE_TARGETS[target];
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
      config={WORLD_MAP_REGISTRY.old_castle}
      obstacles={CASTLE_OBSTACLES}
      customBlocker={castleBlocked}
      visible={visible}
      weather={weather}
      avatarStyle={avatarStyle}
      avatarPoseRef={avatarPoseRef}
      teleportRequest={teleportRequest}
      walkSpeed={3.2}
      onExploreObject={onExploreObject}
    >
      {(api) => {
        const target = (id: CastleTarget, children?: ReactNode) => (
          <Target {...CASTLE_TARGETS[id]} id={id} shake={wrong?.target === id ? wrong.seq : 0} onTap={(t) => handleTap(t, api)}>
            {children}
          </Target>
        );
        return (
          <group name="Biome_OldCastle">
            <CastleGround onGroundClick={api.onGroundWalkClick} />

            <StylizedHumanoid
              shirtColor="#7c2d12"
              hat="beret"
              hatColor="#1e3a8a"
              hairColor="#44403c"
              skinColor="#e0ac8a"
              position={CASTLE_TARGETS.guide.at}
              scale={SCALE}
              waveTimerRef={wave}
            />
            {target('guide', <NamePlate name="Edwin" />)}

            {/* each step done shows in the castle: the banner rises, the bridge comes down, the plaque shines */}
            {target('tower')}
            <TowerBanner raised={shown.flagUp} />
            {target('bridge')}
            <Drawbridge down={shown.bridgeDown} />
            {target('stone', <CastleProp kind="stone" />)}
            {target('king', <CastleProp kind="king" />)}
            {target('queen', <CastleProp kind="queen" />)}
            {target('well', <CastleProp kind="well" />)}
            {target('plaque', <Plaque lit={shown.plaqueLit} />)}

            {hint && next && <HintMarker {...CASTLE_TARGETS[next]} />}

            <PortalTrigger
              {...CASTLE_EXIT}
              color="#a78bfa"
              avatarPoseRef={avatarPoseRef}
              enableProximity
              onEnter={() => onTravelToMap('town', { ...CASTLE_TOWN_RETURN })}
            />
          </group>
        );
      }}
    </WorldMapBase>
  );
});

export default CastleCourtyardMap;
