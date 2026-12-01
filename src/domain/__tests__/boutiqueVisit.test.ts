import { describe, expect, it } from 'vitest';
import { BOUTIQUE_AUDIO_LINES } from '../../content/speech/boutique';
import { evaluateNeighborhoodBadges } from '../badgesAndGames';
import { expectedTarget, INITIAL, inShop, isRepeatTap, promptKey, reached, tap, VISIT_ORDER, type BoutiqueTarget } from '../boutiqueVisit';
import { createInitialProfile } from '../learnerMemory';

const DONE = { step: VISIT_ORDER.length };
const ALL: readonly BoutiqueTarget[] = [...VISIT_ORDER, 'redCoat'];
const at = (item: (typeof VISIT_ORDER)[number]) => ({ step: VISIT_ORDER.indexOf(item) });

describe('boutiqueVisit', () => {
  it('goes through the seven steps in order', () => {
    let state = INITIAL;
    expect(promptKey(state)).toBe('boutique_welcome');
    const said = VISIT_ORDER.map((target) => {
      expect(expectedTarget(state)).toBe(target);
      expect(inShop(state, target)).toBe(true);
      const result = tap(state, target);
      expect(result.wrong).toBe(false);
      expect(result.shop).toBe(false);
      state = result.state;
      expect(reached(state, target)).toBe(true);
      return result.say;
    });

    expect(VISIT_ORDER).toEqual(['bigCoat', 'mirror', 'smallCoat', 'curtain', 'hat', 'scarf', 'register']);
    expect(said).toEqual([
      'boutique_ask_mirror',
      'boutique_ask_small',
      'boutique_ask_curtain',
      'boutique_ask_hat',
      'boutique_ask_scarf',
      'boutique_ask_pay',
      'boutique_done',
    ]);
    expect(state).toEqual(DONE);
    expect(expectedTarget(state)).toBeNull();
  });

  it('takes garments out of the shop, and hangs the big coat back after the mirror', () => {
    expect(inShop(at('mirror'), 'bigCoat')).toBe(false);
    expect(inShop(at('smallCoat'), 'bigCoat')).toBe(true);
    expect(inShop(at('smallCoat'), 'smallCoat')).toBe(true);
    expect(inShop(at('curtain'), 'smallCoat')).toBe(false);
    expect(inShop(at('scarf'), 'scarf')).toBe(true);
    expect(inShop(at('register'), 'scarf')).toBe(false);
    // the expected object is always there to be tapped
    for (const item of VISIT_ORDER) expect(inShop(at(item), item), item).toBe(true);
    // the stand keeps its other hats, and nothing else leaves
    for (const target of ['owner', 'redCoat', 'mirror', 'curtain', 'hat', 'register'] as const) {
      expect(inShop(DONE, target), target).toBe(true);
    }
  });

  it('names a wrong object without advancing, and only counts it during the visit', () => {
    const state = at('scarf');
    for (const target of ALL) {
      const say = `boutique_that_${target}`;
      if (target !== 'scarf') expect(tap(state, target)).toEqual({ state, say, wrong: true, shop: false });
      expect(tap(DONE, target)).toEqual({ state: DONE, say, wrong: false, shop: false });
    }
    // after "it is too big", the big coat is a size mistake
    expect(tap(at('smallCoat'), 'bigCoat')).toMatchObject({ say: 'boutique_that_bigCoat', wrong: true });
    expect(tap(INITIAL, 'redCoat')).toMatchObject({ say: 'boutique_that_redCoat', wrong: true });
  });

  it('counts the small coat as a mistake when "the big blue coat" is asked for', () => {
    expect(tap(INITIAL, 'smallCoat')).toEqual({ state: INITIAL, say: 'boutique_that_smallCoat', wrong: true, shop: false });
  });

  it('repeats the request for the owner, who opens the shop once the job is done', () => {
    for (let step = 0; step < VISIT_ORDER.length; step++) {
      const state = { step };
      expect(tap(state, 'owner')).toEqual({ state, say: promptKey(state), wrong: false, shop: false });
    }
    expect(tap(DONE, 'owner')).toEqual({ state: DONE, say: 'boutique_done', wrong: false, shop: true });
  });

  it('ignores a double tap, except on the owner once the job is done', () => {
    const last = { target: 'register' as const, at: 1000 };
    expect(isRepeatTap(null, 'register', true, 1000)).toBe(false);
    expect(isRepeatTap(last, 'register', false, 1699)).toBe(true);
    expect(isRepeatTap(last, 'register', false, 1700)).toBe(false);
    expect(isRepeatTap(last, 'register', true, 3499)).toBe(true);
    expect(isRepeatTap(last, 'register', true, 3500)).toBe(false);
    expect(isRepeatTap(last, 'hat', false, 1100)).toBe(false);
    const owner = { target: 'owner' as const, at: 1000 };
    expect(isRepeatTap(owner, 'owner', false, 1100)).toBe(true);
    expect(isRepeatTap(owner, 'owner', true, 1100)).toBe(false);
  });

  it('speaks the clothing vocabulary without feeding the street badge', () => {
    const phrases = Object.values(BOUTIQUE_AUDIO_LINES)
      .map((line) => line.phrase)
      .join(' ')
      .toLowerCase();
    for (const word of ['coat', 'hat', 'scarf', 'mirror', 'try it on', 'too big', 'small', 'blue', 'red', 'pay']) {
      expect(phrases).toMatch(new RegExp(`\\b${word}\\b`));
    }
    for (const key of Object.keys(BOUTIQUE_AUDIO_LINES)) expect(key.startsWith('boutique_')).toBe(true);
  });

  it('keeps the street progress of the boutique badge', () => {
    const profile = { ...createInitialProfile(), streetDiscoveries: ['world_clothes_hat'] };
    const badge = evaluateNeighborhoodBadges(profile).find((b) => b.id === 'badge_boutique');
    expect([badge?.tier, badge?.progress]).toEqual(['bronze', 1]);
  });
});
