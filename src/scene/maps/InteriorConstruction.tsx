import { memo, useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import {
  expectedTarget,
  INITIAL,
  isRepeatTap,
  tap,
  workshop,
  type ConstructionState,
  type ConstructionTarget,
} from '../../domain/constructionVisit';
import type { AvatarStyle, SpeechKey, WorldMapId } from '../../domain/types';
import { playRewardFanfare } from '../../services/soundEngine';
import { getCafeTextures } from '../cafeTextures';
import {
  CONSTRUCTION_EXIT,
  CONSTRUCTION_OBSTACLES,
  CONSTRUCTION_TARGETS,
  CONSTRUCTION_TOWN_RETURN,
} from '../constructionLayout';
import { PortalTrigger } from '../PortalTrigger';
import { StylizedHumanoid } from '../StylizedCharacters';
import { WorldMapBase, type WorldMapBaseRenderApi } from '../WorldMapBase';
import { WORLD_MAP_REGISTRY, type AvatarPose } from '../worldNavigation';
import { HintMarker } from './bakeryProps';
import { ConstructionProp, HAMMER, LooseBrick, LOOSE, TAPE, Wall } from './constructionProps';
import { Target } from './InteriorTarget';

const HINT_MS = 5000;
const WELCOME_MS = 600;

export interface InteriorConstructionProps {
  visible: boolean;
  avatarStyle?: AvatarStyle;
  avatarPoseRef?: MutableRefObject<AvatarPose>;
  teleportRequest?: { x: number; z: number; yaw: number; seq: number } | null;
  onExploreObject?: (key: SpeechKey) => void;
  onTravelToMap: (target: WorldMapId, spawn?: AvatarPose) => void;
}

export const InteriorConstruction = memo(function InteriorConstruction({
  visible,
  avatarStyle,
  avatarPoseRef,
  teleportRequest,
  onExploreObject,
  onTravelToMap,
}: InteriorConstructionProps) {
  const textures = useMemo(() => getCafeTextures(), []);

  const [game, setGame] = useState<ConstructionState>(INITIAL);
  const [hint, setHint] = useState(false);
  const [wrong, setWrong] = useState<{ target: ConstructionTarget; seq: number } | null>(null);
  // Taps read the ref so two quick taps never act on the same stale state.
  const gameRef = useRef(game);
  const waveRef = useRef(0);
  const welcomeRef = useRef(0);
  const lastTapRef = useRef<{ target: ConstructionTarget; at: number } | null>(null);
  const exploreRef = useRef(onExploreObject);
  exploreRef.current = onExploreObject;

  useEffect(() => {
    welcomeRef.current = window.setTimeout(() => {
      waveRef.current = 1.6;
      exploreRef.current?.('buildsite_welcome');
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

  const handleTap = (target: ConstructionTarget, explore: WorldMapBaseRenderApi['onTriggerExplore']) => {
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
    const [x, y, z] = CONSTRUCTION_TARGETS[target].at;
    waveRef.current = finished ? 2.8 : 1.6;
    explore(result.say, [x, y + 0.02, z]);
    if (finished) playRewardFanfare();
  };

  const marked = expectedTarget(game);
  const shown = workshop(game);

  return (
    <WorldMapBase
      config={WORLD_MAP_REGISTRY.interior_construction}
      obstacles={CONSTRUCTION_OBSTACLES}
      visible={visible}
      avatarStyle={avatarStyle}
      avatarPoseRef={avatarPoseRef}
      teleportRequest={teleportRequest}
      walkSpeed={2.8}
      onExploreObject={onExploreObject}
    >
      {({ onGroundWalkClick, onTriggerExplore }) => {
        const target = (id: ConstructionTarget, children?: ReactNode) => (
          <Target
            {...CONSTRUCTION_TARGETS[id]}
            id={id}
            // the wall stays still: a wobble would swing what was built out of its box
            shake={wrong?.target === id && id !== 'wall' ? wrong.seq : 0}
            onTap={(t) => handleTap(t, onTriggerExplore)}
          >
            {children}
          </Target>
        );
        return (
          <group name="Interior_Construction">
            {/* Packed earth floor */}
            <mesh position={[0, 0, 1.3]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow onClick={onGroundWalkClick}>
              <planeGeometry args={[7, 7.4]} />
              <meshStandardMaterial color="#b9a284" bumpMap={textures.plasterBump} bumpScale={0.018} roughness={0.96} />
            </mesh>

            {/* Back wall behind the timber frame, and low plank side walls */}
            <mesh position={[0, 1.3, -2.35]} receiveShadow>
              <boxGeometry args={[7.3, 2.6, 0.2]} />
              <meshStandardMaterial color="#e7d8bd" bumpMap={textures.plasterBump} bumpScale={0.012} roughness={0.9} />
            </mesh>
            {[-3.55, 3.55].map((x) => (
              <mesh key={x} position={[x, 0.45, 1.2]} castShadow receiveShadow>
                <boxGeometry args={[0.2, 0.9, 7.2]} />
                <meshStandardMaterial color="#9a6a3f" bumpMap={textures.plasterBump} bumpScale={0.01} roughness={0.88} />
              </mesh>
            ))}

            <ConstructionProp kind="furniture" />

            {/* The foreman, dressed like the worker on the street */}
            <StylizedHumanoid
              position={CONSTRUCTION_TARGETS.foreman.at}
              scale={1.3}
              shirtColor="#334155"
              skinColor="#e2ab83"
              apronColor="#eab308"
              hat="hardhat"
              hatColor="#facc15"
              waveTimerRef={waveRef}
              blinkOffset={3}
            />
            {target('foreman')}

            {/* A target stays while its object is away, so the tap still repeats the request */}
            {target(
              'helmet',
              <ConstructionProp
                kind="helmet"
                visible={!shown.helmetTaken}
                position={LOOSE.helmet.at}
                rotation={[LOOSE.helmet.tilt, 0, 0]}
              />,
            )}
            {target(
              'stone',
              <>
                <ConstructionProp kind="stonePile" />
                <ConstructionProp kind="stone" visible={!shown.stonePlaced} position={LOOSE.stone} />
              </>,
            )}
            {target(
              'bricks',
              <>
                <ConstructionProp kind="brickPile" />
                <LooseBrick {...shown} />
              </>,
            )}
            {target('wall', <Wall {...shown} />)}
            {target(
              'tape',
              <ConstructionProp kind="tape" visible={!shown.measured} position={LOOSE.tape} scale={TAPE.restScale} />,
            )}
            {target(
              'wood',
              <>
                <ConstructionProp kind="lumber" />
                <ConstructionProp kind="board" visible={!shown.woodPlaced} position={LOOSE.board} />
              </>,
            )}
            {target(
              'hammer',
              // lying flat on the bench
              <ConstructionProp
                kind="hammer"
                visible={!shown.hammering}
                position={LOOSE.hammer}
                rotation={[-Math.PI / 2, 0, 0]}
                scale={HAMMER.restScale}
              />,
            )}
            {target('saw', <ConstructionProp kind="saw" position={[0, 0.4, 0]} />)}

            {hint && marked && <HintMarker {...CONSTRUCTION_TARGETS[marked]} />}

            {/* Doormat and exit back to the street */}
            <mesh position={[0, 0.015, CONSTRUCTION_EXIT.position[2]]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <planeGeometry args={[1.4, 0.9]} />
              <meshStandardMaterial color="#5c3a26" roughness={1} />
            </mesh>
            <PortalTrigger
              {...CONSTRUCTION_EXIT}
              color="#fbbf24"
              avatarPoseRef={avatarPoseRef}
              enableProximity
              onEnter={() => onTravelToMap('town', { ...CONSTRUCTION_TOWN_RETURN })}
            />
          </group>
        );
      }}
    </WorldMapBase>
  );
});

export default InteriorConstruction;
