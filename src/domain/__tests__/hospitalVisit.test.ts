import { describe, expect, it } from 'vitest';
import { HOSPITAL_AUDIO_LINES } from '../../content/speech/hospital';
import {
  expectedTarget,
  INITIAL,
  isRepeatTap,
  progress,
  promptKey,
  tap,
  VISIT_STEPS,
  type HospitalTarget,
} from '../hospitalVisit';

const DONE = { step: VISIT_STEPS.length };
const ALL: readonly HospitalTarget[] = ['thermometer', 'head', 'stethoscope', 'stomach', 'arm', 'water', 'bed', 'doctor'];
const STEPS = VISIT_STEPS.map((_, step) => ({ step }));

describe('hospitalVisit', () => {
  it('goes through the consultation in order: fever, body, advice', () => {
    let state = INITIAL;
    expect(promptKey(state)).toBe('hospital_welcome');
    const said = VISIT_STEPS.map(({ target }) => {
      expect(expectedTarget(state)).toBe(target);
      const result = tap(state, target);
      expect(result.wrong).toBe(false);
      expect(result.state.step).toBe(state.step + 1);
      state = result.state;
      return result.say;
    });
    expect(VISIT_STEPS.map((s) => s.target)).toEqual(['thermometer', 'head', 'stethoscope', 'stomach', 'arm', 'water', 'bed']);
    expect(said).toEqual([
      'hospital_ask_head',
      'hospital_ask_cough',
      'hospital_ask_stomach',
      'hospital_ask_arm',
      'hospital_ask_water',
      'hospital_ask_rest',
      'hospital_done',
    ]);
    expect(state).toEqual(DONE);
    expect(expectedTarget(state)).toBeNull();
  });

  it('names a wrong object without advancing, and only counts it during the visit', () => {
    for (const state of [...STEPS, DONE]) {
      const current = VISIT_STEPS[state.step];
      for (const target of ALL) {
        if (target === 'doctor' || target === current?.target) continue;
        expect(tap(state, target), `${state.step} ${target}`).toEqual({
          state,
          say: `hospital_that_${target}`,
          wrong: state !== DONE,
        });
      }
    }
  });

  it('has the doctor repeat the request without a mistake, and close the visit with the last line', () => {
    for (const state of STEPS) expect(tap(state, 'doctor')).toEqual({ state, say: promptKey(state), wrong: false });
    expect(tap(DONE, 'doctor')).toEqual({ state: DONE, say: 'hospital_done', wrong: false });
  });

  it('shows the fever, the water and the rest only once they are done', () => {
    const order = ['checked', 'watered', 'rested'] as const;
    const at = { checked: 1, watered: 6, rested: VISIT_STEPS.length };
    [...STEPS, DONE].forEach((state) => {
      expect(order.map((key) => progress(state)[key])).toEqual(order.map((key) => state.step >= at[key]));
    });
  });

  it('ignores a double tap, for longer once the visit is done', () => {
    const last = { target: 'head' as const, at: 1000 };
    expect(isRepeatTap(null, 'head', false, 1000)).toBe(false);
    expect(isRepeatTap(last, 'head', false, 1699)).toBe(true);
    expect(isRepeatTap(last, 'head', false, 1700)).toBe(false);
    expect(isRepeatTap(last, 'head', true, 3499)).toBe(true);
    expect(isRepeatTap(last, 'arm', false, 1100)).toBe(false);
  });

  it('has a recorded line for every key the visit can say, all with the hospital_ prefix', () => {
    const keys = [
      ...VISIT_STEPS.map((s) => s.say),
      'hospital_done',
      ...ALL.filter((t) => t !== 'doctor').map((t) => `hospital_that_${t}`),
    ];
    for (const key of keys) expect(HOSPITAL_AUDIO_LINES, key).toHaveProperty(key);
    for (const [key, line] of Object.entries(HOSPITAL_AUDIO_LINES)) {
      expect(key.startsWith('hospital_')).toBe(true);
      expect(line.src).toBe(`/audio/lesson1/${key}.mp3`);
      expect(line.cues.length).toBeGreaterThan(0);
    }
  });

  it('has a recorded mp3 for every hospital_ line', () => {
    const recorded = Object.keys(import.meta.glob('/public/audio/lesson1/hospital_*.mp3'))
      .map((path) => path.split('/').pop()!.replace('.mp3', ''))
      .sort();
    expect(recorded).toEqual(Object.keys(HOSPITAL_AUDIO_LINES).sort());
  });

  it('speaks the clinic vocabulary: symptoms, body parts and the advice', () => {
    const phrases = Object.values(HOSPITAL_AUDIO_LINES)
      .map((l) => l.phrase)
      .join(' ')
      .toLowerCase();
    for (const word of ['fever', 'headache', 'cough', 'stomach', 'arm', 'head', 'hurt', 'should', 'drink water', 'rest']) {
      expect(phrases, word).toContain(word);
    }
  });
});
