import { describe, expect, it } from 'vitest';
import { CONCEPT_AUDIO_KEY } from '../../content/audioManifest';
import { OFFICE_AUDIO_LINES } from '../../content/speech/office';
import { getEffectiveCoins } from '../avatarShop';
import { INTERIOR_TASK_REWARD_COINS, INTERIOR_TASKS, recordInteriorCompletion } from '../interiorCompletion';
import { INVENTORY_CATALOG } from '../inventoryAndQuests';
import { createInitialProfile } from '../learnerMemory';
import type { ConceptId } from '../types';
import {
  expectedTarget,
  INITIAL,
  isRepeatTap,
  OFFICE_REWARD_ID,
  OFFICE_STEPS,
  promptKey,
  tap,
  type OfficeTarget,
} from '../officeStudioVisit';

const TARGETS: readonly OfficeTarget[] = ['maya', ...OFFICE_STEPS];
const STATES = Array.from({ length: OFFICE_STEPS.length + 1 }, (_, step) => ({ step }));
const DONE = { step: OFFICE_STEPS.length };
const WORDS = ['meeting', 'deadline', 'schedule', 'idea', 'experience', 'teamwork', 'presentation'];

describe('officeStudioVisit', () => {
  it('runs the mock interview from the schedule to the team notes', () => {
    let state = INITIAL;
    const said = OFFICE_STEPS.map((target) => {
      const result = tap(state, target);
      expect(result.wrong, target).toBe(false);
      expect(result.state.step, target).toBe(state.step + 1);
      state = result.state;
      return result.say;
    });
    expect(said).toEqual([
      'office_ask_deadline',
      'office_ask_meeting',
      'office_ask_idea',
      'office_ask_presentation',
      'office_ask_experience',
      'office_ask_teamwork',
      'office_done',
    ]);
    expect(state).toEqual(DONE);
    expect(expectedTarget(state)).toBeNull();
  });

  it('does not advance on a wrong tap, answers with a recast and only counts it during the interview', () => {
    for (const state of STATES) {
      for (const target of TARGETS) {
        const expected = expectedTarget(state);
        if (target === expected || target === 'maya') continue;
        const result = tap(state, target);
        expect(result.state).toBe(state);
        expect(result.wrong).toBe(expected !== null);
        expect(OFFICE_AUDIO_LINES[result.say], result.say).toBeDefined();
        if (expected !== null) expect(result.say).toBe(`office_that_${target}`);
      }
    }
  });

  it('repeats the request, without a mistake, for Maya', () => {
    for (const state of STATES) {
      expect(tap(state, 'maya')).toEqual({ state, say: promptKey(state), wrong: false });
    }
  });

  it('answers anything tapped after the interview with the goodbye, never as a mistake', () => {
    for (const target of TARGETS) {
      expect(tap(DONE, target), target).toEqual({ state: DONE, say: 'office_done', wrong: false });
    }
  });

  it('ignores a double tap, for longer once the interview is over', () => {
    const last = { target: 'clock' as const, at: 1000 };
    expect(isRepeatTap(last, 'clock', false, 1699)).toBe(true);
    expect(isRepeatTap(last, 'clock', false, 1700)).toBe(false);
    expect(isRepeatTap(last, 'clock', true, 3499)).toBe(true);
    expect(isRepeatTap(last, 'table', false, 1100)).toBe(false);
  });

  it('gives every line its own prefix, a duration and a closing cue', () => {
    for (const [key, line] of Object.entries(OFFICE_AUDIO_LINES)) {
      expect(key.startsWith('office_'), key).toBe(true);
      expect(line.src).toBe(`/audio/lesson1/${key}.mp3`);
      expect(line.fallbackDurationMs, key).toBeGreaterThanOrEqual(line.phrase.split(' ').length * 330);
      expect(line.cues.at(-1)?.viseme, key).toBeNull();
    }
  });

  it('asks in riddles, names each found object next, and lets the learner hear the work words', () => {
    const spoken = STATES.map((state) => OFFICE_AUDIO_LINES[promptKey(state)].phrase.toLowerCase());
    STATES.forEach((state, i) => {
      const expected = expectedTarget(state);
      if (expected) expect(spoken[i], expected).not.toContain(expected);
      if (i > 0) expect(spoken[i], OFFICE_STEPS[i - 1]).toContain(`${OFFICE_STEPS[i - 1]}!`);
    });
    for (const word of [...WORDS, 'agree']) expect(spoken.join(' ')).toContain(word);
    // B1 grammar of the issue: Present Perfect, modals and discourse markers
    for (const form of ['have you ever', 'could', 'would', 'in my opinion', 'actually']) expect(spoken.join(' ')).toContain(form);
    for (const word of WORDS) {
      expect(OFFICE_AUDIO_LINES[`office_word_${word}` as keyof typeof OFFICE_AUDIO_LINES].phrase.toLowerCase()).toBe(`${word}.`);
    }
  });

  it('records the work words as heard only and hands out the work badge', () => {
    const { concepts, heard = [] } = INTERIOR_TASKS.office_done!;
    expect(concepts).toEqual([]);
    expect(heard).toEqual([...WORDS, 'agree']);
    for (const id of WORDS) expect(CONCEPT_AUDIO_KEY[id as ConceptId]).toBe(`office_word_${id}`);
    expect(INVENTORY_CATALOG[OFFICE_REWARD_ID]?.speechKey).toBe('office_word_teamwork');
  });

  it('completes the activity and pays the coins with no required word', () => {
    const start = createInitialProfile();
    const done = recordInteriorCompletion(start, 'office_done', '2026-12-08T12:00:00.000Z');
    expect(done.completedLessonIds).toContain('interior_office_studio');
    expect(getEffectiveCoins(done)).toBe(getEffectiveCoins(start) + INTERIOR_TASK_REWARD_COINS);
    for (const id of WORDS) expect(done.constellation[id as ConceptId]?.stage, id).toBe('seed');
  });
});
