import { describe, expect, it } from 'vitest';
import { CONCEPT_AUDIO_KEY } from '../../content/audioManifest';
import { FESTIVAL_AUDIO_LINES, type FestivalSpeechKey } from '../../content/speech/festival';
import {
  expectedTarget,
  FESTIVAL_STEPS,
  hasDone,
  INITIAL,
  isDone,
  isMusicianLine,
  isRepeatTap,
  promptKey,
  tap,
  validTargets,
  type FestivalState,
  type FestivalTarget,
} from '../festivalNight';
import { INTERIOR_TASKS } from '../interiorCompletion';
import { INVENTORY_CATALOG } from '../inventoryAndQuests';

const TARGETS: readonly FestivalTarget[] = ['host', 'musician', 'stage', 'lantern', 'popcorn', 'wheel', 'built', 'build', 'going', 'danced'];
const WORDS = ['concert', 'stage', 'lantern', 'celebrate', 'tonight', 'yesterday', 'paper_lantern'] as const;
const STATES: readonly FestivalState[] = Array.from({ length: FESTIVAL_STEPS.length + 1 }, (_, step) => ({ step }));

/** Taps the whole night in order; every tap must be accepted. */
function play() {
  let state = INITIAL;
  const said: FestivalSpeechKey[] = [];
  for (const { target } of FESTIVAL_STEPS) {
    const result = tap(state, target);
    expect(result.wrong, target).toBe(false);
    state = result.state;
    said.push(result.say);
  }
  return { state, said };
}

describe('festival night', () => {
  it('goes Nina, stage, Sam, lantern, yesterday and tonight, then is done', () => {
    expect(FESTIVAL_STEPS.map((s) => s.target)).toEqual(['host', 'stage', 'musician', 'lantern', 'built', 'going']);
    const { state, said } = play();
    expect(isDone(state)).toBe(true);
    expect(expectedTarget(state)).toBeNull();
    expect(validTargets(state)).toEqual([]);
    expect(said).toEqual([...FESTIVAL_STEPS.slice(1).map((s) => s.say), 'festival_done']);
    expect(promptKey(INITIAL)).toBe('festival_welcome');
  });

  it('only moves on with the expected target', () => {
    for (const state of STATES) {
      for (const target of TARGETS) {
        const moved = tap(state, target).state !== state;
        expect(moved, `${state.step} ${target}`).toBe(validTargets(state).includes(target));
      }
    }
  });

  it('corrects gently: a lantern gives light, and recasts the past and the plan', () => {
    const lantern = { step: 3 };
    for (const target of ['popcorn', 'wheel'] as const) expect(tap(lantern, target)).toEqual({ state: lantern, say: 'festival_not_light', wrong: true });
    const yesterday = { step: 4 };
    expect(tap(yesterday, 'build')).toEqual({ state: yesterday, say: 'festival_recast_past', wrong: true });
    const tonight = { step: 5 };
    expect(tap(tonight, 'danced')).toEqual({ state: tonight, say: 'festival_recast_plan', wrong: true });
    expect(tap(tonight, 'going').state).toEqual({ step: FESTIVAL_STEPS.length });
    // out of turn, an object says what it is and counts as a mistake
    expect(tap(lantern, 'stage')).toEqual({ state: lantern, say: 'festival_that_stage', wrong: true });
    expect(tap(lantern, 'going')).toEqual({ state: lantern, say: 'festival_that_card', wrong: true });
    expect(tap({ step: 1 }, 'lantern')).toEqual({ state: { step: 1 }, say: 'festival_that_lantern', wrong: true });
  });

  it('never counts talking to Nina or Sam as a mistake', () => {
    for (const state of STATES) {
      const host = tap(state, 'host');
      expect(host.wrong).toBe(false);
      // Nina repeats the task in her own voice, never Sam's line
      expect(isMusicianLine(host.say), `${state.step}`).toBe(false);
      if (state.step > 0 && !isDone(state)) {
        const say = isMusicianLine(promptKey(state)) ? 'festival_host_lantern' : promptKey(state);
        expect(host).toEqual({ state, say, wrong: false });
      }
      expect(tap(state, 'musician').wrong).toBe(false);
    }
    expect(tap({ step: 1 }, 'musician').say).toBe('festival_that_musician');
    // once met, Sam talks about the concert
    expect(tap({ step: 4 }, 'musician').say).toBe('festival_musician_soon');
    expect(tap({ step: 3 }, 'host').say).toBe('festival_host_lantern');
    expect(tap({ step: FESTIVAL_STEPS.length }, 'musician').say).toBe('festival_musician_soon');
  });

  it('is calm once done: nothing is a mistake any more', () => {
    const done = { step: FESTIVAL_STEPS.length };
    for (const target of TARGETS) expect(tap(done, target).wrong, target).toBe(false);
    expect(tap(done, 'host').say).toBe('festival_host_bye');
  });

  it('gives Sam only his own lines, as the voices are generated', () => {
    const sam = (Object.keys(FESTIVAL_AUDIO_LINES) as FestivalSpeechKey[]).filter(isMusicianLine);
    expect(sam).toEqual(['festival_ask_lantern', 'festival_musician_soon']);
    expect(isMusicianLine(tap({ step: 3 }, 'popcorn').say)).toBe(false);
  });

  it('records the festival words and rewards a paper lantern', () => {
    const { concepts, heard = [] } = INTERIOR_TASKS.festival_done!;
    expect(concepts).toEqual(['stage', 'lantern', 'yesterday', 'tonight']);
    expect(heard).toEqual(['concert', 'celebrate']);
    for (const id of [...concepts, ...heard]) expect(CONCEPT_AUDIO_KEY[id], id).toBe(`festival_word_${id}`);
    expect(INVENTORY_CATALOG.paper_lantern).toMatchObject({ label: 'Paper lantern', speechKey: 'festival_word_paper_lantern' });
  });

  it('knows which steps are behind the learner', () => {
    expect(hasDone(INITIAL, 'lantern')).toBe(false);
    expect(hasDone({ step: 4 }, 'lantern')).toBe(true);
    expect(hasDone({ step: 4 }, 'built')).toBe(false);
    expect(hasDone({ step: 6 }, 'popcorn')).toBe(false);
  });

  it('ignores a double tap, for longer once the night is done', () => {
    const last = { target: 'stage' as const, at: 1000 };
    expect(isRepeatTap(last, 'stage', false, 1699)).toBe(true);
    expect(isRepeatTap(last, 'stage', false, 1700)).toBe(false);
    expect(isRepeatTap(last, 'stage', true, 3499)).toBe(true);
    expect(isRepeatTap(last, 'host', false, 1100)).toBe(false);
    expect(isRepeatTap(null, 'host', false, 0)).toBe(false);
    // right after the last answer, a tap on Nina must not talk over the final line
    const finished = { target: 'going' as const, at: 1000 };
    expect(isRepeatTap(finished, 'host', true, 3499)).toBe(true);
    expect(isRepeatTap(finished, 'host', true, 3500)).toBe(false);
    expect(isRepeatTap(finished, 'host', false, 1100)).toBe(false);
  });

  it('has a recorded mp3 for every festival_ line', () => {
    const recorded = Object.keys(import.meta.glob('/public/audio/lesson1/festival_*.mp3'))
      .map((path) => path.split('/').pop()!.replace('.mp3', ''))
      .sort();
    expect(recorded).toEqual(Object.keys(FESTIVAL_AUDIO_LINES).sort());
  });

  it('speaks with its own prefix, a cue list per line and no Portuguese', () => {
    for (const [key, line] of Object.entries(FESTIVAL_AUDIO_LINES)) {
      expect(key.startsWith('festival_'), key).toBe(true);
      expect(line.src).toBe(`/audio/lesson1/${key}.mp3`);
      expect(line.cues.at(-1)?.viseme, key).toBeNull();
      expect(line.phrase, key).not.toMatch(/[ãõçáéíóúâêô]/i);
    }
  });

  it('says every new word on the way, past and plans included, and has a word line for each', () => {
    const text = [promptKey(INITIAL), ...play().said].map((key) => FESTIVAL_AUDIO_LINES[key].phrase).join(' ').toLowerCase();
    for (const id of WORDS) {
      expect(text, id).toContain(id.replace('_', ' '));
      expect(FESTIVAL_AUDIO_LINES[`festival_word_${id}`].phrase.toLowerCase(), id).toBe(`${id.replace('_', ' ')}.`);
    }
    // the night is told in the past and planned with going to / will, joined by so, but, then
    for (const form of ['built', 'practiced', 'broke', 'did', "we're going to", 'will', ' so ', ' but ', 'then']) expect(text, form).toContain(form);
  });
});
