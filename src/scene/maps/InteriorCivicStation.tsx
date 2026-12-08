import { memo, useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import {
  expectedTarget,
  INITIAL,
  isRepeatTap,
  reached,
  tap,
  type CivicState,
  type CivicTarget,
} from '../../domain/civicStationVisit';
import type { AvatarStyle, SpeechKey, WorldMapId } from '../../domain/types';
import { playRewardFanfare } from '../../services/soundEngine';
import { getCafeTextures } from '../cafeTextures';
import { CIVIC_EXIT, CIVIC_OBSTACLES, CIVIC_TARGETS, CIVIC_TOWN_RETURN } from '../civicStationLayout';
import { PortalTrigger } from '../PortalTrigger';
import { StylizedHumanoid } from '../StylizedCharacters';
import { WorldMapBase, type WorldMapBaseRenderApi } from '../WorldMapBase';
import { WORLD_MAP_REGISTRY, type AvatarPose } from '../worldNavigation';
import { HintMarker } from './bakeryProps';
import {
  CivicProp,
  DirectionArrow,
  FireTruck,
  Hydrant,
  LostBackpack,
  Radio,
  StationPlants,
  TrafficCone,
  WallMap,
} from './civicStationProps';
import { Target } from './InteriorTarget';

const HINT_MS = 5000;
const WELCOME_MS = 600;

export interface InteriorCivicStationProps {
  visible: boolean;
  avatarStyle?: AvatarStyle;
  avatarPoseRef?: MutableRefObject<AvatarPose>;
  teleportRequest?: { x: number; z: number; yaw: number; seq: number } | null;
  onExploreObject?: (key: SpeechKey) => void;
  onTravelToMap: (target: WorldMapId, spawn?: AvatarPose) => void;
}

export const InteriorCivicStation = memo(function InteriorCivicStation({
  visible,
  avatarStyle,
  avatarPoseRef,
  teleportRequest,
  onExploreObject,
  onTravelToMap,
}: InteriorCivicStationProps) {
  const textures = useMemo(() => getCafeTextures(), []);

  const [game, setGame] = useState<CivicState>(INITIAL);
  const [hint, setHint] = useState(false);
  const [wrong, setWrong] = useState<{ target: CivicTarget; seq: number } | null>(null);
  // Taps read the ref so two quick taps never act on the same stale state.
  const gameRef = useRef(game);
  const samWaveRef = useRef(0);
  const rosaWaveRef = useRef(0);
  const welcomeRef = useRef(0);
  const lastTapRef = useRef<{ target: CivicTarget; at: number } | null>(null);
  const exploreRef = useRef(onExploreObject);
  exploreRef.current = onExploreObject;

  useEffect(() => {
    welcomeRef.current = window.setTimeout(() => {
      samWaveRef.current = 1.6;
      exploreRef.current?.('civic_welcome');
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

  const handleTap = (target: CivicTarget, explore: WorldMapBaseRenderApi['onTriggerExplore']) => {
    window.clearTimeout(welcomeRef.current);
    const previous = gameRef.current;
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
    }
    const finished = !wasDone && expectedTarget(result.state) === null;
    const [x, y, z] = CIVIC_TARGETS[target].at;
    // the waving one is the voice of the line
    (result.say.startsWith('civic_rosa_') ? rosaWaveRef : samWaveRef).current = finished ? 2.8 : 1.6;
    explore(result.say, [x, y + 0.02, z]);
    if (finished) playRewardFanfare();
  };

  // Once done, the hint points at Sam, who repeats the goodbye.
  const marked = expectedTarget(game) ?? 'sam';

  return (
    <WorldMapBase
      config={WORLD_MAP_REGISTRY.civic_station}
      obstacles={CIVIC_OBSTACLES}
      visible={visible}
      avatarStyle={avatarStyle}
      avatarPoseRef={avatarPoseRef}
      teleportRequest={teleportRequest}
      walkSpeed={2.8}
      onExploreObject={onExploreObject}
    >
      {({ onGroundWalkClick, onTriggerExplore }) => {
        const target = (id: CivicTarget, children?: ReactNode) => (
          <Target
            {...CIVIC_TARGETS[id]}
            id={id}
            shake={wrong?.target === id ? wrong.seq : 0}
            onTap={(t) => handleTap(t, onTriggerExplore)}
          >
            {children}
          </Target>
        );
        return (
          <group name="Interior_CivicStation">
            {/* Garage floor with a yellow bay line under the truck */}
            <mesh position={[0, 0, 1.3]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow onClick={onGroundWalkClick}>
              <planeGeometry args={[7, 7.4]} />
              <meshStandardMaterial color="#cbd5e1" map={textures.marbleColor} bumpMap={textures.marbleBump} bumpScale={0.006} roughness={0.6} />
            </mesh>
            <mesh position={[2.15, 0.006, -0.1]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <ringGeometry args={[0.72, 0.8, 4, 1, Math.PI / 4]} />
              <meshStandardMaterial color="#facc15" roughness={0.9} />
            </mesh>

            {/* Brick back wall and low navy side walls */}
            <mesh position={[0, 1.3, -2.3]} receiveShadow>
              <boxGeometry args={[7.3, 2.6, 0.2]} />
              <meshStandardMaterial color="#e7b7a3" map={textures.brickColor} bumpMap={textures.brickBump} bumpScale={0.01} roughness={0.9} />
            </mesh>
            {[-3.55, 3.55].map((x) => (
              <mesh key={x} position={[x, 0.55, 1.2]} castShadow receiveShadow>
                <boxGeometry args={[0.2, 1.1, 7.2]} />
                <meshStandardMaterial color="#1e3a8a" bumpMap={textures.plasterBump} bumpScale={0.01} roughness={0.9} />
              </mesh>
            ))}

            <CivicProp kind="furniture" />
            <StationPlants />

            <StylizedHumanoid
              position={CIVIC_TARGETS.sam.at}
              scale={1.3}
              shirtColor="#1e3a8a"
              collarColor="#f8fafc"
              skinColor="#c68863"
              hairColor="#3f2a1d"
              hat="cap"
              hatColor="#0f172a"
              waveTimerRef={samWaveRef}
              blinkOffset={1.7}
            />
            {target('sam')}
            <StylizedHumanoid
              position={CIVIC_TARGETS.rosa.at}
              scale={1.3}
              shirtColor="#dc2626"
              collarColor="#facc15"
              skinColor="#8d5a3b"
              hairColor="#1c1917"
              hat="hardhat"
              hatColor="#facc15"
              waveTimerRef={rosaWaveRef}
              blinkOffset={0.6}
            />
            {target('rosa')}

            {target('backpack', <LostBackpack found={reached(game, 'backpack')} />)}
            {target('umbrella', <CivicProp kind="umbrella" gloss />)}
            {target('address', <WallMap pinned={reached(game, 'address')} />)}
            {target('left', <DirectionArrow dir="left" chosen={reached(game, 'left')} />)}
            {target('straight', <DirectionArrow dir="straight" chosen={reached(game, 'straight')} />)}
            {target('right', <DirectionArrow dir="right" chosen={reached(game, 'right')} />)}
            {target('hydrant', <Hydrant open={reached(game, 'hydrant')} />)}
            {target('cone', <TrafficCone placed={reached(game, 'cone')} />)}
            {target('radio', <Radio called={reached(game, 'radio')} />)}
            {target('truck', <FireTruck lightsOn={reached(game, 'truck')} />)}

            {hint && <HintMarker {...CIVIC_TARGETS[marked]} />}

            {/* Doormat and exit back to the street */}
            <mesh position={[0, 0.015, CIVIC_EXIT.position[2]]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <planeGeometry args={[1.4, 0.9]} />
              <meshStandardMaterial color="#7f1d1d" roughness={1} />
            </mesh>
            <PortalTrigger
              {...CIVIC_EXIT}
              color="#fbbf24"
              avatarPoseRef={avatarPoseRef}
              enableProximity
              onEnter={() => onTravelToMap('town', { ...CIVIC_TOWN_RETURN })}
            />
          </group>
        );
      }}
    </WorldMapBase>
  );
});

export default InteriorCivicStation;
