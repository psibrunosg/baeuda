import { describe, expect, it } from 'vitest';
import { POST_BANK_AUDIO_LINES } from '../../content/speech/postBank';
import { expectedTarget, INITIAL, isRepeatTap, promptKey, reached, tap, VISIT_ORDER } from '../postBankVisit';

const DONE = { step: VISIT_ORDER.length };

describe('postBankVisit', () => {
  it('goes through the seven steps in order', () => {
    let state = INITIAL;
    expect(promptKey(state)).toBe('postbank_welcome');
    const said = VISIT_ORDER.map((target) => {
      expect(expectedTarget(state)).toBe(target);
      expect(reached(state, target)).toBe(false);
      const result = tap(state, target);
      expect(result.wrong).toBe(false);
      expect(result.travel).toBe(false);
      state = result.state;
      expect(reached(state, target)).toBe(true);
      return result.say;
    });

    expect(VISIT_ORDER).toEqual(['letter', 'stamp', 'mailbox', 'package', 'scale', 'coin', 'change']);
    expect(said).toEqual([
      'postbank_ask_stamp',
      'postbank_ask_mailbox',
      'postbank_ask_package',
      'postbank_ask_scale',
      'postbank_ask_coin',
      'postbank_ask_change',
      'post_bank_done',
    ]);
    expect(state).toEqual(DONE);
    expect(expectedTarget(state)).toBeNull();
  });

  it('names a wrong object without advancing, and only counts it during the visit', () => {
    // At the coin step nothing but the coin is named in the request.
    const state = { step: VISIT_ORDER.indexOf('coin') };
    for (const target of [...VISIT_ORDER, 'atm'] as const) {
      const say = `postbank_that_${target}`;
      if (target !== 'coin') expect(tap(state, target)).toEqual({ state, say, wrong: true, travel: false });
      expect(tap(DONE, target)).toEqual({ state: DONE, say, wrong: false, travel: false });
    }
    expect(tap(INITIAL, 'atm')).toEqual({ state: INITIAL, say: 'postbank_that_atm', wrong: true, travel: false });
  });

  it('repeats the request, without a mistake, when the object it names is tapped', () => {
    for (const [item, named] of [['stamp', 'letter'], ['mailbox', 'letter'], ['scale', 'package']] as const) {
      const state = { step: VISIT_ORDER.indexOf(item) };
      expect(tap(state, named)).toEqual({ state, say: promptKey(state), wrong: false, travel: false });
    }
  });

  it('repeats the request for the clerk, who opens the dialogue once the job is done', () => {
    for (let step = 0; step < VISIT_ORDER.length; step++) {
      const state = { step };
      expect(tap(state, 'clerk')).toEqual({ state, say: promptKey(state), wrong: false, travel: false });
    }
    expect(tap(DONE, 'clerk')).toEqual({ state: DONE, say: 'post_bank_done', wrong: false, travel: true });
  });

  it('ignores a double tap, except on the clerk once the job is done', () => {
    const last = { target: 'change' as const, at: 1000 };
    expect(isRepeatTap(null, 'change', true, 1000)).toBe(false);
    expect(isRepeatTap(last, 'change', false, 1699)).toBe(true);
    expect(isRepeatTap(last, 'change', false, 1700)).toBe(false);
    expect(isRepeatTap(last, 'change', true, 3499)).toBe(true);
    expect(isRepeatTap(last, 'change', true, 3500)).toBe(false);
    expect(isRepeatTap(last, 'atm', false, 1100)).toBe(false);
    const clerk = { target: 'clerk' as const, at: 1000 };
    expect(isRepeatTap(clerk, 'clerk', false, 1100)).toBe(true);
    expect(isRepeatTap(clerk, 'clerk', true, 1100)).toBe(false);
  });

  it('speaks the post office vocabulary without feeding the street badge', () => {
    const phrases = Object.values(POST_BANK_AUDIO_LINES)
      .map((line) => line.phrase)
      .join(' ')
      .toLowerCase();
    for (const word of ['send', 'letter', 'package', 'stamp', 'weight', 'coin', 'pay', 'change']) {
      expect(phrases).toMatch(new RegExp(`\\b${word}\\b`));
    }
    for (const key of Object.keys(POST_BANK_AUDIO_LINES)) expect(key.startsWith('world_')).toBe(false);
  });
});
