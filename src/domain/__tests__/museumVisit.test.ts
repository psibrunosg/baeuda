import { describe, expect, it } from 'vitest';
import { CONCEPT_AUDIO_KEY } from '../../content/audioManifest';
import { MUSEUM_AUDIO_LINES } from '../../content/speech/museum';
import { INTERIOR_TASKS } from '../interiorCompletion';
import { INVENTORY_CATALOG } from '../inventoryAndQuests';
import { expectedTargets, INITIAL, isDone, isRepeatTap, promptKey, tap, VISIT_STEPS, type MuseumTarget } from '../museumVisit';

const DONE = { step: VISIT_STEPS.length };
const ALL: readonly MuseumTarget[] = ['guide', 'fossil', 'vase', 'sea', 'castle', 'curator'];
const STEPS = VISIT_STEPS.map((_, step) => ({ step }));

describe('museumVisit', () => {
  it('goes guide, dinosaur, vase, sea, castle and then a favourite', () => {
    let state = INITIAL;
    expect(promptKey(state)).toBe('museum_welcome');
    const said = (['guide', 'fossil', 'vase', 'sea', 'castle', 'sea'] as const).map((target) => {
      const result = tap(state, target);
      expect(result.wrong).toBe(false);
      expect(result.state.step).toBe(state.step + 1);
      state = result.state;
      return result.say;
    });
    expect(said).toEqual(['museum_ask_fossil', 'museum_ask_vase', 'museum_ask_sea', 'museum_ask_castle', 'museum_ask_favorite', 'museum_done']);
    expect(isDone(state)).toBe(true);
    expect(expectedTargets(state)).toEqual([]);
  });

  it('accepts either painting as the favourite', () => {
    const last = { step: VISIT_STEPS.length - 1 };
    expect(expectedTargets(last)).toEqual(['sea', 'castle']);
    for (const target of ['sea', 'castle'] as const) {
      expect(tap(last, target)).toEqual({ state: DONE, say: 'museum_done', wrong: false });
    }
  });

  it('describes any other piece without advancing, and only counts it as a mistake during the visit', () => {
    for (const state of [...STEPS, DONE]) {
      for (const target of ALL) {
        if (target === 'curator' || expectedTargets(state).includes(target)) continue;
        expect(tap(state, target), `${state.step} ${target}`).toEqual({ state, say: `museum_about_${target}`, wrong: state !== DONE });
      }
    }
  });

  it('has the curator repeat the request, and the closing line after the end', () => {
    for (const state of STEPS) expect(tap(state, 'curator')).toEqual({ state, say: promptKey(state), wrong: false });
    expect(tap(DONE, 'curator')).toEqual({ state: DONE, say: 'museum_done', wrong: false });
  });

  it('ignores a double tap, for longer once the visit is done', () => {
    const last = { target: 'vase' as const, at: 1000 };
    expect(isRepeatTap(null, 'vase', false, 1000)).toBe(false);
    expect(isRepeatTap(last, 'vase', false, 1699)).toBe(true);
    expect(isRepeatTap(last, 'vase', false, 1700)).toBe(false);
    expect(isRepeatTap(last, 'vase', true, 3499)).toBe(true);
    expect(isRepeatTap(last, 'sea', false, 1100)).toBe(false);
  });

  it('has a recorded mp3 for every museum_ line, which covers everything the visit can say', () => {
    const said = [...VISIT_STEPS.map((s) => s.say), 'museum_done', ...ALL.filter((t) => t !== 'curator').map((t) => `museum_about_${t}`)];
    for (const key of said) expect(MUSEUM_AUDIO_LINES, key).toHaveProperty(key);
    const recorded = Object.keys(import.meta.glob('/public/audio/lesson1/museum_*.mp3'))
      .map((path) => path.split('/').pop()!.replace('.mp3', ''))
      .sort();
    expect(recorded).toEqual(Object.keys(MUSEUM_AUDIO_LINES).sort());
  });

  it('speaks every word it credits, and rewards a postcard', () => {
    const phrases = VISIT_STEPS.map((s) => s.say)
      .concat('museum_done')
      .map((key) => MUSEUM_AUDIO_LINES[key].phrase)
      .join(' ')
      .toLowerCase();
    const task = INTERIOR_TASKS.museum_done!;
    expect(task.activityId).toBe('museum');
    for (const word of [...task.concepts, ...task.heard!]) {
      expect(phrases, word).toContain(word);
      expect(CONCEPT_AUDIO_KEY[word]).toBe(`museum_word_${word}`);
    }
    expect(INVENTORY_CATALOG.postcard.speechKey).toBe('museum_word_postcard');
  });
});
