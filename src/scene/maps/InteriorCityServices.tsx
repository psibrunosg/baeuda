import { memo, useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import {
  cardsVisible,
  expectedTarget,
  INITIAL,
  isRepeatTap,
  reached,
  tap,
  type CityServicesState,
  type CityServicesTarget,
} from '../../domain/cityServicesVisit';
import type { AvatarStyle, SpeechKey, WorldMapId } from '../../domain/types';
import { playRewardFanfare } from '../../services/soundEngine';
import { getCafeTextures } from '../cafeTextures';
import {
  CITY_SERVICES_EXIT,
  CITY_SERVICES_OBSTACLES,
  CITY_SERVICES_TARGETS,
  CITY_SERVICES_TOWN_RETURN,
} from '../cityServicesLayout';
import { PortalTrigger } from '../PortalTrigger';
import { StylizedHumanoid } from '../StylizedCharacters';
import { WorldMapBase, type WorldMapBaseRenderApi } from '../WorldMapBase';
import { WORLD_MAP_REGISTRY, type AvatarPose } from '../worldNavigation';
import { HintMarker } from './bakeryProps';
import {
  BrokenLamp,
  CityServicesProp,
  Contract,
  CounterNumbers,
  DeskPhone,
  KeyRack,
  ModelHome,
  QueuePanel,
  Receipt,
  RefundStamp,
  SpeechCard,
  TicketMachine,
  WaitingArea,
} from './cityServicesProps';
import { Target } from './InteriorTarget';

const HINT_MS = 5000;
const WELCOME_MS = 600;

export interface InteriorCityServicesProps {
  visible: boolean;
  avatarStyle?: AvatarStyle;
  avatarPoseRef?: MutableRefObject<AvatarPose>;
  teleportRequest?: { x: number; z: number; yaw: number; seq: number } | null;
  onExploreObject?: (key: SpeechKey) => void;
  onTravelToMap: (target: WorldMapId, spawn?: AvatarPose) => void;
}

export const InteriorCityServices = memo(function InteriorCityServices({
  visible,
  avatarStyle,
  avatarPoseRef,
  teleportRequest,
  onExploreObject,
  onTravelToMap,
}: InteriorCityServicesProps) {
  const textures = useMemo(() => getCafeTextures(), []);

  const [game, setGame] = useState<CityServicesState>(INITIAL);
  const [hint, setHint] = useState(false);
  const [wrong, setWrong] = useState<{ target: CityServicesTarget; seq: number } | null>(null);
  // Taps read the ref so two quick taps never act on the same stale state.
  const gameRef = useRef(game);
  const waveRef = useRef(0);
  const welcomeRef = useRef(0);
  const lastTapRef = useRef<{ target: CityServicesTarget; at: number } | null>(null);
  const exploreRef = useRef(onExploreObject);
  exploreRef.current = onExploreObject;

  useEffect(() => {
    welcomeRef.current = window.setTimeout(() => {
      waveRef.current = 1.6;
      exploreRef.current?.('services_welcome');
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

  const handleTap = (target: CityServicesTarget, explore: WorldMapBaseRenderApi['onTriggerExplore']) => {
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
    const [x, y, z] = CITY_SERVICES_TARGETS[target].at;
    waveRef.current = finished ? 2.8 : 1.6;
    explore(result.say, [x, y + 0.02, z]);
    if (finished) playRewardFanfare();
  };

  // Once done, the hint points at the attendant, who repeats the goodbye.
  const marked = expectedTarget(game) ?? 'attendant';

  return (
    <WorldMapBase
      config={WORLD_MAP_REGISTRY.city_services}
      obstacles={CITY_SERVICES_OBSTACLES}
      visible={visible}
      avatarStyle={avatarStyle}
      avatarPoseRef={avatarPoseRef}
      teleportRequest={teleportRequest}
      walkSpeed={2.8}
      onExploreObject={onExploreObject}
    >
      {({ onGroundWalkClick, onTriggerExplore }) => {
        const target = (id: CityServicesTarget, children?: ReactNode) => (
          <Target
            {...CITY_SERVICES_TARGETS[id]}
            id={id}
            shake={wrong?.target === id ? wrong.seq : 0}
            onTap={(t) => handleTap(t, onTriggerExplore)}
          >
            {children}
          </Target>
        );
        return (
          <group name="Interior_CityServices">
            {/* Pale stone floor */}
            <mesh position={[0, 0, 1.3]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow onClick={onGroundWalkClick}>
              <planeGeometry args={[7, 7.4]} />
              <meshStandardMaterial color="#e2e8e6" map={textures.marbleColor} bumpMap={textures.marbleBump} bumpScale={0.006} roughness={0.5} />
            </mesh>

            {/* Mint back wall and low teal side walls */}
            <mesh position={[0, 1.3, -2.3]} receiveShadow>
              <boxGeometry args={[7.3, 2.6, 0.2]} />
              <meshStandardMaterial color="#dcefe9" bumpMap={textures.plasterBump} bumpScale={0.01} roughness={0.9} />
            </mesh>
            {[-3.55, 3.55].map((x) => (
              <mesh key={x} position={[x, 0.55, 1.2]} castShadow receiveShadow>
                <boxGeometry args={[0.2, 1.1, 7.2]} />
                <meshStandardMaterial color="#0f766e" bumpMap={textures.plasterBump} bumpScale={0.01} roughness={0.9} />
              </mesh>
            ))}

            <CityServicesProp kind="furniture" />
            <QueuePanel called={reached(game, 'ticket')} />
            <CounterNumbers />
            <WaitingArea />

            <StylizedHumanoid
              position={CITY_SERVICES_TARGETS.attendant.at}
              scale={1.3}
              shirtColor="#0f766e"
              collarColor="#f8fafc"
              skinColor="#8d5a3b"
              hairColor="#1c1917"
              glasses
              waveTimerRef={waveRef}
              blinkOffset={1.7}
            />
            {target('attendant')}

            {target('ticket', <TicketMachine taken={reached(game, 'ticket')} />)}
            {target('lamp', <BrokenLamp tagged={reached(game, 'lamp')} />)}
            {target('receipt', <Receipt shown={reached(game, 'receipt')} />)}
            {target('stamp', <RefundStamp stamped={reached(game, 'stamp')} />)}
            {target('flat', <ModelHome kind="flat" chosen={reached(game, 'flat')} />)}
            {target('house', <ModelHome kind="house" />)}
            {target('contract', <Contract signed={reached(game, 'contract')} />)}
            {target('phone', <DeskPhone offHook={reached(game, 'phone')} />)}
            {target('keys', <KeyRack taken={reached(game, 'keys')} />)}
            {/* Unmounted when not asked for: an invisible hit box would still take taps */}
            {cardsVisible(game) && (
              <>
                {target('rude', <SpeechCard card="rude" />)}
                {target('polite', <SpeechCard card="polite" />)}
              </>
            )}

            {hint && <HintMarker {...CITY_SERVICES_TARGETS[marked]} />}

            {/* Doormat and exit back to the street */}
            <mesh position={[0, 0.015, CITY_SERVICES_EXIT.position[2]]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <planeGeometry args={[1.4, 0.9]} />
              <meshStandardMaterial color="#134e4a" roughness={1} />
            </mesh>
            <PortalTrigger
              {...CITY_SERVICES_EXIT}
              color="#fbbf24"
              avatarPoseRef={avatarPoseRef}
              enableProximity
              onEnter={() => onTravelToMap('town', { ...CITY_SERVICES_TOWN_RETURN })}
            />
          </group>
        );
      }}
    </WorldMapBase>
  );
});

export default InteriorCityServices;
