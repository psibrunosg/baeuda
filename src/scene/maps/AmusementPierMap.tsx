import { memo, useEffect, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import { AMUSEMENT_AUDIO_LINES, type AmusementSpeechKey } from '../../content/speech/amusement';
import {
  expectedTarget,
  hasDone,
  INITIAL,
  isDone,
  isLiaLine,
  isRepeatTap,
  tap,
  type AmusementState,
  type AmusementTarget,
} from '../../domain/amusementVisit';
import type { AvatarStyle, SpeechKey, WorldMapId } from '../../domain/types';
import { playRewardFanfare } from '../../services/soundEngine';
import { PIER_EXIT, PIER_OBSTACLES, PIER_TARGETS, PIER_TOWN_RETURN } from '../amusementLayout';
import { AnswerCard, Carousel, FerrisWheel, PierGround, PierProp, StallSign, Teddy } from '../amusementProps';
import { PortalTrigger } from '../PortalTrigger';
import { StylizedHumanoid, type StylizedHumanoidProps } from '../StylizedCharacters';
import { NamePlate } from '../townHallProps';
import { WorldMapBase, type WorldMapBaseRenderApi } from '../WorldMapBase';
import { WORLD_MAP_REGISTRY, type AvatarPose } from '../worldNavigation';
import { HintMarker } from './bakeryProps';
import { Target } from './InteriorTarget';

const HINT_MS = 5000;
const WELCOME_MS = 600;
const SCALE = 1.3;

type Speaker = 'operator' | 'friend';

const LOOKS: Record<Speaker, StylizedHumanoidProps & { blinkOffset: number }> = {
  // Joe: red-and-white ride operator's shirt, a blue cap
  operator: { shirtColor: '#dc2626', hat: 'cap', hatColor: '#1d4ed8', hairColor: '#292524', skinColor: '#a9714b', blinkOffset: 0 },
  // Lia: a yellow top and a sun hat
  friend: { shirtColor: '#facc15', hat: 'sunhat', hatColor: '#fbcfe8', hairColor: '#7c2d12', skinColor: '#f3c6a5', blinkOffset: 1.3 },
};

/** Whoever's voice says the line waves. */
const speakerOf = (say: AmusementSpeechKey): Speaker => (isLiaLine(say) ? 'friend' : 'operator');

export interface AmusementPierMapProps {
  visible: boolean;
  weather?: 'sunny' | 'rainy';
  avatarStyle?: AvatarStyle;
  avatarPoseRef?: MutableRefObject<AvatarPose>;
  teleportRequest?: { x: number; z: number; yaw: number; seq: number } | null;
  /** Receives every spoken line, `pier_done` last: the app turns that one into the reward. */
  onExploreObject?: (key: SpeechKey) => void;
  onTravelToMap: (target: WorldMapId, spawn?: AvatarPose) => void;
}

export const AmusementPierMap = memo(function AmusementPierMap({
  visible,
  weather = 'sunny',
  avatarStyle,
  avatarPoseRef,
  teleportRequest,
  onExploreObject,
  onTravelToMap,
}: AmusementPierMapProps) {
  const [game, setGame] = useState<AmusementState>(INITIAL);
  const [hint, setHint] = useState(false);
  const [retold, setRetold] = useState(0);
  const [wrong, setWrong] = useState<{ target: AmusementTarget; seq: number } | null>(null);
  // Taps read the ref so two quick taps never act on the same stale state.
  const gameRef = useRef(game);
  const sayRef = useRef<AmusementSpeechKey>('pier_welcome');
  const operatorWave = useRef(0);
  const friendWave = useRef(0);
  const waves: Record<Speaker, MutableRefObject<number>> = { operator: operatorWave, friend: friendWave };
  const welcomeRef = useRef(0);
  const lastTapRef = useRef<{ target: AmusementTarget; at: number } | null>(null);
  const exploreRef = useRef(onExploreObject);
  exploreRef.current = onExploreObject;

  useEffect(() => {
    welcomeRef.current = window.setTimeout(() => {
      operatorWave.current = 1.6;
      exploreRef.current?.('pier_welcome');
    }, WELCOME_MS);
    return () => window.clearTimeout(welcomeRef.current);
    // Once per visit; only refs are read.
  }, []);

  // `game` keeps its identity unless there is progress, so wrong taps do not restart the wait.
  // The hint waits for the last line to be heard to the end, also when it is asked again.
  useEffect(() => {
    setHint(false);
    const delay = HINT_MS + AMUSEMENT_AUDIO_LINES[sayRef.current].fallbackDurationMs;
    const id = window.setTimeout(() => setHint(true), delay);
    return () => window.clearTimeout(id);
  }, [game, retold]);

  const handleTap = (target: AmusementTarget, api: WorldMapBaseRenderApi) => {
    window.clearTimeout(welcomeRef.current);
    const previous = gameRef.current;
    const { at, stand } = PIER_TARGETS[target];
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
    waves[speakerOf(result.say)].current = finished ? 2.8 : 1.6;
    if (finished) for (const wave of Object.values(waves)) wave.current = 2.8;
    api.onTriggerExplore(result.say, [at[0], 0.08, at[2]]);
    if (finished) playRewardFanfare();
  };

  const next = expectedTarget(game);

  return (
    <WorldMapBase
      config={WORLD_MAP_REGISTRY.amusement_park}
      obstacles={PIER_OBSTACLES}
      visible={visible}
      weather={weather}
      avatarStyle={avatarStyle}
      avatarPoseRef={avatarPoseRef}
      teleportRequest={teleportRequest}
      walkSpeed={3.2}
      onExploreObject={onExploreObject}
    >
      {(api) => {
        const target = (id: AmusementTarget, children?: ReactNode) => (
          <Target {...PIER_TARGETS[id]} id={id} shake={wrong?.target === id ? wrong.seq : 0} onTap={(t) => handleTap(t, api)}>
            {children}
          </Target>
        );
        const person = (id: Speaker, name: string) => (
          <>
            <StylizedHumanoid {...LOOKS[id]} position={PIER_TARGETS[id].at} scale={SCALE} waveTimerRef={waves[id]} />
            {target(id, <NamePlate name={name} />)}
          </>
        );
        return (
          <group name="Biome_AmusementPier">
            <PierGround onGroundClick={api.onGroundWalkClick} />

            {person('operator', 'Joe')}
            {person('friend', 'Lia')}

            {/* each step done shows on the pier: the rides speed up and the prize is on the counter */}
            {target('wheel', <FerrisWheel fast={hasDone(game, 'wheel')} />)}
            {target('carousel', <Carousel fast={hasDone(game, 'carousel')} />)}
            {target(
              'ticket',
              <>
                <PierProp kind="ticketBooth" />
                <StallSign text="TICKETS" color="#b91c1c" position={[0, 1.72, 0.2]} />
              </>,
            )}
            {target(
              'rings',
              <>
                <PierProp kind="ringBooth" />
                <StallSign text="RING TOSS" color="#0369a1" width={1.3} position={[0, 2.0, 0.2]} />
                {hasDone(game, 'rings') && <Teddy />}
              </>,
            )}
            {target(
              'icecream',
              <>
                <PierProp kind="iceCart" />
                <StallSign text="ICE CREAM" color="#be185d" width={0.8} position={[0, 0.55, 0.281]} />
              </>,
            )}
            {target('excited', <AnswerCard id="excited" lines={["I'm", 'excited!']} />)}
            {target('scared', <AnswerCard id="scared" lines={["I'm", 'scared.']} />)}

            {hint && next && <HintMarker {...PIER_TARGETS[next]} />}

            <PortalTrigger
              {...PIER_EXIT}
              color="#38bdf8"
              avatarPoseRef={avatarPoseRef}
              enableProximity
              onEnter={() => onTravelToMap('town', { ...PIER_TOWN_RETURN })}
            />
          </group>
        );
      }}
    </WorldMapBase>
  );
});

export default AmusementPierMap;
