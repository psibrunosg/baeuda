import { memo, useEffect, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import { CAVERN_AUDIO_LINES } from '../../content/speech/cavern';
import {
  expectedTarget,
  INITIAL,
  isDone,
  isRepeatTap,
  tap,
  voiceResult,
  type CavernState,
  type CavernTarget,
  type VoiceOutcome,
} from '../../domain/cavernEcho';
import type { AvatarStyle, SpeechKey, WorldMapId } from '../../domain/types';
import { playRewardFanfare } from '../../services/soundEngine';
import { startVoiceCapture, type VoiceCaptureHandle } from '../../services/voiceCapture';
import { CAVERN_EXIT, CAVERN_OBSTACLES, CAVERN_RIVER, CAVERN_TARGETS } from '../cavernLayout';
import { MOUNTAIN_CAVE_MOUTH } from '../mountainLayout';
import { PortalTrigger } from '../PortalTrigger';
import { WorldMapBase, type WorldMapBaseRenderApi } from '../WorldMapBase';
import { WORLD_MAP_REGISTRY, type AvatarPose } from '../worldNavigation';
import { HintMarker } from './bakeryProps';
import {
  CavernGround,
  CavernMood,
  CavernWalls,
  CrystalCluster,
  EchoWall,
  EntranceArch,
  Geologist,
  HidingRock,
  MinerLantern,
  OldChest,
  River,
} from './cavernProps';
import { Target } from './InteriorTarget';

const HINT_MS = 5000;
const WELCOME_MS = 600;
/** A new line replaces the one playing, so the closing line waits for the whole echo. */
const DONE_DELAY_MS = CAVERN_AUDIO_LINES.cavern_echo.fallbackDurationMs + 600;

export interface CavernBiomeMapProps {
  visible: boolean;
  avatarStyle?: AvatarStyle;
  avatarPoseRef?: MutableRefObject<AvatarPose>;
  teleportRequest?: { x: number; z: number; yaw: number; seq: number } | null;
  /** Receives every spoken line, `cavern_done` last: the app turns that one into the reward. */
  onExploreObject?: (key: SpeechKey) => void;
  onTravelToMap: (target: WorldMapId, spawn?: AvatarPose) => void;
}

export const CavernBiomeMap = memo(function CavernBiomeMap({
  visible,
  avatarStyle,
  avatarPoseRef,
  teleportRequest,
  onExploreObject,
  onTravelToMap,
}: CavernBiomeMapProps) {
  const [game, setGame] = useState<CavernState>(INITIAL);
  const [hint, setHint] = useState(false);
  const [wrong, setWrong] = useState<{ target: CavernTarget; seq: number } | null>(null);
  const [listening, setListening] = useState(false);
  const [echoing, setEchoing] = useState(false);
  // Taps read the ref so two quick taps never act on the same stale state.
  const gameRef = useRef(game);
  const waveRef = useRef(0);
  const welcomeRef = useRef(0);
  const doneRef = useRef(0);
  const voiceRef = useRef<{ token: number; handle: VoiceCaptureHandle | null }>({ token: 0, handle: null });
  const lastTapRef = useRef<{ target: CavernTarget; at: number } | null>(null);
  const speechEndRef = useRef(0);
  const exploreRef = useRef(onExploreObject);
  exploreRef.current = onExploreObject;

  /** Notes how long a line lasts, so the microphone does not take it for the learner. */
  const speaking = (key: SpeechKey) => {
    const line = CAVERN_AUDIO_LINES[key as keyof typeof CAVERN_AUDIO_LINES];
    speechEndRef.current = performance.now() + line.fallbackDurationMs;
  };

  const stopListening = () => {
    voiceRef.current.token += 1;
    voiceRef.current.handle?.stop();
    voiceRef.current.handle = null;
    setListening(false);
  };

  useEffect(() => {
    welcomeRef.current = window.setTimeout(() => {
      waveRef.current = 1.6;
      speaking('cavern_welcome');
      exploreRef.current?.('cavern_welcome');
    }, WELCOME_MS);
    return () => {
      window.clearTimeout(welcomeRef.current);
      stopListening();
      // Leaving while the echo still plays must not lose the reward.
      if (doneRef.current) {
        window.clearTimeout(doneRef.current);
        doneRef.current = 0;
        exploreRef.current?.('cavern_done');
      }
    };
    // Once per visit; only refs and state setters are read.
  }, []);

  useEffect(() => {
    if (!visible) stopListening();
  }, [visible]);

  // Panels are HTML over a still-mounted map, and a hidden tab freezes the capture timeout: both end the attempt.
  useEffect(() => {
    if (!listening) return;
    const onPointer = (e: PointerEvent) => {
      if (!(e.target instanceof HTMLCanvasElement)) stopListening();
    };
    const onHide = () => {
      if (document.hidden) stopListening();
    };
    window.addEventListener('pointerdown', onPointer, true);
    document.addEventListener('visibilitychange', onHide);
    return () => {
      window.removeEventListener('pointerdown', onPointer, true);
      document.removeEventListener('visibilitychange', onHide);
    };
  }, [listening]);

  // keyed on the step: opening the microphone and wrong taps do not restart the wait
  useEffect(() => {
    setHint(false);
    const id = window.setTimeout(() => setHint(true), HINT_MS);
    return () => window.clearTimeout(id);
  }, [game.step]);

  const commit = (state: CavernState) => {
    gameRef.current = state;
    setGame(state);
  };

  /** The cave answers, then the closing line. */
  const finish = (explore: WorldMapBaseRenderApi['onTriggerExplore']) => {
    const [x, , z] = CAVERN_TARGETS.echo.at;
    setEchoing(true);
    explore('cavern_echo', [x, 0.02, z]);
    doneRef.current = window.setTimeout(() => {
      doneRef.current = 0;
      setEchoing(false);
      waveRef.current = 2.8;
      exploreRef.current?.('cavern_done');
      playRewardFanfare();
    }, DONE_DELAY_MS);
  };

  const listen = async (explore: WorldMapBaseRenderApi['onTriggerExplore']) => {
    const { token } = voiceRef.current;
    setListening(true);
    const hear = (outcome: VoiceOutcome) => {
      if (voiceRef.current.token !== token) return;
      stopListening();
      const result = voiceResult(gameRef.current, outcome);
      commit(result.state);
      if (isDone(result.state)) finish(explore);
      else {
        speaking(result.say);
        exploreRef.current?.(result.say);
      }
    };
    const wait = Math.max(0, speechEndRef.current - performance.now());
    await new Promise((resolve) => window.setTimeout(resolve, wait));
    if (voiceRef.current.token !== token) return;
    const handle = await startVoiceCapture({
      onLevel: () => {},
      onDetected: () => hear('detected'),
      onUnavailable: () => hear('unavailable'),
      onTimeout: () => hear('timeout'),
    });
    // the permission prompt can outlive the visit, or the attempt
    if (voiceRef.current.token !== token) handle.stop();
    else voiceRef.current.handle = handle;
  };

  const handleTap = (target: CavernTarget, explore: WorldMapBaseRenderApi['onTriggerExplore']) => {
    if (doneRef.current) return; // the echo and the closing line are still to be said
    window.clearTimeout(welcomeRef.current);
    const previous = gameRef.current;
    const now = performance.now();
    if (isRepeatTap(lastTapRef.current, target, previous, now)) return;
    lastTapRef.current = { target, at: now };
    // any tap ends the attempt: the line it plays would reach the microphone
    stopListening();
    const crossed = (avatarPoseRef?.current.z ?? -Infinity) < CAVERN_RIVER.z;
    const result = tap(previous, target, crossed);
    commit(result.state);
    if (result.wrong) {
      setWrong((w) => ({ target, seq: (w?.seq ?? 0) + 1 }));
      setHint(true);
    } else if (result.state !== previous) {
      setWrong(null);
    }
    waveRef.current = 1.6;
    if (result.listen) void listen(explore);
    else if (!isDone(previous) && isDone(result.state)) finish(explore);
    else if (result.say) {
      const [x, , z] = CAVERN_TARGETS[target].at;
      speaking(result.say);
      explore(result.say, [x, 0.02, z]);
    }
  };

  const expected = expectedTarget(game);

  return (
    <WorldMapBase
      config={WORLD_MAP_REGISTRY.cavern}
      obstacles={CAVERN_OBSTACLES}
      visible={visible}
      avatarStyle={avatarStyle}
      avatarPoseRef={avatarPoseRef}
      teleportRequest={teleportRequest}
      walkSpeed={2.8}
      onExploreObject={onExploreObject}
    >
      {({ onGroundWalkClick, onTriggerExplore }) => {
        const target = (id: CavernTarget, children: ReactNode) => (
          <Target
            {...CAVERN_TARGETS[id]}
            id={id}
            // the geologist stays still: a wobble would swing her out of her box
            shake={wrong?.target === id && id !== 'geologist' ? wrong.seq : 0}
            onTap={(t) => handleTap(t, onTriggerExplore)}
          >
            {children}
          </Target>
        );
        return (
          <group name="Biome_Cavern">
            <CavernMood lit={game.step >= 1} />
            <CavernGround onClick={onGroundWalkClick} />
            <River />
            <CavernWalls />
            <EntranceArch />
            <HidingRock />

            {target('lantern', <MinerLantern />)}
            {/* offset towards the bridge: half under the deck edge */}
            {target('blue', <CrystalCluster color="blue" position={[-0.25, 0, 0]} scale={1.05} />)}
            {target('purple', <CrystalCluster color="purple" scale={1.35} />)}
            {target('green', <OldChest />)}
            {target('red', <CrystalCluster color="red" scale={1.3} />)}
            {target('echo', <EchoWall active={listening || echoing} />)}
            {target('geologist', <Geologist waveRef={waveRef} />)}

            {hint && expected && <HintMarker {...CAVERN_TARGETS[expected]} />}

            {/* Mat and way out of the cave */}
            <mesh position={[0, 0.02, CAVERN_EXIT.position[2]]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <planeGeometry args={[1.4, 0.9]} />
              <meshStandardMaterial color="#8a6d3b" roughness={1} />
            </mesh>
            <PortalTrigger
              {...CAVERN_EXIT}
              color="#fbbf24"
              avatarPoseRef={avatarPoseRef}
              enableProximity
              onEnter={() => onTravelToMap('mountain', { ...MOUNTAIN_CAVE_MOUTH.returnSpawn })}
            />
          </group>
        );
      }}
    </WorldMapBase>
  );
});

export default CavernBiomeMap;
