import { memo, useEffect, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import {
  expectedTargets,
  INITIAL,
  isDone,
  isRepeatTap,
  tap,
  type MuseumState,
  type MuseumTarget,
} from '../../domain/museumVisit';
import type { AvatarStyle, SpeechKey, WorldMapId } from '../../domain/types';
import { playRewardFanfare } from '../../services/soundEngine';
import { MUSEUM_EXIT, MUSEUM_OBSTACLES, MUSEUM_TARGETS, MUSEUM_TOWN_RETURN } from '../museumLayout';
import { PortalTrigger } from '../PortalTrigger';
import { WorldMapBase, type WorldMapBaseRenderApi } from '../WorldMapBase';
import { WORLD_MAP_REGISTRY, type AvatarPose } from '../worldNavigation';
import { HintMarker } from './bakeryProps';
import { Target } from './InteriorTarget';
import { AudioGuide, Curator, Decor, GlassCase, MarbleFloor, MuseumProp, Painting, VelvetRopes } from './museumProps';

const HINT_MS = 5000;
const WELCOME_MS = 600;

export interface MuseumInteriorMapProps {
  visible: boolean;
  avatarStyle?: AvatarStyle;
  avatarPoseRef?: MutableRefObject<AvatarPose>;
  teleportRequest?: { x: number; z: number; yaw: number; seq: number } | null;
  /** Receives every spoken line, `museum_done` last: the app turns that one into the reward. */
  onExploreObject?: (key: SpeechKey) => void;
  onTravelToMap: (target: WorldMapId, spawn?: AvatarPose) => void;
}

export const MuseumInteriorMap = memo(function MuseumInteriorMap({
  visible,
  avatarStyle,
  avatarPoseRef,
  teleportRequest,
  onExploreObject,
  onTravelToMap,
}: MuseumInteriorMapProps) {
  const [game, setGame] = useState<MuseumState>(INITIAL);
  const [hint, setHint] = useState(false);
  const [wrong, setWrong] = useState<{ target: MuseumTarget; seq: number } | null>(null);
  // Taps read the ref so two quick taps never act on the same stale state.
  const gameRef = useRef(game);
  const waveRef = useRef(0);
  const welcomeRef = useRef(0);
  const lastTapRef = useRef<{ target: MuseumTarget; at: number } | null>(null);
  const exploreRef = useRef(onExploreObject);
  exploreRef.current = onExploreObject;

  useEffect(() => {
    welcomeRef.current = window.setTimeout(() => {
      waveRef.current = 1.6;
      exploreRef.current?.('museum_welcome');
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

  const handleTap = (target: MuseumTarget, explore: WorldMapBaseRenderApi['onTriggerExplore']) => {
    window.clearTimeout(welcomeRef.current);
    const previous = gameRef.current;
    const wasDone = isDone(previous);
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
    const finished = !wasDone && isDone(result.state);
    const [x, , z] = MUSEUM_TARGETS[target].at;
    waveRef.current = finished ? 2.8 : 1.6;
    explore(result.say, [x, 0.02, z]);
    if (finished) playRewardFanfare();
  };

  return (
    <WorldMapBase
      config={WORLD_MAP_REGISTRY.museum}
      obstacles={MUSEUM_OBSTACLES}
      visible={visible}
      avatarStyle={avatarStyle}
      avatarPoseRef={avatarPoseRef}
      teleportRequest={teleportRequest}
      walkSpeed={2.8}
      onExploreObject={onExploreObject}
    >
      {({ onGroundWalkClick, onTriggerExplore }) => {
        const target = (id: MuseumTarget, children: ReactNode) => (
          <Target
            {...MUSEUM_TARGETS[id]}
            id={id}
            // the curator stays still: a wobble would swing her out of her box
            shake={wrong?.target === id && id !== 'curator' ? wrong.seq : 0}
            onTap={(t) => handleTap(t, onTriggerExplore)}
          >
            {children}
          </Target>
        );
        return (
          <group name="Interior_Museum">
            <MarbleFloor onClick={onGroundWalkClick} />

            {/* Back wall with a wine band, and low side walls */}
            <mesh position={[0, 1.3, -3.4]} receiveShadow>
              <boxGeometry args={[11.9, 2.6, 0.2]} />
              <meshStandardMaterial color="#d9cdb8" roughness={0.9} />
            </mesh>
            <mesh position={[0, 0.2, -3.29]}>
              <boxGeometry args={[11.7, 0.4, 0.02]} />
              <meshStandardMaterial color="#7f1d1d" roughness={0.8} />
            </mesh>
            {[-5.75, 5.75].map((x) => (
              <mesh key={x} position={[x, 0.45, 0.4]} castShadow receiveShadow>
                <boxGeometry args={[0.2, 0.9, 7.8]} />
                <meshStandardMaterial color="#cfc3ac" roughness={0.88} />
              </mesh>
            ))}

            <Decor />
            <VelvetRopes />

            {target('guide', <AudioGuide playing={game.step >= 1} />)}
            {target(
              'vase',
              <>
                <MuseumProp kind="vasePlinth" />
                <MuseumProp kind="vase" position={[0, 0.65, 0]} />
                <GlassCase size={[0.7, 0.85, 0.6]} y={0.65} />
              </>,
            )}
            {target(
              'fossil',
              <>
                <MuseumProp kind="dinosaurPlinth" />
                <MuseumProp kind="dinosaur" position={[0, 0.35, 0]} scale={[1.05, 1.35, 1.3]} />
              </>,
            )}
            {target('sea', <Painting kind="sea" />)}
            {target('castle', <Painting kind="castle" />)}
            {target('curator', <Curator waveRef={waveRef} />)}

            {hint && expectedTargets(game).map((id) => <HintMarker key={id} {...MUSEUM_TARGETS[id]} />)}

            {/* Doormat and exit back to the street */}
            <mesh position={[0, 0.02, MUSEUM_EXIT.position[2]]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <planeGeometry args={[1.4, 0.9]} />
              <meshStandardMaterial color="#7f1d1d" roughness={1} />
            </mesh>
            <PortalTrigger
              {...MUSEUM_EXIT}
              color="#fbbf24"
              avatarPoseRef={avatarPoseRef}
              enableProximity
              onEnter={() => onTravelToMap('town', { ...MUSEUM_TOWN_RETURN })}
            />
          </group>
        );
      }}
    </WorldMapBase>
  );
});

export default MuseumInteriorMap;
