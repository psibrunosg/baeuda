import { describe, expect, it } from 'vitest';
import { CONCEPT_AUDIO_KEY } from '../../content/audioManifest';
import { OBSERVATORY_AUDIO_LINES } from '../../content/speech/observatory';
import { INTERIOR_TASKS } from '../interiorCompletion';
import {
  expectedTarget, INITIAL, isRepeatTap, progress, promptKey, tap, VISIT_STEPS, type ObservatoryTarget,
} from '../observatoryVisit';

const DONE = { step: VISIT_STEPS.length };
const ALL: readonly ObservatoryTarget[] = ['astronomer', 'seeds', 'bed', 'can', 'plant', 'telescope', 'planet', 'star', 'chart'];
const STEPS = VISIT_STEPS.map((_, step) => ({ step }));

describe('observatoryVisit', () => {
  it('goes through the visit in order: the greenhouse, then the dome', () => {
    let state = INITIAL;
    expect(promptKey(state)).toBe('observatory_welcome');
    const said = VISIT_STEPS.map(({ target }) => {
      expect(expectedTarget(state)).toBe(target);
      const result = tap(state, target);
      expect(result.wrong).toBe(false);
      expect(result.state.step).toBe(state.step + 1);
      state = result.state;
      return result.say;
    });
    expect(VISIT_STEPS.map((s) => s.target)).toEqual(ALL);
    expect(said).toEqual([...VISIT_STEPS.slice(1).map((s) => s.say), 'observatory_done']);
    expect(state).toEqual(DONE);
    expect(expectedTarget(state)).toBeNull();
  });

  it('names a wrong object without advancing, and only counts it during the visit', () => {
    for (const state of [...STEPS, DONE]) {
      for (const target of ALL) {
        if (target === 'astronomer' || target === VISIT_STEPS[state.step]?.target) continue;
        if (target === 'plant' && VISIT_STEPS[state.step]?.target === 'bed') continue;
        expect(tap(state, target), `${state.step} ${target}`).toEqual({
          state, say: `observatory_that_${target}`, wrong: state.step < DONE.step,
        });
      }
    }
  });

  it('counts the pot as the garden bed while planting', () => {
    const planting = { step: VISIT_STEPS.findIndex((s) => s.target === 'bed') };
    expect(tap(planting, 'plant')).toEqual(tap(planting, 'bed'));
    expect(tap(planting, 'plant').wrong).toBe(false);
  });

  it('has the astronomer repeat the request when it is not her step', () => {
    for (const state of [...STEPS.slice(1), DONE]) {
      expect(tap(state, 'astronomer')).toEqual({ state, say: promptKey(state), wrong: false });
    }
  });

  it('changes the scene only once each thing is done', () => {
    const first = {
      seedPlanted: 3, watered: 4, grown: 5, telescopeAimed: 6, planetFound: 7, starFound: 8, constellationShown: 9,
    } as const;
    for (const state of [...STEPS, DONE]) {
      const shown = progress(state);
      for (const [key, from] of Object.entries(first)) {
        expect(shown[key as keyof typeof first], `${key} at ${state.step}`).toBe(state.step >= from);
      }
      expect(shown.seedInHand).toBe(state.step === 2);
    }
  });

  it('ignores a double tap, for longer once the visit is over', () => {
    const last = { target: 'seeds' as const, at: 1000 };
    expect(isRepeatTap(null, 'seeds', false, 1000)).toBe(false);
    expect(isRepeatTap(last, 'seeds', false, 1699)).toBe(true);
    expect(isRepeatTap(last, 'seeds', false, 1700)).toBe(false);
    expect(isRepeatTap(last, 'seeds', true, 3499)).toBe(true);
    expect(isRepeatTap(last, 'bed', false, 1100)).toBe(false);
  });

  it('has a line for every key the visit can say, all with the observatory_ prefix', () => {
    const keys = [
      ...VISIT_STEPS.map((s) => s.say),
      'observatory_done',
      ...ALL.filter((t) => t !== 'astronomer').map((t) => `observatory_that_${t}`),
    ];
    for (const key of keys) expect(OBSERVATORY_AUDIO_LINES, key).toHaveProperty(key);
    for (const [key, line] of Object.entries(OBSERVATORY_AUDIO_LINES)) {
      expect(key.startsWith('observatory_')).toBe(true);
      expect(line.src).toBe(`/audio/lesson1/${key}.mp3`);
      expect(line.cues.length).toBeGreaterThan(0);
    }
  });

  it('has a recorded mp3 for every observatory_ line', () => {
    const recorded = Object.keys(import.meta.glob('/public/audio/lesson1/observatory_*.mp3'))
      .map((path) => path.split('/').pop()!.replace('.mp3', ''))
      .sort();
    expect(recorded).toEqual(Object.keys(OBSERVATORY_AUDIO_LINES).sort());
  });

  it('speaks every concept the task records, and each word line says its concept', () => {
    const { concepts, heard = [] } = INTERIOR_TASKS.observatory_done!;
    const story = [...VISIT_STEPS.map((s) => s.say), 'observatory_done' as const]
      .map((key) => OBSERVATORY_AUDIO_LINES[key].phrase)
      .join(' ')
      .toLowerCase();
    for (const concept of [...concepts, ...heard]) {
      const word = concept.replace('_', ' ');
      expect(story, concept).toContain(word);
      if (concept === 'water') continue; // taught by the café
      const key = CONCEPT_AUDIO_KEY[concept] as keyof typeof OBSERVATORY_AUDIO_LINES;
      expect(OBSERVATORY_AUDIO_LINES[key].phrase.toLowerCase(), concept).toContain(word);
    }
  });
});
