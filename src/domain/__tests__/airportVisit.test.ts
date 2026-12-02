import { describe, expect, it } from 'vitest';
import { AIRPORT_AUDIO_LINES } from '../../content/speech/airport';
import {
  AIRPORT_REWARD_ID,
  expectedTarget,
  INITIAL,
  isRepeatTap,
  journey,
  promptKey,
  tap,
  VISIT_STEPS,
  type AirportItem,
} from '../airportVisit';

const DONE = { step: VISIT_STEPS.length };
const ITEMS: readonly AirportItem[] = ['checkin', 'scale', 'window', 'aisle', 'security', 'gate', 'chairs'];
const STEPS = VISIT_STEPS.map((_, step) => ({ step }));

describe('airportVisit', () => {
  it('goes through the five steps in order and ends with airport_done', () => {
    let state = INITIAL;
    expect(promptKey(state)).toBe('airport_welcome');
    const said = VISIT_STEPS.map(({ target }) => {
      expect(expectedTarget(state)).toBe(target);
      const result = tap(state, target);
      expect(result.wrong).toBe(false);
      expect(result.state.step).toBe(state.step + 1);
      state = result.state;
      return result.say;
    });
    expect(VISIT_STEPS.map((s) => s.target)).toEqual(['checkin', 'scale', 'window', 'security', 'gate']);
    expect(said).toEqual(['airport_ask_luggage', 'airport_ask_seat', 'airport_ask_security', 'airport_ask_gate', 'airport_done']);
    expect(state).toEqual(DONE);
    expect(expectedTarget(state)).toBeNull();
    expect(AIRPORT_REWARD_ID).toBe('boarding_pass');
  });

  it('names a wrong object without advancing, and only counts it during the visit', () => {
    for (const state of [...STEPS, DONE]) {
      const current = VISIT_STEPS[state.step];
      for (const target of ITEMS) {
        if (target === current?.target || target === current?.also) continue;
        expect(tap(state, target), `${state.step} ${target}`).toEqual({
          state,
          say: `airport_that_${target}`,
          wrong: state !== DONE,
        });
      }
    }
  });

  it('answers the aisle seat to the window request with a mistake', () => {
    const state = STEPS.find((s) => expectedTarget(s) === 'window')!;
    expect(tap(state, 'aisle')).toEqual({ state, say: 'airport_that_aisle', wrong: true });
  });

  it('repeats the request, without a mistake, for the object tied to it, and for the attendant', () => {
    for (const state of STEPS) {
      const { also } = VISIT_STEPS[state.step];
      if (also) expect(tap(state, also)).toEqual({ state, say: promptKey(state), wrong: false });
    }
    for (const state of [...STEPS, DONE]) {
      expect(tap(state, 'attendant')).toEqual({ state, say: promptKey(state), wrong: false });
    }
    expect(promptKey(DONE)).toBe('airport_done');
  });

  it('shows the result of each step: bag on the belt, pass printed, gate boarding', () => {
    expect(journey(INITIAL)).toEqual({ bagOnBelt: false, passIssued: false, gateOpen: false });
    expect(journey({ step: 2 })).toEqual({ bagOnBelt: true, passIssued: false, gateOpen: false });
    expect(journey({ step: 3 })).toEqual({ bagOnBelt: true, passIssued: true, gateOpen: false });
    expect(journey(DONE)).toEqual({ bagOnBelt: true, passIssued: true, gateOpen: true });
  });

  it('ignores a double tap, for longer once the visit is done', () => {
    const last = { target: 'gate' as const, at: 1000 };
    expect(isRepeatTap(null, 'gate', false, 1000)).toBe(false);
    expect(isRepeatTap(last, 'gate', false, 1699)).toBe(true);
    expect(isRepeatTap(last, 'gate', false, 1700)).toBe(false);
    expect(isRepeatTap(last, 'gate', true, 3499)).toBe(true);
    expect(isRepeatTap(last, 'gate', true, 3500)).toBe(false);
    expect(isRepeatTap(last, 'checkin', false, 1100)).toBe(false);
  });

  it('speaks the travel vocabulary, with its own prefix, and has a cue list per line', () => {
    const phrases = Object.values(AIRPORT_AUDIO_LINES).map((l) => l.phrase).join(' ').toLowerCase();
    for (const word of ['passport', 'boarding pass', 'luggage', 'window seat', 'aisle seat', 'gate', 'delayed', 'customs', 'security']) {
      expect(phrases).toContain(word);
    }
    for (const [key, line] of Object.entries(AIRPORT_AUDIO_LINES)) {
      expect(key.startsWith('airport_')).toBe(true);
      expect(line.src).toBe(`/audio/lesson1/${key}.mp3`);
      expect(line.cues.length, key).toBeGreaterThan(1);
      expect(line.cues.at(-1)?.viseme, key).toBeNull();
    }
    // every line a step or a wrong tap can say exists
    for (const step of VISIT_STEPS) expect(AIRPORT_AUDIO_LINES[step.say]).toBeDefined();
    for (const item of ITEMS) expect(AIRPORT_AUDIO_LINES[`airport_that_${item}`]).toBeDefined();
    expect(AIRPORT_AUDIO_LINES.airport_welcome.phrase).toContain('Show your passport');
  });

  // Fails until the lines are recorded: `python scripts/generate_audio.py` (the mp3s are generated later).
  it('has a recorded mp3 for every airport_ line', () => {
    const recorded = Object.keys(import.meta.glob('/public/audio/lesson1/airport_*.mp3'))
      .map((path) => path.split('/').pop()!.replace('.mp3', ''))
      .sort();
    expect(recorded).toEqual(Object.keys(AIRPORT_AUDIO_LINES).sort());
  });
});
