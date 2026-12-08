import { describe, expect, it } from 'vitest';
import { CONCEPT_AUDIO_KEY } from '../../content/audioManifest';
import { RESTAURANT_AUDIO_LINES } from '../../content/speech/restaurant';
import { INTERIOR_TASKS } from '../interiorCompletion';
import {
  expectedTarget, INITIAL, isRepeatTap, progress, promptKey, tap, VISIT_STEPS, type RestaurantTarget,
} from '../restaurantVisit';

const DONE = { step: VISIT_STEPS.length };
const ALL: readonly RestaurantTarget[] = ['waiter', 'book', 'table', 'menu', 'starter', 'main', 'nuts', 'dessert', 'bill', 'tip'];
const STEPS = VISIT_STEPS.map((_, step) => ({ step }));

describe('restaurantVisit', () => {
  it('goes through the dinner in order: reservation, table, menu, courses, allergy, bill and tip', () => {
    let state = INITIAL;
    expect(promptKey(state)).toBe('restaurant_welcome');
    const said = VISIT_STEPS.map(({ target }) => {
      expect(expectedTarget(state)).toBe(target);
      const result = tap(state, target);
      expect(result.wrong).toBe(false);
      expect(result.state.step).toBe(state.step + 1);
      state = result.state;
      return result.say;
    });
    expect(VISIT_STEPS.map((s) => s.target)).toEqual(ALL);
    expect(said).toEqual([...VISIT_STEPS.slice(1).map((s) => s.say), 'restaurant_done']);
    expect(state).toEqual(DONE);
    expect(expectedTarget(state)).toBeNull();
  });

  it('names a wrong object without advancing, and only counts it during the dinner', () => {
    for (const state of [...STEPS, DONE]) {
      for (const target of ALL) {
        if (target === 'waiter' || target === VISIT_STEPS[state.step]?.target) continue;
        expect(tap(state, target), `${state.step} ${target}`).toEqual({
          state, say: `restaurant_that_${target}`, wrong: state.step < DONE.step,
        });
      }
    }
  });

  it('has the waiter repeat his question when it is not his step', () => {
    for (const state of [...STEPS.slice(1), DONE]) {
      expect(tap(state, 'waiter')).toEqual({ state, say: promptKey(state), wrong: false });
    }
  });

  it('changes the scene only once each thing is done', () => {
    const first = {
      booked: 2, seated: 3, menuOpen: 4, starterServed: 5, mainServed: 6, nutsMarked: 7, dessertServed: 8, billOpen: 9, tipped: 10,
    } as const;
    for (const state of [...STEPS, DONE]) {
      const shown = progress(state);
      expect(Object.keys(shown).sort()).toEqual(Object.keys(first).sort());
      for (const [key, from] of Object.entries(first)) {
        expect(shown[key as keyof typeof first], `${key} at ${state.step}`).toBe(state.step >= from);
      }
    }
  });

  it('ignores a double tap, for longer once the dinner is over', () => {
    const last = { target: 'menu' as const, at: 1000 };
    expect(isRepeatTap(null, 'menu', false, 1000)).toBe(false);
    expect(isRepeatTap(last, 'menu', false, 1699)).toBe(true);
    expect(isRepeatTap(last, 'menu', false, 1700)).toBe(false);
    expect(isRepeatTap(last, 'menu', true, 3499)).toBe(true);
    expect(isRepeatTap(last, 'bill', false, 1100)).toBe(false);
  });

  it('has a line for every key the dinner can say, all with the restaurant_ prefix', () => {
    const keys = [
      ...VISIT_STEPS.map((s) => s.say),
      'restaurant_done',
      ...ALL.filter((t) => t !== 'waiter').map((t) => `restaurant_that_${t}`),
    ];
    for (const key of keys) expect(RESTAURANT_AUDIO_LINES, key).toHaveProperty(key);
    for (const [key, line] of Object.entries(RESTAURANT_AUDIO_LINES)) {
      expect(key.startsWith('restaurant_')).toBe(true);
      expect(line.src).toBe(`/audio/lesson1/${key}.mp3`);
      expect(line.cues.length).toBeGreaterThan(0);
    }
  });

  it('has a recorded mp3 for every restaurant_ line', () => {
    const recorded = Object.keys(import.meta.glob('/public/audio/lesson1/restaurant_*.mp3'))
      .map((path) => path.split('/').pop()!.replace('.mp3', ''))
      .sort();
    expect(recorded).toEqual(Object.keys(RESTAURANT_AUDIO_LINES).sort());
  });

  it('asks "Would you like ...?" at every course, the bill and the tip', () => {
    for (const key of ['restaurant_ask_menu', 'restaurant_ask_starter', 'restaurant_ask_main', 'restaurant_ask_dessert', 'restaurant_ask_bill', 'restaurant_ask_tip'] as const) {
      expect(RESTAURANT_AUDIO_LINES[key].phrase, key).toMatch(/Would you like/);
    }
  });

  it('speaks every concept the task records, and each word line says its concept', () => {
    const { concepts, heard = [] } = INTERIOR_TASKS.restaurant_done!;
    const story = [...VISIT_STEPS.map((s) => s.say), 'restaurant_done' as const]
      .map((key) => RESTAURANT_AUDIO_LINES[key].phrase)
      .join(' ')
      .toLowerCase();
    for (const concept of [...concepts, ...heard]) {
      const word = concept.replaceAll('_', ' ');
      expect(story, concept).toContain(word);
      if (concept === 'reservation') continue; // taught by the hotel
      const key = CONCEPT_AUDIO_KEY[concept];
      expect(key, concept).toBe(`restaurant_word_${concept}`);
      expect(RESTAURANT_AUDIO_LINES[key as keyof typeof RESTAURANT_AUDIO_LINES].phrase.toLowerCase(), concept).toContain(word);
    }
  });
});
