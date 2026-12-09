import { describe, expect, it } from 'vitest';
import { CONCEPT_AUDIO_KEY } from '../../content/audioManifest';
import { FLEA_AUDIO_LINES, type FleaSpeechKey } from '../../content/speech/fleaMarket';
import {
  expectedTarget,
  FLEA_STEPS,
  hasDone,
  INITIAL,
  isDone,
  isMiaLine,
  isRepeatTap,
  promptKey,
  tap,
  validTargets,
  type FleaState,
  type FleaTarget,
} from '../fleaMarket';
import { INTERIOR_TASKS } from '../interiorCompletion';
import { INVENTORY_CATALOG } from '../inventoryAndQuests';
import { PLACES } from '../neighborhoodGraph';

const TARGETS: readonly FleaTarget[] = ['seller', 'artisan', 'clock', 'vase', 'record', 'camera', 'discount', 'pay'];
const WORDS = ['antique', 'handmade', 'wooden', 'silver', 'discount', 'cheaper', 'bargain', 'worth'] as const;
const STATES: readonly FleaState[] = Array.from({ length: FLEA_STEPS.length + 1 }, (_, step) => ({ step }));

/** Taps the whole day in order; every tap must be accepted. */
function play() {
  let state = INITIAL;
  const said: FleaSpeechKey[] = [];
  for (const { target } of FLEA_STEPS) {
    const result = tap(state, target);
    expect(result.wrong, target).toBe(false);
    state = result.state;
    said.push(result.say);
  }
  return { state, said };
}

describe('flea market day', () => {
  it('goes Gus, clock, vase, record player, camera, discount, Mia, then is done', () => {
    expect(FLEA_STEPS.map((s) => s.target)).toEqual(['seller', 'clock', 'vase', 'record', 'camera', 'discount', 'artisan']);
    const { state, said } = play();
    expect(isDone(state)).toBe(true);
    expect(expectedTarget(state)).toBeNull();
    expect(validTargets(state)).toEqual([]);
    expect(said).toEqual([...FLEA_STEPS.slice(1).map((s) => s.say), 'flea_done']);
    expect(promptKey(INITIAL)).toBe('flea_welcome');
  });

  it('only moves on with the expected target', () => {
    for (const state of STATES) {
      for (const target of TARGETS) {
        const moved = tap(state, target).state !== state;
        expect(moved, `${state.step} ${target}`).toBe(validTargets(state).includes(target));
      }
    }
  });

  it('says what each line means for what the learner just did', () => {
    const phrase = (key: FleaSpeechKey) => FLEA_AUDIO_LINES[key].phrase;
    // each prompt names the thing to tap next and the word it teaches
    expect(phrase('flea_ask_clock')).toMatch(/clock.*antique|antique.*clock/i);
    expect(phrase('flea_ask_vase')).toMatch(/vase.*handmade|handmade.*vase/i);
    expect(phrase('flea_ask_record')).toMatch(/record player.*wooden|wooden.*record player/i);
    expect(phrase('flea_ask_camera')).toMatch(/camera.*silver|silver.*camera/i);
    // the discount is only talked about as done once the learner asked for it
    expect(tap({ step: 4 }, 'camera').say).toBe('flea_ask_price');
    expect(phrase('flea_ask_price')).toMatch(/discount/i);
    expect(phrase('flea_ask_friend')).toMatch(/cheaper/i);
    expect(tap({ step: 5 }, 'discount').say).toBe('flea_ask_friend');
    expect(phrase('flea_done')).toMatch(/bargain.*worth/i);
  });

  it('recasts paying the full price gently and says what an object out of turn is', () => {
    const price = { step: 5 };
    expect(tap(price, 'pay')).toEqual({ state: price, say: 'flea_recast', wrong: true });
    expect(tap(price, 'discount').state).toEqual({ step: 6 });
    expect(tap(price, 'camera')).toEqual({ state: price, say: 'flea_that_camera', wrong: true });
    expect(tap({ step: 1 }, 'pay')).toEqual({ state: { step: 1 }, say: 'flea_that_card', wrong: true });
    expect(tap({ step: 1 }, 'discount').say).toBe('flea_that_card');
  });

  it('never counts talking to Gus or to Mia as a mistake', () => {
    for (const state of STATES) {
      const gus = tap(state, 'seller');
      expect(gus.wrong).toBe(false);
      if (state.step > 0 && !isDone(state)) expect(gus).toEqual({ state, say: promptKey(state), wrong: false });
      expect(tap(state, 'artisan').wrong).toBe(false);
    }
    expect(tap({ step: 2 }, 'artisan').say).toBe('flea_that_artisan');
    expect(tap({ step: FLEA_STEPS.length }, 'artisan').say).toBe('flea_artisan_bye');
    expect(tap({ step: FLEA_STEPS.length }, 'seller').say).toBe('flea_seller_bye');
  });

  it('is calm once done: nothing is a mistake any more', () => {
    const done = { step: FLEA_STEPS.length };
    for (const target of TARGETS) expect(tap(done, target).wrong, target).toBe(false);
  });

  it('gives Mia only her own lines, as the voices are generated', () => {
    const mia = (Object.keys(FLEA_AUDIO_LINES) as FleaSpeechKey[]).filter(isMiaLine);
    expect(mia).toEqual(['flea_done', 'flea_artisan_bye']);
    expect(isMiaLine(tap({ step: 5 }, 'pay').say)).toBe(false);
  });

  it('voices the lines of Mia and of Gus as scripts/generate_audio.py says', async () => {
    const source = Object.values(import.meta.glob('../../../scripts/generate_audio.py', { query: '?raw', import: 'default', eager: true }))[0] as string;
    const rules = [...source.matchAll(/\(r"([^"]+)", "([a-z]{2}_[a-z]+)"\)/g)].map(([, re, voice]) => [new RegExp(`^(?:${re})`), voice] as const);
    const voiceFor = (key: string) => rules.find(([re]) => re.test(key))?.[1] ?? 'af_heart';
    const keys = Object.keys(FLEA_AUDIO_LINES) as FleaSpeechKey[];
    const voices = new Set(keys.filter((k) => !k.startsWith('flea_word_') && !isMiaLine(k)).map(voiceFor));
    expect(voices.size).toBe(1);
    const gus = [...voices][0];
    for (const key of keys.filter(isMiaLine)) {
      expect(voiceFor(key), key).not.toBe(gus);
      expect(voiceFor(key), key).toBe(voiceFor('flea_done'));
    }
    // the words stay in the narrator's voice
    for (const key of keys.filter((k) => k.startsWith('flea_word_'))) expect(voiceFor(key), key).toBe('af_heart');
  });

  it('records the four materials and the discount as learned and the price words as only heard, and rewards a camera', () => {
    const { concepts, heard = [] } = INTERIOR_TASKS.flea_done!;
    expect(concepts).toEqual(['antique', 'handmade', 'wooden', 'silver', 'discount']);
    expect(heard).toEqual(['cheaper', 'bargain', 'worth']);
    for (const id of [...concepts, ...heard]) expect(CONCEPT_AUDIO_KEY[id], id).toBeTruthy();
    for (const id of WORDS) expect(CONCEPT_AUDIO_KEY[id], id).toBe(`flea_word_${id}`);
    expect(INVENTORY_CATALOG.silver_camera).toMatchObject({ label: 'Silver camera', speechKey: 'flea_camera' });
    expect(PLACES.flea_market?.grants).toEqual(['silver_camera']);
  });

  it('knows which steps are behind the learner', () => {
    expect(hasDone(INITIAL, 'clock')).toBe(false);
    expect(hasDone({ step: 2 }, 'clock')).toBe(true);
    expect(hasDone({ step: 2 }, 'vase')).toBe(false);
    expect(hasDone({ step: 7 }, 'pay')).toBe(false);
  });

  it('ignores a double tap, for longer once the day is done', () => {
    const last = { target: 'clock' as const, at: 1000 };
    expect(isRepeatTap(last, 'clock', false, 1699)).toBe(true);
    expect(isRepeatTap(last, 'clock', false, 1700)).toBe(false);
    expect(isRepeatTap(last, 'clock', true, 3499)).toBe(true);
    expect(isRepeatTap(last, 'seller', false, 1100)).toBe(false);
    expect(isRepeatTap(null, 'seller', false, 0)).toBe(false);
  });

  it('speaks with its own prefix, a cue list per line and no Portuguese', () => {
    for (const [key, line] of Object.entries(FLEA_AUDIO_LINES)) {
      expect(key.startsWith('flea_'), key).toBe(true);
      expect(line.src).toBe(`/audio/lesson1/${key}.mp3`);
      expect(line.cues.at(-1)?.viseme, key).toBeNull();
      expect(line.phrase, key).not.toMatch(/[ãõçáéíóúâêô]/i);
    }
  });

  it('has an mp3 for every line', () => {
    const files = Object.keys(import.meta.glob('../../../public/audio/lesson1/flea_*.mp3')).map((p) => p.split('/').pop()!.replace('.mp3', ''));
    expect(files.sort()).toEqual(Object.keys(FLEA_AUDIO_LINES).sort());
  });
});
