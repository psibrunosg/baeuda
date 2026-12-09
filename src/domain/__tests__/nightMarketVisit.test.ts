import { describe, expect, it } from 'vitest';
import { CONCEPT_AUDIO_KEY } from '../../content/audioManifest';
import { NIGHT_MARKET_AUDIO_LINES, type NightMarketSpeechKey } from '../../content/speech/nightMarket';
import {
  expectedTarget,
  hasDone,
  INITIAL,
  isDone,
  isRepeatTap,
  NIGHT_STEPS,
  promptKey,
  speakerOf,
  tap,
  validTargets,
  type NightMarketState,
  type NightMarketTarget,
} from '../nightMarketVisit';
import { recordInteriorCompletion } from '../interiorCompletion';
import { createInitialProfile } from '../learnerMemory';
import { INVENTORY_CATALOG } from '../inventoryAndQuests';
import { PLACES } from '../neighborhoodGraph';

const TARGETS: readonly NightMarketTarget[] = ['mia', 'taco', 'noodles', 'waffle', 'mild', 'spicy', 'ask', 'bag', 'berry'];
const WORDS = ['taco', 'noodles', 'waffle', 'spicy', 'mild', 'crunchy', 'take_away'] as const;
const STATES: readonly NightMarketState[] = Array.from({ length: NIGHT_STEPS.length + 1 }, (_, step) => ({ step }));

/** Taps the whole evening in order; every tap must be accepted. */
function play() {
  let state = INITIAL;
  const said: NightMarketSpeechKey[] = [];
  for (const { target } of NIGHT_STEPS) {
    const result = tap(state, target);
    expect(result.wrong, target).toBe(false);
    state = result.state;
    said.push(result.say);
  }
  return { state, said };
}

describe('night market evening', () => {
  it('goes Mia, taco truck, mild, noodle truck, bag, waffle truck, question, strawberry waffle, Mia, then is done', () => {
    expect(NIGHT_STEPS.map((s) => s.target)).toEqual(['mia', 'taco', 'mild', 'noodles', 'bag', 'waffle', 'ask', 'berry', 'mia']);
    const { state, said } = play();
    expect(isDone(state)).toBe(true);
    expect(expectedTarget(state)).toBeNull();
    expect(validTargets(state)).toEqual([]);
    expect(said).toEqual([...NIGHT_STEPS.slice(1).map((s) => s.say), 'night_mia_done']);
    expect(promptKey(INITIAL)).toBe('night_mia_welcome');
  });

  it('only moves on with the expected target', () => {
    for (const state of STATES) {
      for (const target of TARGETS) {
        const moved = tap(state, target).state !== state;
        expect(moved, `${state.step} ${target}`).toBe(validTargets(state).includes(target));
      }
    }
  });

  it('recasts "spicy" gently, since Mia cannot eat it, and says what an object out of turn is', () => {
    const sauce = { step: 2 };
    expect(tap(sauce, 'spicy')).toEqual({ state: sauce, say: 'night_luis_recast', wrong: true });
    expect(tap(sauce, 'mild').state).toEqual({ step: 3 });
    expect(tap(sauce, 'berry')).toEqual({ state: sauce, say: 'night_that_berry', wrong: true });
    expect(tap(sauce, 'noodles')).toEqual({ state: sauce, say: 'night_that_noodles', wrong: true });
    expect(tap({ step: 1 }, 'spicy')).toEqual({ state: { step: 1 }, say: 'night_that_card', wrong: true });
    expect(tap({ step: 1 }, 'ask')).toEqual({ state: { step: 1 }, say: 'night_that_card', wrong: true });
  });

  it('never counts talking to Mia as a mistake', () => {
    for (const state of STATES) {
      const mia = tap(state, 'mia');
      expect(mia.wrong).toBe(false);
      if (state.step > 0 && !isDone(state) && expectedTarget(state) !== 'mia') expect(mia).toEqual({ state, say: promptKey(state), wrong: false });
    }
    expect(tap({ step: 4 }, 'mia').say).toBe('night_mei_ask');
    expect(tap({ step: NIGHT_STEPS.length }, 'mia').say).toBe('night_mia_bye');
  });

  it('is calm once done: nothing is a mistake any more', () => {
    const done = { step: NIGHT_STEPS.length };
    for (const target of TARGETS) expect(tap(done, target).wrong, target).toBe(false);
  });

  it('says every line in the voice of the one who asks, as the voices are generated', () => {
    const who = (Object.keys(NIGHT_MARKET_AUDIO_LINES) as NightMarketSpeechKey[]).map((k) => [k, speakerOf(k)] as const);
    expect(who.filter(([, s]) => s === 'luis').map(([k]) => k)).toEqual(['night_luis_ask_sauce', 'night_luis_recast', 'night_luis_give']);
    expect(who.filter(([, s]) => s === 'mei').map(([k]) => k)).toEqual(['night_mei_ask', 'night_mei_give']);
    expect(who.filter(([, s]) => s === 'sam').map(([k]) => k)).toEqual(['night_sam_ask', 'night_sam_recommend', 'night_sam_give']);
    expect(speakerOf('night_that_card')).toBe('mia');
    expect(speakerOf('night_mia_done')).toBe('mia');
  });

  it('shows what is behind the learner: Mia only counts at the end', () => {
    expect(hasDone(INITIAL, 'taco')).toBe(false);
    expect(hasDone({ step: 3 }, 'taco')).toBe(true);
    expect(hasDone({ step: 3 }, 'mild')).toBe(true);
    expect(hasDone({ step: 3 }, 'noodles')).toBe(false);
    expect(hasDone({ step: 5 }, 'bag')).toBe(true);
    expect(hasDone({ step: 5 }, 'mia')).toBe(false);
    expect(hasDone({ step: NIGHT_STEPS.length }, 'mia')).toBe(true);
    expect(hasDone({ step: NIGHT_STEPS.length }, 'spicy')).toBe(false);
  });

  it('records the food words as learned and the rest as only heard, and rewards a street food box', () => {
    const task = recordInteriorCompletion(createInitialProfile(), 'night_mia_done', '2026-12-01T12:00:00.000Z');
    expect(task.completedLessonIds).toContain('map_night_market');
    expect(task.constellation.taco?.stage).toBe('root');
    expect(task.constellation.take_away?.stage).toBe('root');
    expect(task.constellation.spicy?.stage).toBe('seed');
    expect(task.constellation.crunchy?.stage).toBe('seed');
    expect(recordInteriorCompletion(task, 'night_mia_done', '2026-12-01T12:00:00.000Z')).toBe(task);
    for (const id of WORDS) expect(CONCEPT_AUDIO_KEY[id], id).toBe(`night_word_${id}`);
    expect(INVENTORY_CATALOG.food_box).toMatchObject({ label: 'Street food box', speechKey: 'night_box' });
    expect(PLACES.night_market?.grants).toEqual(['food_box']);
  });

  it('ignores a double tap, for longer once the evening is done', () => {
    const last = { target: 'taco' as const, at: 1000 };
    expect(isRepeatTap(last, 'taco', false, 1699)).toBe(true);
    expect(isRepeatTap(last, 'taco', false, 1700)).toBe(false);
    expect(isRepeatTap(last, 'taco', true, 3499)).toBe(true);
    expect(isRepeatTap(last, 'mia', false, 1100)).toBe(false);
    expect(isRepeatTap(null, 'mia', false, 0)).toBe(false);
  });

  it('speaks with its own prefix, a cue list per line and no Portuguese', () => {
    for (const [key, line] of Object.entries(NIGHT_MARKET_AUDIO_LINES)) {
      expect(key.startsWith('night_'), key).toBe(true);
      expect(line.src).toBe(`/audio/lesson1/${key}.mp3`);
      expect(line.cues.at(-1)?.viseme, key).toBeNull();
      expect(line.phrase, key).not.toMatch(/[ãõçáéíóúâêô]/i);
    }
  });

  it('has a recorded mp3 for every night_ line, and no other', () => {
    const recorded = Object.keys(import.meta.glob('/public/audio/lesson1/night_*.mp3'))
      .map((path) => path.split('/').pop()!.replace('.mp3', ''))
      .sort();
    expect(recorded).toEqual(Object.keys(NIGHT_MARKET_AUDIO_LINES).sort());
  });

  // The python script picks the voice by the first pattern that matches the key.
  it('gives each of the four speakers their own voice in generate_audio.py', () => {
    const script = Object.values(import.meta.glob('/scripts/generate_audio.py', { query: '?raw', import: 'default', eager: true }))[0] as string;
    const voices = [...script.matchAll(/^\s*\(r"([^"]+)", "([^"]+)"\),$/gm)].map(([, pattern, voice]) => [new RegExp(`^(?:${pattern})`), voice!] as const);
    expect(voices.length).toBeGreaterThan(40);
    const voiceFor = (key: string) => voices.find(([re]) => re.test(key))?.[1] ?? 'narrator';
    const bySpeaker: Record<string, Set<string>> = { mia: new Set(), luis: new Set(), mei: new Set(), sam: new Set() };
    for (const key of Object.keys(NIGHT_MARKET_AUDIO_LINES) as NightMarketSpeechKey[]) {
      if (key.startsWith('night_word_') || key === 'night_box') continue;
      bySpeaker[speakerOf(key)]!.add(voiceFor(key));
    }
    // one voice each, four different voices
    for (const [speaker, used] of Object.entries(bySpeaker)) expect(used.size, speaker).toBe(1);
    expect(new Set(Object.values(bySpeaker).map((s) => [...s][0])).size).toBe(4);
    // the words and the item are the narrator's, as everywhere else
    expect(voiceFor('night_word_taco')).toBe('narrator');
    expect(voiceFor('night_box')).toBe('narrator');
  });
});
