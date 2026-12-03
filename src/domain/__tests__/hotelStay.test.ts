import { describe, expect, it } from 'vitest';
import { HOTEL_AUDIO_LINES } from '../../content/speech/hotel';
import { expectedTarget, INITIAL, isRepeatTap, progress, promptKey, STAY_STEPS, tap, type HotelTarget } from '../hotelStay';

const DONE = { step: STAY_STEPS.length };
const ALL: readonly HotelTarget[] = ['bell', 'receptionist', 'key', 'elevator', 'lamp', 'suitcase', 'pillow', 'phone', 'towel'];
const STEPS = STAY_STEPS.map((_, step) => ({ step }));

describe('hotelStay', () => {
  it('goes through the stay in order: check in, the suite, check out', () => {
    let state = INITIAL;
    expect(promptKey(state)).toBe('hotel_welcome');
    const said = STAY_STEPS.map(({ target }) => {
      expect(expectedTarget(state)).toBe(target);
      const result = tap(state, target);
      expect(result.wrong).toBe(false);
      expect(result.state.step).toBe(state.step + 1);
      state = result.state;
      return result.say;
    });
    expect(STAY_STEPS.map((s) => s.target)).toEqual([
      'bell', 'receptionist', 'key', 'elevator', 'lamp', 'suitcase', 'pillow', 'phone', 'towel', 'receptionist',
    ]);
    expect(said).toEqual([
      'hotel_ask_checkin',
      'hotel_ask_key',
      'hotel_ask_elevator',
      'hotel_ask_lamp',
      'hotel_ask_suitcase',
      'hotel_ask_pillow',
      'hotel_ask_phone',
      'hotel_ask_towel',
      'hotel_ask_checkout',
      'hotel_done',
    ]);
    expect(state).toEqual(DONE);
    expect(expectedTarget(state)).toBeNull();
  });

  it('names a wrong object without advancing, and only counts it during the stay', () => {
    for (const state of [...STEPS, DONE]) {
      for (const target of ALL) {
        if (target === 'receptionist' || target === STAY_STEPS[state.step]?.target) continue;
        expect(tap(state, target), `${state.step} ${target}`).toEqual({ state, say: `hotel_that_${target}`, wrong: state !== DONE });
      }
    }
  });

  it('has the receptionist repeat the request when it is not his step', () => {
    for (const state of [...STEPS, DONE]) {
      if (STAY_STEPS[state.step]?.target === 'receptionist') continue;
      expect(tap(state, 'receptionist')).toEqual({ state, say: promptKey(state), wrong: false });
    }
  });

  it('changes the room only once each thing is done', () => {
    const at = (step: number) => progress({ step });
    expect(at(0)).toEqual({
      checkedIn: false, keyOnPanel: true, elevatorOpen: false, lampOn: false, suitcaseOpen: false, pillowReady: false, towelHere: false,
    });
    const first = { checkedIn: 2, elevatorOpen: 4, lampOn: 5, suitcaseOpen: 6, pillowReady: 7 } as const;
    for (const { step } of [...STEPS, DONE]) {
      for (const [key, from] of Object.entries(first)) {
        expect(at(step)[key as keyof typeof first], `${key} at ${step}`).toBe(step >= from);
      }
      expect(at(step).towelHere).toBe(step === 8);
      // the key leaves the panel and comes back at check out
      expect(at(step).keyOnPanel).toBe(step < 3 || step === DONE.step);
    }
  });

  it('ignores a double tap, for longer once the stay is over', () => {
    const last = { target: 'bell' as const, at: 1000 };
    expect(isRepeatTap(null, 'bell', false, 1000)).toBe(false);
    expect(isRepeatTap(last, 'bell', false, 1699)).toBe(true);
    expect(isRepeatTap(last, 'bell', false, 1700)).toBe(false);
    expect(isRepeatTap(last, 'bell', true, 3499)).toBe(true);
    expect(isRepeatTap(last, 'lamp', false, 1100)).toBe(false);
  });

  it('has a line for every key the stay can say, all with the hotel_ prefix', () => {
    const keys = [...STAY_STEPS.map((s) => s.say), 'hotel_done', ...ALL.filter((t) => t !== 'receptionist').map((t) => `hotel_that_${t}`)];
    for (const key of keys) expect(HOTEL_AUDIO_LINES, key).toHaveProperty(key);
    for (const [key, line] of Object.entries(HOTEL_AUDIO_LINES)) {
      expect(key.startsWith('hotel_')).toBe(true);
      expect(line.src).toBe(`/audio/lesson1/${key}.mp3`);
      expect(line.cues.length).toBeGreaterThan(0);
    }
  });

  it('has a recorded mp3 for every hotel_ line', () => {
    const recorded = Object.keys(import.meta.glob('/public/audio/lesson1/hotel_*.mp3'))
      .map((path) => path.split('/').pop()!.replace('.mp3', ''))
      .sort();
    expect(recorded).toEqual(Object.keys(HOTEL_AUDIO_LINES).sort());
  });

  it('speaks the hotel vocabulary and models the polite request', () => {
    const phrases = Object.values(HOTEL_AUDIO_LINES).map((l) => l.phrase).join(' ').toLowerCase();
    for (const word of ['reservation', 'key', 'room', 'bed', 'pillow', 'towel', 'floor', 'elevator', 'check in', 'check out', 'can i have a towel, please?']) {
      expect(phrases, word).toContain(word);
    }
  });
});
