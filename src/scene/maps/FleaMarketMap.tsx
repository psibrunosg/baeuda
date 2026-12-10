import { memo, useEffect, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import { FLEA_AUDIO_LINES, type FleaSpeechKey } from '../../content/speech/fleaMarket';
import {
  expectedTarget,
  hasDone,
  INITIAL,
  isDone,
  isMiaLine,
  isRepeatTap,
  tap,
  type FleaState,
  type FleaTarget,
} from '../../domain/fleaMarket';
import type { AvatarStyle, SpeechKey, WorldMapId } from '../../domain/types';
import { playRewardFanfare } from '../../services/soundEngine';
import { FLEA_EXIT, FLEA_OBSTACLES, FLEA_TARGETS, FLEA_TOWN_RETURN } from '../fleaLayout';
import { AnswerCard, FleaGround, FleaProp, Pendulum, SpinningRecord, StallSign } from '../fleaProps';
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

type Speaker = 'seller' | 'artisan';

const LOOKS: Record<Speaker, StylizedHumanoidProps & { blinkOffset: number }> = {
  // Gus: the collector, a brown shirt and a flat cap
  seller: { shirtColor: '#92400e', hat: 'cap', hatColor: '#44403c', hairColor: '#d1d5db', skinColor: '#c68642', blinkOffset: 0 },
  // Mia: the potter, a teal top and a red beret
  artisan: { shirtColor: '#0f766e', hat: 'beret', hatColor: '#be123c', hairColor: '#3b1f0f', skinColor: '#e0a47a', blinkOffset: 1.3 },
};

/** Whoever's voice says the line waves. */
const speakerOf = (say: FleaSpeechKey): Speaker => (isMiaLine(say) ? 'artisan' : 'seller');

export interface FleaMarketMapProps {
  visible: boolean;
  weather?: 'sunny' | 'rainy';
  avatarStyle?: AvatarStyle;
  avatarPoseRef?: MutableRefObject<AvatarPose>;
  teleportRequest?: { x: number; z: number; yaw: number; seq: number } | null;
  /** Receives every spoken line, `flea_done` last: the app turns that one into the reward. */
  onExploreObject?: (key: SpeechKey) => void;
  onTravelToMap: (target: WorldMapId, spawn?: AvatarPose) => void;
}

export const FleaMarketMap = memo(function FleaMarketMap({
  visible,
  weather = 'sunny',
  avatarStyle,
  avatarPoseRef,
  teleportRequest,
  onExploreObject,
  onTravelToMap,
}: FleaMarketMapProps) {
  const [game, setGame] = useState<FleaState>(INITIAL);
  const [hint, setHint] = useState(false);
  const [retold, setRetold] = useState(0);
  const [wrong, setWrong] = useState<{ target: FleaTarget; seq: number } | null>(null);
  // Taps read the ref so two quick taps never act on the same stale state.
  const gameRef = useRef(game);
  const sayRef = useRef<FleaSpeechKey>('flea_welcome');
  const sellerWave = useRef(0);
  const artisanWave = useRef(0);
  const waves: Record<Speaker, MutableRefObject<number>> = { seller: sellerWave, artisan: artisanWave };
  const welcomeRef = useRef(0);
  const lastTapRef = useRef<{ target: FleaTarget; at: number } | null>(null);
  const exploreRef = useRef(onExploreObject);
  exploreRef.current = onExploreObject;

  useEffect(() => {
    welcomeRef.current = window.setTimeout(() => {
      sellerWave.current = 1.6;
      exploreRef.current?.('flea_welcome');
    }, WELCOME_MS);
    return () => window.clearTimeout(welcomeRef.current);
    // Once per visit; only refs are read.
  }, []);

  // `game` keeps its identity unless there is progress, so wrong taps do not restart the wait.
  // The hint waits for the last line to be heard to the end, also when it is asked again.
  useEffect(() => {
    setHint(false);
    const delay = HINT_MS + FLEA_AUDIO_LINES[sayRef.current].fallbackDurationMs;
    const id = window.setTimeout(() => setHint(true), delay);
    return () => window.clearTimeout(id);
  }, [game, retold]);

  const handleTap = (target: FleaTarget, api: WorldMapBaseRenderApi) => {
    window.clearTimeout(welcomeRef.current);
    const previous = gameRef.current;
    const { at, stand } = FLEA_TARGETS[target];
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
      config={WORLD_MAP_REGISTRY.flea_market}
      obstacles={FLEA_OBSTACLES}
      visible={visible}
      weather={weather}
      avatarStyle={avatarStyle}
      avatarPoseRef={avatarPoseRef}
      teleportRequest={teleportRequest}
      walkSpeed={3.2}
      onExploreObject={onExploreObject}
    >
      {(api) => {
        const target = (id: FleaTarget, children?: ReactNode) => (
          <Target {...FLEA_TARGETS[id]} id={id} shake={wrong?.target === id ? wrong.seq : 0} onTap={(t) => handleTap(t, api)}>
            {children}
          </Target>
        );
        const person = (id: Speaker, name: string) => (
          <>
            <StylizedHumanoid {...LOOKS[id]} position={FLEA_TARGETS[id].at} scale={SCALE} waveTimerRef={waves[id]} />
            {target(id, <NamePlate name={name} />)}
          </>
        );
        return (
          <group name="Biome_FleaMarket">
            <FleaGround onGroundClick={api.onGroundWalkClick} />

            {person('seller', 'Gus')}
            {person('artisan', 'Mia')}

            {/* each step done shows on the market: the clock ticks, the record turns */}
            {target(
              'clock',
              <>
                <FleaProp kind="clockStall" />
                {hasDone(game, 'clock') && <Pendulum />}
                <StallSign text="ANTIQUES" color="#b91c1c" position={[0, 2.5, 0.75]} />
              </>,
            )}
            {target(
              'vase',
              <>
                <FleaProp kind="potteryStall" />
                <StallSign text="HANDMADE" color="#0e7490" position={[0, 2.5, 0.75]} />
              </>,
            )}
            {target(
              'record',
              <>
                <FleaProp kind="recordStall" />
                <SpinningRecord playing={hasDone(game, 'record')} />
                <StallSign text="WOODEN" color="#b45309" position={[0, 2.5, 0.75]} />
              </>,
            )}
            {target(
              'camera',
              <>
                <FleaProp kind="cameraTable" />
                <StallSign text={hasDone(game, 'discount') ? 'SILVER $10' : 'SILVER $20'} color="#475569" width={0.8} position={[0, 1.45, 0.2]} />
              </>,
            )}
            {target('discount', <AnswerCard id="discount" lines={['Can I have', 'a discount?']} />)}
            {target('pay', <AnswerCard id="pay" lines={["OK, I'll pay", 'twenty.']} />)}

            {hint && next && <HintMarker {...FLEA_TARGETS[next]} />}

            <PortalTrigger
              {...FLEA_EXIT}
              color="#f59e0b"
              avatarPoseRef={avatarPoseRef}
              enableProximity
              onEnter={() => onTravelToMap('town', { ...FLEA_TOWN_RETURN })}
            />
          </group>
        );
      }}
    </WorldMapBase>
  );
});

export default FleaMarketMap;
