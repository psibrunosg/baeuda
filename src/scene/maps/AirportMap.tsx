import { memo, useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import * as THREE from 'three';
import {
  expectedTarget,
  INITIAL,
  isRepeatTap,
  journey,
  tap,
  type AirportState,
  type AirportTarget,
} from '../../domain/airportVisit';
import type { AvatarStyle, SpeechKey, WorldMapId } from '../../domain/types';
import { playRewardFanfare } from '../../services/soundEngine';
import { AIRPORT_EXIT, AIRPORT_OBSTACLES, AIRPORT_TARGETS } from '../airportLayout';
import { getCafeTextures } from '../cafeTextures';
import { PortalTrigger } from '../PortalTrigger';
import { StylizedHumanoid } from '../StylizedCharacters';
import { once } from '../toyKit';
import { WorldMapBase, type WorldMapBaseRenderApi } from '../WorldMapBase';
import { WORLD_MAP_REGISTRY, type AvatarPose } from '../worldNavigation';
import { HintMarker } from './bakeryProps';
import {
  AirportProp,
  AirportStructure,
  BeltBags,
  BoardingChairs,
  CheckInSign,
  ExitSign,
  GateSign,
  SeatPanelSign,
} from './airportProps';
import { Target } from './InteriorTarget';

const HINT_MS = 5000;
const WELCOME_MS = 600;

/** A plane whose marble repeats every few metres, without cloning the shared texture. */
const hallFloor = () =>
  once('airport:floor', () => {
    const geometry = new THREE.PlaneGeometry(36, 20);
    const uv = geometry.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 8, uv.getY(i) * 8);
    return geometry;
  });

export interface AirportMapProps {
  visible: boolean;
  weather?: 'sunny' | 'rainy';
  avatarStyle?: AvatarStyle;
  avatarPoseRef?: MutableRefObject<AvatarPose>;
  teleportRequest?: { x: number; z: number; yaw: number; seq: number } | null;
  /** The wiring passes its own `speak`: airport keys join SpeechKey there. */
  onExploreObject?: (key: SpeechKey) => void;
  /** Where the exit goes: back to the station (spawn pose of the wiring's choosing). */
  onTravelToMap: (target: WorldMapId, spawn?: AvatarPose) => void;
}

/** Airport keys join SpeechKey when the wiring lands; until then the cast keeps this file compiling. */
const asKey = (key: string) => key as SpeechKey;

export const AirportMap = memo(function AirportMap({
  visible,
  weather = 'sunny',
  avatarStyle,
  avatarPoseRef,
  teleportRequest,
  onExploreObject,
  onTravelToMap,
}: AirportMapProps) {
  const textures = useMemo(() => getCafeTextures(), []);

  const [game, setGame] = useState<AirportState>(INITIAL);
  const [hint, setHint] = useState(false);
  const [wrong, setWrong] = useState<{ target: AirportTarget; seq: number } | null>(null);
  // Taps read the ref so two quick taps never act on the same stale state.
  const gameRef = useRef(game);
  const waveRef = useRef(0);
  const welcomeRef = useRef(0);
  const lastTapRef = useRef<{ target: AirportTarget; at: number } | null>(null);
  const exploreRef = useRef(onExploreObject);
  exploreRef.current = onExploreObject;

  useEffect(() => {
    welcomeRef.current = window.setTimeout(() => {
      waveRef.current = 1.6;
      exploreRef.current?.(asKey('airport_welcome'));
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

  const shown = journey(game);

  const handleTap = (target: AirportTarget, api: WorldMapBaseRenderApi) => {
    window.clearTimeout(welcomeRef.current);
    const previous = gameRef.current;
    const { at, stand } = AIRPORT_TARGETS[target];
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
    api.onTriggerExplore(asKey(result.say), [at[0], 0.08, at[2]]);
    if (finished) playRewardFanfare();
  };

  const marked = expectedTarget(game);

  return (
    <WorldMapBase
      config={WORLD_MAP_REGISTRY.airport}
      obstacles={AIRPORT_OBSTACLES}
      visible={visible}
      weather={weather}
      avatarStyle={avatarStyle}
      avatarPoseRef={avatarPoseRef}
      teleportRequest={teleportRequest}
      walkSpeed={3.2}
      onExploreObject={onExploreObject}
    >
      {(api) => {
        const target = (id: AirportTarget, children?: ReactNode) => (
          <Target
            {...AIRPORT_TARGETS[id]}
            id={id}
            shake={wrong?.target === id ? wrong.seq : 0}
            onTap={(t) => handleTap(t, api)}
          >
            {children}
          </Target>
        );
        return (
          <group name="Biome_Baeuda_Airport">
            {/* Ground under everything, apron behind the glass, polished hall floor in front of it */}
            <mesh position={[0, -0.3, -2]} receiveShadow>
              <boxGeometry args={[36.4, 0.5, 40]} />
              <meshStandardMaterial color="#8d949c" bumpMap={textures.clayBump} bumpScale={0.015} roughness={0.95} />
            </mesh>
            <mesh position={[0, -0.02, -6.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <planeGeometry args={[36, 6]} />
              <meshStandardMaterial color="#5b6470" bumpMap={textures.cobblestoneBump} bumpScale={0.02} roughness={0.95} />
            </mesh>
            <mesh geometry={hallFloor()} position={[0, 0, 6.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow onClick={api.onGroundWalkClick}>
              <meshStandardMaterial
                color="#eef2f7"
                map={textures.marbleColor}
                bumpMap={textures.marbleBump}
                bumpScale={0.004}
                roughness={0.22}
                metalness={0.1}
              />
            </mesh>

            <AirportStructure />
            <AirportProp kind="pictoPlane" position={[-2.6, 2.0, -3.3]} />
            <AirportProp kind="pictoBag" position={[7.6, 2.0, -3.3]} />
            <ExitSign />

            {/* The attendant, in the blue of the airline */}
            <StylizedHumanoid
              position={AIRPORT_TARGETS.attendant.at}
              scale={1.3}
              shirtColor="#1d4ed8"
              collarColor="#facc15"
              skinColor="#c98a62"
              hat="postal"
              hatColor="#1e3a8a"
              waveTimerRef={waveRef}
              blinkOffset={3}
            />
            {target('attendant')}

            {target(
              'checkin',
              <>
                <AirportProp kind="desk" />
                <CheckInSign />
              </>,
            )}
            {target(
              'scale',
              <>
                <AirportProp kind="belt" />
                <BeltBags weighed={shown.bagOnBelt} />
              </>,
            )}
            {(['window', 'aisle'] as const).map((seat) => (
              <group key={seat}>
                {target(
                  seat,
                  <>
                    <AirportProp kind="panel" />
                    <SeatPanelSign seat={seat} />
                  </>,
                )}
              </group>
            ))}
            {target('security', <AirportProp kind="arch" />)}
            {target(
              'gate',
              <>
                <AirportProp kind="gate" />
                <GateSign open={shown.gateOpen} />
              </>,
            )}
            {target('chairs', <BoardingChairs />)}

            {hint && marked && <HintMarker {...AIRPORT_TARGETS[marked]} />}

            <PortalTrigger
              {...AIRPORT_EXIT}
              color="#38bdf8"
              avatarPoseRef={avatarPoseRef}
              enableProximity
              onEnter={() => onTravelToMap('station')}
            />
          </group>
        );
      }}
    </WorldMapBase>
  );
});

export default AirportMap;
