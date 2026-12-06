import { describe, expect, it } from 'vitest';
import { CITY_SERVICES_AUDIO_LINES } from '../../content/speech/cityServices';
import {
  cardsVisible,
  expectedTarget,
  INITIAL,
  isRepeatTap,
  promptKey,
  reached,
  tap,
  VISIT_ORDER,
  type CityServicesItem,
} from '../cityServicesVisit';

const DONE = { step: VISIT_ORDER.length };
const at = (item: CityServicesItem) => ({ step: VISIT_ORDER.indexOf(item) });

describe('cityServicesVisit', () => {
  it('goes through the nine steps in order', () => {
    let state = INITIAL;
    expect(promptKey(state)).toBe('services_welcome');
    const said = VISIT_ORDER.map((target) => {
      expect(expectedTarget(state)).toBe(target);
      expect(reached(state, target)).toBe(false);
      const result = tap(state, target);
      expect(result.wrong).toBe(false);
      state = result.state;
      expect(reached(state, target)).toBe(true);
      return result.say;
    });

    expect(VISIT_ORDER).toEqual(['ticket', 'lamp', 'receipt', 'polite', 'stamp', 'flat', 'contract', 'phone', 'keys']);
    expect(said).toEqual([
      'services_ask_lamp',
      'services_ask_receipt',
      'services_ask_polite',
      'services_ask_stamp',
      'services_ask_flat',
      'services_ask_contract',
      'services_ask_phone',
      'services_ask_keys',
      'services_done',
    ]);
    expect(state).toEqual(DONE);
    expect(expectedTarget(state)).toBeNull();
  });

  it('names a wrong object without advancing, and only counts it during the visit', () => {
    expect(tap(at('flat'), 'house')).toEqual({ state: at('flat'), say: 'services_that_house', wrong: true });
    expect(tap(at('stamp'), 'contract')).toEqual({ state: at('stamp'), say: 'services_that_contract', wrong: true });
    expect(tap(INITIAL, 'keys')).toEqual({ state: INITIAL, say: 'services_that_keys', wrong: true });
    expect(tap(DONE, 'keys')).toEqual({ state: DONE, say: 'services_that_keys', wrong: false });
  });

  it('repeats the request, without a mistake, when the object it names is tapped', () => {
    for (const [item, named] of [['lamp', 'ticket'], ['receipt', 'lamp'], ['keys', 'phone']] as const) {
      expect(tap(at(item), named)).toEqual({ state: at(item), say: promptKey(at(item)), wrong: false });
    }
  });

  it('repeats the request for the attendant, never as a mistake', () => {
    for (let step = 0; step <= VISIT_ORDER.length; step++) {
      const state = { step };
      expect(tap(state, 'attendant')).toEqual({ state, say: promptKey(state), wrong: false });
    }
  });

  it('shows the cards only for the polite request, and reformulates after the rude one', () => {
    for (let step = 0; step <= VISIT_ORDER.length; step++) {
      expect(cardsVisible({ step })).toBe(step === VISIT_ORDER.indexOf('polite'));
    }
    expect(tap(at('polite'), 'rude')).toEqual({ state: at('polite'), say: 'services_say_politely', wrong: true });
    expect(tap(at('stamp'), 'rude')).toEqual({ state: at('stamp'), say: 'services_ask_stamp', wrong: false });
    expect(tap(at('stamp'), 'polite')).toEqual({ state: at('stamp'), say: 'services_ask_stamp', wrong: false });
  });

  it('ignores a double tap, including the one that falls through the vanished cards', () => {
    const last = { target: 'keys' as const, at: 1000 };
    expect(isRepeatTap(null, 'keys', true, 1000)).toBe(false);
    expect(isRepeatTap(last, 'keys', false, 1699)).toBe(true);
    expect(isRepeatTap(last, 'keys', false, 1700)).toBe(false);
    expect(isRepeatTap(last, 'keys', true, 3499)).toBe(true);
    expect(isRepeatTap(last, 'keys', true, 3500)).toBe(false);
    expect(isRepeatTap(last, 'lamp', false, 1100)).toBe(false);
    const polite = { target: 'polite' as const, at: 1000 };
    expect(isRepeatTap(polite, 'contract', false, 1699)).toBe(true);
    expect(isRepeatTap(polite, 'contract', false, 1700)).toBe(false);
    const receipt = { target: 'receipt' as const, at: 1000 };
    for (const card of ['polite', 'rude'] as const) {
      expect(isRepeatTap(receipt, card, false, 1699)).toBe(true);
      expect(isRepeatTap(receipt, card, false, 1700)).toBe(false);
    }
  });

  it('has a line for everything it says, with the office vocabulary and its own prefix', () => {
    const targets = ['attendant', ...VISIT_ORDER, 'rude', 'house'] as const;
    for (let step = 0; step <= VISIT_ORDER.length; step++) {
      for (const target of targets) {
        const { say } = tap({ step }, target);
        expect(CITY_SERVICES_AUDIO_LINES, say).toHaveProperty(say);
      }
    }
    for (const [key, line] of Object.entries(CITY_SERVICES_AUDIO_LINES)) {
      expect(key.startsWith('services_')).toBe(true);
      expect(line.src).toBe(`/audio/lesson1/${key}.mp3`);
      expect(line.cues.length).toBeGreaterThan(0);
      for (const cue of line.cues) expect(cue.at).toBeLessThan(line.fallbackDurationMs / 1000);
    }
    for (const word of ['receipt', 'refund', 'rent', 'contract', 'appointment'] as const) {
      expect(CITY_SERVICES_AUDIO_LINES[`services_word_${word}`].phrase.toLowerCase()).toBe(`${word}.`);
    }
  });
});
