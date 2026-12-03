import { memo, useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import {
  expectedTarget,
  INITIAL,
  isRepeatTap,
  progress,
  tap,
  type HotelState,
  type HotelTarget,
} from '../../domain/hotelStay';
import type { AvatarStyle, SpeechKey, WorldMapId } from '../../domain/types';
import { playRewardFanfare } from '../../services/soundEngine';
import { getCafeTextures } from '../cafeTextures';
import { HOTEL_DIVIDER, HOTEL_EXIT, HOTEL_OBSTACLES, HOTEL_TARGETS, HOTEL_TOWN_RETURN } from '../hotelLayout';
import { PortalTrigger } from '../PortalTrigger';
import { WorldMapBase, type WorldMapBaseRenderApi } from '../WorldMapBase';
import { WORLD_MAP_REGISTRY, type AvatarPose } from '../worldNavigation';
import { HintMarker } from './bakeryProps';
import { Bell, Elevator, Furniture, KeyPanel, Lamp, Phone, Pillows, PlankFloor, Receptionist, Suitcase, TowelShelf } from './hotelProps';
import { Target } from './InteriorTarget';

const HINT_MS = 5000;
const WELCOME_MS = 600;
const noRaycast = () => null;

export interface HotelInteriorMapProps {
  visible: boolean;
  avatarStyle?: AvatarStyle;
  avatarPoseRef?: MutableRefObject<AvatarPose>;
  teleportRequest?: { x: number; z: number; yaw: number; seq: number } | null;
  /** Receives every spoken line, `hotel_done` last: the app turns that one into the reward. */
  onExploreObject?: (key: SpeechKey) => void;
  onTravelToMap: (target: WorldMapId, spawn?: AvatarPose) => void;
}

export const HotelInteriorMap = memo(function HotelInteriorMap({
  visible,
  avatarStyle,
  avatarPoseRef,
  teleportRequest,
  onExploreObject,
  onTravelToMap,
}: HotelInteriorMapProps) {
  const textures = useMemo(() => getCafeTextures(), []);

  const [game, setGame] = useState<HotelState>(INITIAL);
  const [hint, setHint] = useState(false);
  const [wrong, setWrong] = useState<{ target: HotelTarget; seq: number } | null>(null);
  // Taps read the ref so two quick taps never act on the same stale state.
  const gameRef = useRef(game);
  const waveRef = useRef(0);
  const welcomeRef = useRef(0);
  const lastTapRef = useRef<{ target: HotelTarget; at: number } | null>(null);
  const exploreRef = useRef(onExploreObject);
  exploreRef.current = onExploreObject;

  useEffect(() => {
    welcomeRef.current = window.setTimeout(() => {
      waveRef.current = 1.6;
      exploreRef.current?.('hotel_welcome');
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

  const handleTap = (target: HotelTarget, explore: WorldMapBaseRenderApi['onTriggerExplore']) => {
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
    const [x, y, z] = HOTEL_TARGETS[target].at;
    waveRef.current = finished ? 2.8 : 1.6;
    explore(result.say, [x, y + 0.02, z]);
    if (finished) playRewardFanfare();
  };

  const marked = expectedTarget(game);
  const shown = progress(game);

  return (
    <WorldMapBase
      config={WORLD_MAP_REGISTRY.hotel}
      obstacles={HOTEL_OBSTACLES}
      visible={visible}
      avatarStyle={avatarStyle}
      avatarPoseRef={avatarPoseRef}
      teleportRequest={teleportRequest}
      walkSpeed={2.8}
      onExploreObject={onExploreObject}
    >
      {({ onGroundWalkClick, onTriggerExplore }) => {
        const target = (id: HotelTarget, children: ReactNode) => (
          <Target
            {...HOTEL_TARGETS[id]}
            id={id}
            // the receptionist stays still: a wobble would swing him out of his box
            shake={wrong?.target === id && id !== 'receptionist' ? wrong.seq : 0}
            onTap={(t) => handleTap(t, onTriggerExplore)}
          >
            {children}
          </Target>
        );
        const wall = (color: string) => (
          <meshStandardMaterial color={color} bumpMap={textures.plasterBump} bumpScale={0.012} roughness={0.9} />
        );
        return (
          <group name="Interior_Hotel">
            <PlankFloor onClick={onGroundWalkClick} />

            {/* Back wall (cream lobby, blue suite) with a walnut wainscot, and low side walls */}
            {[
              [-2.975, '#f3e6cf'],
              [2.975, '#cfe0ea'],
            ].map(([x, color]) => (
              <mesh key={x} position={[x as number, 1.3, -3.4]} receiveShadow>
                <boxGeometry args={[5.95, 2.6, 0.2]} />
                {wall(color as string)}
              </mesh>
            ))}
            <mesh position={[0, 0.3, -3.29]}>
              <boxGeometry args={[11.7, 0.6, 0.02]} />
              <meshStandardMaterial color="#7a4e32" map={textures.woodCrateColor} roughness={0.8} />
            </mesh>
            {[-5.75, 5.75].map((x) => (
              <mesh key={x} position={[x, 0.45, 0.4]} castShadow receiveShadow>
                <boxGeometry args={[0.2, 0.9, 7.8]} />
                {wall('#e8dcc6')}
              </mesh>
            ))}

            {/* Half wall between the lobby and the suite; taps pass through it */}
            <group position={[HOTEL_DIVIDER.x, 0, (HOTEL_DIVIDER.minZ + HOTEL_DIVIDER.maxZ) / 2]}>
              <mesh position={[0, 0.55, 0]} castShadow receiveShadow raycast={noRaycast}>
                <boxGeometry args={[HOTEL_DIVIDER.halfX * 2, 1.1, HOTEL_DIVIDER.maxZ - HOTEL_DIVIDER.minZ]} />
                {wall('#e8dcc6')}
              </mesh>
              <mesh position={[0, 1.13, 0]} raycast={noRaycast}>
                <boxGeometry args={[HOTEL_DIVIDER.halfX * 2 + 0.06, 0.06, HOTEL_DIVIDER.maxZ - HOTEL_DIVIDER.minZ]} />
                <meshStandardMaterial color="#5c3a26" roughness={0.6} />
              </mesh>
            </group>

            <Furniture checkedIn={shown.checkedIn} />

            {target('elevator', <Elevator open={shown.elevatorOpen} />)}
            {target('key', <KeyPanel keyOnPanel={shown.keyOnPanel} />)}
            {target('bell', <Bell />)}
            {target('receptionist', <Receptionist waveRef={waveRef} />)}
            {target('phone', <Phone offHook={shown.towelHere} />)}
            {target('lamp', <Lamp on={shown.lampOn} />)}
            {target('pillow', <Pillows ready={shown.pillowReady} />)}
            {target('towel', <TowelShelf towelHere={shown.towelHere} />)}
            {target('suitcase', <Suitcase open={shown.suitcaseOpen} />)}

            {hint && marked && <HintMarker {...HOTEL_TARGETS[marked]} />}

            {/* Doormat and exit back to the street */}
            <mesh position={[0, 0.02, HOTEL_EXIT.position[2]]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <planeGeometry args={[1.4, 0.9]} />
              <meshStandardMaterial color="#334155" roughness={1} />
            </mesh>
            <PortalTrigger
              {...HOTEL_EXIT}
              color="#fbbf24"
              avatarPoseRef={avatarPoseRef}
              enableProximity
              onEnter={() => onTravelToMap('town', { ...HOTEL_TOWN_RETURN })}
            />
          </group>
        );
      }}
    </WorldMapBase>
  );
});

export default HotelInteriorMap;
