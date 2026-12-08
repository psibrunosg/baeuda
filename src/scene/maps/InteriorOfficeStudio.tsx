import { memo, useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import { OFFICE_AUDIO_LINES } from '../../content/speech/office';
import { expectedTarget, INITIAL, isRepeatTap, promptKey, tap, type OfficeState, type OfficeTarget } from '../../domain/officeStudioVisit';
import type { AvatarStyle, SpeechKey, WorldMapId } from '../../domain/types';
import { playRewardFanfare } from '../../services/soundEngine';
import { getCafeTextures } from '../cafeTextures';
import { NewsProp } from '../newsStudioProps';
import { OFFICE_EXIT, OFFICE_OBSTACLES, OFFICE_PODCAST_DESK, OFFICE_TARGETS, OFFICE_TOWN_RETURN } from '../officeStudioLayout';
import { BrickWall, GlassPartition, OfficeChairs, OfficeLamps, OfficeProp } from '../officeStudioProps';
import { PortalTrigger } from '../PortalTrigger';
import { StylizedHumanoid } from '../StylizedCharacters';
import { toyMaterial } from '../toyKit';
import { pottedPlantGeometry, salonMugGeometry } from '../toyProps';
import { WorldMapBase, type WorldMapBaseRenderApi } from '../WorldMapBase';
import { WORLD_MAP_REGISTRY, type AvatarPose } from '../worldNavigation';
import { HintMarker } from './bakeryProps';
import { Target } from './InteriorTarget';

const HINT_MS = 5000;
const WELCOME_MS = 600;

/** Mugs on the meeting table, relative to the table target. */
const MUGS: readonly [number, number][] = [
  [-0.35, -0.25],
  [0.35, 0.28],
  [-0.8, 0.25],
];

export interface InteriorOfficeStudioProps {
  visible: boolean;
  avatarStyle?: AvatarStyle;
  avatarPoseRef?: MutableRefObject<AvatarPose>;
  teleportRequest?: { x: number; z: number; yaw: number; seq: number } | null;
  onExploreObject?: (key: SpeechKey) => void;
  onTravelToMap: (target: WorldMapId, spawn?: AvatarPose) => void;
}

export const InteriorOfficeStudio = memo(function InteriorOfficeStudio({
  visible,
  avatarStyle,
  avatarPoseRef,
  teleportRequest,
  onExploreObject,
  onTravelToMap,
}: InteriorOfficeStudioProps) {
  const textures = useMemo(() => getCafeTextures(), []);

  const [game, setGame] = useState<OfficeState>(INITIAL);
  const [hint, setHint] = useState(false);
  const [retold, setRetold] = useState(0);
  const [wrong, setWrong] = useState<{ target: OfficeTarget; seq: number } | null>(null);
  // Taps read the ref so two quick taps never act on the same stale state.
  const gameRef = useRef(game);
  const waveRef = useRef(0);
  const welcomeRef = useRef(0);
  const lastTapRef = useRef<{ target: OfficeTarget; at: number } | null>(null);
  const exploreRef = useRef(onExploreObject);
  exploreRef.current = onExploreObject;

  useEffect(() => {
    welcomeRef.current = window.setTimeout(() => {
      waveRef.current = 1.6;
      exploreRef.current?.('office_welcome');
    }, WELCOME_MS);
    return () => window.clearTimeout(welcomeRef.current);
    // Once per visit; only refs are read.
  }, []);

  // `game` keeps its identity unless there is progress, so wrong taps do not restart the wait.
  // Every question is a riddle: the hint waits for it to be heard to the end, also when asked again.
  useEffect(() => {
    setHint(false);
    const delay = HINT_MS + OFFICE_AUDIO_LINES[promptKey(game)].fallbackDurationMs;
    const id = window.setTimeout(() => setHint(true), delay);
    return () => window.clearTimeout(id);
  }, [game, retold]);

  const handleTap = (target: OfficeTarget, explore: WorldMapBaseRenderApi['onTriggerExplore']) => {
    window.clearTimeout(welcomeRef.current);
    const previous = gameRef.current;
    const wasDone = expectedTarget(previous) === null;
    const now = performance.now();
    if (isRepeatTap(lastTapRef.current, target, wasDone, now)) return;
    lastTapRef.current = { target, at: now };
    const result = tap(previous, target);
    if (target === 'maya') setRetold((n) => n + 1);
    gameRef.current = result.state;
    setGame(result.state);
    if (result.wrong) {
      setWrong((w) => ({ target, seq: (w?.seq ?? 0) + 1 }));
      setHint(true);
    } else if (result.state !== previous) {
      // the hint of the step just finished must not flash on the next answer
      setHint(false);
      setWrong(null);
    }
    const finished = !wasDone && expectedTarget(result.state) === null;
    const [x, , z] = OFFICE_TARGETS[target].at;
    waveRef.current = finished ? 2.8 : 1.6;
    explore(result.say, [x, 0.08, z]);
    if (finished) playRewardFanfare();
  };

  const expected = expectedTarget(game);
  const [deskX, deskY, deskZ] = OFFICE_PODCAST_DESK.at;

  return (
    <WorldMapBase
      config={WORLD_MAP_REGISTRY.office_studio}
      obstacles={OFFICE_OBSTACLES}
      visible={visible}
      avatarStyle={avatarStyle}
      avatarPoseRef={avatarPoseRef}
      teleportRequest={teleportRequest}
      walkSpeed={2.8}
      onExploreObject={onExploreObject}
    >
      {({ onGroundWalkClick, onTriggerExplore }) => {
        const target = (id: OfficeTarget, children?: ReactNode) => (
          <Target
            {...OFFICE_TARGETS[id]}
            id={id}
            shake={wrong?.target === id ? wrong.seq : 0}
            onTap={(t) => handleTap(t, onTriggerExplore)}
          >
            {children}
          </Target>
        );
        return (
          <group name="Interior_OfficeStudio">
            {/* Wide plank floor and a grey rug under the meeting table */}
            <mesh position={[0, 0, 1.3]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow onClick={onGroundWalkClick}>
              <planeGeometry args={[7, 7.4]} />
              <meshStandardMaterial map={textures.floorPlankColor} bumpMap={textures.floorPlankBump} bumpScale={0.01} roughness={0.8} />
            </mesh>
            <mesh position={[0.3, 0.008, 0.25]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow onClick={onGroundWalkClick}>
              <planeGeometry args={[2.9, 2.0]} />
              <meshStandardMaterial color="#64748b" roughness={1} />
            </mesh>

            {/* Exposed brick back wall and low plaster side walls */}
            <BrickWall />
            {[-3.55, 3.55].map((x) => (
              <mesh key={x} position={[x, 0.55, 1.2]} castShadow receiveShadow>
                <boxGeometry args={[0.2, 1.1, 7.2]} />
                <meshStandardMaterial color="#e7e0d6" bumpMap={textures.plasterBump} bumpScale={0.01} roughness={0.9} />
              </mesh>
            ))}

            <OfficeProp kind="furniture" />
            <OfficeChairs />
            <OfficeLamps />
            <GlassPartition />
            <NewsProp kind="headphones" position={[deskX - 0.28, deskY, deskZ - 0.05]} gloss />
            <mesh geometry={pottedPlantGeometry()} material={toyMaterial()} position={[-2.85, 0, 2.4]} castShadow raycast={() => null} />

            {/* Maya, the mentor */}
            <StylizedHumanoid
              position={OFFICE_TARGETS.maya.at}
              scale={1.3}
              shirtColor="#0d9488"
              collarColor="#f8fafc"
              skinColor="#a86b4c"
              hairColor="#2b1b12"
              waveTimerRef={waveRef}
              blinkOffset={0.7}
            />
            {target('maya')}

            {target('whiteboard', <OfficeProp kind="whiteboard" />)}
            {target('calendar', <OfficeProp kind="calendar" castShadow={false} />)}
            {target('clock', <OfficeProp kind="clock" castShadow={false} />)}
            {target('screen', <OfficeProp kind="screen" castShadow={false} />)}
            {target(
              'table',
              <>
                <OfficeProp kind="table" />
                {MUGS.map(([x, z]) => (
                  <mesh key={x} geometry={salonMugGeometry()} material={toyMaterial()} position={[x, 0.785, z]} castShadow raycast={() => null} />
                ))}
              </>,
            )}
            {target('microphone', <NewsProp kind="microphone" gloss />)}
            {target('notes', <OfficeProp kind="notes" castShadow={false} />)}

            {hint && expected && <HintMarker {...OFFICE_TARGETS[expected]} />}

            {/* Doormat and exit back to the street */}
            <mesh position={[0, 0.015, OFFICE_EXIT.position[2]]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <planeGeometry args={[1.4, 0.9]} />
              <meshStandardMaterial color="#1f2937" roughness={1} />
            </mesh>
            <PortalTrigger
              {...OFFICE_EXIT}
              color="#38bdf8"
              avatarPoseRef={avatarPoseRef}
              enableProximity
              onEnter={() => onTravelToMap('town', { ...OFFICE_TOWN_RETURN })}
            />
          </group>
        );
      }}
    </WorldMapBase>
  );
});

export default InteriorOfficeStudio;
