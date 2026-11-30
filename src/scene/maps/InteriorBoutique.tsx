import { memo, useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import {
  expectedTarget,
  INITIAL,
  inShop,
  isRepeatTap,
  reached,
  tap,
  type BoutiqueState,
  type BoutiqueTarget,
} from '../../domain/boutiqueVisit';
import type { AvatarStyle, SpeechKey, WorldMapId } from '../../domain/types';
import { playRewardFanfare } from '../../services/soundEngine';
import { BOUTIQUE_EXIT, BOUTIQUE_OBSTACLES, BOUTIQUE_TARGETS, BOUTIQUE_TOWN_RETURN } from '../boutiqueLayout';
import { getCafeTextures } from '../cafeTextures';
import { PortalTrigger } from '../PortalTrigger';
import { StylizedHumanoid } from '../StylizedCharacters';
import { WorldMapBase, type WorldMapBaseRenderApi } from '../WorldMapBase';
import { WORLD_MAP_REGISTRY, type AvatarPose } from '../worldNavigation';
import { HintMarker } from './bakeryProps';
import { BoutiqueProp, Curtain, HatStand, Mannequin, Mirror, Register } from './boutiqueProps';
import { Target } from './InteriorTarget';

const HINT_MS = 5000;
const WELCOME_MS = 600;

export interface InteriorBoutiqueProps {
  visible: boolean;
  avatarStyle?: AvatarStyle;
  avatarPoseRef?: MutableRefObject<AvatarPose>;
  teleportRequest?: { x: number; z: number; yaw: number; seq: number } | null;
  onExploreObject?: (key: SpeechKey) => void;
  /** Open the Avatar Shop once the job is done. */
  onOpenShop?: () => void;
  onTravelToMap: (target: WorldMapId, spawn?: AvatarPose) => void;
}

export const InteriorBoutique = memo(function InteriorBoutique({
  visible,
  avatarStyle,
  avatarPoseRef,
  teleportRequest,
  onExploreObject,
  onOpenShop,
  onTravelToMap,
}: InteriorBoutiqueProps) {
  const textures = useMemo(() => getCafeTextures(), []);

  const [game, setGame] = useState<BoutiqueState>(INITIAL);
  const [hint, setHint] = useState(false);
  const [wrong, setWrong] = useState<{ target: BoutiqueTarget; seq: number } | null>(null);
  // Taps read the ref so two quick taps never act on the same stale state.
  const gameRef = useRef(game);
  const waveRef = useRef(0);
  const welcomeRef = useRef(0);
  const lastTapRef = useRef<{ target: BoutiqueTarget; at: number } | null>(null);
  const exploreRef = useRef(onExploreObject);
  exploreRef.current = onExploreObject;

  useEffect(() => {
    welcomeRef.current = window.setTimeout(() => {
      waveRef.current = 1.6;
      exploreRef.current?.('boutique_welcome');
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

  const handleTap = (target: BoutiqueTarget, explore: WorldMapBaseRenderApi['onTriggerExplore']) => {
    window.clearTimeout(welcomeRef.current);
    const previous = gameRef.current;
    const wasDone = expectedTarget(previous) === null;
    const now = performance.now();
    if (isRepeatTap(lastTapRef.current, target, wasDone, now)) return;
    lastTapRef.current = { target, at: now };
    const result = tap(previous, target);
    gameRef.current = result.state;
    setGame(result.state);
    // The Avatar Shop takes over, so no scene line plays over its modal.
    if (result.shop) {
      onOpenShop?.();
      return;
    }
    if (result.wrong) {
      setWrong((w) => ({ target, seq: (w?.seq ?? 0) + 1 }));
      setHint(true);
    }
    const finished = !wasDone && expectedTarget(result.state) === null;
    const [x, y, z] = BOUTIQUE_TARGETS[target].at;
    waveRef.current = finished ? 2.8 : 1.6;
    explore(result.say, [x, y + 0.02, z]);
    if (finished) playRewardFanfare();
  };

  // Once done, the hint points at the owner, who opens the shop.
  const marked = expectedTarget(game) ?? 'owner';
  const wearing = reached(game, 'curtain') ? 'small' : reached(game, 'mirror') && !reached(game, 'smallCoat') ? 'big' : null;

  return (
    <WorldMapBase
      config={WORLD_MAP_REGISTRY.interior_boutique}
      obstacles={BOUTIQUE_OBSTACLES}
      visible={visible}
      avatarStyle={avatarStyle}
      avatarPoseRef={avatarPoseRef}
      teleportRequest={teleportRequest}
      walkSpeed={2.8}
      onExploreObject={onExploreObject}
    >
      {({ onGroundWalkClick, onTriggerExplore }) => {
        // A garment that left its place is not rendered, so it takes no taps.
        const target = (id: BoutiqueTarget, children?: ReactNode) =>
          inShop(game, id) && (
            <Target
              {...BOUTIQUE_TARGETS[id]}
              id={id}
              shake={wrong?.target === id ? wrong.seq : 0}
              onTap={(t) => handleTap(t, onTriggerExplore)}
            >
              {children}
            </Target>
          );
        return (
          <group name="Interior_Boutique">
            {/* Parquet floor and a round rug in front of the displays */}
            <mesh position={[0, 0, 1.3]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow onClick={onGroundWalkClick}>
              <planeGeometry args={[7, 7.4]} />
              <meshStandardMaterial map={textures.floorPlankColor} bumpMap={textures.floorPlankBump} bumpScale={0.01} roughness={0.75} />
            </mesh>
            <mesh position={[0, 0.008, 0.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow onClick={onGroundWalkClick}>
              <circleGeometry args={[1.35, 40]} />
              <meshStandardMaterial color="#f6d5dc" bumpMap={textures.awningBump} bumpScale={0.012} roughness={0.95} />
            </mesh>

            {/* Pastel back wall and low sage side walls */}
            <mesh position={[0, 1.3, -2.3]} receiveShadow>
              <boxGeometry args={[7.3, 2.6, 0.2]} />
              <meshStandardMaterial color="#f8dce0" map={textures.plasterColor} bumpMap={textures.plasterBump} bumpScale={0.01} roughness={0.9} />
            </mesh>
            {[-3.55, 3.55].map((x) => (
              <mesh key={x} position={[x, 0.55, 1.2]} castShadow receiveShadow>
                <boxGeometry args={[0.2, 1.1, 7.2]} />
                <meshStandardMaterial color="#a7d3c4" map={textures.plasterColor} bumpMap={textures.plasterBump} bumpScale={0.01} roughness={0.9} />
              </mesh>
            ))}

            <BoutiqueProp kind="furniture" />
            <Mannequin position={[-2.15, 0, 1.5]} />

            {/* The boutique owner, dressed like the one on the street */}
            <StylizedHumanoid
              position={BOUTIQUE_TARGETS.owner.at}
              scale={1.3}
              shirtColor="#34d399"
              skinColor="#f2c4a2"
              hairColor="#4a2511"
              collarColor="#fef3c7"
              hat="beret"
              hatColor="#fb7185"
              waveTimerRef={waveRef}
              blinkOffset={1.8}
            />
            {target('owner')}

            {target('redCoat', <BoutiqueProp kind="redCoat" />)}
            {target('bigCoat', <BoutiqueProp kind="bigCoat" />)}
            {target('smallCoat', <BoutiqueProp kind="smallCoat" />)}
            {target('mirror', <Mirror wearing={wearing} />)}
            {target('curtain', <Curtain open={reached(game, 'curtain')} />)}
            {target('hat', <HatStand taken={reached(game, 'hat')} />)}
            {target('scarf', <BoutiqueProp kind="scarf" />)}
            {target('register', <Register paid={reached(game, 'register')} />)}

            {hint && <HintMarker {...BOUTIQUE_TARGETS[marked]} />}

            {/* Doormat and exit back to the street */}
            <mesh position={[0, 0.015, BOUTIQUE_EXIT.position[2]]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <planeGeometry args={[1.4, 0.9]} />
              <meshStandardMaterial color="#2f6f62" roughness={1} />
            </mesh>
            <PortalTrigger
              {...BOUTIQUE_EXIT}
              color="#fbbf24"
              avatarPoseRef={avatarPoseRef}
              enableProximity
              onEnter={() => onTravelToMap('town', { ...BOUTIQUE_TOWN_RETURN })}
            />
          </group>
        );
      }}
    </WorldMapBase>
  );
});

export default InteriorBoutique;
