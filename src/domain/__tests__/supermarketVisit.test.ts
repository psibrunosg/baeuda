import { describe, expect, it } from 'vitest';
import { SUPERMARKET_AUDIO_LINES } from '../../content/speech/supermarket';
import {
  basket,
  expectedTarget,
  INITIAL,
  isRepeatTap,
  promptKey,
  tap,
  VISIT_STEPS,
  type SupermarketTarget,
} from '../supermarketVisit';

const DONE = { step: VISIT_STEPS.length };
const ALL: readonly SupermarketTarget[] = ['apple', 'bread', 'milk', 'water', 'cereal', 'rice', 'cashier'];
const STEPS = VISIT_STEPS.map((_, step) => ({ step }));

describe('supermarketVisit', () => {
  it('goes through the shopping list in order, then the cashier', () => {
    let state = INITIAL;
    expect(promptKey(state)).toBe('supermarket_welcome');
    const said = VISIT_STEPS.map(({ target }) => {
      expect(expectedTarget(state)).toBe(target);
      const result = tap(state, target);
      expect(result.wrong).toBe(false);
      expect(result.state.step).toBe(state.step + 1);
      state = result.state;
      return result.say;
    });
    expect(VISIT_STEPS.map((s) => s.target)).toEqual(['apple', 'bread', 'milk', 'water', 'cereal', 'rice', 'cashier']);
    expect(said).toEqual([
      'supermarket_ask_bread',
      'supermarket_ask_milk',
      'supermarket_ask_water',
      'supermarket_ask_cereal',
      'supermarket_ask_rice',
      'supermarket_ask_pay',
      'supermarket_done',
    ]);
    expect(state).toEqual(DONE);
    expect(expectedTarget(state)).toBeNull();
  });

  it('names a wrong product without advancing, and only counts it during the visit', () => {
    for (const state of [...STEPS, DONE]) {
      const current = VISIT_STEPS[state.step];
      for (const target of ALL) {
        if (target === 'cashier' || target === current?.target || target === current?.also) continue;
        expect(tap(state, target), `${state.step} ${target}`).toEqual({
          state,
          say: `supermarket_that_${target}`,
          wrong: state !== DONE,
        });
      }
    }
  });

  it('repeats the request, without a mistake, for the object tied to it and for the cashier', () => {
    for (const state of STEPS) {
      const { target, also } = VISIT_STEPS[state.step];
      for (const t of [also, target === 'cashier' ? undefined : 'cashier'] as const) {
        if (t) expect(tap(state, t)).toEqual({ state, say: promptKey(state), wrong: false });
      }
    }
    expect(tap(DONE, 'cashier')).toEqual({ state: DONE, say: 'supermarket_done', wrong: false });
  });

  it('fills the basket one product at a time and pays at the end', () => {
    const order = ['apple', 'bread', 'milk', 'water', 'cereal', 'rice', 'paid'] as const;
    [...STEPS, DONE].forEach((state) => {
      expect(order.map((key) => basket(state)[key])).toEqual(order.map((_, i) => i < state.step));
    });
  });

  it('ignores a double tap, for longer once the visit is done', () => {
    const last = { target: 'milk' as const, at: 1000 };
    expect(isRepeatTap(null, 'milk', false, 1000)).toBe(false);
    expect(isRepeatTap(last, 'milk', false, 1699)).toBe(true);
    expect(isRepeatTap(last, 'milk', false, 1700)).toBe(false);
    expect(isRepeatTap(last, 'milk', true, 3499)).toBe(true);
    expect(isRepeatTap(last, 'rice', false, 1100)).toBe(false);
  });

  it('has a spoken line for every key the visit can say, all with the supermarket_ prefix', () => {
    const keys = [
      ...VISIT_STEPS.map((s) => s.say),
      'supermarket_done',
      ...ALL.filter((t) => t !== 'cashier').map((t) => `supermarket_that_${t}`),
    ];
    for (const key of keys) expect(SUPERMARKET_AUDIO_LINES, key).toHaveProperty(key);
    for (const [key, line] of Object.entries(SUPERMARKET_AUDIO_LINES)) {
      expect(key.startsWith('supermarket_')).toBe(true);
      expect(line.src).toBe(`/audio/lesson1/${key}.mp3`);
      expect(line.cues.length).toBeGreaterThan(0);
    }
  });

  it('speaks the shopping vocabulary: packaging, quantity words and the price', () => {
    const phrases = Object.values(SUPERMARKET_AUDIO_LINES)
      .map((l) => l.phrase)
      .join(' ')
      .toLowerCase();
    for (const word of ['some', 'a lot of', 'how much', 'how many', 'bottle', 'box', 'bag', 'carton', 'nine dollars']) {
      expect(phrases, word).toContain(word);
    }
  });
});
