import { describe, expect, it } from 'vitest';
import { TIRE_SHOP_AUDIO_LINES } from '../../content/speech/tireShop';
import { evaluateNeighborhoodBadges } from '../badgesAndGames';
import { INVENTORY_CATALOG } from '../inventoryAndQuests';
import { createInitialProfile } from '../learnerMemory';
import {
  expectedTarget,
  INITIAL,
  isRepeatTap,
  promptKey,
  tap,
  VISIT_STEPS,
  workshop,
  type TireShopItem,
} from '../tireShopVisit';

const DONE = { step: VISIT_STEPS.length };
const ITEMS: readonly TireShopItem[] = ['wheel', 'pump', 'wrench', 'car', 'jack', 'toolbox', 'oil'];
const STEPS = VISIT_STEPS.map((_, step) => ({ step }));

describe('tireShopVisit', () => {
  it('goes through the six steps in order, with the wheel three times', () => {
    let state = INITIAL;
    expect(promptKey(state)).toBe('tireshop_welcome');
    const said = VISIT_STEPS.map(({ target }) => {
      expect(expectedTarget(state)).toBe(target);
      const result = tap(state, target);
      expect(result.wrong).toBe(false);
      expect(result.state.step).toBe(state.step + 1);
      state = result.state;
      return result.say;
    });

    expect(VISIT_STEPS.map((s) => s.target)).toEqual(['wheel', 'pump', 'wheel', 'wrench', 'wheel', 'car']);
    expect(said).toEqual([
      'tireshop_ask_pump',
      'tireshop_ask_air',
      'tireshop_ask_wrench',
      'tireshop_ask_tighten',
      'tireshop_ask_check',
      'tireshop_done',
    ]);
    expect(state).toEqual(DONE);
    expect(expectedTarget(state)).toBeNull();
  });

  it('names a wrong object without advancing, and only counts it during the visit', () => {
    for (const state of [...STEPS, DONE]) {
      const current = VISIT_STEPS[state.step];
      for (const target of ITEMS) {
        if (target === current?.target || target === current?.also) continue;
        if (target === 'car' && current?.target === 'wheel') continue;
        expect(tap(state, target), `${state.step} ${target}`).toEqual({
          state,
          say: `tireshop_that_${target}`,
          wrong: state !== DONE,
        });
      }
    }
  });

  it('repeats the request, without a mistake, for the object tied to it', () => {
    expect(VISIT_STEPS.map((s) => s.also ?? null)).toEqual([null, 'wheel', 'pump', 'wheel', 'wrench', null]);
    for (const state of STEPS) {
      const { also } = VISIT_STEPS[state.step];
      if (also) expect(tap(state, also)).toEqual({ state, say: promptKey(state), wrong: false });
    }
  });

  it('never counts the car as a mistake while its wheel is asked for', () => {
    const wheelSteps = STEPS.filter((state) => expectedTarget(state) === 'wheel');
    expect(wheelSteps).toHaveLength(3);
    for (const state of wheelSteps) {
      expect(tap(state, 'car')).toEqual({ state, say: promptKey(state), wrong: false });
    }
  });

  it('repeats the current line for the mechanic', () => {
    for (const state of [...STEPS, DONE]) {
      expect(tap(state, 'mechanic')).toEqual({ state, say: promptKey(state), wrong: false });
    }
    expect(promptKey(DONE)).toBe('tireshop_done');
  });

  it('shows each repair on the car', () => {
    const shown = [...STEPS, DONE].map(workshop);
    expect(shown.map((s) => s.pumpOn)).toEqual([false, false, true, false, false, false, false]);
    expect(shown.map((s) => s.pressure)).toEqual([false, false, true, true, true, true, true]);
    expect(shown.map((s) => s.inflated)).toEqual([false, false, false, true, true, true, true]);
    expect(shown.map((s) => s.wrenchTaken)).toEqual([false, false, false, false, true, false, false]);
    expect(shown.map((s) => s.tight)).toEqual([false, false, false, false, false, true, true]);
    expect(shown.map((s) => s.ready)).toEqual([false, false, false, false, false, false, true]);
  });

  it('ignores a double tap, for longer once the job is done', () => {
    const last = { target: 'wheel' as const, at: 1000 };
    expect(isRepeatTap(null, 'wheel', false, 1000)).toBe(false);
    expect(isRepeatTap(last, 'wheel', false, 1699)).toBe(true);
    expect(isRepeatTap(last, 'wheel', false, 1700)).toBe(false);
    expect(isRepeatTap(last, 'wheel', true, 3499)).toBe(true);
    expect(isRepeatTap(last, 'wheel', true, 3500)).toBe(false);
    expect(isRepeatTap(last, 'pump', false, 1100)).toBe(false);
  });

  it('speaks the workshop vocabulary without feeding the street badge', () => {
    const phrases = Object.values(TIRE_SHOP_AUDIO_LINES)
      .map((line) => line.phrase)
      .join(' ')
      .toLowerCase();
    for (const word of ['wheel', 'tire', 'air', 'pump', 'wrench', 'tight', 'flat', 'ready to drive']) {
      expect(phrases).toMatch(new RegExp(`\\b${word}\\b`));
    }
    for (const key of Object.keys(TIRE_SHOP_AUDIO_LINES)) expect(key.startsWith('tireshop_')).toBe(true);
    expect(INVENTORY_CATALOG.wrench.speechKey).toBe('tireshop_word_wrench');
  });

  it('keeps the street progress of the mechanic badge', () => {
    const profile = { ...createInitialProfile(), streetDiscoveries: ['world_tire_pump'] };
    const badge = evaluateNeighborhoodBadges(profile).find((b) => b.id === 'badge_mechanic');
    expect([badge?.tier, badge?.progress]).toEqual(['bronze', 1]);
  });
});
