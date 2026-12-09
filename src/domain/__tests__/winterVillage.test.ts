import { describe, expect, it } from 'vitest';
import { CONCEPT_AUDIO_KEY } from '../../content/audioManifest';
import { WINTER_AUDIO_LINES, type WinterSpeechKey } from '../../content/speech/winterVillage';
import { CONCEPT_VISUALS } from '../../content/lesson1Cafe';
import { ALL_CONCEPTS } from '../constellation';
import { CURRICULUM_MAP } from '../curriculumMap';
import { INTERIOR_TASKS } from '../interiorCompletion';
import { INVENTORY_CATALOG } from '../inventoryAndQuests';
import { PLACES } from '../neighborhoodGraph';
import {
  expectedTarget,
  hasDone,
  INITIAL,
  isDone,
  isRepeatTap,
  promptKey,
  tap,
  validTargets,
  WINTER_STEPS,
  type WinterState,
  type WinterTarget,
} from '../winterVillage';

const TARGETS: readonly WinterTarget[] = ['host', 'snowman', 'gloves', 'skates', 'cocoa', 'sled', 'lake'];
const NEW_WORDS = ['snow', 'ice', 'skate', 'gloves', 'freezing', 'cozy', 'holiday', 'memories'] as const;
const STATES: readonly WinterState[] = Array.from({ length: WINTER_STEPS.length + 1 }, (_, step) => ({ step }));

/** Taps the whole visit in order; every tap must be accepted. */
function play() {
  let state = INITIAL;
  const said: WinterSpeechKey[] = [];
  for (const { target } of WINTER_STEPS) {
    const result = tap(state, target);
    expect(result.wrong, target).toBe(false);
    state = result.state;
    said.push(result.say);
  }
  return { state, said };
}

describe('winter village visit', () => {
  it('goes Greta, snowman, gloves, skates and hot chocolate, then is done', () => {
    expect(WINTER_STEPS.map((s) => s.target)).toEqual(['host', 'snowman', 'gloves', 'skates', 'cocoa']);
    const { state, said } = play();
    expect(isDone(state)).toBe(true);
    expect(expectedTarget(state)).toBeNull();
    expect(validTargets(state)).toEqual([]);
    expect(said).toEqual([...WINTER_STEPS.slice(1).map((s) => s.say), 'winter_done']);
    expect(promptKey(INITIAL)).toBe('winter_welcome');
  });

  it('only moves on with the expected target', () => {
    for (const state of STATES) {
      for (const target of TARGETS) {
        const moved = tap(state, target).state !== state;
        expect(moved, `${state.step} ${target}`).toBe(validTargets(state).includes(target));
      }
    }
  });

  it('says what an object is when it is tapped out of turn, and counts it as a mistake', () => {
    expect(tap({ step: 2 }, 'skates')).toEqual({ state: { step: 2 }, say: 'winter_that_skates', wrong: true });
    expect(tap({ step: 2 }, 'sled')).toEqual({ state: { step: 2 }, say: 'winter_that_sled', wrong: true });
    expect(tap({ step: 1 }, 'lake')).toEqual({ state: { step: 1 }, say: 'winter_that_lake', wrong: true });
  });

  it('never counts talking to Greta as a mistake: she repeats the task, then says goodbye', () => {
    for (const state of STATES) {
      const host = tap(state, 'host');
      expect(host.wrong).toBe(false);
      expect(host.state).toEqual(state.step === 0 ? { step: 1 } : state);
    }
    expect(tap({ step: 2 }, 'host').say).toBe('winter_ask_gloves');
    expect(tap({ step: WINTER_STEPS.length }, 'host').say).toBe('winter_host_bye');
  });

  it('is calm once done: nothing is a mistake any more', () => {
    const done = { step: WINTER_STEPS.length };
    for (const target of TARGETS) expect(tap(done, target).wrong, target).toBe(false);
  });

  it('knows which steps are behind the learner', () => {
    expect(hasDone(INITIAL, 'gloves')).toBe(false);
    expect(hasDone({ step: 3 }, 'gloves')).toBe(true);
    expect(hasDone({ step: 3 }, 'skates')).toBe(false);
    expect(hasDone({ step: 5 }, 'sled')).toBe(false);
  });

  it('ignores a double tap, for longer once the visit is done', () => {
    const last = { target: 'snowman' as const, at: 1000 };
    expect(isRepeatTap(last, 'snowman', false, 1699)).toBe(true);
    expect(isRepeatTap(last, 'snowman', false, 1700)).toBe(false);
    expect(isRepeatTap(last, 'snowman', true, 3499)).toBe(true);
    expect(isRepeatTap(last, 'host', false, 1100)).toBe(false);
    expect(isRepeatTap(null, 'host', false, 0)).toBe(false);
    // right after the last answer, a tap on Greta must not talk over the final line
    const finished = { target: 'cocoa' as const, at: 1000 };
    expect(isRepeatTap(finished, 'host', true, 3499)).toBe(true);
    expect(isRepeatTap(finished, 'host', true, 3500)).toBe(false);
  });
});

describe('winter village in the learning system', () => {
  it('records the winter words and rewards a hot chocolate', () => {
    const { concepts, heard = [] } = INTERIOR_TASKS.winter_done!;
    expect(INTERIOR_TASKS.winter_done!.activityId).toBe('map_winter_village');
    expect(concepts).toEqual(['scarf', 'gloves', 'skate', 'cozy']);
    expect(heard).toEqual(['snow', 'ice', 'freezing', 'holiday', 'memories']);
    // scarf already belongs to the boutique; every new word has its own winter_word_ line
    for (const id of NEW_WORDS) expect(CONCEPT_AUDIO_KEY[id], id).toBe(`winter_word_${id}`);
    expect(INVENTORY_CATALOG.hot_chocolate).toMatchObject({ label: 'Hot chocolate', speechKey: 'winter_word_hot_chocolate' });
    expect(PLACES.winter_village).toEqual({ level: 'a2', grants: ['hot_chocolate'] });
  });

  it('adds each new word to the constellation, A2 and the 3D constellation', () => {
    for (const id of NEW_WORDS) {
      expect(ALL_CONCEPTS, id).toContain(id);
      expect(CURRICULUM_MAP.a2.coreConcepts, id).toContain(id);
      expect(CONCEPT_VISUALS[id].position3D[1], id).toBe(-16.55);
    }
  });

  it('has a recorded mp3 for every winter_ line', () => {
    const recorded = Object.keys(import.meta.glob('/public/audio/lesson1/winter_*.mp3'))
      .map((path) => path.split('/').pop()!.replace('.mp3', ''))
      .sort();
    expect(recorded).toEqual(Object.keys(WINTER_AUDIO_LINES).sort());
  });

  it('speaks with its own prefix, a cue list per line and no Portuguese', () => {
    for (const [key, line] of Object.entries(WINTER_AUDIO_LINES)) {
      expect(key.startsWith('winter_'), key).toBe(true);
      expect(line.src).toBe(`/audio/lesson1/${key}.mp3`);
      expect(line.cues.at(-1)?.viseme, key).toBeNull();
      expect(line.phrase, key).not.toMatch(/[ãõçáéíóúâêô]/i);
    }
  });

  it('says every new word on the way, and has a word line for each', () => {
    const text = [promptKey(INITIAL), ...play().said].map((key) => WINTER_AUDIO_LINES[key].phrase).join(' ').toLowerCase();
    for (const id of NEW_WORDS) {
      expect(text, id).toContain(id);
      expect(WINTER_AUDIO_LINES[`winter_word_${id}`].phrase.toLowerCase(), id).toBe(`${id}.`);
    }
    expect(text).toContain('scarf');
    expect(text).toContain('hot chocolate');
  });
});
