import { describe, expect, it } from 'vitest';
import { LIGHTHOUSE_AUDIO_LINES } from '../../content/speech/lighthouse';
import { getContrastPartner } from '../constellation';
import { INTERIOR_TASKS, recordInteriorCompletion } from '../interiorCompletion';
import { INVENTORY_CATALOG } from '../inventoryAndQuests';
import { createInitialProfile } from '../learnerMemory';
import {
  expectedTarget,
  INITIAL,
  isRepeatTap,
  promptKey,
  tap,
  VISIT_STEPS,
  voyage,
  type LighthouseItem,
} from '../lighthouseVisit';

const DONE = { step: VISIT_STEPS.length };
const ITEMS: readonly LighthouseItem[] = ['island', 'sand', 'wave', 'boat', 'lighthouse', 'rowboat', 'ring', 'shells', 'chair'];
const STEPS = VISIT_STEPS.map((_, step) => ({ step }));

describe('lighthouseVisit', () => {
  it('goes through the visit in order', () => {
    let state = INITIAL;
    expect(promptKey(state)).toBe('lighthouse_welcome');
    const said = VISIT_STEPS.map(({ target }) => {
      expect(expectedTarget(state)).toBe(target);
      const result = tap(state, target);
      expect(result.wrong).toBe(false);
      state = result.state;
      return result.say;
    });
    expect(VISIT_STEPS.map((s) => s.target)).toEqual(['island', 'sand', 'wave', 'boat', 'lighthouse', 'boat']);
    expect(said).toEqual([
      'lighthouse_ask_sand',
      'lighthouse_ask_wave',
      'lighthouse_ask_far',
      'lighthouse_ask_light',
      'lighthouse_ask_near',
      'lighthouse_done',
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
          say: `lighthouse_that_${target}`,
          wrong: state !== DONE,
        });
      }
    }
  });

  it('recasts the near boat when the far one is asked for', () => {
    const state = STEPS.find((s) => promptKey(s) === 'lighthouse_ask_far')!;
    const result = tap(state, 'rowboat');
    expect(result).toEqual({ state, say: 'lighthouse_that_rowboat', wrong: true });
    expect(LIGHTHOUSE_AUDIO_LINES.lighthouse_that_rowboat.phrase).toMatch(/near.*not far/);
  });

  it('repeats the request for the keeper and for the object tied to it', () => {
    for (const state of [...STEPS, DONE]) {
      expect(tap(state, 'keeper')).toEqual({ state, say: promptKey(state), wrong: false });
      const also = VISIT_STEPS[state.step]?.also;
      if (also) expect(tap(state, also)).toEqual({ state, say: promptKey(state), wrong: false });
    }
    expect(promptKey(DONE)).toBe('lighthouse_done');
  });

  it('lights the lamp, brings the boat near and then in to the pier', () => {
    const seen = [...STEPS, DONE].map((s) => voyage(s));
    expect(seen.map((v) => v.boat)).toEqual(['far', 'far', 'far', 'far', 'far', 'near', 'docked']);
    expect(seen.map((v) => v.lit)).toEqual([false, false, false, false, false, true, true]);
  });

  it('ignores a double tap, for longer once the visit is done', () => {
    const last = { target: 'boat' as const, at: 1000 };
    expect(isRepeatTap(null, 'boat', false, 1000)).toBe(false);
    expect(isRepeatTap(last, 'boat', false, 1699)).toBe(true);
    expect(isRepeatTap(last, 'boat', false, 1700)).toBe(false);
    expect(isRepeatTap(last, 'boat', true, 3499)).toBe(true);
    expect(isRepeatTap(last, 'wave', false, 1100)).toBe(false);
  });

  it('speaks its eight words and the three boat sentences, with its own prefix', () => {
    const phrases = Object.values(LIGHTHOUSE_AUDIO_LINES)
      .map((line) => line.phrase)
      .join(' ');
    const { concepts, heard = [] } = INTERIOR_TASKS.lighthouse_done!;
    expect([...concepts, ...heard].sort()).toEqual(['boat', 'far', 'island', 'lighthouse', 'near', 'safe', 'sand', 'wave']);
    for (const word of [...concepts, ...heard]) expect(phrases.toLowerCase()).toMatch(new RegExp(`\\b${word}\\b`));
    for (const sentence of ['The boat is far.', 'The boat is near.', 'The boat is safe.']) expect(phrases).toContain(sentence);
    for (const key of Object.keys(LIGHTHOUSE_AUDIO_LINES)) expect(key.startsWith('lighthouse_')).toBe(true);
    expect(getContrastPartner('far')).toBe('near');
    expect(INVENTORY_CATALOG.seashell.speechKey).toBe('lighthouse_word_shell');
  });

  it('pays the task once, when the visit ends', () => {
    const now = '2026-12-04T12:00:00.000Z';
    const done = recordInteriorCompletion(createInitialProfile(), 'lighthouse_done', now);
    expect(done.completedLessonIds).toContain('map_beach_island');
    expect(done.constellation.far?.stage).toBe('root');
    expect(done.constellation.near?.stage).toBe('seed');
    expect(recordInteriorCompletion(done, 'lighthouse_done', now)).toBe(done);
  });

  // Record new lines with `python scripts/generate_audio.py` (voice am_onyx for the keeper).
  it('has a recorded mp3 for every lighthouse_ line', () => {
    const recorded = Object.keys(import.meta.glob('/public/audio/lesson1/lighthouse_*.mp3'))
      .map((path) => path.split('/').pop()!.replace('.mp3', ''))
      .sort();
    expect(recorded).toEqual(Object.keys(LIGHTHOUSE_AUDIO_LINES).sort());
  });
});
