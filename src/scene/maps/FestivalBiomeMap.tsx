import { memo, useEffect, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import { FESTIVAL_AUDIO_LINES, type FestivalSpeechKey } from '../../content/speech/festival';
import {
  expectedTarget,
  hasDone,
  INITIAL,
  isDone,
  isMusicianLine,
  isRepeatTap,
  tap,
  type FestivalState,
  type FestivalTarget,
} from '../../domain/festivalNight';
import type { AvatarStyle, SpeechKey, WorldMapId } from '../../domain/types';
import { playRewardFanfare } from '../../services/soundEngine';
import { FESTIVAL_EXIT, FESTIVAL_OBSTACLES, FESTIVAL_STAGE, FESTIVAL_TARGETS, FESTIVAL_TOWN_RETURN, festivalBlocked } from '../festivalLayout';
import { FestivalGround, Fireworks, HeldGuitar, LanternStall, PaperLantern, PrizeWheel, Stall } from '../festivalProps';
import { AnswerCard } from '../lakesideProps';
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

type Speaker = 'host' | 'musician';

const LOOKS: Record<Speaker, StylizedHumanoidProps & { blinkOffset: number }> = {
  // Nina, the host: a bright festival jacket and a beret
  host: { shirtColor: '#db2777', hat: 'beret', hatColor: '#facc15', hairColor: '#3f1d0b', skinColor: '#a86b4c', blinkOffset: 0 },
  // Sam, the guitarist: a dark band T-shirt and a cap
  musician: { shirtColor: '#1e3a8a', hat: 'cap', hatColor: '#111827', hairColor: '#111827', skinColor: '#f3c6a5', blinkOffset: 1.3 },
};

/** Neighbours enjoying the fair at the picnic tables: scenery, not targets. */
const NEIGHBOURS: readonly { at: [number, number, number]; yaw: number; look: StylizedHumanoidProps }[] = [
  { at: [-4.3, 0, 6.15], yaw: Math.PI * 0.85, look: { shirtColor: '#16a34a', hairColor: '#d6d3d1', skinColor: '#f3c6a5', glasses: true } },
  { at: [4.3, 0, 6.15], yaw: -Math.PI * 0.85, look: { shirtColor: '#f59e0b', hat: 'sunhat', hatColor: '#fef3c7', hairColor: '#7c2d12', skinColor: '#8d5a3c' } },
  { at: [5.3, 0, 4.4], yaw: -Math.PI / 2, look: { shirtColor: '#0891b2', hairColor: '#292524', skinColor: '#e0ac8a', mustacheColor: '#292524' } },
];

/** Whoever's voice says the line waves. */
const speakerOf = (say: FestivalSpeechKey): Speaker => (isMusicianLine(say) ? 'musician' : 'host');

export interface FestivalBiomeMapProps {
  visible: boolean;
  weather?: 'sunny' | 'rainy';
  avatarStyle?: AvatarStyle;
  avatarPoseRef?: MutableRefObject<AvatarPose>;
  teleportRequest?: { x: number; z: number; yaw: number; seq: number } | null;
  onExploreObject?: (key: SpeechKey) => void;
  onTravelToMap: (target: WorldMapId, spawn?: AvatarPose) => void;
}

export const FestivalBiomeMap = memo(function FestivalBiomeMap({
  visible,
  weather = 'sunny',
  avatarStyle,
  avatarPoseRef,
  teleportRequest,
  onExploreObject,
  onTravelToMap,
}: FestivalBiomeMapProps) {
  const [game, setGame] = useState<FestivalState>(INITIAL);
  const [hint, setHint] = useState(false);
  const [retold, setRetold] = useState(0);
  const [wrong, setWrong] = useState<{ target: FestivalTarget; seq: number } | null>(null);
  // Taps read the ref so two quick taps never act on the same stale state.
  const gameRef = useRef(game);
  const sayRef = useRef<FestivalSpeechKey>('festival_welcome');
  const hostWave = useRef(0);
  const musicianWave = useRef(0);
  const waves: Record<Speaker, MutableRefObject<number>> = { host: hostWave, musician: musicianWave };
  const welcomeRef = useRef(0);
  const lastTapRef = useRef<{ target: FestivalTarget; at: number } | null>(null);
  const exploreRef = useRef(onExploreObject);
  exploreRef.current = onExploreObject;

  useEffect(() => {
    welcomeRef.current = window.setTimeout(() => {
      hostWave.current = 1.6;
      exploreRef.current?.('festival_welcome');
    }, WELCOME_MS);
    return () => window.clearTimeout(welcomeRef.current);
    // Once per visit; only refs are read.
  }, []);

  // `game` keeps its identity unless there is progress, so wrong taps do not restart the wait.
  // The hint waits for the last line to be heard to the end, also when it is asked again.
  useEffect(() => {
    setHint(false);
    const delay = HINT_MS + FESTIVAL_AUDIO_LINES[sayRef.current].fallbackDurationMs;
    const id = window.setTimeout(() => setHint(true), delay);
    return () => window.clearTimeout(id);
  }, [game, retold]);

  const handleTap = (target: FestivalTarget, api: WorldMapBaseRenderApi) => {
    window.clearTimeout(welcomeRef.current);
    const previous = gameRef.current;
    const { at, stand } = FESTIVAL_TARGETS[target];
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
  const [sx, sz] = FESTIVAL_STAGE.at;

  return (
    <WorldMapBase
      config={WORLD_MAP_REGISTRY.festival}
      obstacles={FESTIVAL_OBSTACLES}
      customBlocker={festivalBlocked}
      visible={visible}
      weather={weather}
      avatarStyle={avatarStyle}
      avatarPoseRef={avatarPoseRef}
      teleportRequest={teleportRequest}
      walkSpeed={3.2}
      onExploreObject={onExploreObject}
    >
      {(api) => {
        const target = (id: FestivalTarget, children?: ReactNode) => (
          <Target {...FESTIVAL_TARGETS[id]} id={id} shake={wrong?.target === id ? wrong.seq : 0} onTap={(t) => handleTap(t, api)}>
            {children}
          </Target>
        );
        const person = (id: Speaker, name: string, hand?: ReactNode) => (
          <>
            <StylizedHumanoid {...LOOKS[id]} position={FESTIVAL_TARGETS[id].at} scale={SCALE} waveTimerRef={waves[id]} rightHandProp={hand} />
            {target(id, <NamePlate name={name} />)}
          </>
        );
        return (
          <group name="Biome_FestivalGrounds">
            <FestivalGround onGroundClick={api.onGroundWalkClick} />

            {person('host', 'Nina')}
            {person('musician', 'Sam', <HeldGuitar />)}
            {NEIGHBOURS.map(({ at, yaw, look }, i) => (
              <group key={i} position={at} rotation={[0, yaw, 0]}>
                <StylizedHumanoid {...look} scale={SCALE} blinkOffset={0.7 * i} />
              </group>
            ))}

            {target('stage')}
            {/* once Sam has the lantern it hangs, lit, on the east post of the light arch */}
            {hasDone(game, 'lantern') && <PaperLantern position={[sx + 1.45, FESTIVAL_STAGE.height + 1.3, sz + 0.9]} />}
            {target('popcorn', <Stall body="popcorn" awning="popcornAwning" />)}
            {target('lantern', <LanternStall taken={hasDone(game, 'lantern')} />)}
            {target('wheel', <PrizeWheel />)}
            {/* the two easels answer yesterday first, then tonight */}
            {!hasDone(game, 'built') && target('built', <AnswerCard id="festival:built" lines={['We built', 'the stage.']} />)}
            {!hasDone(game, 'built') && target('build', <AnswerCard id="festival:build" lines={['We build', 'the stage.']} />)}
            {hasDone(game, 'built') && target('danced', <AnswerCard id="festival:danced" lines={['I danced', 'yesterday.']} />)}
            {hasDone(game, 'built') && target('going', <AnswerCard id="festival:going" lines={["I'm going", 'to dance!']} />)}

            {hint && next && <HintMarker {...FESTIVAL_TARGETS[next]} />}
            {!next && <Fireworks />}

            <PortalTrigger
              {...FESTIVAL_EXIT}
              color="#f472b6"
              avatarPoseRef={avatarPoseRef}
              enableProximity
              onEnter={() => onTravelToMap('town', { ...FESTIVAL_TOWN_RETURN })}
            />
          </group>
        );
      }}
    </WorldMapBase>
  );
});

export default FestivalBiomeMap;
