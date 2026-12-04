import { memo, useEffect, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import {
  currentWaste,
  expectedTarget,
  INITIAL,
  isRepeatTap,
  tap,
  type EcoState,
  type EcoTarget,
} from '../../domain/ecoParkVisit';
import type { AvatarStyle, SpeechKey, WorldMapId } from '../../domain/types';
import { playRewardFanfare } from '../../services/soundEngine';
import { ECO_BINS, ECO_EXIT, ECO_OBSTACLES, ECO_PARK_TOWN_RETURN, ECO_TARGETS, ecoParkBlocked } from '../ecoParkLayout';
import { EcoParkGround, EcoProp, FloatingWaste, Garden, RecycleBin, SolarPanel, WindTurbine } from '../ecoParkProps';
import { PortalTrigger } from '../PortalTrigger';
import { StylizedHumanoid } from '../StylizedCharacters';
import { WorldMapBase, type WorldMapBaseRenderApi } from '../WorldMapBase';
import { WORLD_MAP_REGISTRY, type AvatarPose } from '../worldNavigation';
import { HintMarker } from './bakeryProps';
import { Target } from './InteriorTarget';

const HINT_MS = 5000;
const WELCOME_MS = 600;

export interface EcoParkMapProps {
  visible: boolean;
  weather?: 'sunny' | 'rainy';
  avatarStyle?: AvatarStyle;
  avatarPoseRef?: MutableRefObject<AvatarPose>;
  teleportRequest?: { x: number; z: number; yaw: number; seq: number } | null;
  onExploreObject?: (key: SpeechKey) => void;
  onTravelToMap: (target: WorldMapId, spawn?: AvatarPose) => void;
}

export const EcoParkMap = memo(function EcoParkMap({
  visible,
  weather = 'sunny',
  avatarStyle,
  avatarPoseRef,
  teleportRequest,
  onExploreObject,
  onTravelToMap,
}: EcoParkMapProps) {
  const [game, setGame] = useState<EcoState>(INITIAL);
  const [hint, setHint] = useState(false);
  const [wrong, setWrong] = useState<{ target: EcoTarget; seq: number } | null>(null);
  // Taps read the ref so two quick taps never act on the same stale state.
  const gameRef = useRef(game);
  const waveRef = useRef(0);
  const welcomeRef = useRef(0);
  const lastTapRef = useRef<{ target: EcoTarget; at: number } | null>(null);
  const exploreRef = useRef(onExploreObject);
  exploreRef.current = onExploreObject;

  useEffect(() => {
    welcomeRef.current = window.setTimeout(() => {
      waveRef.current = 1.6;
      exploreRef.current?.('eco_welcome');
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

  const handleTap = (target: EcoTarget, api: WorldMapBaseRenderApi) => {
    window.clearTimeout(welcomeRef.current);
    const previous = gameRef.current;
    const { at, stand } = ECO_TARGETS[target];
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
      setWrong(null);
    }
    const finished = !wasDone && expectedTarget(result.state) === null;
    waveRef.current = finished ? 2.8 : 1.6;
    api.onTriggerExplore(result.say, [at[0], 0.08, at[2]]);
    if (finished) playRewardFanfare();
  };

  const marked = expectedTarget(game);
  const waste = currentWaste(game);
  const done = marked === null;

  return (
    <WorldMapBase
      config={WORLD_MAP_REGISTRY.eco_park}
      obstacles={ECO_OBSTACLES}
      customBlocker={ecoParkBlocked}
      visible={visible}
      weather={weather}
      avatarStyle={avatarStyle}
      avatarPoseRef={avatarPoseRef}
      teleportRequest={teleportRequest}
      walkSpeed={3.2}
      onExploreObject={onExploreObject}
    >
      {(api) => {
        const target = (id: EcoTarget, children?: ReactNode) => (
          <Target key={id} {...ECO_TARGETS[id]} id={id} shake={wrong?.target === id ? wrong.seq : 0} onTap={(t) => handleTap(t, api)}>
            {children}
          </Target>
        );
        return (
          <group name="Biome_Eco_Park">
            <EcoParkGround onGroundClick={api.onGroundWalkClick} bloom={done} />

            {/* The environmental educator */}
            <StylizedHumanoid
              position={ECO_TARGETS.educator.at}
              scale={1.3}
              shirtColor="#15803d"
              collarColor="#fef3c7"
              skinColor="#c68a64"
              hat="sunhat"
              hatColor="#65a30d"
              glasses
              waveTimerRef={waveRef}
              blinkOffset={3}
            />
            {target('educator')}

            {ECO_BINS.map((id) => target(id, <RecycleBin kind={id} />))}
            {waste && <FloatingWaste kind={waste} />}
            {target('turbine', <WindTurbine />)}
            {target('panel', <SolarPanel />)}
            {target('garden', <Garden watered={done} />)}
            {target('can', <EcoProp kind="can" />)}
            {target('composter', <EcoProp kind="composter" />)}

            {hint && marked && <HintMarker {...ECO_TARGETS[marked]} />}

            <PortalTrigger
              {...ECO_EXIT}
              color="#22c55e"
              avatarPoseRef={avatarPoseRef}
              enableProximity
              onEnter={() => onTravelToMap('town', { ...ECO_PARK_TOWN_RETURN })}
            />
          </group>
        );
      }}
    </WorldMapBase>
  );
});

export default EcoParkMap;
