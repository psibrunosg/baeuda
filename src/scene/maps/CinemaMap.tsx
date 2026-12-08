import { memo, useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import { expectedTarget, INITIAL, isRepeatTap, progress, tap, type CinemaState, type CinemaTarget } from '../../domain/cinemaVisit';
import type { AvatarStyle, SpeechKey, WorldMapId } from '../../domain/types';
import { playRewardFanfare } from '../../services/soundEngine';
import { getCafeTextures } from '../cafeTextures';
import { CINEMA_EXIT, CINEMA_OBSTACLES, CINEMA_TARGETS, CINEMA_TOWN_RETURN } from '../cinemaLayout';
import { PortalTrigger } from '../PortalTrigger';
import { WorldMapBase, type WorldMapBaseRenderApi } from '../WorldMapBase';
import { WORLD_MAP_REGISTRY, type AvatarPose } from '../worldNavigation';
import { HintMarker } from './bakeryProps';
import { Target } from './InteriorTarget';
import { BoxOffice, CinemaWalls, MovieScreen, MySeat, Plant, PopcornCart, PosterStand, Projector, SeatRows, Usher } from './cinemaProps';

const PROJECTOR_AT = [5.0, 0, 1.5] as const;
const HINT_MS = 5000;
const WELCOME_MS = 600;

export interface CinemaMapProps {
  visible: boolean;
  avatarStyle?: AvatarStyle;
  avatarPoseRef?: MutableRefObject<AvatarPose>;
  teleportRequest?: { x: number; z: number; yaw: number; seq: number } | null;
  /** Receives every spoken line, `cinema_done` last: the app turns that one into the reward. */
  onExploreObject?: (key: SpeechKey) => void;
  onTravelToMap: (target: WorldMapId, spawn?: AvatarPose) => void;
}

export const CinemaMap = memo(function CinemaMap({
  visible,
  avatarStyle,
  avatarPoseRef,
  teleportRequest,
  onExploreObject,
  onTravelToMap,
}: CinemaMapProps) {
  const textures = useMemo(() => getCafeTextures(), []);

  const [game, setGame] = useState<CinemaState>(INITIAL);
  const [hint, setHint] = useState(false);
  const [wrong, setWrong] = useState<{ target: CinemaTarget; seq: number } | null>(null);
  // Taps read the ref so two quick taps never act on the same stale state.
  const gameRef = useRef(game);
  const waveRef = useRef(0);
  const welcomeRef = useRef(0);
  const lastTapRef = useRef<{ target: CinemaTarget; at: number } | null>(null);
  const exploreRef = useRef(onExploreObject);
  exploreRef.current = onExploreObject;

  useEffect(() => {
    welcomeRef.current = window.setTimeout(() => {
      waveRef.current = 1.6;
      exploreRef.current?.('cinema_welcome');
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

  const handleTap = (target: CinemaTarget, explore: WorldMapBaseRenderApi['onTriggerExplore']) => {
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
    const [x, y, z] = CINEMA_TARGETS[target].at;
    waveRef.current = finished ? 2.8 : 1.6;
    explore(result.say, [x, y + 0.02, z]);
    if (finished) playRewardFanfare();
  };

  const marked = expectedTarget(game);
  const shown = progress(game);

  return (
    <WorldMapBase
      config={WORLD_MAP_REGISTRY.cinema}
      obstacles={CINEMA_OBSTACLES}
      visible={visible}
      avatarStyle={avatarStyle}
      avatarPoseRef={avatarPoseRef}
      teleportRequest={teleportRequest}
      walkSpeed={2.8}
      onExploreObject={onExploreObject}
    >
      {({ onGroundWalkClick, onTriggerExplore }) => {
        const target = (id: CinemaTarget, children: ReactNode) => (
          <Target
            {...CINEMA_TARGETS[id]}
            id={id}
            // Sam stays still: a wobble would swing him out of his box
            shake={wrong?.target === id && id !== 'usher' ? wrong.seq : 0}
            onTap={(t) => handleTap(t, onTriggerExplore)}
          >
            {children}
          </Target>
        );
        return (
          <group name="Interior_Cinema">
            {/* Marble floor in the foyer (west), red carpet in the auditorium (east) */}
            <mesh position={[-2.775, 0, 0.4]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow onClick={onGroundWalkClick}>
              <planeGeometry args={[6.05, 8.4]} />
              <meshStandardMaterial color="#f5efe6" map={textures.marbleColor} bumpMap={textures.marbleBump} bumpScale={0.006} roughness={0.35} />
            </mesh>
            <mesh position={[3.05, 0, 0.4]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow onClick={onGroundWalkClick}>
              <planeGeometry args={[5.6, 8.4]} />
              <meshStandardMaterial color="#8f1d2c" roughness={1} />
            </mesh>
            <mesh position={[5.75, 0.45, 0.4]} castShadow receiveShadow>
              <boxGeometry args={[0.2, 0.9, 7.8]} />
              <meshStandardMaterial color="#4a1d2e" roughness={0.85} />
            </mesh>

            <CinemaWalls />
            <SeatRows />
            <Plant position={[-5.15, 0, 3.4]} />
            <Projector position={PROJECTOR_AT} playing={shown.watched && !shown.recommended} />

            {target('posters', <PosterStand chosen={shown.movieChosen} />)}
            {target('ticket', <BoxOffice bought={shown.ticketBought} />)}
            {target('popcorn', <PopcornCart bought={shown.popcornBought} />)}
            {target('usher', <Usher waveRef={waveRef} />)}
            {target('seat', <MySeat seated={shown.seated} />)}
            {target('screen', <MovieScreen playing={shown.watched} over={shown.recommended} />)}

            {hint && marked && <HintMarker {...CINEMA_TARGETS[marked]} />}

            {/* Doormat and exit back to the street */}
            <mesh position={[0, 0.02, CINEMA_EXIT.position[2]]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <planeGeometry args={[1.4, 0.9]} />
              <meshStandardMaterial color="#7f1d1d" roughness={1} />
            </mesh>
            <PortalTrigger
              {...CINEMA_EXIT}
              color="#fbbf24"
              avatarPoseRef={avatarPoseRef}
              enableProximity
              onEnter={() => onTravelToMap('town', { ...CINEMA_TOWN_RETURN })}
            />
          </group>
        );
      }}
    </WorldMapBase>
  );
});

export default CinemaMap;
