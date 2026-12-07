import { describe, expect, it } from 'vitest';
import { CONCEPT_AUDIO_KEY } from '../../content/audioManifest';
import { LAKE_AUDIO_LINES, type LakeSpeechKey } from '../../content/speech/lakeside';
import { INTERIOR_TASKS } from '../interiorCompletion';
import { INVENTORY_CATALOG } from '../inventoryAndQuests';
import {
  expectedTarget,
  hasDone,
  INITIAL,
  isDone,
  isMaxLine,
  isRepeatTap,
  LAKE_STEPS,
  promptKey,
  tap,
  validTargets,
  type LakeState,
  type LakeTarget,
} from '../lakesideOuting';

const TARGETS: readonly LakeTarget[] = [
  'coach',
  'friend',
  'jacket',
  'sunglasses',
  'sandwich',
  'kayak',
  'paddle',
  'waterfall',
  'bridge',
  'love',
  'want',
];
const WORDS = ['waterfall', 'kayak', 'paddle', 'bridge', 'picnic', 'weekend', 'life_jacket', 'join'] as const;
const STATES: readonly LakeState[] = Array.from({ length: LAKE_STEPS.length + 1 }, (_, step) => ({ step }));

/** Taps the whole outing in order; every tap must be accepted. */
function play() {
  let state = INITIAL;
  const said: LakeSpeechKey[] = [];
  for (const { target } of LAKE_STEPS) {
    const result = tap(state, target);
    expect(result.wrong, target).toBe(false);
    state = result.state;
    said.push(result.say);
  }
  return { state, said };
}

describe('lakeside outing', () => {
  it('goes coach, life jacket, kayak, paddle, waterfall, bridge, Max and the polite answer, then is done', () => {
    expect(LAKE_STEPS.map((s) => s.target)).toEqual(['coach', 'jacket', 'kayak', 'paddle', 'waterfall', 'bridge', 'friend', 'love']);
    const { state, said } = play();
    expect(isDone(state)).toBe(true);
    expect(expectedTarget(state)).toBeNull();
    expect(validTargets(state)).toEqual([]);
    expect(said).toEqual([...LAKE_STEPS.slice(1).map((s) => s.say), 'lake_done']);
    expect(promptKey(INITIAL)).toBe('lake_welcome');
  });

  it('only moves on with the expected target', () => {
    for (const state of STATES) {
      for (const target of TARGETS) {
        const moved = tap(state, target).state !== state;
        expect(moved, `${state.step} ${target}`).toBe(validTargets(state).includes(target));
      }
    }
  });

  it('corrects gently: not safe without a life jacket, and recasts the blunt answer', () => {
    const safety = { step: 1 };
    for (const target of ['sunglasses', 'sandwich'] as const) expect(tap(safety, target)).toEqual({ state: safety, say: 'lake_not_safe', wrong: true });
    const invite = { step: LAKE_STEPS.length - 1 };
    expect(tap(invite, 'want')).toEqual({ state: invite, say: 'lake_recast', wrong: true });
    expect(tap(invite, 'love').state).toEqual({ step: LAKE_STEPS.length });
    // out of turn, an object says what it is and counts as a mistake
    expect(tap(safety, 'bridge')).toEqual({ state: safety, say: 'lake_that_bridge', wrong: true });
    expect(tap(safety, 'love')).toEqual({ state: safety, say: 'lake_that_card', wrong: true });
  });

  it('never counts talking to the coach or to Max as a mistake', () => {
    for (const state of STATES) {
      const coach = tap(state, 'coach');
      expect(coach.wrong).toBe(false);
      if (state.step > 0 && !isDone(state)) expect(coach).toEqual({ state, say: promptKey(state), wrong: false });
      const friend = tap(state, 'friend');
      expect(friend.wrong).toBe(false);
    }
    expect(tap({ step: 2 }, 'friend').say).toBe('lake_that_friend');
    // once met, Max repeats his invitation; once done, he only thanks
    expect(tap({ step: LAKE_STEPS.length - 1 }, 'friend').say).toBe('lake_invite');
    expect(tap({ step: LAKE_STEPS.length }, 'friend').say).toBe('lake_max_thanks');
  });

  it('is calm once done: nothing is a mistake any more', () => {
    const done = { step: LAKE_STEPS.length };
    for (const target of TARGETS) expect(tap(done, target).wrong, target).toBe(false);
    // the coach answers in her own voice, never with Max's last line
    expect(tap(done, 'coach').say).toBe('lake_coach_bye');
  });

  it('gives Max only his own lines, as the voices are generated', () => {
    const max = (Object.keys(LAKE_AUDIO_LINES) as LakeSpeechKey[]).filter(isMaxLine);
    expect(max).toEqual(['lake_invite', 'lake_done', 'lake_max_thanks']);
    expect(isMaxLine(tap({ step: LAKE_STEPS.length - 1 }, 'want').say)).toBe(false);
  });

  it('records the water words as learned and the rest as only heard, and rewards a life jacket', () => {
    const { concepts, heard = [] } = INTERIOR_TASKS.lake_done!;
    expect(concepts).toEqual(['kayak', 'paddle', 'waterfall', 'bridge']);
    expect(heard).toEqual(['life_jacket', 'join', 'weekend', 'picnic', 'rent']);
    for (const id of [...concepts, ...heard]) expect(CONCEPT_AUDIO_KEY[id], id).toBeTruthy();
    expect(INVENTORY_CATALOG.life_jacket).toMatchObject({ label: 'Life jacket', speechKey: 'lake_word_life_jacket' });
  });

  it('knows which steps are behind the learner', () => {
    expect(hasDone(INITIAL, 'jacket')).toBe(false);
    expect(hasDone({ step: 2 }, 'jacket')).toBe(true);
    expect(hasDone({ step: 2 }, 'kayak')).toBe(false);
    expect(hasDone({ step: 8 }, 'sunglasses')).toBe(false);
  });

  it('ignores a double tap, for longer once the outing is done', () => {
    const last = { target: 'kayak' as const, at: 1000 };
    expect(isRepeatTap(last, 'kayak', false, 1699)).toBe(true);
    expect(isRepeatTap(last, 'kayak', false, 1700)).toBe(false);
    expect(isRepeatTap(last, 'kayak', true, 3499)).toBe(true);
    expect(isRepeatTap(last, 'coach', false, 1100)).toBe(false);
    expect(isRepeatTap(null, 'coach', false, 0)).toBe(false);
  });

  it('speaks with its own prefix, a cue list per line and no Portuguese', () => {
    for (const [key, line] of Object.entries(LAKE_AUDIO_LINES)) {
      expect(key.startsWith('lake_'), key).toBe(true);
      expect(line.src).toBe(`/audio/lesson1/${key}.mp3`);
      expect(line.cues.at(-1)?.viseme, key).toBeNull();
      expect(line.phrase, key).not.toMatch(/[ãõçáéíóúâêô]/i);
    }
  });

  it('says every new word on the way and has a word line for each', () => {
    const text = [promptKey(INITIAL), ...play().said].map((key) => LAKE_AUDIO_LINES[key].phrase).join(' ').toLowerCase();
    for (const id of WORDS) {
      expect(text, id).toContain(id.replace('_', ' '));
      expect(LAKE_AUDIO_LINES[`lake_word_${id}`].phrase.toLowerCase(), id).toBe(`${id.replace('_', ' ')}.`);
    }
  });
});
