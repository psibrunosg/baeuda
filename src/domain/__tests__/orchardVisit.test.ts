import { describe, expect, it } from 'vitest';
import { CONCEPT_AUDIO_KEY } from '../../content/audioManifest';
import { ORCHARD_AUDIO_LINES } from '../../content/speech/orchard';
import { INTERIOR_TASKS } from '../interiorCompletion';
import { INVENTORY_CATALOG } from '../inventoryAndQuests';
import {
  expectedTarget,
  INITIAL,
  isRepeatTap,
  juiceReady,
  ORCHARD_REWARD_ID,
  ORCHARD_STEPS,
  promptKey,
  tap,
  type OrchardItem,
} from '../orchardVisit';

const DONE = { step: ORCHARD_STEPS.length };
const ITEMS: readonly OrchardItem[] = ['basket', 'apple', 'lemon', 'orange', 'blossom', 'press'];
const STEPS = ORCHARD_STEPS.map((_, step) => ({ step }));
const MISSION = ['guide', 'basket', 'apple', 'lemon', 'orange', 'blossom', 'press'] as const;
const WORDS = ['harvest', 'ripe', 'sour', 'juicy', 'autumn', 'spring', 'pick', 'basket'] as const;

describe('orchardVisit', () => {
  it('takes the basket, picks by colour and taste, finds spring and makes juice', () => {
    let state = INITIAL;
    const said = MISSION.map((target) => {
      const result = tap(state, target);
      expect(result.wrong).toBe(false);
      expect(result.state.step).toBe(state.step + 1);
      state = result.state;
      return result.say;
    });
    expect(said).toEqual([
      'orchard_ask_basket',
      'orchard_ask_ripe',
      'orchard_ask_sour',
      'orchard_ask_juicy',
      'orchard_ask_spring',
      'orchard_ask_juice',
      'orchard_done',
    ]);
    expect(state).toEqual(DONE);
    expect(expectedTarget(state)).toBeNull();
    expect(INVENTORY_CATALOG[ORCHARD_REWARD_ID]?.speechKey).toBe('orchard_word_basket');
  });

  it('serves the juice only once the press has been used', () => {
    expect(STEPS.some(juiceReady)).toBe(false);
    expect(juiceReady(DONE)).toBe(true);
  });

  it('does not advance on a wrong tap, and only counts it during the visit', () => {
    for (const state of [...STEPS, DONE]) {
      for (const target of ITEMS) {
        if (ORCHARD_STEPS[state.step]?.target === target) continue;
        expect(tap(state, target), `${state.step} ${target}`).toEqual({
          state,
          say: `orchard_that_${target}`,
          wrong: state.step < ORCHARD_STEPS.length,
        });
      }
    }
  });

  it('repeats the request, without a mistake, for the farmer', () => {
    for (const state of [...STEPS.slice(1), DONE]) {
      expect(tap(state, 'guide')).toEqual({ state, say: promptKey(state), wrong: false });
    }
  });

  it('ignores a double tap, for longer once the visit is done', () => {
    const last = { target: 'lemon' as const, at: 1000 };
    expect(isRepeatTap(last, 'lemon', false, 1699)).toBe(true);
    expect(isRepeatTap(last, 'lemon', false, 1700)).toBe(false);
    expect(isRepeatTap(last, 'lemon', true, 3499)).toBe(true);
    expect(isRepeatTap(last, 'apple', false, 1100)).toBe(false);
  });

  it('speaks the orchard words, with its own prefix and a cue list per line', () => {
    const all = Object.values(ORCHARD_AUDIO_LINES).map((l) => l.phrase).join(' ').toLowerCase();
    for (const word of WORDS) expect(all).toContain(word);
    for (const [key, line] of Object.entries(ORCHARD_AUDIO_LINES)) {
      expect(key.startsWith('orchard_'), key).toBe(true);
      expect(line.src).toBe(`/audio/lesson1/${key}.mp3`);
      expect(line.cues.at(-1)?.viseme, key).toBeNull();
    }
  });

  it('records the orchard words, each with a line that says it', () => {
    const { concepts, heard = [] } = INTERIOR_TASKS.orchard_done!;
    expect(concepts).toEqual(['basket', 'sour', 'spring']);
    expect(heard).toEqual(['harvest', 'ripe', 'juicy', 'autumn', 'pick']);
    const mission = [...ORCHARD_STEPS.map((s) => s.say), 'orchard_done' as const];
    const spoken = mission.map((key) => ORCHARD_AUDIO_LINES[key].phrase).join(' ').toLowerCase();
    for (const id of [...concepts, ...heard]) expect(spoken).toContain(id);
    for (const id of WORDS) expect(CONCEPT_AUDIO_KEY[id]).toBe(`orchard_word_${id}`);
  });

  it('has a recorded mp3 for every orchard line', () => {
    const recorded = Object.keys(import.meta.glob('/public/audio/lesson1/orchard_*.mp3'))
      .map((path) => path.split('/').pop()!.replace('.mp3', ''))
      .sort();
    expect(recorded).toEqual(Object.keys(ORCHARD_AUDIO_LINES).sort());
  });
});
