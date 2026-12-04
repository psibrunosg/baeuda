import { describe, expect, it } from 'vitest';
import { MOUNTAIN_AUDIO_LINES } from '../../content/speech/mountain';
import { INVENTORY_CATALOG } from '../inventoryAndQuests';
import {
  expectedTarget,
  INITIAL,
  isRepeatTap,
  MOUNTAIN_REWARD_ID,
  promptKey,
  tap,
  VISIT_STEPS,
  type MountainItem,
} from '../mountainVisit';

const DONE = { step: VISIT_STEPS.length };
const ITEMS: readonly MountainItem[] = ['sign', 'viewpoint', 'binoculars', 'fire', 'cabin', 'backpack'];
const STEPS = VISIT_STEPS.map((_, step) => ({ step }));

describe('mountainVisit', () => {
  it('goes through the five steps in order and ends with mountain_done', () => {
    let state = INITIAL;
    expect(promptKey(state)).toBe('mountain_welcome');
    const said = VISIT_STEPS.map(({ target }) => {
      expect(expectedTarget(state)).toBe(target);
      const result = tap(state, target);
      expect(result.wrong).toBe(false);
      expect(result.state.step).toBe(state.step + 1);
      state = result.state;
      return result.say;
    });
    expect(VISIT_STEPS.map((s) => s.target)).toEqual(['sign', 'viewpoint', 'binoculars', 'fire', 'viewpoint']);
    expect(said).toEqual(['mountain_ask_climb', 'mountain_ask_view', 'mountain_ask_fire', 'mountain_ask_colder', 'mountain_done']);
    expect(state).toEqual(DONE);
    expect(expectedTarget(state)).toBeNull();
    expect(INVENTORY_CATALOG[MOUNTAIN_REWARD_ID]?.speechKey).toBe('mountain_word_badge');
  });

  it('names a wrong object without advancing, and only counts it during the visit', () => {
    for (const state of [...STEPS, DONE]) {
      const current = VISIT_STEPS[state.step];
      for (const target of ITEMS) {
        if (target === current?.target || target === current?.also) continue;
        expect(tap(state, target), `${state.step} ${target}`).toEqual({
          state,
          say: `mountain_that_${target}`,
          wrong: state.step < VISIT_STEPS.length,
        });
      }
    }
  });

  it('answers the campfire to the comparison with a mistake: it is warm there', () => {
    expect(tap({ step: 4 }, 'fire')).toEqual({ state: { step: 4 }, say: 'mountain_that_fire', wrong: true });
  });

  it('repeats the request, without a mistake, for the object tied to it, and for the ranger', () => {
    for (const state of STEPS) {
      const { also } = VISIT_STEPS[state.step];
      if (also) expect(tap(state, also)).toEqual({ state, say: promptKey(state), wrong: false });
    }
    for (const state of [...STEPS, DONE]) {
      expect(tap(state, 'ranger')).toEqual({ state, say: promptKey(state), wrong: false });
    }
    expect(promptKey(DONE)).toBe('mountain_done');
  });

  it('ignores a double tap, for longer once the visit is done', () => {
    const last = { target: 'fire' as const, at: 1000 };
    expect(isRepeatTap(null, 'fire', false, 1000)).toBe(false);
    expect(isRepeatTap(last, 'fire', false, 1699)).toBe(true);
    expect(isRepeatTap(last, 'fire', false, 1700)).toBe(false);
    expect(isRepeatTap(last, 'fire', true, 3499)).toBe(true);
    expect(isRepeatTap(last, 'fire', true, 3500)).toBe(false);
    expect(isRepeatTap(last, 'sign', false, 1100)).toBe(false);
  });

  it('speaks the mountain vocabulary, with its own prefix, and has a cue list per line', () => {
    const phrases = Object.values(MOUNTAIN_AUDIO_LINES).map((l) => l.phrase).join(' ').toLowerCase();
    for (const word of ['trail', 'climb', 'view', 'high', 'windy', 'cold', 'higher', 'colder']) {
      expect(phrases).toContain(word);
    }
    for (const [key, line] of Object.entries(MOUNTAIN_AUDIO_LINES)) {
      expect(key.startsWith('mountain_')).toBe(true);
      expect(line.src).toBe(`/audio/lesson1/${key}.mp3`);
      expect(line.cues.length, key).toBeGreaterThan(0);
      expect(line.cues.at(-1)?.viseme, key).toBeNull();
    }
    for (const step of VISIT_STEPS) expect(MOUNTAIN_AUDIO_LINES[step.say]).toBeDefined();
    for (const item of ITEMS) expect(MOUNTAIN_AUDIO_LINES[`mountain_that_${item}`]).toBeDefined();
  });

  it('has a recorded mp3 for every mountain_ line', () => {
    const recorded = Object.keys(import.meta.glob('/public/audio/lesson1/mountain_*.mp3'))
      .map((path) => path.split('/').pop()!.replace('.mp3', ''))
      .sort();
    expect(recorded).toEqual(Object.keys(MOUNTAIN_AUDIO_LINES).sort());
  });
});
