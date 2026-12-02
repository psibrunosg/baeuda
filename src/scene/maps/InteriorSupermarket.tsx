import { memo, useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import {
  basket,
  expectedTarget,
  INITIAL,
  isRepeatTap,
  tap,
  type SupermarketState,
  type SupermarketTarget,
} from '../../domain/supermarketVisit';
import type { AvatarStyle, SpeechKey, WorldMapId } from '../../domain/types';
import { playRewardFanfare } from '../../services/soundEngine';
import { getCafeTextures } from '../cafeTextures';
import { PortalTrigger } from '../PortalTrigger';
import {
  SUPERMARKET_EXIT,
  SUPERMARKET_OBSTACLES,
  SUPERMARKET_TARGETS,
  SUPERMARKET_TOWN_RETURN,
} from '../supermarketLayout';
import { WorldMapBase, type WorldMapBaseRenderApi } from '../WorldMapBase';
import { WORLD_MAP_REGISTRY, type AvatarPose } from '../worldNavigation';
import { HintMarker } from './bakeryProps';
import { Target } from './InteriorTarget';
import {
  AppleCrate,
  Aisle,
  BigItem,
  BREAD_BASKET_AT,
  Cart,
  Cashier,
  Checkout,
  FloorTiles,
  Fridge,
  Rack,
  SupermarketProp,
} from './supermarketProps';

const HINT_MS = 5000;
const WELCOME_MS = 600;

export interface InteriorSupermarketProps {
  visible: boolean;
  avatarStyle?: AvatarStyle;
  avatarPoseRef?: MutableRefObject<AvatarPose>;
  teleportRequest?: { x: number; z: number; yaw: number; seq: number } | null;
  /** Receives every spoken line, `supermarket_done` last: the app turns that one into the reward. */
  onExploreObject?: (key: SpeechKey) => void;
  onTravelToMap: (target: WorldMapId, spawn?: AvatarPose) => void;
}

export const InteriorSupermarket = memo(function InteriorSupermarket({
  visible,
  avatarStyle,
  avatarPoseRef,
  teleportRequest,
  onExploreObject,
  onTravelToMap,
}: InteriorSupermarketProps) {
  const textures = useMemo(() => getCafeTextures(), []);

  const [game, setGame] = useState<SupermarketState>(INITIAL);
  const [hint, setHint] = useState(false);
  const [wrong, setWrong] = useState<{ target: SupermarketTarget; seq: number } | null>(null);
  // Taps read the ref so two quick taps never act on the same stale state.
  const gameRef = useRef(game);
  const waveRef = useRef(0);
  const welcomeRef = useRef(0);
  const lastTapRef = useRef<{ target: SupermarketTarget; at: number } | null>(null);
  const exploreRef = useRef(onExploreObject);
  exploreRef.current = onExploreObject;

  useEffect(() => {
    welcomeRef.current = window.setTimeout(() => {
      waveRef.current = 1.6;
      exploreRef.current?.('supermarket_welcome');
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

  const handleTap = (target: SupermarketTarget, explore: WorldMapBaseRenderApi['onTriggerExplore']) => {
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
    const [x, y, z] = SUPERMARKET_TARGETS[target].at;
    waveRef.current = finished ? 2.8 : 1.6;
    explore(result.say, [x, y + 0.02, z]);
    if (finished) playRewardFanfare();
  };

  const marked = expectedTarget(game);
  const shown = basket(game);

  return (
    <WorldMapBase
      config={WORLD_MAP_REGISTRY.interior_supermarket}
      obstacles={SUPERMARKET_OBSTACLES}
      visible={visible}
      avatarStyle={avatarStyle}
      avatarPoseRef={avatarPoseRef}
      teleportRequest={teleportRequest}
      walkSpeed={2.8}
      onExploreObject={onExploreObject}
    >
      {({ onGroundWalkClick, onTriggerExplore }) => {
        const target = (id: SupermarketTarget, children?: ReactNode) => (
          <Target
            {...SUPERMARKET_TARGETS[id]}
            id={id}
            // the counter stays still: a wobble would swing the till out of its box
            shake={wrong?.target === id && id !== 'cashier' ? wrong.seq : 0}
            onTap={(t) => handleTap(t, onTriggerExplore)}
          >
            {children}
          </Target>
        );
        return (
          <group name="Interior_Supermarket">
            <FloorTiles onClick={onGroundWalkClick} />

            {/* Back wall with a green band, and low side walls */}
            <mesh position={[0, 1.3, -3.4]} receiveShadow>
              <boxGeometry args={[11.9, 2.6, 0.2]} />
              <meshStandardMaterial color="#f1efe6" bumpMap={textures.plasterBump} bumpScale={0.012} roughness={0.9} />
            </mesh>
            <mesh position={[0, 0.2, -3.29]}>
              <boxGeometry args={[11.7, 0.4, 0.02]} />
              <meshStandardMaterial color="#16a34a" roughness={0.8} />
            </mesh>
            {[-5.75, 5.75].map((x) => (
              <mesh key={x} position={[x, 0.45, 0.4]} castShadow receiveShadow>
                <boxGeometry args={[0.2, 0.9, 7.8]} />
                <meshStandardMaterial color="#e5e7eb" bumpMap={textures.plasterBump} bumpScale={0.01} roughness={0.88} />
              </mesh>
            ))}

            <Aisle id="produce" />
            <Aisle id="bakery" />
            <Aisle id="dairy" />
            <Aisle id="grocery" />
            <Fridge position={[1.2, 0, -2.95]} />
            <Rack position={[3.6, 0, -2.95]} />
            <group position={[-4.9, 0, 1.4]}>
              <Cart shown={shown} />
            </group>
            <SupermarketProp kind="baskets" position={[-5.0, 0, 3.3]} />

            {/* A target stays while its item is away, so the tap still repeats the request */}
            {target(
              'apple',
              <>
                <AppleCrate />
                <BigItem item="apple" visible={!shown.apple} />
              </>,
            )}
            {target(
              'bread',
              <>
                <SupermarketProp kind="breadBasket" position={BREAD_BASKET_AT as [number, number, number]} />
                <BigItem item="bread" visible={!shown.bread} />
              </>,
            )}
            {target('milk', <BigItem item="milk" visible={!shown.milk} />)}
            {target('water', <BigItem item="water" visible={!shown.water} />)}
            {target('cereal', <BigItem item="cereal" visible={!shown.cereal} />)}
            {target('rice', <BigItem item="rice" visible={!shown.rice} />)}
            {target(
              'cashier',
              <>
                <Checkout paid={shown.paid} />
                <Cashier waveRef={waveRef} />
              </>,
            )}

            {hint && marked && <HintMarker {...SUPERMARKET_TARGETS[marked]} />}

            {/* Doormat and exit back to the street */}
            <mesh position={[0, 0.02, SUPERMARKET_EXIT.position[2]]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <planeGeometry args={[1.4, 0.9]} />
              <meshStandardMaterial color="#374151" roughness={1} />
            </mesh>
            <PortalTrigger
              {...SUPERMARKET_EXIT}
              color="#4ade80"
              avatarPoseRef={avatarPoseRef}
              enableProximity
              onEnter={() => onTravelToMap('town', { ...SUPERMARKET_TOWN_RETURN })}
            />
          </group>
        );
      }}
    </WorldMapBase>
  );
});

export default InteriorSupermarket;
