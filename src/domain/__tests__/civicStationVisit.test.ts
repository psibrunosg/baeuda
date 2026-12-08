import { describe, expect, it } from 'vitest';
import { CIVIC_AUDIO_LINES } from '../../content/speech/civicStation';
import {
  expectedTarget,
  INITIAL,
  isRepeatTap,
  promptKey,
  reached,
  tap,
  VISIT_ORDER,
  type CivicItem,
  type CivicTarget,
} from '../civicStationVisit';

const DONE = { step: VISIT_ORDER.length };
const at = (item: CivicItem) => ({ step: VISIT_ORDER.indexOf(item) });

describe('civicStationVisit', () => {
  it('goes through the nine steps in order', () => {
    let state = INITIAL;
    expect(promptKey(state)).toBe('civic_welcome');
    const said = VISIT_ORDER.map((target) => {
      expect(expectedTarget(state)).toBe(target);
      expect(reached(state, target)).toBe(false);
      const result = tap(state, target);
      expect(result.wrong).toBe(false);
      state = result.state;
      expect(reached(state, target)).toBe(true);
      return result.say;
    });

    expect(VISIT_ORDER).toEqual(['backpack', 'address', 'straight', 'left', 'right', 'hydrant', 'cone', 'radio', 'truck']);
    expect(said).toEqual([
      'civic_ask_address',
      'civic_ask_straight',
      'civic_ask_left',
      'civic_ask_right',
      'civic_rosa_hydrant',
      'civic_rosa_cone',
      'civic_rosa_radio',
      'civic_rosa_truck',
      'civic_done',
    ]);
    expect(state).toEqual(DONE);
    expect(expectedTarget(state)).toBeNull();
  });

  it('names a wrong object or arrow without advancing, and only counts it during the visit', () => {
    expect(tap(INITIAL, 'umbrella')).toEqual({ state: INITIAL, say: 'civic_that_umbrella', wrong: true });
    expect(tap(at('left'), 'right')).toEqual({ state: at('left'), say: 'civic_that_right', wrong: true });
    expect(tap(at('left'), 'straight')).toEqual({ state: at('left'), say: 'civic_that_straight', wrong: true });
    expect(tap(at('straight'), 'left')).toEqual({ state: at('straight'), say: 'civic_that_left', wrong: true });
    expect(tap(at('hydrant'), 'truck')).toEqual({ state: at('hydrant'), say: 'civic_that_truck', wrong: true });
    expect(tap(DONE, 'umbrella')).toEqual({ state: DONE, say: 'civic_that_umbrella', wrong: false });
  });

  it('repeats the request for the officer and the firefighter, and for the backpack whose tag it names', () => {
    for (let step = 0; step <= VISIT_ORDER.length; step++) {
      const state = { step };
      for (const npc of ['sam', 'rosa'] as const) {
        expect(tap(state, npc)).toEqual({ state, say: promptKey(state), wrong: false });
      }
    }
    expect(tap(at('address'), 'backpack')).toEqual({ state: at('address'), say: 'civic_ask_address', wrong: false });
    expect(tap(at('cone'), 'backpack').wrong).toBe(true);
  });

  it('gives Rosa the requests from the hydrant on, in her own keys, and Sam the goodbye', () => {
    expect(VISIT_ORDER.map((item) => promptKey(at(item)).startsWith('civic_rosa_'))).toEqual([
      false, false, false, false, false, true, true, true, true,
    ]);
    expect(promptKey(DONE)).toBe('civic_done');
  });

  it('ignores a double tap, longer once done', () => {
    const last = { target: 'left' as const, at: 1000 };
    expect(isRepeatTap(null, 'left', false, 1000)).toBe(false);
    expect(isRepeatTap(last, 'left', false, 1699)).toBe(true);
    expect(isRepeatTap(last, 'left', false, 1700)).toBe(false);
    expect(isRepeatTap(last, 'left', true, 3499)).toBe(true);
    expect(isRepeatTap(last, 'left', true, 3500)).toBe(false);
    expect(isRepeatTap(last, 'right', false, 1100)).toBe(false);
  });

  it('has a line for everything it says, with its own prefix and Rosa in her own keys', () => {
    const targets: CivicTarget[] = ['sam', 'rosa', ...VISIT_ORDER, 'umbrella'];
    for (let step = 0; step <= VISIT_ORDER.length; step++) {
      for (const target of targets) {
        const { say } = tap({ step }, target);
        expect(CIVIC_AUDIO_LINES, say).toHaveProperty(say);
      }
    }
    for (const [key, line] of Object.entries(CIVIC_AUDIO_LINES)) {
      expect(key.startsWith('civic_')).toBe(true);
      expect(line.src).toBe(`/audio/lesson1/${key}.mp3`);
      expect(line.cues.length).toBeGreaterThan(0);
      for (const cue of line.cues) expect(cue.at).toBeLessThan(line.fallbackDurationMs / 1000);
    }
    for (const word of ['lost', 'turn_left', 'turn_right', 'straight_ahead', 'corner', 'help', 'address'] as const) {
      expect(CIVIC_AUDIO_LINES[`civic_word_${word}`].phrase.toLowerCase()).toBe(`${word.replace('_', ' ')}.`);
    }
  });
});
