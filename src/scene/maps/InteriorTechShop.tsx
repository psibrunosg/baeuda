import { memo, useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import {
  devices,
  expectedTarget,
  INITIAL,
  isRepeatTap,
  tap,
  type TechShopState,
  type TechShopTarget,
} from '../../domain/techShopVisit';
import type { AvatarStyle, SpeechKey, WorldMapId } from '../../domain/types';
import { playRewardFanfare } from '../../services/soundEngine';
import { getCafeTextures } from '../cafeTextures';
import { PortalTrigger } from '../PortalTrigger';
import { StylizedHumanoid } from '../StylizedCharacters';
import { TECH_SHOP_EXIT, TECH_SHOP_OBSTACLES, TECH_SHOP_TARGETS, TECH_SHOP_TOWN_RETURN } from '../techShopLayout';
import { WorldMapBase, type WorldMapBaseRenderApi } from '../WorldMapBase';
import { WORLD_MAP_REGISTRY, type AvatarPose } from '../worldNavigation';
import { HintMarker } from './bakeryProps';
import { Target } from './InteriorTarget';
import { Charger, Laptop, LightPanels, Phone, Plant, Router, TechShopProp } from './techShopProps';

const HINT_MS = 5000;
const WELCOME_MS = 600;

export interface InteriorTechShopProps {
  visible: boolean;
  avatarStyle?: AvatarStyle;
  avatarPoseRef?: MutableRefObject<AvatarPose>;
  teleportRequest?: { x: number; z: number; yaw: number; seq: number } | null;
  onExploreObject?: (key: SpeechKey) => void;
  onTravelToMap: (target: WorldMapId, spawn?: AvatarPose) => void;
}

export const InteriorTechShop = memo(function InteriorTechShop({
  visible,
  avatarStyle,
  avatarPoseRef,
  teleportRequest,
  onExploreObject,
  onTravelToMap,
}: InteriorTechShopProps) {
  const textures = useMemo(() => getCafeTextures(), []);

  const [game, setGame] = useState<TechShopState>(INITIAL);
  const [hint, setHint] = useState(false);
  const [wrong, setWrong] = useState<{ target: TechShopTarget; seq: number } | null>(null);
  // Taps read the ref so two quick taps never act on the same stale state.
  const gameRef = useRef(game);
  const waveRef = useRef(0);
  const welcomeRef = useRef(0);
  const lastTapRef = useRef<{ target: TechShopTarget; at: number } | null>(null);
  const exploreRef = useRef(onExploreObject);
  exploreRef.current = onExploreObject;

  useEffect(() => {
    welcomeRef.current = window.setTimeout(() => {
      waveRef.current = 1.6;
      exploreRef.current?.('techshop_welcome');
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

  const handleTap = (target: TechShopTarget, explore: WorldMapBaseRenderApi['onTriggerExplore']) => {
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
    const [x, y, z] = TECH_SHOP_TARGETS[target].at;
    waveRef.current = finished ? 2.8 : 1.6;
    explore(result.say, [x, y + 0.02, z]);
    if (finished) playRewardFanfare();
  };

  const marked = expectedTarget(game);
  const shown = devices(game);

  return (
    <WorldMapBase
      config={WORLD_MAP_REGISTRY.interior_tech_shop}
      obstacles={TECH_SHOP_OBSTACLES}
      visible={visible}
      avatarStyle={avatarStyle}
      avatarPoseRef={avatarPoseRef}
      teleportRequest={teleportRequest}
      walkSpeed={2.8}
      onExploreObject={onExploreObject}
    >
      {({ onGroundWalkClick, onTriggerExplore }) => {
        const target = (id: TechShopTarget, children?: ReactNode) => (
          <Target
            {...TECH_SHOP_TARGETS[id]}
            id={id}
            // the plugged charger stays still: wobbling it would swing the cable off the phone
            shake={wrong?.target === id && !(id === 'charger' && shown.pluggedIn) ? wrong.seq : 0}
            onTap={(t) => handleTap(t, onTriggerExplore)}
          >
            {children}
          </Target>
        );
        return (
          <group name="Interior_TechShop">
            {/* Pale, plain floor */}
            <mesh position={[0, 0, 1.3]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow onClick={onGroundWalkClick}>
              <planeGeometry args={[7, 7.4]} />
              <meshStandardMaterial color="#cfd8e3" bumpMap={textures.plasterBump} bumpScale={0.004} roughness={0.55} />
            </mesh>

            {/* Clean back wall and low side walls */}
            <mesh position={[0, 1.3, -2.3]} receiveShadow>
              <boxGeometry args={[7.3, 2.6, 0.2]} />
              <meshStandardMaterial color="#d7e0ea" bumpMap={textures.plasterBump} bumpScale={0.006} roughness={0.85} />
            </mesh>
            {[-3.55, 3.55].map((x) => (
              <mesh key={x} position={[x, 0.55, 1.2]} castShadow receiveShadow>
                <boxGeometry args={[0.2, 1.1, 7.2]} />
                <meshStandardMaterial color="#8fa3bb" bumpMap={textures.plasterBump} bumpScale={0.006} roughness={0.85} />
              </mesh>
            ))}
            <LightPanels />

            <TechShopProp kind="furniture" />
            <Plant position={[2.15, 0.03, 1.5]} />

            {/* The technician, dressed like the one on the street */}
            <StylizedHumanoid
              position={TECH_SHOP_TARGETS.technician.at}
              scale={1.3}
              shirtColor="#0284c7"
              skinColor="#f0c2a0"
              hairColor="#1e293b"
              glasses
              glassesColor="#0f172a"
              waveTimerRef={waveRef}
              blinkOffset={2.4}
            />
            {target('technician')}

            {target('laptop', <Laptop state={shown.laptop} />)}
            {/* Off the mat while it is in the learner's hand */}
            {!shown.screwdriverTaken && target('screwdriver', <TechShopProp kind="screwdriver" />)}
            {target('charger', <Charger pluggedIn={shown.pluggedIn} />)}
            {target('phone', <Phone charged={shown.charged} />)}
            {target('router', <Router on={shown.wifi} />)}
            {target('headphones', <TechShopProp kind="headphones" />)}

            {hint && marked && <HintMarker {...TECH_SHOP_TARGETS[marked]} />}

            {/* Doormat and exit back to the street */}
            <mesh position={[0, 0.015, TECH_SHOP_EXIT.position[2]]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <planeGeometry args={[1.4, 0.9]} />
              <meshStandardMaterial color="#334155" roughness={1} />
            </mesh>
            <PortalTrigger
              {...TECH_SHOP_EXIT}
              color="#fbbf24"
              avatarPoseRef={avatarPoseRef}
              enableProximity
              onEnter={() => onTravelToMap('town', { ...TECH_SHOP_TOWN_RETURN })}
            />
          </group>
        );
      }}
    </WorldMapBase>
  );
});

export default InteriorTechShop;
