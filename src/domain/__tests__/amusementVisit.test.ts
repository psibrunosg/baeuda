import { describe, expect, it } from 'vitest';
import { CONCEPT_AUDIO_KEY } from '../../content/audioManifest';
import { AMUSEMENT_AUDIO_LINES, type AmusementSpeechKey } from '../../content/speech/amusement';
import {
  expectedTarget,
  hasDone,
  INITIAL,
  isDone,
  isLiaLine,
  isRepeatTap,
  PIER_STEPS,
  promptKey,
  tap,
  validTargets,
  type AmusementState,
  type AmusementTarget,
} from '../amusementVisit';
import { INTERIOR_TASKS } from '../interiorCompletion';
import { INVENTORY_CATALOG } from '../inventoryAndQuests';
import { PLACES } from '../neighborhoodGraph';

const TARGETS: readonly AmusementTarget[] = ['operator', 'friend', 'ticket', 'wheel', 'carousel', 'rings', 'icecream', 'excited', 'scared'];
const WORDS = ['ferris_wheel', 'carousel', 'ride', 'spin', 'prize', 'ice_cream', 'excited', 'scared'] as const;
const STATES: readonly AmusementState[] = Array.from({ length: PIER_STEPS.length + 1 }, (_, step) => ({ step }));

/** Taps the whole day in order; every tap must be accepted. */
function play() {
  let state = INITIAL;
  const said: AmusementSpeechKey[] = [];
  for (const { target } of PIER_STEPS) {
    const result = tap(state, target);
    expect(result.wrong, target).toBe(false);
    state = result.state;
    said.push(result.say);
  }
  return { state, said };
}

describe('amusement pier day', () => {
  it('goes Joe, ticket, wheel, carousel, excited, rings, ice cream, Lia, then is done', () => {
    expect(PIER_STEPS.map((s) => s.target)).toEqual(['operator', 'ticket', 'wheel', 'carousel', 'excited', 'rings', 'icecream', 'friend']);
    const { state, said } = play();
    expect(isDone(state)).toBe(true);
    expect(expectedTarget(state)).toBeNull();
    expect(validTargets(state)).toEqual([]);
    expect(said).toEqual([...PIER_STEPS.slice(1).map((s) => s.say), 'pier_done']);
    expect(promptKey(INITIAL)).toBe('pier_welcome');
  });

  it('only moves on with the expected target', () => {
    for (const state of STATES) {
      for (const target of TARGETS) {
        const moved = tap(state, target).state !== state;
        expect(moved, `${state.step} ${target}`).toBe(validTargets(state).includes(target));
      }
    }
  });

  it('recasts "scared" gently and says what an object out of turn is', () => {
    const feel = { step: 4 };
    expect(tap(feel, 'scared')).toEqual({ state: feel, say: 'pier_recast', wrong: true });
    expect(tap(feel, 'excited').state).toEqual({ step: 5 });
    expect(tap(feel, 'rings')).toEqual({ state: feel, say: 'pier_that_rings', wrong: true });
    expect(tap({ step: 1 }, 'scared')).toEqual({ state: { step: 1 }, say: 'pier_that_card', wrong: true });
  });

  it('never counts talking to Joe or to Lia as a mistake', () => {
    for (const state of STATES) {
      const joe = tap(state, 'operator');
      expect(joe.wrong).toBe(false);
      if (state.step > 0 && !isDone(state)) expect(joe).toEqual({ state, say: promptKey(state), wrong: false });
      expect(tap(state, 'friend').wrong).toBe(false);
    }
    expect(tap({ step: 2 }, 'friend').say).toBe('pier_that_friend');
    expect(tap({ step: PIER_STEPS.length }, 'friend').say).toBe('pier_lia_bye');
    expect(tap({ step: PIER_STEPS.length }, 'operator').say).toBe('pier_joe_bye');
  });

  it('is calm once done: nothing is a mistake any more', () => {
    const done = { step: PIER_STEPS.length };
    for (const target of TARGETS) expect(tap(done, target).wrong, target).toBe(false);
  });

  it('gives Lia only her own lines, as the voices are generated', () => {
    const lia = (Object.keys(AMUSEMENT_AUDIO_LINES) as AmusementSpeechKey[]).filter(isLiaLine);
    expect(lia).toEqual(['pier_done', 'pier_lia_bye']);
    expect(isLiaLine(tap({ step: 4 }, 'scared').say)).toBe(false);
  });

  it('voices Lia differently from Joe, as scripts/generate_audio.py says', () => {
    const source = Object.values(import.meta.glob('../../../scripts/generate_audio.py', { query: '?raw', import: 'default', eager: true }))[0] as string;
    const rules = [...source.matchAll(/\(r"([^"]+)", "([a-z]{2}_[a-z]+)"\)/g)].map(([, re, voice]) => [new RegExp(`^(?:${re})`), voice] as const);
    const voiceFor = (key: string) => rules.find(([re]) => re.test(key))?.[1] ?? 'af_heart';
    const keys = Object.keys(AMUSEMENT_AUDIO_LINES) as AmusementSpeechKey[];
    const joe = new Set(keys.filter((k) => !k.startsWith('pier_word_') && !isLiaLine(k)).map(voiceFor));
    expect(joe.size).toBe(1);
    for (const key of keys.filter(isLiaLine)) expect(voiceFor(key), key).not.toBe([...joe][0]);
  });

  it('records the ride words as learned and the rest as only heard, and rewards a teddy', () => {
    const { concepts, heard = [] } = INTERIOR_TASKS.pier_done!;
    expect(concepts).toEqual(['ticket', 'ferris_wheel', 'carousel', 'ice_cream', 'excited']);
    expect(heard).toEqual(['ride', 'spin', 'prize', 'scared']);
    for (const id of [...concepts, ...heard]) expect(CONCEPT_AUDIO_KEY[id], id).toBeTruthy();
    for (const id of WORDS) expect(CONCEPT_AUDIO_KEY[id], id).toBe(`pier_word_${id}`);
    expect(INVENTORY_CATALOG.teddy_prize).toMatchObject({ label: 'Teddy bear prize', speechKey: 'pier_prize' });
    expect(PLACES.amusement_park?.grants).toEqual(['teddy_prize']);
  });

  it('knows which steps are behind the learner', () => {
    expect(hasDone(INITIAL, 'ticket')).toBe(false);
    expect(hasDone({ step: 2 }, 'ticket')).toBe(true);
    expect(hasDone({ step: 2 }, 'wheel')).toBe(false);
    expect(hasDone({ step: 8 }, 'scared')).toBe(false);
  });

  it('ignores a double tap, for longer once the day is done', () => {
    const last = { target: 'wheel' as const, at: 1000 };
    expect(isRepeatTap(last, 'wheel', false, 1699)).toBe(true);
    expect(isRepeatTap(last, 'wheel', false, 1700)).toBe(false);
    expect(isRepeatTap(last, 'wheel', true, 3499)).toBe(true);
    expect(isRepeatTap(last, 'operator', false, 1100)).toBe(false);
    expect(isRepeatTap(null, 'operator', false, 0)).toBe(false);
  });

  it('speaks with its own prefix, a cue list per line and no Portuguese', () => {
    for (const [key, line] of Object.entries(AMUSEMENT_AUDIO_LINES)) {
      expect(key.startsWith('pier_'), key).toBe(true);
      expect(line.src).toBe(`/audio/lesson1/${key}.mp3`);
      expect(line.cues.at(-1)?.viseme, key).toBeNull();
      expect(line.phrase, key).not.toMatch(/[ãõçáéíóúâêô]/i);
    }
  });
});
