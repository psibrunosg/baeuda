import { describe, expect, it } from 'vitest';
import { CONCEPT_AUDIO_KEY } from '../../content/audioManifest';
import { DESERT_AUDIO_LINES } from '../../content/speech/desert';
import { INTERIOR_TASKS } from '../interiorCompletion';
import { INVENTORY_CATALOG } from '../inventoryAndQuests';
import {
  DESERT_REWARD_ID,
  DESERT_STEPS,
  expectedTarget,
  INITIAL,
  isRepeatTap,
  promptKey,
  tap,
  type DesertItem,
} from '../desertVisit';

const DONE = { step: DESERT_STEPS.length };
const ITEMS: readonly DesertItem[] = ['map', 'compass', 'oasis', 'palm', 'ruins'];
const STEPS = DESERT_STEPS.map((_, step) => ({ step }));
const MISSION = ['guide', 'map', 'compass', 'oasis', 'palm', 'ruins'] as const;
const WORDS = ['dry', 'hot', 'thirsty', 'shade', 'sand', 'map', 'compass', 'ancient', 'explore'] as const;
const NEW_WORDS = ['dry', 'thirsty', 'shade', 'map', 'compass', 'explore'] as const;

describe('desertVisit', () => {
  it('takes the map and compass, finds water and shade, then the ancient ruins', () => {
    let state = INITIAL;
    const said = MISSION.map((target) => {
      const result = tap(state, target);
      expect(result.wrong).toBe(false);
      expect(result.state.step).toBe(state.step + 1);
      state = result.state;
      return result.say;
    });
    expect(said).toEqual([
      'desert_ask_map',
      'desert_ask_compass',
      'desert_ask_water',
      'desert_ask_shade',
      'desert_ask_ancient',
      'desert_done',
    ]);
    expect(state).toEqual(DONE);
    expect(expectedTarget(state)).toBeNull();
    expect(INVENTORY_CATALOG[DESERT_REWARD_ID]?.speechKey).toBe('desert_word_compass');
  });

  it('does not advance on a wrong tap, and only counts it during the visit', () => {
    for (const state of [...STEPS, DONE]) {
      for (const target of ITEMS) {
        if (DESERT_STEPS[state.step]?.target === target) continue;
        expect(tap(state, target), `${state.step} ${target}`).toEqual({
          state,
          say: `desert_that_${target}`,
          wrong: state.step < DESERT_STEPS.length,
        });
      }
    }
  });

  it('repeats the request, without a mistake, for the guide', () => {
    for (const state of [...STEPS.slice(1), DONE]) {
      expect(tap(state, 'guide')).toEqual({ state, say: promptKey(state), wrong: false });
    }
  });

  it('ignores a double tap, for longer once the visit is done', () => {
    const last = { target: 'palm' as const, at: 1000 };
    expect(isRepeatTap(last, 'palm', false, 1699)).toBe(true);
    expect(isRepeatTap(last, 'palm', false, 1700)).toBe(false);
    expect(isRepeatTap(last, 'palm', true, 3499)).toBe(true);
    expect(isRepeatTap(last, 'map', false, 1100)).toBe(false);
  });

  it('speaks the desert words, with its own prefix and a cue list per line', () => {
    for (const [key, line] of Object.entries(DESERT_AUDIO_LINES)) {
      expect(key.startsWith('desert_'), key).toBe(true);
      expect(line.src).toBe(`/audio/lesson1/${key}.mp3`);
      expect(line.cues.at(-1)?.viseme, key).toBeNull();
    }
    for (const id of NEW_WORDS) expect(CONCEPT_AUDIO_KEY[id]).toBe(`desert_word_${id}`);
  });

  it('records the desert words, each said during the mission', () => {
    const { concepts, heard = [] } = INTERIOR_TASKS.desert_done!;
    expect(concepts).toEqual(['map', 'compass', 'shade', 'ancient']);
    expect([...concepts, ...heard].sort()).toEqual([...WORDS].sort());
    const mission = [...DESERT_STEPS.map((s) => s.say), 'desert_done' as const];
    const spoken = mission.map((key) => DESERT_AUDIO_LINES[key].phrase).join(' ').toLowerCase();
    for (const id of WORDS) expect(spoken).toContain(id);
  });

  it('has a recorded mp3 for every desert line', () => {
    const recorded = Object.keys(import.meta.glob('/public/audio/lesson1/desert_*.mp3'))
      .map((path) => path.split('/').pop()!.replace('.mp3', ''))
      .sort();
    expect(recorded).toEqual(Object.keys(DESERT_AUDIO_LINES).sort());
  });
});
