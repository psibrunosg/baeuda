import { memo, useEffect, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import { NIGHT_MARKET_AUDIO_LINES, type NightMarketSpeechKey } from '../../content/speech/nightMarket';
import {
  expectedTarget,
  hasDone,
  INITIAL,
  isDone,
  isRepeatTap,
  speakerOf,
  tap,
  type NightMarketSpeaker,
  type NightMarketState,
  type NightMarketTarget,
} from '../../domain/nightMarketVisit';
import type { AvatarStyle, SpeechKey, WorldMapId } from '../../domain/types';
import { playRewardFanfare } from '../../services/soundEngine';
import { NIGHT_EXIT, NIGHT_OBSTACLES, NIGHT_TARGETS, NIGHT_TOWN_RETURN } from '../nightMarketLayout';
import { AnswerCard, BagStand, BerryStand, FoodTruck, NightGround } from '../nightMarketProps';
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
const CHEF_SCALE = 1.15;

const LOOKS: Record<NightMarketSpeaker, StylizedHumanoidProps & { blinkOffset: number }> = {
  // Mia: a purple jacket and a pink beanie
  mia: { shirtColor: '#7c3aed', hat: 'beanie', hatColor: '#f472b6', hairColor: '#1f2937', skinColor: '#c68642', blinkOffset: 0 },
  // Luis: orange shirt, a green cap and a moustache
  luis: { shirtColor: '#f97316', apronColor: '#fef3c7', hat: 'cap', hatColor: '#16a34a', hairColor: '#292524', skinColor: '#a9714b', mustacheColor: '#292524', blinkOffset: 0.7 },
  // Mei: a white chef's hat and apron
  mei: { shirtColor: '#dc2626', apronColor: '#fff7ed', hat: 'toque', hatColor: '#ffffff', hairColor: '#111827', skinColor: '#f3c6a5', blinkOffset: 1.4 },
  // Sam: pink shirt, a pink cap
  sam: { shirtColor: '#ec4899', apronColor: '#fdf2f8', hat: 'cap', hatColor: '#fbcfe8', hairColor: '#292524', skinColor: '#8d5524', blinkOffset: 2.1 },
};

export interface NightMarketMapProps {
  visible: boolean;
  weather?: 'sunny' | 'rainy';
  avatarStyle?: AvatarStyle;
  avatarPoseRef?: MutableRefObject<AvatarPose>;
  teleportRequest?: { x: number; z: number; yaw: number; seq: number } | null;
  /** Receives every spoken line, `night_mia_done` last: the app turns that one into the reward. */
  onExploreObject?: (key: SpeechKey) => void;
  onTravelToMap: (target: WorldMapId, spawn?: AvatarPose) => void;
}

export const NightMarketMap = memo(function NightMarketMap({
  visible,
  weather = 'sunny',
  avatarStyle,
  avatarPoseRef,
  teleportRequest,
  onExploreObject,
  onTravelToMap,
}: NightMarketMapProps) {
  const [game, setGame] = useState<NightMarketState>(INITIAL);
  const [hint, setHint] = useState(false);
  const [retold, setRetold] = useState(0);
  const [wrong, setWrong] = useState<{ target: NightMarketTarget; seq: number } | null>(null);
  // Taps read the ref so two quick taps never act on the same stale state.
  const gameRef = useRef(game);
  const sayRef = useRef<NightMarketSpeechKey>('night_mia_welcome');
  const miaWave = useRef(0);
  const luisWave = useRef(0);
  const meiWave = useRef(0);
  const samWave = useRef(0);
  const waves: Record<NightMarketSpeaker, MutableRefObject<number>> = { mia: miaWave, luis: luisWave, mei: meiWave, sam: samWave };
  const welcomeRef = useRef(0);
  const lastTapRef = useRef<{ target: NightMarketTarget; at: number } | null>(null);
  const exploreRef = useRef(onExploreObject);
  exploreRef.current = onExploreObject;

  useEffect(() => {
    welcomeRef.current = window.setTimeout(() => {
      miaWave.current = 1.6;
      exploreRef.current?.('night_mia_welcome');
    }, WELCOME_MS);
    return () => window.clearTimeout(welcomeRef.current);
    // Once per visit; only refs are read.
  }, []);

  // `game` keeps its identity unless there is progress, so wrong taps do not restart the wait.
  // The hint waits for the last line to be heard to the end, also when it is asked again.
  useEffect(() => {
    setHint(false);
    const delay = HINT_MS + NIGHT_MARKET_AUDIO_LINES[sayRef.current].fallbackDurationMs;
    const id = window.setTimeout(() => setHint(true), delay);
    return () => window.clearTimeout(id);
  }, [game, retold]);

  const handleTap = (target: NightMarketTarget, api: WorldMapBaseRenderApi) => {
    window.clearTimeout(welcomeRef.current);
    const previous = gameRef.current;
    const { at, stand } = NIGHT_TARGETS[target];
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
      config={WORLD_MAP_REGISTRY.night_market}
      obstacles={NIGHT_OBSTACLES}
      visible={visible}
      weather={weather}
      avatarStyle={avatarStyle}
      avatarPoseRef={avatarPoseRef}
      teleportRequest={teleportRequest}
      walkSpeed={3.2}
      onExploreObject={onExploreObject}
    >
      {(api) => {
        const target = (id: NightMarketTarget, children?: ReactNode) => (
          <Target {...NIGHT_TARGETS[id]} id={id} shake={wrong?.target === id ? wrong.seq : 0} onTap={(t) => handleTap(t, api)}>
            {children}
          </Target>
        );
        const chef = (who: Exclude<NightMarketSpeaker, 'mia'>) => (
          <StylizedHumanoid {...LOOKS[who]} position={[0, 0.35, -0.05]} scale={CHEF_SCALE} waveTimerRef={waves[who]} />
        );
        return (
          <group name="Biome_NightMarket">
            <NightGround onGroundClick={api.onGroundWalkClick} />

            <StylizedHumanoid {...LOOKS.mia} position={NIGHT_TARGETS.mia.at} scale={SCALE} waveTimerRef={miaWave} />
            {target('mia', <NamePlate name="Mia" />)}

            {/* each step done shows on the market: the taco is served, the noodles are in the bag */}
            {target('taco', <FoodTruck id="taco" fast={hasDone(game, 'taco')} served={hasDone(game, 'mild')}>{chef('luis')}</FoodTruck>)}
            {target('noodles', <FoodTruck id="noodles" fast={hasDone(game, 'noodles')}>{chef('mei')}</FoodTruck>)}
            {target('waffle', <FoodTruck id="waffle" fast={hasDone(game, 'berry')}>{chef('sam')}</FoodTruck>)}
            {target('bag', <BagStand packed={hasDone(game, 'bag')} />)}
            {target('berry', <BerryStand />)}
            {target('mild', <AnswerCard id="mild" lines={["It's", 'mild.']} />)}
            {target('spicy', <AnswerCard id="spicy" lines={["It's", 'spicy!']} />)}
            {target('ask', <AnswerCard id="ask" lines={['What do you', 'recommend?']} />)}

            {hint && next && <HintMarker {...NIGHT_TARGETS[next]} />}

            <PortalTrigger
              {...NIGHT_EXIT}
              color="#a78bfa"
              avatarPoseRef={avatarPoseRef}
              enableProximity
              onEnter={() => onTravelToMap('town', { ...NIGHT_TOWN_RETURN })}
            />
          </group>
        );
      }}
    </WorldMapBase>
  );
});

export default NightMarketMap;
