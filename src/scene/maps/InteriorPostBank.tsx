import { memo, useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import {
  expectedTarget,
  INITIAL,
  isRepeatTap,
  reached,
  tap,
  type PostBankState,
  type PostBankTarget,
} from '../../domain/postBankVisit';
import type { AvatarStyle, SpeechKey, WorldMapId } from '../../domain/types';
import { playRewardFanfare } from '../../services/soundEngine';
import { getCafeTextures } from '../cafeTextures';
import { PortalTrigger } from '../PortalTrigger';
import { POST_BANK_EXIT, POST_BANK_OBSTACLES, POST_BANK_TARGETS, POST_BANK_TOWN_RETURN } from '../postBankLayout';
import { StylizedHumanoid } from '../StylizedCharacters';
import { WorldMapBase, type WorldMapBaseRenderApi } from '../WorldMapBase';
import { WORLD_MAP_REGISTRY, type AvatarPose } from '../worldNavigation';
import { HintMarker } from './bakeryProps';
import { Target } from './InteriorTarget';
import { Atm, ChangeTray, Coin, GlassScreen, Letters, Mailbox, Parcel, PostalScale, PostBankProp, RubberStamp } from './postBankProps';

const HINT_MS = 5000;
const WELCOME_MS = 600;

export interface InteriorPostBankProps {
  visible: boolean;
  avatarStyle?: AvatarStyle;
  avatarPoseRef?: MutableRefObject<AvatarPose>;
  teleportRequest?: { x: number; z: number; yaw: number; seq: number } | null;
  onExploreObject?: (key: SpeechKey) => void;
  /** Open the post office travel dialogue once the job is done. */
  onOpenDialogue?: () => void;
  onTravelToMap: (target: WorldMapId, spawn?: AvatarPose) => void;
}

export const InteriorPostBank = memo(function InteriorPostBank({
  visible,
  avatarStyle,
  avatarPoseRef,
  teleportRequest,
  onExploreObject,
  onOpenDialogue,
  onTravelToMap,
}: InteriorPostBankProps) {
  const textures = useMemo(() => getCafeTextures(), []);

  const [game, setGame] = useState<PostBankState>(INITIAL);
  const [hint, setHint] = useState(false);
  const [atmOn, setAtmOn] = useState(false);
  const [wrong, setWrong] = useState<{ target: PostBankTarget; seq: number } | null>(null);
  // Taps read the ref so two quick taps never act on the same stale state.
  const gameRef = useRef(game);
  const waveRef = useRef(0);
  const welcomeRef = useRef(0);
  const lastTapRef = useRef<{ target: PostBankTarget; at: number } | null>(null);
  const exploreRef = useRef(onExploreObject);
  exploreRef.current = onExploreObject;

  useEffect(() => {
    welcomeRef.current = window.setTimeout(() => {
      waveRef.current = 1.6;
      exploreRef.current?.('postbank_welcome');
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

  const handleTap = (target: PostBankTarget, explore: WorldMapBaseRenderApi['onTriggerExplore']) => {
    window.clearTimeout(welcomeRef.current);
    const previous = gameRef.current;
    const wasDone = expectedTarget(previous) === null;
    const now = performance.now();
    if (isRepeatTap(lastTapRef.current, target, wasDone, now)) return;
    lastTapRef.current = { target, at: now };
    if (target === 'atm') setAtmOn(true);
    const result = tap(previous, target);
    gameRef.current = result.state;
    setGame(result.state);
    // The travel dialogue takes over, so no scene line plays over its modal.
    if (result.travel) {
      onOpenDialogue?.();
      return;
    }
    if (result.wrong) {
      setWrong((w) => ({ target, seq: (w?.seq ?? 0) + 1 }));
      setHint(true);
    }
    const finished = !wasDone && expectedTarget(result.state) === null;
    const [x, y, z] = POST_BANK_TARGETS[target].at;
    waveRef.current = finished ? 2.8 : 1.6;
    explore(result.say, [x, y + 0.02, z]);
    if (finished) playRewardFanfare();
  };

  // Once done, the hint points at the clerk, who offers the conversation.
  const marked = expectedTarget(game) ?? 'clerk';

  return (
    <WorldMapBase
      config={WORLD_MAP_REGISTRY.interior_post_bank}
      obstacles={POST_BANK_OBSTACLES}
      visible={visible}
      avatarStyle={avatarStyle}
      avatarPoseRef={avatarPoseRef}
      teleportRequest={teleportRequest}
      walkSpeed={2.8}
      onExploreObject={onExploreObject}
    >
      {({ onGroundWalkClick, onTriggerExplore }) => {
        const target = (id: PostBankTarget, children?: ReactNode) => (
          <Target
            {...POST_BANK_TARGETS[id]}
            id={id}
            shake={wrong?.target === id ? wrong.seq : 0}
            onTap={(t) => handleTap(t, onTriggerExplore)}
          >
            {children}
          </Target>
        );
        return (
          <group name="Interior_PostBank">
            {/* Veined marble floor */}
            <mesh position={[0, 0, 1.3]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow onClick={onGroundWalkClick}>
              <planeGeometry args={[7, 7.4]} />
              <meshStandardMaterial color="#e7e5e4" map={textures.marbleColor} bumpMap={textures.marbleBump} bumpScale={0.008} roughness={0.45} />
            </mesh>

            {/* Pale back wall and low royal-blue side walls */}
            <mesh position={[0, 1.3, -2.3]} receiveShadow>
              <boxGeometry args={[7.3, 2.6, 0.2]} />
              <meshStandardMaterial color="#dbe4f5" bumpMap={textures.plasterBump} bumpScale={0.01} roughness={0.9} />
            </mesh>
            {[-3.55, 3.55].map((x) => (
              <mesh key={x} position={[x, 0.55, 1.2]} castShadow receiveShadow>
                <boxGeometry args={[0.2, 1.1, 7.2]} />
                <meshStandardMaterial color="#3159a8" bumpMap={textures.plasterBump} bumpScale={0.01} roughness={0.9} />
              </mesh>
            ))}

            <PostBankProp kind="furniture" />
            <GlassScreen />

            {/* The postal clerk, in the royal-blue uniform and cap of the street facade */}
            <StylizedHumanoid
              position={POST_BANK_TARGETS.clerk.at}
              scale={1.3}
              shirtColor="#1d4ed8"
              collarColor="#facc15"
              skinColor="#c98e6b"
              hairColor="#1e293b"
              hat="postal"
              hatColor="#1e40af"
              waveTimerRef={waveRef}
              blinkOffset={3.1}
            />
            {target('clerk')}

            {target(
              'letter',
              <Letters taken={reached(game, 'letter')} stamped={reached(game, 'stamp')} posted={reached(game, 'mailbox')} />,
            )}
            {target('stamp', <RubberStamp stamping={reached(game, 'stamp')} />)}
            {target('mailbox', <Mailbox posted={reached(game, 'mailbox')} />)}
            {/* Once weighed the parcel is on the scale, so nothing is left to tap here */}
            {!reached(game, 'scale') && target('package', <Parcel jumping={reached(game, 'package')} />)}
            {target('scale', <PostalScale weighed={reached(game, 'scale')} />)}
            {target('coin', <Coin paid={reached(game, 'coin')} />)}
            {target('change', <ChangeTray given={reached(game, 'change')} />)}
            {target('atm', <Atm on={atmOn} />)}

            {hint && <HintMarker {...POST_BANK_TARGETS[marked]} />}

            {/* Doormat and exit back to the street */}
            <mesh position={[0, 0.015, POST_BANK_EXIT.position[2]]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <planeGeometry args={[1.4, 0.9]} />
              <meshStandardMaterial color="#1e3a8a" roughness={1} />
            </mesh>
            <PortalTrigger
              {...POST_BANK_EXIT}
              color="#fbbf24"
              avatarPoseRef={avatarPoseRef}
              enableProximity
              onEnter={() => onTravelToMap('town', { ...POST_BANK_TOWN_RETURN })}
            />
          </group>
        );
      }}
    </WorldMapBase>
  );
});

export default InteriorPostBank;
