import { describe, expect, it } from 'vitest';
import { CONCEPT_AUDIO_KEY } from '../../content/audioManifest';
import { CAVERN_AUDIO_LINES } from '../../content/speech/cavern';
import {
  CAVERN_CONCEPTS,
  CAVERN_STEPS,
  expectedTarget,
  INITIAL,
  isDone,
  isRepeatTap,
  promptKey,
  tap,
  voiceResult,
  type CavernTarget,
} from '../cavernEcho';
import { INTERIOR_TASKS } from '../interiorCompletion';
import { INVENTORY_CATALOG } from '../inventoryAndQuests';

const DONE = { step: CAVERN_STEPS.length };
const ECHO = { step: CAVERN_STEPS.length - 1 };
const RED = { step: ECHO.step - 1 };
const ALL: readonly CavernTarget[] = ['geologist', 'lantern', 'blue', 'purple', 'green', 'red', 'echo'];
const STEPS = CAVERN_STEPS.map((_, step) => ({ step }));

describe('cavernEcho', () => {
  it('goes lantern, blue, purple, green, red and then the echo', () => {
    let state = INITIAL;
    expect(promptKey(state)).toBe('cavern_welcome');
    const said = (['lantern', 'blue', 'purple', 'green', 'red'] as const).map((target) => {
      const result = tap(state, target, true);
      expect(result).toMatchObject({ wrong: false, listen: false, state: { step: state.step + 1 } });
      state = result.state;
      return result.say;
    });
    expect(said).toEqual(['cavern_ask_blue', 'cavern_ask_purple', 'cavern_ask_green', 'cavern_ask_red', 'cavern_ask_echo']);
    expect(expectedTarget(state)).toBe('echo');
  });

  it('takes the red crystal only from across the river', () => {
    expect(tap(RED, 'red', false)).toEqual({ state: RED, say: 'cavern_ask_red', wrong: false, listen: false });
    expect(tap(RED, 'red', true).state).toEqual(ECHO);
  });

  it('listens silently on the first echo tap, and finishes without voice on the second', () => {
    const first = tap(ECHO, 'echo', true);
    expect(first).toEqual({ state: { ...ECHO, tried: true }, say: null, wrong: false, listen: true });
    expect(tap(first.state, 'echo', true)).toEqual({ state: DONE, say: 'cavern_echo', wrong: false, listen: false });
  });

  it('finishes on a voice or without a microphone, and repeats the request on silence', () => {
    const state = { ...ECHO, tried: true };
    for (const outcome of ['detected', 'unavailable'] as const) {
      expect(voiceResult(state, outcome)).toEqual({ state: DONE, say: 'cavern_echo' });
    }
    expect(voiceResult(state, 'timeout')).toEqual({ state, say: 'cavern_ask_echo' });
    // a late callback after the end changes nothing
    expect(voiceResult(DONE, 'detected')).toEqual({ state: DONE, say: 'cavern_done' });
  });

  it('describes any other object without advancing, and only counts it as a mistake during the visit', () => {
    for (const state of [...STEPS, DONE]) {
      for (const target of ALL) {
        if (target === 'geologist' || target === expectedTarget(state)) continue;
        expect(tap(state, target, true), `${state.step} ${target}`).toEqual({
          state,
          say: `cavern_about_${target}`,
          wrong: !isDone(state),
          listen: false,
        });
      }
    }
  });

  it('has the geologist repeat the request, and the closing line after the end', () => {
    for (const state of [...STEPS, DONE]) expect(tap(state, 'geologist', false).say).toBe(promptKey(state));
    expect(promptKey(DONE)).toBe('cavern_done');
  });

  it('ignores a double tap, for longer when it would skip the microphone or talk over the end', () => {
    const last = { target: 'echo' as const, at: 1000 };
    expect(isRepeatTap(null, 'echo', ECHO, 1000)).toBe(false);
    expect(isRepeatTap(last, 'echo', ECHO, 1699)).toBe(true);
    expect(isRepeatTap(last, 'echo', ECHO, 1700)).toBe(false);
    expect(isRepeatTap(last, 'echo', { ...ECHO, tried: true }, 3499)).toBe(true);
    expect(isRepeatTap(last, 'echo', DONE, 3500)).toBe(false);
    expect(isRepeatTap(last, 'red', ECHO, 1100)).toBe(false);
  });

  it('has a recorded mp3 for every cavern_ line, which covers everything the visit can say', () => {
    const said = [
      ...CAVERN_STEPS.map((s) => s.say),
      'cavern_echo',
      'cavern_done',
      ...ALL.filter((t) => t !== 'geologist').map((t) => `cavern_about_${t}`),
    ];
    for (const key of said) expect(CAVERN_AUDIO_LINES, key).toHaveProperty(key);
    const recorded = Object.keys(import.meta.glob('/public/audio/lesson1/cavern_*.mp3'))
      .map((path) => path.split('/').pop()!.replace('.mp3', ''))
      .sort();
    expect(recorded).toEqual(Object.keys(CAVERN_AUDIO_LINES).sort());
  });

  it('speaks every concept, in the visit and in its own word line', () => {
    const visit = [...CAVERN_STEPS.map((s) => s.say), 'cavern_done' as const]
      .map((key) => CAVERN_AUDIO_LINES[key].phrase)
      .join(' ')
      .toLowerCase();
    for (const word of CAVERN_CONCEPTS) {
      expect(visit, word).toMatch(new RegExp(`\\b${word}\\b`));
      expect(CAVERN_AUDIO_LINES[`cavern_word_${word}`].phrase.toLowerCase(), word).toMatch(new RegExp(`\\b${word}\\b`));
    }
  });

  it('credits every concept, recalling only the colours, and rewards a crystal', () => {
    const task = INTERIOR_TASKS.cavern_done!;
    expect(task.activityId).toBe('cavern');
    expect(task.concepts).toEqual(['blue', 'purple', 'green', 'red']);
    expect([...task.concepts, ...task.heard!].sort()).toEqual([...CAVERN_CONCEPTS].sort());
    for (const word of CAVERN_CONCEPTS) expect(CONCEPT_AUDIO_KEY[word]).toBe(`cavern_word_${word}`);
    expect(INVENTORY_CATALOG.crystal.speechKey).toBe('cavern_word_crystal');
  });
});
