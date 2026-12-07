import { memo, useEffect, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import { HALL_AUDIO_LINES, type HallSpeechKey } from '../../content/speech/townHall';
import {
  HALL_IDEAS,
  hintTargets,
  INITIAL,
  isRepeatTap,
  tap,
  type HallState,
  type HallTarget,
} from '../../domain/townHallDebate';
import type { AvatarStyle, SpeechKey, WorldMapId } from '../../domain/types';
import { playRewardFanfare } from '../../services/soundEngine';
import { PortalTrigger } from '../PortalTrigger';
import { StylizedHumanoid, type StylizedHumanoidProps } from '../StylizedCharacters';
import { HALL_EXIT, HALL_OBSTACLES, HALL_TARGETS, hallBlocked, HALL_TOWN_RETURN } from '../townHallLayout';
import { CouncilSquare, HallProp, IdeaPanel, IdeaPlots, NamePlate, SpeechCard } from '../townHallProps';
import { WorldMapBase, type WorldMapBaseRenderApi } from '../WorldMapBase';
import { WORLD_MAP_REGISTRY, type AvatarPose } from '../worldNavigation';
import { HintMarker } from './bakeryProps';
import { Target } from './InteriorTarget';

const HINT_MS = 5000;
const WELCOME_MS = 600;

type Speaker = 'mayor' | 'sam' | 'nina' | 'omar';

const LOOKS: Record<Speaker, StylizedHumanoidProps & { blinkOffset: number }> = {
  // the mayor: navy suit, white collar, grey hair and glasses
  mayor: { shirtColor: '#1e3a5f', collarColor: '#f8fafc', hairColor: '#9ca3af', skinColor: '#d9a47e', glasses: true, glassesColor: '#b45309', blinkOffset: 0 },
  sam: { shirtColor: '#f97316', hat: 'cap', hatColor: '#15803d', hairColor: '#b45309', skinColor: '#f3c6a5', blinkOffset: 0.9 },
  nina: { shirtColor: '#7c3aed', collarColor: '#fef3c7', hat: 'beret', hatColor: '#db2777', hairColor: '#451a03', skinColor: '#8d5a3b', blinkOffset: 1.7 },
  omar: { shirtColor: '#0f766e', hairColor: '#111827', mustacheColor: '#111827', skinColor: '#b57a50', blinkOffset: 2.5 },
};

export interface TownHallMapProps {
  visible: boolean;
  weather?: 'sunny' | 'rainy';
  avatarStyle?: AvatarStyle;
  avatarPoseRef?: MutableRefObject<AvatarPose>;
  teleportRequest?: { x: number; z: number; yaw: number; seq: number } | null;
  onExploreObject?: (key: SpeechKey) => void;
  onTravelToMap: (target: WorldMapId, spawn?: AvatarPose) => void;
}

export const TownHallMap = memo(function TownHallMap({
  visible,
  weather = 'sunny',
  avatarStyle,
  avatarPoseRef,
  teleportRequest,
  onExploreObject,
  onTravelToMap,
}: TownHallMapProps) {
  const [game, setGame] = useState<HallState>(INITIAL);
  const [hint, setHint] = useState(false);
  const [retold, setRetold] = useState(0);
  const [wrong, setWrong] = useState<{ target: HallTarget; seq: number } | null>(null);
  // Taps read the ref so two quick taps never act on the same stale state.
  const gameRef = useRef(game);
  const sayRef = useRef<HallSpeechKey>('hall_welcome');
  const mayorWave = useRef(0);
  const samWave = useRef(0);
  const ninaWave = useRef(0);
  const omarWave = useRef(0);
  const waves: Record<Speaker, MutableRefObject<number>> = { mayor: mayorWave, sam: samWave, nina: ninaWave, omar: omarWave };
  const welcomeRef = useRef(0);
  const lastTapRef = useRef<{ target: HallTarget; at: number } | null>(null);
  const exploreRef = useRef(onExploreObject);
  exploreRef.current = onExploreObject;

  useEffect(() => {
    welcomeRef.current = window.setTimeout(() => {
      mayorWave.current = 1.6;
      exploreRef.current?.('hall_welcome');
    }, WELCOME_MS);
    return () => window.clearTimeout(welcomeRef.current);
    // Once per visit; only refs are read.
  }, []);

  // `game` keeps its identity unless there is progress, so wrong taps do not restart the wait.
  // The hint waits for the last line to be heard to the end, also when it is asked again.
  useEffect(() => {
    setHint(false);
    const delay = HINT_MS + HALL_AUDIO_LINES[sayRef.current].fallbackDurationMs;
    const id = window.setTimeout(() => setHint(true), delay);
    return () => window.clearTimeout(id);
  }, [game, retold]);

  const handleTap = (target: HallTarget, api: WorldMapBaseRenderApi) => {
    window.clearTimeout(welcomeRef.current);
    const previous = gameRef.current;
    const { at, stand } = HALL_TARGETS[target];
    api.onWalkPoint(...stand);
    const wasDone = previous.phase === 'done';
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
    const finished = !wasDone && result.state.phase === 'done';
    const speaker: Speaker = target === 'sam' || target === 'nina' || target === 'omar' ? target : 'mayor';
    waves[speaker].current = finished ? 2.8 : 1.6;
    if (finished) for (const wave of Object.values(waves)) wave.current = 2.8;
    api.onTriggerExplore(result.say, [at[0], 0.08, at[2]]);
    if (finished) playRewardFanfare();
  };

  return (
    <WorldMapBase
      config={WORLD_MAP_REGISTRY.town_hall}
      obstacles={HALL_OBSTACLES}
      customBlocker={hallBlocked}
      visible={visible}
      weather={weather}
      avatarStyle={avatarStyle}
      avatarPoseRef={avatarPoseRef}
      teleportRequest={teleportRequest}
      walkSpeed={3.2}
      onExploreObject={onExploreObject}
    >
      {(api) => {
        const target = (id: HallTarget, children?: ReactNode) => (
          <Target {...HALL_TARGETS[id]} id={id} shake={wrong?.target === id ? wrong.seq : 0} onTap={(t) => handleTap(t, api)}>
            {children}
          </Target>
        );
        const person = (id: Speaker, name: string) => (
          <>
            <StylizedHumanoid {...LOOKS[id]} position={HALL_TARGETS[id].at} scale={1.3} waveTimerRef={waves[id]} />
            {target(id, <NamePlate name={name} />)}
          </>
        );
        return (
          <group name="Biome_TownHall">
            <CouncilSquare onGroundClick={api.onGroundWalkClick} />

            {person('mayor', 'Mayor')}
            {person('sam', 'Sam')}
            {person('nina', 'Nina')}
            {person('omar', 'Omar')}

            {HALL_IDEAS.map((idea) => (
              <group key={idea}>{target(idea, <IdeaPanel idea={idea} chosen={game.ideas.includes(idea)} />)}</group>
            ))}
            {target(
              'urn',
              <>
                <HallProp kind="urn" />
                {/* the slip shows once the vote is in the box */}
                {game.ideas.length > 0 && game.phase !== 'ballot' && <HallProp kind="ballot" />}
              </>,
            )}
            {target('polite', <SpeechCard id="polite" lines={['Could', 'we…?']} />)}
            {target('blunt', <SpeechCard id="blunt" lines={['Give', 'us…!']} />)}

            <IdeaPlots ideas={game.ideas} built={game.phase === 'done'} />

            {hint && hintTargets(game).map((id) => <HintMarker key={id} {...HALL_TARGETS[id]} />)}

            <PortalTrigger
              {...HALL_EXIT}
              color="#84cc16"
              avatarPoseRef={avatarPoseRef}
              enableProximity
              onEnter={() => onTravelToMap('town', { ...HALL_TOWN_RETURN })}
            />
          </group>
        );
      }}
    </WorldMapBase>
  );
});

export default TownHallMap;
