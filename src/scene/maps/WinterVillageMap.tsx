import { memo, useEffect, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import type * as THREE from 'three';
import { WINTER_AUDIO_LINES, type WinterSpeechKey } from '../../content/speech/winterVillage';
import { expectedTarget, hasDone, INITIAL, isDone, isRepeatTap, tap, type WinterState, type WinterTarget } from '../../domain/winterVillage';
import type { AvatarStyle, SpeechKey, WorldMapId } from '../../domain/types';
import { playRewardFanfare } from '../../services/soundEngine';
import { useMapFrame } from '../mapVisibility';
import { PortalTrigger } from '../PortalTrigger';
import { StylizedHumanoid } from '../StylizedCharacters';
import { NamePlate } from '../townHallProps';
import { WINTER_EXIT, WINTER_LAKE, WINTER_MOUNTAIN_RETURN, WINTER_OBSTACLES, WINTER_TARGETS, winterBlocked } from '../winterLayout';
import { CocoaStall, GlovesBench, WinterGround, WinterProp } from '../winterProps';
import { WorldMapBase, type WorldMapBaseRenderApi } from '../WorldMapBase';
import { WORLD_MAP_REGISTRY, type AvatarPose } from '../worldNavigation';
import { HintMarker } from './bakeryProps';
import { Target } from './InteriorTarget';

const HINT_MS = 5000;
const WELCOME_MS = 600;
const SCALE = 1.3;

/** The skater's lap on the ice: an ellipse inside the lake, away from the shore. */
const LAP = { rx: WINTER_LAKE.size[0] / 2 - 0.9, rz: WINTER_LAKE.size[1] / 2 - 0.8, seconds: 14 };

/** A child gliding in laps on the frozen lake: scenery, not a target. */
function Skater() {
  const ref = useRef<THREE.Group>(null);
  useMapFrame(({ clock }) => {
    const g = ref.current;
    if (!g) return;
    const a = (clock.elapsedTime / LAP.seconds) * Math.PI * 2;
    g.position.set(WINTER_LAKE.at[0] + Math.cos(a) * LAP.rx, 0.04, WINTER_LAKE.at[1] + Math.sin(a) * LAP.rz);
    // facing along the lap: the character looks down +z at yaw 0
    g.rotation.y = Math.atan2(-Math.sin(a) * LAP.rx, Math.cos(a) * LAP.rz);
  });
  return (
    <group ref={ref}>
      <StylizedHumanoid shirtColor="#0ea5e9" hat="beanie" hatColor="#fb923c" hairColor="#292524" skinColor="#c68642" scale={0.95} blinkOffset={2.1} />
    </group>
  );
}

export interface WinterVillageMapProps {
  visible: boolean;
  avatarStyle?: AvatarStyle;
  avatarPoseRef?: MutableRefObject<AvatarPose>;
  teleportRequest?: { x: number; z: number; yaw: number; seq: number } | null;
  onExploreObject?: (key: SpeechKey) => void;
  onTravelToMap: (target: WorldMapId, spawn?: AvatarPose) => void;
}

export const WinterVillageMap = memo(function WinterVillageMap({
  visible,
  avatarStyle,
  avatarPoseRef,
  teleportRequest,
  onExploreObject,
  onTravelToMap,
}: WinterVillageMapProps) {
  const [game, setGame] = useState<WinterState>(INITIAL);
  const [hint, setHint] = useState(false);
  const [retold, setRetold] = useState(0);
  const [wrong, setWrong] = useState<{ target: WinterTarget; seq: number } | null>(null);
  // Taps read the ref so two quick taps never act on the same stale state.
  const gameRef = useRef(game);
  const sayRef = useRef<WinterSpeechKey>('winter_welcome');
  const waveRef = useRef(0);
  const welcomeRef = useRef(0);
  const lastTapRef = useRef<{ target: WinterTarget; at: number } | null>(null);
  const exploreRef = useRef(onExploreObject);
  exploreRef.current = onExploreObject;

  useEffect(() => {
    welcomeRef.current = window.setTimeout(() => {
      waveRef.current = 1.6;
      exploreRef.current?.('winter_welcome');
    }, WELCOME_MS);
    return () => window.clearTimeout(welcomeRef.current);
    // Once per visit; only refs are read.
  }, []);

  // `game` keeps its identity unless there is progress, so wrong taps do not restart the wait.
  // The hint waits for the last line to be heard to the end, also when it is asked again.
  useEffect(() => {
    setHint(false);
    const delay = HINT_MS + WINTER_AUDIO_LINES[sayRef.current].fallbackDurationMs;
    const id = window.setTimeout(() => setHint(true), delay);
    return () => window.clearTimeout(id);
  }, [game, retold]);

  const handleTap = (target: WinterTarget, api: WorldMapBaseRenderApi) => {
    window.clearTimeout(welcomeRef.current);
    const previous = gameRef.current;
    const { at, stand } = WINTER_TARGETS[target];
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
    waveRef.current = finished ? 2.8 : 1.6;
    api.onTriggerExplore(result.say, [at[0], 0.08, at[2]]);
    if (finished) playRewardFanfare();
  };

  const next = expectedTarget(game);

  return (
    <WorldMapBase
      config={WORLD_MAP_REGISTRY.winter_village}
      obstacles={WINTER_OBSTACLES}
      customBlocker={winterBlocked}
      visible={visible}
      avatarStyle={avatarStyle}
      avatarPoseRef={avatarPoseRef}
      teleportRequest={teleportRequest}
      walkSpeed={3.2}
      onExploreObject={onExploreObject}
    >
      {(api) => {
        const target = (id: WinterTarget, children?: ReactNode) => (
          <Target {...WINTER_TARGETS[id]} id={id} shake={wrong?.target === id ? wrong.seq : 0} onTap={(t) => handleTap(t, api)}>
            {children}
          </Target>
        );
        return (
          <group name="Biome_WinterVillage">
            <WinterGround onGroundClick={api.onGroundWalkClick} />
            <Skater />

            {/* Greta, the alpine guide: a warm parka and a beanie with a pompom */}
            <StylizedHumanoid
              position={WINTER_TARGETS.host.at}
              scale={SCALE}
              shirtColor="#b91c1c"
              hat="beanie"
              hatColor="#34d399"
              hairColor="#7c2d12"
              skinColor="#f1c7a3"
              waveTimerRef={waveRef}
            />
            {target('host', <NamePlate name="Greta" />)}

            {target('snowman', <WinterProp kind="snowman" />)}
            {target('gloves', <GlovesBench taken={hasDone(game, 'gloves')} />)}
            {target('skates', <WinterProp kind="skates" />)}
            {target('cocoa', <CocoaStall />)}
            {target('sled', <WinterProp kind="sled" />)}
            {target('lake')}

            {hint && next && <HintMarker {...WINTER_TARGETS[next]} />}

            <PortalTrigger
              {...WINTER_EXIT}
              color="#7dd3fc"
              avatarPoseRef={avatarPoseRef}
              enableProximity
              onEnter={() => onTravelToMap('mountain', { ...WINTER_MOUNTAIN_RETURN })}
            />
          </group>
        );
      }}
    </WorldMapBase>
  );
});

export default WinterVillageMap;
