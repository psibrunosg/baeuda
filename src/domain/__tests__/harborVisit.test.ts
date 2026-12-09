import { describe, expect, it } from 'vitest';
import { CONCEPT_AUDIO_KEY } from '../../content/audioManifest';
import { HARBOR_AUDIO_LINES } from '../../content/speech/harbor';
import { INVENTORY_CATALOG } from '../inventoryAndQuests';
import { INTERIOR_TASKS } from '../interiorCompletion';
import { expectedTarget, HARBOR_STEPS, INITIAL, isDone, isRepeatTap, progress, promptKey, tap, type HarborTarget } from '../harborVisit';

const ITEMS = ['compass', 'boatEast', 'boatWest', 'anchor', 'fish', 'board', 'net'] as const;

describe('harborVisit', () => {
  it('goes through the visit in order, each right tap saying the next question', () => {
    let state = INITIAL;
    expect(promptKey(state)).toBe('harbor_welcome');
    for (const { target } of HARBOR_STEPS) {
      expect(expectedTarget(state)).toBe(target);
      const result = tap(state, target);
      expect(result.wrong).toBe(false);
      expect(result.state.step).toBe(state.step + 1);
      expect(result.say).toBe(promptKey(result.state));
      state = result.state;
    }
    expect(isDone(state)).toBe(true);
    expect(promptKey(state)).toBe('harbor_done');
    expect(HARBOR_STEPS.map((s) => s.target)).toEqual<HarborTarget[]>(['captain', 'compass', 'boatEast', 'anchor', 'fish', 'board', 'captain']);
  });

  it('names a wrong object without advancing, and only counts it before the end', () => {
    for (let step = 0; step <= HARBOR_STEPS.length; step++) {
      const state = { step };
      for (const target of ITEMS) {
        if (target === expectedTarget(state)) continue;
        const result = tap(state, target);
        expect(result.state, `${step} ${target}`).toBe(state);
        expect(result.wrong, `${step} ${target}`).toBe(step < HARBOR_STEPS.length);
        expect(result.say).toBe(target === 'boatWest' && expectedTarget(state) === 'boatEast' ? 'harbor_not_east' : `harbor_that_${target}`);
      }
    }
  });

  it('has the captain repeat her question, or say goodbye once the boat has sailed', () => {
    for (let step = 0; step < HARBOR_STEPS.length; step++) {
      if (expectedTarget({ step }) === 'captain') continue;
      expect(tap({ step }, 'captain')).toEqual({ state: { step }, say: promptKey({ step }), wrong: false });
    }
    expect(tap({ step: HARBOR_STEPS.length }, 'captain').say).toBe('harbor_captain_bye');
  });

  it('changes the scene only once each thing is done', () => {
    expect(progress({ step: 3 })).toEqual({ anchorUp: false, fishTaken: false, sailed: false });
    expect(progress({ step: 4 })).toEqual({ anchorUp: true, fishTaken: false, sailed: false });
    expect(progress({ step: 5 })).toEqual({ anchorUp: true, fishTaken: true, sailed: false });
    expect(progress({ step: HARBOR_STEPS.length })).toEqual({ anchorUp: true, fishTaken: true, sailed: true });
  });

  it('ignores a double tap, for longer once the boat has sailed', () => {
    const last = { target: 'anchor' as const, at: 1000 };
    expect(isRepeatTap(null, 'anchor', false, 1000)).toBe(false);
    expect(isRepeatTap(last, 'anchor', false, 1699)).toBe(true);
    expect(isRepeatTap(last, 'anchor', false, 1700)).toBe(false);
    expect(isRepeatTap(last, 'anchor', true, 2499)).toBe(true);
    expect(isRepeatTap(last, 'fish', false, 1100)).toBe(false);
  });

  it('has a line for every key it can say, all with the harbor_ prefix and a recorded mp3', () => {
    const keys = [...HARBOR_STEPS.map((s) => s.say), 'harbor_done', 'harbor_captain_bye', 'harbor_not_east', ...ITEMS.map((t) => `harbor_that_${t}`)];
    for (const key of keys) expect(HARBOR_AUDIO_LINES, key).toHaveProperty(key);
    for (const [key, line] of Object.entries(HARBOR_AUDIO_LINES)) {
      expect(key.startsWith('harbor_')).toBe(true);
      expect(line.src).toBe(`/audio/lesson1/${key}.mp3`);
      expect(line.cues.length).toBeGreaterThan(0);
    }
    const recorded = Object.keys(import.meta.glob('/public/audio/lesson1/harbor_*.mp3'))
      .map((path) => path.split('/').pop()!.replace('.mp3', ''))
      .sort();
    expect(recorded).toEqual(Object.keys(HARBOR_AUDIO_LINES).sort());
  });

  it('teaches the four directions with the compass and asks for "fresh fish" and the "weather forecast"', () => {
    expect(HARBOR_AUDIO_LINES.harbor_ask_compass.phrase).toMatch(/North.*South.*East.*west/);
    expect(HARBOR_AUDIO_LINES.harbor_ask_fish.phrase).toMatch(/fresh fish/);
    expect(HARBOR_AUDIO_LINES.harbor_ask_forecast.phrase).toMatch(/weather forecast/);
  });

  it('speaks every concept the task records, each with its own word line, and pays a fresh fish', () => {
    const { concepts, heard = [] } = INTERIOR_TASKS.harbor_done!;
    const story = [...HARBOR_STEPS.map((s) => s.say), 'harbor_done' as const].map((key) => HARBOR_AUDIO_LINES[key].phrase).join(' ').toLowerCase();
    for (const concept of [...concepts, ...heard]) {
      expect(story, concept).toContain(concept);
      if (concept === 'boat' || concept === 'weather') continue; // taught elsewhere
      const key = CONCEPT_AUDIO_KEY[concept];
      expect(key, concept).toBe(`harbor_word_${concept}`);
      expect(HARBOR_AUDIO_LINES[key as keyof typeof HARBOR_AUDIO_LINES].phrase.toLowerCase(), concept).toContain(concept);
    }
    expect(INVENTORY_CATALOG.fresh_fish?.speechKey).toBe('harbor_word_fish');
  });
});
