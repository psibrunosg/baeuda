import { memo, useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import {
  expectedTarget,
  INITIAL,
  isRepeatTap,
  tap,
  workshop,
  type TireShopState,
  type TireShopTarget,
} from '../../domain/tireShopVisit';
import type { AvatarStyle, SpeechKey, WorldMapId } from '../../domain/types';
import { playRewardFanfare } from '../../services/soundEngine';
import { getCafeTextures } from '../cafeTextures';
import { PortalTrigger } from '../PortalTrigger';
import { StylizedHumanoid } from '../StylizedCharacters';
import { TIRE_SHOP_EXIT, TIRE_SHOP_OBSTACLES, TIRE_SHOP_TARGETS, TIRE_SHOP_TOWN_RETURN } from '../tireShopLayout';
import { WorldMapBase, type WorldMapBaseRenderApi } from '../WorldMapBase';
import { WORLD_MAP_REGISTRY, type AvatarPose } from '../worldNavigation';
import { HintMarker } from './bakeryProps';
import { Target } from './InteriorTarget';
import { Car, Compressor, TireShopProp, Wheel, WRENCH } from './tireShopProps';

const HINT_MS = 5000;
const WELCOME_MS = 600;

export interface InteriorTireShopProps {
  visible: boolean;
  avatarStyle?: AvatarStyle;
  avatarPoseRef?: MutableRefObject<AvatarPose>;
  teleportRequest?: { x: number; z: number; yaw: number; seq: number } | null;
  onExploreObject?: (key: SpeechKey) => void;
  onTravelToMap: (target: WorldMapId, spawn?: AvatarPose) => void;
}

export const InteriorTireShop = memo(function InteriorTireShop({
  visible,
  avatarStyle,
  avatarPoseRef,
  teleportRequest,
  onExploreObject,
  onTravelToMap,
}: InteriorTireShopProps) {
  const textures = useMemo(() => getCafeTextures(), []);

  const [game, setGame] = useState<TireShopState>(INITIAL);
  const [hint, setHint] = useState(false);
  const [wrong, setWrong] = useState<{ target: TireShopTarget; seq: number } | null>(null);
  // Taps read the ref so two quick taps never act on the same stale state.
  const gameRef = useRef(game);
  const waveRef = useRef(0);
  const welcomeRef = useRef(0);
  const lastTapRef = useRef<{ target: TireShopTarget; at: number } | null>(null);
  const exploreRef = useRef(onExploreObject);
  exploreRef.current = onExploreObject;

  useEffect(() => {
    welcomeRef.current = window.setTimeout(() => {
      waveRef.current = 1.6;
      exploreRef.current?.('tireshop_welcome');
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

  const handleTap = (target: TireShopTarget, explore: WorldMapBaseRenderApi['onTriggerExplore']) => {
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
      // or an object that comes back to its place would wobble again as it mounts
      setWrong(null);
    }
    const finished = !wasDone && expectedTarget(result.state) === null;
    const [x, y, z] = TIRE_SHOP_TARGETS[target].at;
    waveRef.current = finished ? 2.8 : 1.6;
    explore(result.say, [x, y + 0.02, z]);
    if (finished) playRewardFanfare();
  };

  const marked = expectedTarget(game);
  const shown = workshop(game);

  return (
    <WorldMapBase
      config={WORLD_MAP_REGISTRY.interior_tire_shop}
      obstacles={TIRE_SHOP_OBSTACLES}
      visible={visible}
      avatarStyle={avatarStyle}
      avatarPoseRef={avatarPoseRef}
      teleportRequest={teleportRequest}
      walkSpeed={2.8}
      onExploreObject={onExploreObject}
    >
      {({ onGroundWalkClick, onTriggerExplore }) => {
        const target = (id: TireShopTarget, children?: ReactNode) => (
          <Target
            {...TIRE_SHOP_TARGETS[id]}
            id={id}
            // the car and its wheel stay still: wobbling them would swing the car off the lift
            shake={wrong?.target === id && id !== 'car' && id !== 'wheel' ? wrong.seq : 0}
            onTap={(t) => handleTap(t, onTriggerExplore)}
          >
            {children}
          </Target>
        );
        return (
          <group name="Interior_TireShop">
            {/* Industrial concrete floor */}
            <mesh position={[0, 0, 1.3]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow onClick={onGroundWalkClick}>
              <planeGeometry args={[7, 7.4]} />
              <meshStandardMaterial color="#9aa1a9" bumpMap={textures.plasterBump} bumpScale={0.014} roughness={0.95} />
            </mesh>

            {/* Back wall and low side walls */}
            <mesh position={[0, 1.3, -2.3]} receiveShadow>
              <boxGeometry args={[7.3, 2.6, 0.2]} />
              <meshStandardMaterial color="#dbe2ea" bumpMap={textures.plasterBump} bumpScale={0.008} roughness={0.86} />
            </mesh>
            {[-3.55, 3.55].map((x) => (
              <mesh key={x} position={[x, 0.55, 1.2]} castShadow receiveShadow>
                <boxGeometry args={[0.2, 1.1, 7.2]} />
                <meshStandardMaterial color="#1e3a8a" bumpMap={textures.plasterBump} bumpScale={0.006} roughness={0.85} />
              </mesh>
            ))}

            <TireShopProp kind="furniture" />

            {/* The mechanic, dressed like the one on the street */}
            <StylizedHumanoid
              position={TIRE_SHOP_TARGETS.mechanic.at}
              scale={1.3}
              shirtColor="#94a3b8"
              skinColor="#d8a27c"
              apronColor="#1e3a8a"
              hat="cap"
              hatColor="#1e3a8a"
              waveTimerRef={waveRef}
              blinkOffset={1.1}
              rightHandProp={
                // out and forward of the hand, or the torso hides it
                <TireShopProp kind="wrench" position={[-0.09, 0.07, 0.09]} rotation={[0, 0, Math.PI / 2]} scale={0.5} />
              }
            />
            {target('mechanic')}

            {target('car', <Car ready={shown.ready} />)}
            {target('wheel', <Wheel {...shown} />)}
            {/* The target stays while the wrench is on the wheel: tapping its empty place repeats the request */}
            {target(
              'wrench',
              <TireShopProp kind="wrench" visible={!shown.wrenchTaken} position={WRENCH.at} rotation={[0, 0, WRENCH.angle]} />,
            )}
            {target('pump', <Compressor pumpOn={shown.pumpOn} pressure={shown.pressure} />)}
            {target('jack', <TireShopProp kind="jack" />)}
            {target('toolbox', <TireShopProp kind="toolbox" />)}
            {target('oil', <TireShopProp kind="oil" />)}

            {hint && marked && <HintMarker {...TIRE_SHOP_TARGETS[marked]} />}

            {/* Doormat and exit back to the street */}
            <mesh position={[0, 0.015, TIRE_SHOP_EXIT.position[2]]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <planeGeometry args={[1.4, 0.9]} />
              <meshStandardMaterial color="#334155" roughness={1} />
            </mesh>
            <PortalTrigger
              {...TIRE_SHOP_EXIT}
              color="#fbbf24"
              avatarPoseRef={avatarPoseRef}
              enableProximity
              onEnter={() => onTravelToMap('town', { ...TIRE_SHOP_TOWN_RETURN })}
            />
          </group>
        );
      }}
    </WorldMapBase>
  );
});

export default InteriorTireShop;
