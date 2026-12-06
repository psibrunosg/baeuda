import { memo, useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import { NEWS_AUDIO_LINES } from '../../content/speech/news';
import {
  cardsDated,
  cardsFor,
  expectedTarget,
  INITIAL,
  isRepeatTap,
  latestHeadline,
  NEW_CARD,
  promptKey,
  tap,
  type NewsBulletin,
  type NewsCard,
  type NewsState,
  type NewsTarget,
  type NewsWeather,
} from '../../domain/newsStudioVisit';
import type { AvatarStyle, SpeechKey, WorldMapId } from '../../domain/types';
import { playRewardFanfare } from '../../services/soundEngine';
import { getCafeTextures } from '../cafeTextures';
import { NEWS_EXIT, NEWS_OBSTACLES, NEWS_SPARE_MIC_AT, NEWS_TARGETS, NEWS_TOWN_RETURN } from '../newsStudioLayout';
import { Booth, HeadlineCard, MixerLights, NewsProp, OnAirSign, StreetWindow, WeatherGlobe } from '../newsStudioProps';
import { PortalTrigger } from '../PortalTrigger';
import { StylizedHumanoid } from '../StylizedCharacters';
import { toyMaterial } from '../toyKit';
import { pottedPlantGeometry } from '../toyProps';
import { WorldMapBase, type WorldMapBaseRenderApi } from '../WorldMapBase';
import { WORLD_MAP_REGISTRY, type AvatarPose } from '../worldNavigation';
import { HintMarker } from './bakeryProps';
import { Target } from './InteriorTarget';

const HINT_MS = 5000;
const WELCOME_MS = 600;

export interface InteriorNewsStudioProps {
  visible: boolean;
  weather?: NewsWeather;
  completedLessonIds?: readonly string[];
  avatarStyle?: AvatarStyle;
  avatarPoseRef?: MutableRefObject<AvatarPose>;
  teleportRequest?: { x: number; z: number; yaw: number; seq: number } | null;
  onExploreObject?: (key: SpeechKey) => void;
  onTravelToMap: (target: WorldMapId, spawn?: AvatarPose) => void;
}

export const InteriorNewsStudio = memo(function InteriorNewsStudio({
  visible,
  weather = 'sunny',
  completedLessonIds = [],
  avatarStyle,
  avatarPoseRef,
  teleportRequest,
  onExploreObject,
  onTravelToMap,
}: InteriorNewsStudioProps) {
  const textures = useMemo(() => getCafeTextures(), []);
  // Taken once on the way in, so the show never changes halfway through.
  const [bulletin] = useState<NewsBulletin>(() => ({ weather, headline: latestHeadline(completedLessonIds) }));

  const [game, setGame] = useState<NewsState>(INITIAL);
  const [hint, setHint] = useState(false);
  const [retold, setRetold] = useState(0);
  const [wrong, setWrong] = useState<{ target: NewsTarget; seq: number } | null>(null);
  // Taps read the ref so two quick taps never act on the same stale state.
  const gameRef = useRef(game);
  const waveRef = useRef(0);
  const welcomeRef = useRef(0);
  const lastTapRef = useRef<{ target: NewsTarget; at: number } | null>(null);
  const exploreRef = useRef(onExploreObject);
  exploreRef.current = onExploreObject;

  useEffect(() => {
    welcomeRef.current = window.setTimeout(() => {
      waveRef.current = 1.6;
      exploreRef.current?.('news_welcome');
    }, WELCOME_MS);
    return () => window.clearTimeout(welcomeRef.current);
    // Once per visit; only refs are read.
  }, []);

  // `game` keeps its identity unless there is progress, so wrong taps do not restart the wait.
  // Every question is a riddle: the hint waits for it to be heard to the end, also when asked again.
  useEffect(() => {
    setHint(false);
    const delay = HINT_MS + NEWS_AUDIO_LINES[promptKey(game, bulletin)].fallbackDurationMs;
    const id = window.setTimeout(() => setHint(true), delay);
    return () => window.clearTimeout(id);
  }, [game, retold, bulletin]);

  const handleTap = (target: NewsTarget, explore: WorldMapBaseRenderApi['onTriggerExplore']) => {
    window.clearTimeout(welcomeRef.current);
    const previous = gameRef.current;
    const wasDone = expectedTarget(previous, bulletin) === null;
    const now = performance.now();
    if (isRepeatTap(lastTapRef.current, target, wasDone, now)) return;
    lastTapRef.current = { target, at: now };
    const result = tap(previous, target, bulletin);
    if (target === 'anchor') setRetold((n) => n + 1);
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
    const finished = !wasDone && expectedTarget(result.state, bulletin) === null;
    const [x, , z] = NEWS_TARGETS[target].at;
    waveRef.current = finished ? 2.8 : 1.6;
    explore(result.say, [x, 0.08, z]);
    if (finished) playRewardFanfare();
  };

  const expected = expectedTarget(game, bulletin);
  const cards = cardsFor(game, bulletin);
  const dated = cardsDated(game);

  return (
    <WorldMapBase
      config={WORLD_MAP_REGISTRY.news_studio}
      obstacles={NEWS_OBSTACLES}
      visible={visible}
      avatarStyle={avatarStyle}
      avatarPoseRef={avatarPoseRef}
      teleportRequest={teleportRequest}
      walkSpeed={2.8}
      onExploreObject={onExploreObject}
    >
      {({ onGroundWalkClick, onTriggerExplore }) => {
        const target = (id: NewsTarget, children?: ReactNode) => (
          <Target
            {...NEWS_TARGETS[id]}
            id={id}
            shake={wrong?.target === id ? wrong.seq : 0}
            onTap={(t) => handleTap(t, onTriggerExplore)}
          >
            {children}
          </Target>
        );
        const card = (id: NewsCard) =>
          target(
            id,
            <HeadlineCard icon={cards[id]} band={dated ? (NEW_CARD[bulletin.headline] === id ? 'now' : 'yesterday') : undefined} />,
          );
        return (
          <group name="Interior_NewsStudio">
            {/* Warm plank floor and the rug in front of the desk */}
            <mesh position={[0, 0, 1.3]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow onClick={onGroundWalkClick}>
              <planeGeometry args={[7, 7.4]} />
              <meshStandardMaterial map={textures.floorPlankColor} bumpMap={textures.floorPlankBump} bumpScale={0.01} roughness={0.8} />
            </mesh>
            <mesh position={[0, 0.008, 1.35]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow onClick={onGroundWalkClick}>
              <planeGeometry args={[2.8, 1.1]} />
              <meshStandardMaterial color="#7c3f58" roughness={1} />
            </mesh>

            {/* Foam-covered back wall and low side walls */}
            <mesh position={[0, 1.3, -2.3]} receiveShadow>
              <boxGeometry args={[7.3, 2.6, 0.2]} />
              <meshStandardMaterial color="#232b42" roughness={1} />
            </mesh>
            <NewsProp kind="foam" castShadow={false} />
            {[-3.55, 3.55].map((x) => (
              <mesh key={x} position={[x, 0.55, 1.2]} castShadow receiveShadow>
                <boxGeometry args={[0.2, 1.1, 7.2]} />
                <meshStandardMaterial color="#47567a" bumpMap={textures.plasterBump} bumpScale={0.01} roughness={0.9} />
              </mesh>
            ))}

            <NewsProp kind="furniture" />
            <Booth />
            <StreetWindow weather={bulletin.weather} />
            <OnAirSign lit={expected === null} />
            <MixerLights />
            <WeatherGlobe />
            <mesh geometry={pottedPlantGeometry()} material={toyMaterial()} position={[2.3, 0, 1.45]} castShadow raycast={() => null} />

            {/* The presenter */}
            <StylizedHumanoid
              position={NEWS_TARGETS.anchor.at}
              scale={1.3}
              shirtColor="#7c3aed"
              collarColor="#f8fafc"
              skinColor="#c98d63"
              hairColor="#1c1917"
              glasses
              glassesColor="#111827"
              waveTimerRef={waveRef}
              blinkOffset={1.3}
            />
            {target('anchor')}
            <NewsProp kind="spareMic" position={NEWS_SPARE_MIC_AT} gloss />

            {card('card_a')}
            {card('card_b')}
            {target('sun', <NewsProp kind="sun" />)}
            {target('cloud', <NewsProp kind="cloud" />)}
            {target('rain', <NewsProp kind="rain" />)}
            {target('camera', <NewsProp kind="camera" rotation={[0, -0.6, 0]} gloss />)}
            {target('headphones', <NewsProp kind="headphones" gloss />)}
            {target('microphone', <NewsProp kind="microphone" gloss />)}
            {target('onair', <NewsProp kind="button" gloss />)}

            {hint && expected && <HintMarker {...NEWS_TARGETS[expected]} />}

            {/* Doormat and exit back to the street */}
            <mesh position={[0, 0.015, NEWS_EXIT.position[2]]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <planeGeometry args={[1.4, 0.9]} />
              <meshStandardMaterial color="#b45309" roughness={1} />
            </mesh>
            <PortalTrigger
              {...NEWS_EXIT}
              color="#38bdf8"
              avatarPoseRef={avatarPoseRef}
              enableProximity
              onEnter={() => onTravelToMap('town', { ...NEWS_TOWN_RETURN })}
            />
          </group>
        );
      }}
    </WorldMapBase>
  );
});

export default InteriorNewsStudio;
