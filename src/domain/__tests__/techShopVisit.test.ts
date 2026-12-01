import { describe, expect, it } from 'vitest';
import { TECH_SHOP_AUDIO_LINES } from '../../content/speech/techShop';
import { evaluateNeighborhoodBadges } from '../badgesAndGames';
import { createInitialProfile } from '../learnerMemory';
import {
  devices,
  expectedTarget,
  INITIAL,
  isRepeatTap,
  promptKey,
  tap,
  VISIT_STEPS,
  type TechShopItem,
} from '../techShopVisit';

const DONE = { step: VISIT_STEPS.length };
const ITEMS: readonly TechShopItem[] = ['laptop', 'screwdriver', 'charger', 'phone', 'router', 'headphones'];
const STEPS = VISIT_STEPS.map((_, step) => ({ step }));

describe('techShopVisit', () => {
  it('goes through the seven steps in order, with the laptop three times', () => {
    let state = INITIAL;
    expect(promptKey(state)).toBe('techshop_welcome');
    const said = VISIT_STEPS.map(({ target }) => {
      expect(expectedTarget(state)).toBe(target);
      const result = tap(state, target);
      expect(result.wrong).toBe(false);
      expect(result.state.step).toBe(state.step + 1);
      state = result.state;
      return result.say;
    });

    expect(VISIT_STEPS.map((s) => s.target)).toEqual([
      'laptop',
      'screwdriver',
      'laptop',
      'charger',
      'phone',
      'router',
      'laptop',
    ]);
    expect(said).toEqual([
      'techshop_ask_screwdriver',
      'techshop_ask_fix',
      'techshop_ask_charger',
      'techshop_ask_charge',
      'techshop_ask_router',
      'techshop_ask_off',
      'techshop_done',
    ]);
    expect(state).toEqual(DONE);
    expect(expectedTarget(state)).toBeNull();
  });

  it('names a wrong object without advancing, and only counts it during the visit', () => {
    for (const state of [...STEPS, DONE]) {
      const current = VISIT_STEPS[state.step];
      for (const target of ITEMS) {
        if (target === current?.target || target === current?.also) continue;
        expect(tap(state, target), `${state.step} ${target}`).toEqual({
          state,
          say: `techshop_that_${target}`,
          wrong: state !== DONE,
        });
      }
    }
  });

  it('repeats the request, without a mistake, for the object tied to it', () => {
    expect(tap({ step: 1 }, 'laptop')).toEqual({ state: { step: 1 }, say: 'techshop_ask_screwdriver', wrong: false });
    expect(tap({ step: 3 }, 'phone')).toEqual({ state: { step: 3 }, say: 'techshop_ask_charger', wrong: false });
    expect(tap({ step: 4 }, 'charger')).toEqual({ state: { step: 4 }, say: 'techshop_ask_charge', wrong: false });
    expect(VISIT_STEPS.flatMap((s) => s.also ?? [])).toEqual(['laptop', 'phone', 'charger']);
  });

  it('repeats the current line for the technician', () => {
    for (const state of [...STEPS, DONE]) {
      expect(tap(state, 'technician')).toEqual({ state, say: promptKey(state), wrong: false });
    }
    expect(promptKey(DONE)).toBe('techshop_done');
  });

  it('shows each repair on the devices', () => {
    const shown = [...STEPS, DONE].map(devices);
    expect(shown.map((d) => d.laptop)).toEqual(['off', 'broken', 'broken', 'fixed', 'fixed', 'fixed', 'fixed', 'off']);
    expect(shown.map((d) => d.screwdriverTaken)).toEqual([false, false, true, false, false, false, false, false]);
    expect(shown.map((d) => d.pluggedIn)).toEqual([false, false, false, false, true, true, true, true]);
    expect(shown.map((d) => d.charged)).toEqual([false, false, false, false, false, true, true, true]);
    expect(shown.map((d) => d.wifi)).toEqual([false, false, false, false, false, false, true, true]);
    // the expected object is always there to be tapped
    for (const state of STEPS) {
      if (expectedTarget(state) === 'screwdriver') expect(devices(state).screwdriverTaken).toBe(false);
    }
  });

  it('ignores a double tap, for longer once the job is done', () => {
    const last = { target: 'laptop' as const, at: 1000 };
    expect(isRepeatTap(null, 'laptop', false, 1000)).toBe(false);
    expect(isRepeatTap(last, 'laptop', false, 1699)).toBe(true);
    expect(isRepeatTap(last, 'laptop', false, 1700)).toBe(false);
    expect(isRepeatTap(last, 'laptop', true, 3499)).toBe(true);
    expect(isRepeatTap(last, 'laptop', true, 3500)).toBe(false);
    expect(isRepeatTap(last, 'phone', false, 1100)).toBe(false);
    expect(isRepeatTap({ target: 'technician', at: 1000 }, 'technician', true, 1100)).toBe(true);
  });

  it('speaks the tech vocabulary without feeding the street badge', () => {
    const phrases = Object.values(TECH_SHOP_AUDIO_LINES)
      .map((line) => line.phrase)
      .join(' ')
      .toLowerCase();
    for (const word of ['phone', 'laptop', 'battery', 'charge', 'screen', 'broken', 'fix', 'turn on', 'turn off']) {
      expect(phrases).toMatch(new RegExp(`\\b${word}\\b`));
    }
    for (const key of Object.keys(TECH_SHOP_AUDIO_LINES)) expect(key.startsWith('techshop_')).toBe(true);
  });

  it('keeps the street progress of the technology badge', () => {
    const profile = { ...createInitialProfile(), streetDiscoveries: ['world_tech_phone'] };
    const badge = evaluateNeighborhoodBadges(profile).find((b) => b.id === 'badge_tech');
    expect([badge?.tier, badge?.progress]).toEqual(['bronze', 1]);
  });
});
