import { memo, useEffect, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import { LAKE_AUDIO_LINES, type LakeSpeechKey } from '../../content/speech/lakeside';
import { expectedTarget, hasDone, INITIAL, isDone, isMaxLine, isRepeatTap, tap, type LakeState, type LakeTarget } from '../../domain/lakesideOuting';
import type { AvatarStyle, SpeechKey, WorldMapId } from '../../domain/types';
import { playRewardFanfare } from '../../services/soundEngine';
import { LAKE_EXIT, LAKE_OBSTACLES, LAKE_TARGETS, LAKE_TOWN_RETURN, lakeBlocked } from '../lakesideLayout';
import { AnswerCard, Kayaks, LakeGround, LakeProp, LifeVest, RentedKayak } from '../lakesideProps';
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

type Speaker = 'coach' | 'friend';

const LOOKS: Record<Speaker, StylizedHumanoidProps & { blinkOffset: number }> = {
  // Coach Rita: teal shirt under the orange vest, a sun cap
  coach: { shirtColor: '#0e7490', hat: 'cap', hatColor: '#facc15', hairColor: '#7c2d12', skinColor: '#c68863', blinkOffset: 0 },
  // Max: a picnic in a striped-red T-shirt and a sun hat
  friend: { shirtColor: '#e11d48', hat: 'sunhat', hatColor: '#fef3c7', hairColor: '#111827', skinColor: '#f3c6a5', blinkOffset: 1.3 },
};

/** Whoever's voice says the line waves. */
const speakerOf = (say: LakeSpeechKey): Speaker => (isMaxLine(say) ? 'friend' : 'coach');

export interface LakesideParkMapProps {
  visible: boolean;
  weather?: 'sunny' | 'rainy';
  avatarStyle?: AvatarStyle;
  avatarPoseRef?: MutableRefObject<AvatarPose>;
  teleportRequest?: { x: number; z: number; yaw: number; seq: number } | null;
  onExploreObject?: (key: SpeechKey) => void;
  onTravelToMap: (target: WorldMapId, spawn?: AvatarPose) => void;
}

export const LakesideParkMap = memo(function LakesideParkMap({
  visible,
  weather = 'sunny',
  avatarStyle,
  avatarPoseRef,
  teleportRequest,
  onExploreObject,
  onTravelToMap,
}: LakesideParkMapProps) {
  const [game, setGame] = useState<LakeState>(INITIAL);
  const [hint, setHint] = useState(false);
  const [retold, setRetold] = useState(0);
  const [wrong, setWrong] = useState<{ target: LakeTarget; seq: number } | null>(null);
  // Taps read the ref so two quick taps never act on the same stale state.
  const gameRef = useRef(game);
  const sayRef = useRef<LakeSpeechKey>('lake_welcome');
  const coachWave = useRef(0);
  const friendWave = useRef(0);
  const waves: Record<Speaker, MutableRefObject<number>> = { coach: coachWave, friend: friendWave };
  const welcomeRef = useRef(0);
  const lastTapRef = useRef<{ target: LakeTarget; at: number } | null>(null);
  const exploreRef = useRef(onExploreObject);
  exploreRef.current = onExploreObject;

  useEffect(() => {
    welcomeRef.current = window.setTimeout(() => {
      coachWave.current = 1.6;
      exploreRef.current?.('lake_welcome');
    }, WELCOME_MS);
    return () => window.clearTimeout(welcomeRef.current);
    // Once per visit; only refs are read.
  }, []);

  // `game` keeps its identity unless there is progress, so wrong taps do not restart the wait.
  // The hint waits for the last line to be heard to the end, also when it is asked again.
  useEffect(() => {
    setHint(false);
    const delay = HINT_MS + LAKE_AUDIO_LINES[sayRef.current].fallbackDurationMs;
    const id = window.setTimeout(() => setHint(true), delay);
    return () => window.clearTimeout(id);
  }, [game, retold]);

  const handleTap = (target: LakeTarget, api: WorldMapBaseRenderApi) => {
    window.clearTimeout(welcomeRef.current);
    const previous = gameRef.current;
    const { at, stand } = LAKE_TARGETS[target];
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
      config={WORLD_MAP_REGISTRY.lakeside_park}
      obstacles={LAKE_OBSTACLES}
      customBlocker={lakeBlocked}
      visible={visible}
      weather={weather}
      avatarStyle={avatarStyle}
      avatarPoseRef={avatarPoseRef}
      teleportRequest={teleportRequest}
      walkSpeed={3.2}
      onExploreObject={onExploreObject}
    >
      {(api) => {
        const target = (id: LakeTarget, children?: ReactNode) => (
          <Target {...LAKE_TARGETS[id]} id={id} shake={wrong?.target === id ? wrong.seq : 0} onTap={(t) => handleTap(t, api)}>
            {children}
          </Target>
        );
        const person = (id: Speaker, name: string) => (
          <>
            <StylizedHumanoid {...LOOKS[id]} position={LAKE_TARGETS[id].at} scale={SCALE} waveTimerRef={waves[id]} />
            {target(id, <NamePlate name={name} />)}
          </>
        );
        return (
          <group name="Biome_LakesidePark">
            <LakeGround onGroundClick={api.onGroundWalkClick} />

            {person('coach', 'Rita')}
            <LifeVest position={LAKE_TARGETS.coach.at} scale={SCALE} />
            {person('friend', 'Max')}

            {/* each step done shows in the park: the jacket leaves the bench, a kayak the deck, a paddle the rack */}
            {!hasDone(game, 'jacket') && target('jacket', <LakeProp kind="jacket" />)}
            {target('sunglasses', <LakeProp kind="sunglasses" />)}
            {target('sandwich', <LakeProp kind="sandwich" />)}
            {target('kayak', <Kayaks rented={hasDone(game, 'kayak')} />)}
            {hasDone(game, 'kayak') && <RentedKayak />}
            {target('paddle', !hasDone(game, 'paddle') && <LakeProp kind="loosePaddle" />)}
            {target('waterfall')}
            {target('bridge')}
            {target('love', <AnswerCard id="love" lines={["Yes, I'd", 'love to!']} />)}
            {target('want', <AnswerCard id="want" lines={['Yes,', 'I want!']} />)}

            {hint && next && <HintMarker {...LAKE_TARGETS[next]} />}

            <PortalTrigger
              {...LAKE_EXIT}
              color="#38bdf8"
              avatarPoseRef={avatarPoseRef}
              enableProximity
              onEnter={() => onTravelToMap('town', { ...LAKE_TOWN_RETURN })}
            />
          </group>
        );
      }}
    </WorldMapBase>
  );
});

export default LakesideParkMap;
