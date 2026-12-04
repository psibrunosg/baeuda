import { describe, expect, it } from 'vitest';
import { ECO_PARK_AUDIO_LINES } from '../../content/speech/ecoPark';
import { INVENTORY_CATALOG } from '../inventoryAndQuests';
import {
  currentWaste,
  ECO_REWARD_ID,
  ECO_STEPS,
  expectedTarget,
  INITIAL,
  isRepeatTap,
  promptKey,
  tap,
  type EcoItem,
} from '../ecoParkVisit';

const DONE = { step: ECO_STEPS.length };
const ITEMS: readonly EcoItem[] = ['paper', 'plastic', 'glass', 'organic', 'turbine', 'panel', 'garden', 'can', 'composter'];
const STEPS = ECO_STEPS.map((_, step) => ({ step }));

describe('ecoParkVisit', () => {
  it('goes from the educator through four wastes and energy to the watered garden', () => {
    let state = INITIAL;
    const wastes: (string | null)[] = [];
    const said = (['educator', 'paper', 'plastic', 'glass', 'organic', 'turbine', 'garden'] as const).map((target) => {
      wastes.push(currentWaste(state));
      const result = tap(state, target);
      expect(result.wrong).toBe(false);
      expect(result.state.step).toBe(state.step + 1);
      state = result.state;
      return result.say;
    });
    expect(wastes).toEqual([null, 'paper', 'plastic', 'glass', 'organic', null, null]);
    expect(said).toEqual(['eco_ask_paper', 'eco_ask_plastic', 'eco_ask_glass', 'eco_ask_organic', 'eco_ask_energy', 'eco_wind', 'eco_park_done']);
    expect(state).toEqual(DONE);
    expect(expectedTarget(state)).toBeNull();
    expect(INVENTORY_CATALOG[ECO_REWARD_ID]?.speechKey).toBe('eco_word_seedling');
  });

  it('takes the panel for the turbine and the can for the garden', () => {
    expect(tap({ step: 5 }, 'panel')).toEqual({ state: { step: 6 }, say: 'eco_sun', wrong: false });
    expect(tap({ step: 6 }, 'can')).toEqual({ state: DONE, say: 'eco_park_done', wrong: false });
  });

  it('does not advance on a wrong tap, and only counts it during the visit', () => {
    for (const state of [...STEPS, DONE]) {
      for (const target of ITEMS) {
        if (ECO_STEPS[state.step]?.accept.includes(target)) continue;
        expect(tap(state, target), `${state.step} ${target}`).toEqual({
          state,
          say: `eco_that_${target}`,
          wrong: state.step < ECO_STEPS.length,
        });
      }
    }
  });

  it('repeats the request, without a mistake, for the educator', () => {
    for (const state of [...STEPS.slice(1), DONE]) {
      expect(tap(state, 'educator')).toEqual({ state, say: promptKey(state), wrong: false });
    }
  });

  it('ignores a double tap, for longer once the visit is done', () => {
    const last = { target: 'paper' as const, at: 1000 };
    expect(isRepeatTap(last, 'paper', false, 1699)).toBe(true);
    expect(isRepeatTap(last, 'paper', false, 1700)).toBe(false);
    expect(isRepeatTap(last, 'paper', true, 3499)).toBe(true);
    expect(isRepeatTap(last, 'glass', false, 1100)).toBe(false);
  });

  it('speaks because/so and if/might, with its own prefix and a cue list per line', () => {
    const phrases = Object.values(ECO_PARK_AUDIO_LINES).map((l) => l.phrase).join(' ').toLowerCase();
    for (const word of ['because', ', so ', 'if ', 'might', 'recycle', 'reuse', 'would', 'protect', 'clean', 'save energy']) {
      expect(phrases).toContain(word);
    }
    for (const [key, line] of Object.entries(ECO_PARK_AUDIO_LINES)) {
      expect(key.startsWith('eco_')).toBe(true);
      expect(line.src).toBe(`/audio/lesson1/${key}.mp3`);
      expect(line.cues.at(-1)?.viseme, key).toBeNull();
    }
    for (const item of ITEMS) expect(ECO_PARK_AUDIO_LINES[`eco_that_${item}`]).toBeDefined();
  });

  it('has a recorded mp3 for every eco_ line', () => {
    const recorded = Object.keys(import.meta.glob('/public/audio/lesson1/eco_*.mp3'))
      .map((path) => path.split('/').pop()!.replace('.mp3', ''))
      .sort();
    expect(recorded).toEqual(Object.keys(ECO_PARK_AUDIO_LINES).sort());
  });
});
