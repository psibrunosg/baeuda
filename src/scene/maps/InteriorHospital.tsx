import { memo, useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import {
  expectedTarget,
  INITIAL,
  isRepeatTap,
  progress,
  tap,
  type HospitalState,
  type HospitalTarget,
} from '../../domain/hospitalVisit';
import type { AvatarStyle, SpeechKey, WorldMapId } from '../../domain/types';
import { playRewardFanfare } from '../../services/soundEngine';
import { getCafeTextures } from '../cafeTextures';
import { HOSPITAL_EXIT, HOSPITAL_OBSTACLES, HOSPITAL_TARGETS, HOSPITAL_TOWN_RETURN } from '../hospitalLayout';
import { PortalTrigger } from '../PortalTrigger';
import { WorldMapBase, type WorldMapBaseRenderApi } from '../WorldMapBase';
import { WORLD_MAP_REGISTRY, type AvatarPose } from '../worldNavigation';
import { HintMarker } from './bakeryProps';
import {
  BigItem,
  Couch,
  Decor,
  Desk,
  Doctor,
  DoctorDesk,
  ExamCart,
  FloorTiles,
  SHELF_X,
  WallShelf,
  WaterTable,
} from './hospitalProps';
import { Target } from './InteriorTarget';

const HINT_MS = 5000;
const WELCOME_MS = 600;

export interface InteriorHospitalProps {
  visible: boolean;
  avatarStyle?: AvatarStyle;
  avatarPoseRef?: MutableRefObject<AvatarPose>;
  teleportRequest?: { x: number; z: number; yaw: number; seq: number } | null;
  /** Receives every spoken line, `hospital_done` last: the app turns that one into the reward. */
  onExploreObject?: (key: SpeechKey) => void;
  onTravelToMap: (target: WorldMapId, spawn?: AvatarPose) => void;
}

export const InteriorHospital = memo(function InteriorHospital({
  visible,
  avatarStyle,
  avatarPoseRef,
  teleportRequest,
  onExploreObject,
  onTravelToMap,
}: InteriorHospitalProps) {
  const textures = useMemo(() => getCafeTextures(), []);

  const [game, setGame] = useState<HospitalState>(INITIAL);
  const [hint, setHint] = useState(false);
  const [wrong, setWrong] = useState<{ target: HospitalTarget; seq: number } | null>(null);
  // Taps read the ref so two quick taps never act on the same stale state.
  const gameRef = useRef(game);
  const waveRef = useRef(0);
  const welcomeRef = useRef(0);
  const lastTapRef = useRef<{ target: HospitalTarget; at: number } | null>(null);
  const exploreRef = useRef(onExploreObject);
  exploreRef.current = onExploreObject;

  useEffect(() => {
    welcomeRef.current = window.setTimeout(() => {
      waveRef.current = 1.6;
      exploreRef.current?.('hospital_welcome');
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

  const handleTap = (target: HospitalTarget, explore: WorldMapBaseRenderApi['onTriggerExplore']) => {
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
    } else if (result.state !== previous) {
      setWrong(null);
    }
    const finished = !wasDone && expectedTarget(result.state) === null;
    const [x, y, z] = HOSPITAL_TARGETS[target].at;
    waveRef.current = finished ? 2.8 : 1.6;
    explore(result.say, [x, y + 0.02, z]);
    if (finished) playRewardFanfare();
  };

  const marked = expectedTarget(game);
  const shown = progress(game);

  return (
    <WorldMapBase
      config={WORLD_MAP_REGISTRY.interior_hospital}
      obstacles={HOSPITAL_OBSTACLES}
      visible={visible}
      avatarStyle={avatarStyle}
      avatarPoseRef={avatarPoseRef}
      teleportRequest={teleportRequest}
      walkSpeed={2.8}
      onExploreObject={onExploreObject}
    >
      {({ onGroundWalkClick, onTriggerExplore }) => {
        const target = (id: HospitalTarget, children?: ReactNode) => (
          <Target
            {...HOSPITAL_TARGETS[id]}
            id={id}
            // the doctor stays still: a wobble would swing her out of her box
            shake={wrong?.target === id && id !== 'doctor' ? wrong.seq : 0}
            onTap={(t) => handleTap(t, onTriggerExplore)}
          >
            {children}
          </Target>
        );
        return (
          <group name="Interior_Hospital">
            <FloorTiles onClick={onGroundWalkClick} />

            {/* Back wall with a teal band, and low side walls */}
            <mesh position={[0, 1.3, -3.4]} receiveShadow>
              <boxGeometry args={[11.9, 2.6, 0.2]} />
              <meshStandardMaterial color="#f1f5f4" bumpMap={textures.plasterBump} bumpScale={0.012} roughness={0.9} />
            </mesh>
            <mesh position={[0, 0.2, -3.29]}>
              <boxGeometry args={[11.7, 0.4, 0.02]} />
              <meshStandardMaterial color="#0d9488" roughness={0.8} />
            </mesh>
            {[-5.75, 5.75].map((x) => (
              <mesh key={x} position={[x, 0.45, 0.4]} castShadow receiveShadow>
                <boxGeometry args={[0.2, 0.9, 7.8]} />
                <meshStandardMaterial color="#e5e7eb" bumpMap={textures.plasterBump} bumpScale={0.01} roughness={0.88} />
              </mesh>
            ))}

            <Desk />
            <ExamCart />
            <WaterTable />
            <Couch watered={shown.watered} rested={shown.rested} />
            <WallShelf x={SHELF_X.head} />
            <WallShelf x={SHELF_X.stomach} />
            <WallShelf x={SHELF_X.arm} />
            <Decor />

            {/* A target stays while its item is away, so the tap still repeats the request */}
            {target('thermometer', <BigItem item="thermometer" visible={!shown.checked} />)}
            {target('head', <BigItem item="head" visible />)}
            {target('stethoscope', <BigItem item="stethoscope" visible />)}
            {target('stomach', <BigItem item="stomach" visible />)}
            {target('arm', <BigItem item="arm" visible />)}
            {target('water', <BigItem item="water" visible={!shown.watered} />)}
            {target('bed')}
            {target(
              'doctor',
              <>
                <DoctorDesk />
                <Doctor waveRef={waveRef} />
              </>,
            )}

            {hint && marked && <HintMarker {...HOSPITAL_TARGETS[marked]} />}

            {/* Doormat and exit back to the street */}
            <mesh position={[0, 0.02, HOSPITAL_EXIT.position[2]]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <planeGeometry args={[1.4, 0.9]} />
              <meshStandardMaterial color="#334155" roughness={1} />
            </mesh>
            <PortalTrigger
              {...HOSPITAL_EXIT}
              color="#2dd4bf"
              avatarPoseRef={avatarPoseRef}
              enableProximity
              onEnter={() => onTravelToMap('town', { ...HOSPITAL_TOWN_RETURN })}
            />
          </group>
        );
      }}
    </WorldMapBase>
  );
});

export default InteriorHospital;
