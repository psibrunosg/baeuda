import { describe, expect, it } from 'vitest';
import { CONCEPT_AUDIO_KEY } from '../../content/audioManifest';
import { WELLNESS_AUDIO_LINES } from '../../content/speech/wellness';
import { WELLNESS_MAP_CONFIG } from '../../scene/wellnessLayout';
import { WORLD_MAP_REGISTRY } from '../../scene/worldNavigation';
import { INTERIOR_TASKS } from '../interiorCompletion';
import { INVENTORY_CATALOG } from '../inventoryAndQuests';
import { PLACES } from '../neighborhoodGraph';
import {
  expectedTarget,
  INITIAL,
  isRepeatTap,
  promptKey,
  tap,
  teaReady,
  WELLNESS_REWARD_ID,
  WELLNESS_STEPS,
  type WellnessItem,
} from '../wellnessVisit';

const DONE = { step: WELLNESS_STEPS.length };
const ITEMS: readonly WellnessItem[] = ['mat', 'teapot', 'bench', 'chimes', 'pond', 'herbs'];
const STEPS = WELLNESS_STEPS.map((_, step) => ({ step }));
const MISSION = ['guide', 'mat', 'teapot', 'bench', 'chimes', 'pond', 'herbs'] as const;
const WORDS = ['stressed', 'calm', 'worried', 'grateful', 'tired', 'tea'] as const;

describe('wellnessVisit', () => {
  it('stretches, makes tea, finds the bench, the chimes and the fish, and picks mint', () => {
    let state = INITIAL;
    const said = MISSION.map((target) => {
      const result = tap(state, target);
      expect(result.wrong).toBe(false);
      expect(result.state.step).toBe(state.step + 1);
      state = result.state;
      return result.say;
    });
    expect(said).toEqual([
      'wellness_ask_stressed',
      'wellness_ask_tired',
      'wellness_ask_worried',
      'wellness_ask_sound',
      'wellness_ask_calm',
      'wellness_ask_grateful',
      'wellness_done',
    ]);
    expect(state).toEqual(DONE);
    expect(expectedTarget(state)).toBeNull();
  });

  it('serves the tea only once the mint has been picked', () => {
    expect(STEPS.some(teaReady)).toBe(false);
    expect(teaReady(DONE)).toBe(true);
  });

  it('does not advance on a wrong tap, and only counts it during the visit', () => {
    for (const state of [...STEPS, DONE]) {
      for (const target of ITEMS) {
        if (WELLNESS_STEPS[state.step]?.target === target) continue;
        expect(tap(state, target), `${state.step} ${target}`).toEqual({
          state,
          say: `wellness_that_${target}`,
          wrong: state.step < WELLNESS_STEPS.length,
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
    const last = { target: 'pond' as const, at: 1000 };
    expect(isRepeatTap(last, 'pond', false, 1699)).toBe(true);
    expect(isRepeatTap(last, 'pond', false, 1700)).toBe(false);
    expect(isRepeatTap(last, 'pond', true, 3499)).toBe(true);
    expect(isRepeatTap(last, 'mat', false, 1100)).toBe(false);
  });

  it('has its own prefix and a cue list per line', () => {
    for (const [key, line] of Object.entries(WELLNESS_AUDIO_LINES)) {
      expect(key.startsWith('wellness_'), key).toBe(true);
      expect(line.src).toBe(`/audio/lesson1/${key}.mp3`);
      expect(line.cues.at(-1)?.viseme, key).toBeNull();
    }
  });

  it('says every word in the mission and in its own line', () => {
    const mission = [...WELLNESS_STEPS.map((s) => s.say), 'wellness_done' as const];
    const spoken = mission.map((key) => WELLNESS_AUDIO_LINES[key].phrase).join(' ').toLowerCase();
    for (const word of WORDS) {
      expect(spoken, word).toContain(word);
      expect(WELLNESS_AUDIO_LINES[`wellness_word_${word}`].phrase.toLowerCase()).toContain(word);
    }
  });

  it('rewards the mint tea and records the feelings as only heard', () => {
    expect(INVENTORY_CATALOG[WELLNESS_REWARD_ID]?.speechKey).toBe('wellness_word_tea');
    expect(PLACES.wellness_garden?.grants).toEqual([WELLNESS_REWARD_ID]);
    const { concepts, heard = [] } = INTERIOR_TASKS.wellness_done!;
    expect(concepts).toEqual([]);
    expect(heard).toEqual(['stressed', 'calm', 'worried', 'grateful', 'tired']);
    for (const id of heard) expect(CONCEPT_AUDIO_KEY[id]).toBe(`wellness_word_${id}`);
  });

  it('registers the same map config as the layout', () => {
    // the registry cannot import the layout, which imports it back for lotBox
    expect(WORLD_MAP_REGISTRY.wellness_garden).toEqual(WELLNESS_MAP_CONFIG);
  });
});
