import { memo, useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import {
  expectedTarget,
  INITIAL,
  isRepeatTap,
  progress,
  tap,
  type RestaurantState,
  type RestaurantTarget,
} from '../../domain/restaurantVisit';
import type { AvatarStyle, SpeechKey, WorldMapId } from '../../domain/types';
import { playRewardFanfare } from '../../services/soundEngine';
import { getCafeTextures } from '../cafeTextures';
import { PortalTrigger } from '../PortalTrigger';
import {
  RESTAURANT_DIVIDER,
  RESTAURANT_EXIT,
  RESTAURANT_OBSTACLES,
  RESTAURANT_TARGETS,
  RESTAURANT_TOWN_RETURN,
} from '../restaurantLayout';
import { WorldMapBase, type WorldMapBaseRenderApi } from '../WorldMapBase';
import { WORLD_MAP_REGISTRY, type AvatarPose } from '../worldNavigation';
import { HintMarker } from './bakeryProps';
import { Target } from './InteriorTarget';
import {
  BillTray,
  CandleStand,
  Chairs,
  DinnerTable,
  KitchenCounter,
  MenuBook,
  NutsBowl,
  PassDish,
  Plant,
  Podium,
  Range,
  RestaurantWalls,
  Screen,
  TipJar,
  Waiter,
} from './restaurantProps';

const HINT_MS = 5000;
const WELCOME_MS = 600;

export interface RestaurantMapProps {
  visible: boolean;
  avatarStyle?: AvatarStyle;
  avatarPoseRef?: MutableRefObject<AvatarPose>;
  teleportRequest?: { x: number; z: number; yaw: number; seq: number } | null;
  /** Receives every spoken line, `restaurant_done` last: the app turns that one into the reward. */
  onExploreObject?: (key: SpeechKey) => void;
  onTravelToMap: (target: WorldMapId, spawn?: AvatarPose) => void;
}

export const RestaurantMap = memo(function RestaurantMap({
  visible,
  avatarStyle,
  avatarPoseRef,
  teleportRequest,
  onExploreObject,
  onTravelToMap,
}: RestaurantMapProps) {
  const textures = useMemo(() => getCafeTextures(), []);

  const [game, setGame] = useState<RestaurantState>(INITIAL);
  const [hint, setHint] = useState(false);
  const [wrong, setWrong] = useState<{ target: RestaurantTarget; seq: number } | null>(null);
  // Taps read the ref so two quick taps never act on the same stale state.
  const gameRef = useRef(game);
  const waveRef = useRef(0);
  const welcomeRef = useRef(0);
  const lastTapRef = useRef<{ target: RestaurantTarget; at: number } | null>(null);
  const exploreRef = useRef(onExploreObject);
  exploreRef.current = onExploreObject;

  useEffect(() => {
    welcomeRef.current = window.setTimeout(() => {
      waveRef.current = 1.6;
      exploreRef.current?.('restaurant_welcome');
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

  const handleTap = (target: RestaurantTarget, explore: WorldMapBaseRenderApi['onTriggerExplore']) => {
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
    const [x, y, z] = RESTAURANT_TARGETS[target].at;
    waveRef.current = finished ? 2.8 : 1.6;
    explore(result.say, [x, y + 0.02, z]);
    if (finished) playRewardFanfare();
  };

  const marked = expectedTarget(game);
  const shown = progress(game);

  return (
    <WorldMapBase
      config={WORLD_MAP_REGISTRY.restaurant}
      obstacles={RESTAURANT_OBSTACLES}
      visible={visible}
      avatarStyle={avatarStyle}
      avatarPoseRef={avatarPoseRef}
      teleportRequest={teleportRequest}
      walkSpeed={2.8}
      onExploreObject={onExploreObject}
    >
      {({ onGroundWalkClick, onTriggerExplore }) => {
        const target = (id: RestaurantTarget, children: ReactNode) => (
          <Target
            {...RESTAURANT_TARGETS[id]}
            id={id}
            // Marco stays still: a wobble would swing him out of his box
            shake={wrong?.target === id && id !== 'waiter' ? wrong.seq : 0}
            onTap={(t) => handleTap(t, onTriggerExplore)}
          >
            {children}
          </Target>
        );
        return (
          <group name="Interior_Restaurant">
            {/* Dark wooden floor in the dining room (west), tiles in the open kitchen (east) */}
            <mesh position={[-2.9, 0, 0.4]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow onClick={onGroundWalkClick}>
              <planeGeometry args={[5.8, 8.4]} />
              <meshStandardMaterial
                color={textures.darkWoodColor ? '#8a6a55' : '#4a2c1d'}
                map={textures.darkWoodColor}
                bumpMap={textures.darkWoodBump}
                bumpScale={0.01}
                roughness={0.7}
              />
            </mesh>
            <mesh position={[2.9, 0, 0.4]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow onClick={onGroundWalkClick}>
              <planeGeometry args={[5.8, 8.4]} />
              <meshStandardMaterial color="#e7e5e4" map={textures.tileColor} bumpMap={textures.tileBump} bumpScale={0.008} roughness={0.6} />
            </mesh>
            <mesh position={[5.75, 0.45, 0.4]} castShadow receiveShadow>
              <boxGeometry args={[0.2, 0.9, 7.8]} />
              <meshStandardMaterial color="#e9d8bd" roughness={0.8} />
            </mesh>

            <RestaurantWalls tileMap={textures.tileColor} />
            <Screen x={RESTAURANT_DIVIDER.x} minZ={RESTAURANT_DIVIDER.minZ} maxZ={RESTAURANT_DIVIDER.maxZ} />
            <KitchenCounter />
            <Range position={[5.46, 0, 0.9]} />
            <Chairs />
            <Plant position={[-5.15, 0, 3.4]} />
            <CandleStand position={[5.15, 0, 3.4]} />

            {target('table', <DinnerTable booked={shown.booked} starter={shown.starterServed} main={shown.mainServed} dessert={shown.dessertServed} />)}
            {target('menu', <MenuBook open={shown.menuOpen} />)}
            {target('book', <Podium booked={shown.booked} />)}
            {target('waiter', <Waiter waveRef={waveRef} />)}
            {target('starter', <PassDish dish="soup" ordered={shown.starterServed} />)}
            {target('main', <PassDish dish="pasta" ordered={shown.mainServed} />)}
            {target('dessert', <PassDish dish="tart" ordered={shown.dessertServed} />)}
            {target('nuts', <NutsBowl marked={shown.nutsMarked} />)}
            {target('bill', <BillTray open={shown.billOpen} />)}
            {target('tip', <TipJar tipped={shown.tipped} />)}

            {hint && marked && <HintMarker {...RESTAURANT_TARGETS[marked]} />}

            {/* Doormat and exit back to the street */}
            <mesh position={[0, 0.02, RESTAURANT_EXIT.position[2]]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <planeGeometry args={[1.4, 0.9]} />
              <meshStandardMaterial color="#7f1d1d" roughness={1} />
            </mesh>
            <PortalTrigger
              {...RESTAURANT_EXIT}
              color="#fbbf24"
              avatarPoseRef={avatarPoseRef}
              enableProximity
              onEnter={() => onTravelToMap('town', { ...RESTAURANT_TOWN_RETURN })}
            />
          </group>
        );
      }}
    </WorldMapBase>
  );
});

export default RestaurantMap;
