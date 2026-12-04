import { describe, expect, it } from 'vitest';
import { CONCEPT_AUDIO_KEY } from '../../content/audioManifest';
import { WILDLIFE_AUDIO_LINES } from '../../content/speech/wildlife';
import { INTERIOR_TASKS } from '../interiorCompletion';
import { INVENTORY_CATALOG } from '../inventoryAndQuests';
import {
  expectedTarget,
  INITIAL,
  isRepeatTap,
  promptKey,
  tap,
  turtleSafe,
  WILD_REWARD_ID,
  WILD_STEPS,
  type WildItem,
} from '../wildlifeVisit';

const DONE = { step: WILD_STEPS.length };
const ITEMS: readonly WildItem[] = ['giraffe', 'elephant', 'zebra', 'panda', 'bamboo', 'flamingo', 'turtle'];
const STEPS = WILD_STEPS.map((_, step) => ({ step }));
const MISSION = ['guide', 'giraffe', 'elephant', 'zebra', 'flamingo', 'bamboo', 'turtle'] as const;
const WORDS = ['giraffe', 'elephant', 'zebra', 'panda', 'turtle', 'flamingo', 'habitat', 'protect'] as const;

describe('wildlifeVisit', () => {
  it('compares and describes the animals, finds the habitat and protects the turtle', () => {
    let state = INITIAL;
    const said = MISSION.map((target) => {
      const result = tap(state, target);
      expect(result.wrong).toBe(false);
      expect(result.state.step).toBe(state.step + 1);
      state = result.state;
      return result.say;
    });
    expect(said).toEqual([
      'wild_ask_tallest',
      'wild_ask_heavier',
      'wild_ask_stripes',
      'wild_ask_wings',
      'wild_ask_habitat',
      'wild_ask_protect',
      'wild_done',
    ]);
    expect(state).toEqual(DONE);
    expect(expectedTarget(state)).toBeNull();
    expect(INVENTORY_CATALOG[WILD_REWARD_ID]?.speechKey).toBe('wild_word_turtle');
  });

  it('closes the nest only once the turtle is protected', () => {
    expect(STEPS.some(turtleSafe)).toBe(false);
    expect(turtleSafe(DONE)).toBe(true);
  });

  it('does not advance on a wrong tap, and only counts it during the visit', () => {
    for (const state of [...STEPS, DONE]) {
      for (const target of ITEMS) {
        if (WILD_STEPS[state.step]?.target === target) continue;
        expect(tap(state, target), `${state.step} ${target}`).toEqual({
          state,
          say: `wild_that_${target}`,
          wrong: state.step < WILD_STEPS.length,
        });
      }
    }
  });

  it('repeats the request, without a mistake, for the ranger', () => {
    for (const state of [...STEPS.slice(1), DONE]) {
      expect(tap(state, 'guide')).toEqual({ state, say: promptKey(state), wrong: false });
    }
  });

  it('ignores a double tap, for longer once the visit is done', () => {
    const last = { target: 'zebra' as const, at: 1000 };
    expect(isRepeatTap(last, 'zebra', false, 1699)).toBe(true);
    expect(isRepeatTap(last, 'zebra', false, 1700)).toBe(false);
    expect(isRepeatTap(last, 'zebra', true, 3499)).toBe(true);
    expect(isRepeatTap(last, 'panda', false, 1100)).toBe(false);
  });

  it('asks with comparisons and features, with its own prefix and a cue list per line', () => {
    const all = Object.values(WILDLIFE_AUDIO_LINES).map((l) => l.phrase).join(' ').toLowerCase();
    for (const word of ['tallest', 'heavier', 'stripes', 'wings', 'wild', 'habitat', 'bamboo forest', 'protect']) {
      expect(all).toContain(word);
    }
    for (const [key, line] of Object.entries(WILDLIFE_AUDIO_LINES)) {
      expect(key.startsWith('wild_'), key).toBe(true);
      expect(line.src).toBe(`/audio/lesson1/${key}.mp3`);
      expect(line.cues.at(-1)?.viseme, key).toBeNull();
    }
  });

  it('records the animal words, each with a line that says it', () => {
    const { concepts, heard = [] } = INTERIOR_TASKS.wild_done!;
    expect(concepts).toEqual(['giraffe', 'elephant', 'zebra', 'flamingo', 'turtle']);
    expect(heard).toEqual(['panda', 'habitat', 'protect']);
    for (const id of WORDS) expect(CONCEPT_AUDIO_KEY[id]).toBe(`wild_word_${id}`);
  });

  it('has a recorded mp3 for every wildlife line', () => {
    const recorded = Object.keys(import.meta.glob('/public/audio/lesson1/wild_*.mp3'))
      .map((path) => path.split('/').pop()!.replace('.mp3', ''))
      .sort();
    expect(recorded).toEqual(Object.keys(WILDLIFE_AUDIO_LINES).sort());
  });
});
