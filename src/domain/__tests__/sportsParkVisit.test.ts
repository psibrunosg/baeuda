import { describe, expect, it } from 'vitest';
import { CONCEPT_AUDIO_KEY } from '../../content/audioManifest';
import { SPORTS_AUDIO_LINES } from '../../content/speech/sports';
import {
  ballInGoal,
  ballInHoop,
  expectedTarget,
  homeScore,
  INITIAL,
  isRepeatTap,
  promptKey,
  SPORTS_REWARD_ID,
  SPORTS_STEPS,
  tap,
  type SportsItem,
} from '../sportsParkVisit';
import { INTERIOR_TASKS } from '../interiorCompletion';
import { INVENTORY_CATALOG } from '../inventoryAndQuests';

const DONE = { step: SPORTS_STEPS.length };
const ITEMS: readonly SportsItem[] = ['cones', 'hurdle', 'goal', 'hoop', 'weights', 'bottle', 'scoreboard', 'stopwatch'];
const STEPS = SPORTS_STEPS.map((_, step) => ({ step }));
const MISSION = ['coach', 'cones', 'hurdle', 'goal', 'hoop', 'weights', 'bottle', 'scoreboard'] as const;
const WORDS = ['run', 'jump', 'kick', 'throw', 'win', 'team', 'score', 'practice'] as const;

describe('sportsParkVisit', () => {
  it('runs, jumps, kicks, throws, lifts, drinks and reads the score', () => {
    let state = INITIAL;
    const said = MISSION.map((target) => {
      const result = tap(state, target);
      expect(result.wrong).toBe(false);
      expect(result.state.step).toBe(state.step + 1);
      state = result.state;
      return result.say;
    });
    expect(said).toEqual([
      'sports_ask_run',
      'sports_ask_jump',
      'sports_ask_kick',
      'sports_ask_throw',
      'sports_ask_strong',
      'sports_ask_tired',
      'sports_ask_score',
      'sports_done',
    ]);
    expect(state).toEqual(DONE);
    expect(expectedTarget(state)).toBeNull();
    expect(INVENTORY_CATALOG[SPORTS_REWARD_ID]).toMatchObject({ id: 'trophy', icon: '🏆' });
  });

  it('scores only after the kick and the throw, and wins 3-2', () => {
    expect(STEPS.map(ballInGoal)).toEqual([false, false, false, false, true, true, true, true]);
    expect(STEPS.map(ballInHoop)).toEqual([false, false, false, false, false, true, true, true]);
    expect(STEPS.map((s) => homeScore(s)[0])).toEqual([0, 0, 0, 0, 1, 3, 3, 3]);
    const [home, guests] = homeScore(DONE);
    expect(home).toBeGreaterThan(guests);
    expect(SPORTS_AUDIO_LINES.sports_done.phrase).toMatch(/^Three to two! We win!/);
  });

  it('does not advance on a wrong tap, and only counts it during the visit', () => {
    for (const state of [...STEPS, DONE]) {
      for (const target of ITEMS) {
        if (SPORTS_STEPS[state.step]?.target === target) continue;
        expect(tap(state, target), `${state.step} ${target}`).toEqual({
          state,
          say: `sports_that_${target}`,
          wrong: state.step < SPORTS_STEPS.length,
        });
      }
    }
  });

  it('repeats the request, without a mistake, for the coach', () => {
    for (const state of [...STEPS.slice(1), DONE]) {
      expect(tap(state, 'coach')).toEqual({ state, say: promptKey(state), wrong: false });
    }
  });

  it('ignores a double tap, for longer once the visit is done', () => {
    const last = { target: 'goal' as const, at: 1000 };
    expect(isRepeatTap(last, 'goal', false, 1699)).toBe(true);
    expect(isRepeatTap(last, 'goal', false, 1700)).toBe(false);
    expect(isRepeatTap(last, 'goal', true, 3499)).toBe(true);
    expect(isRepeatTap(last, 'hoop', false, 1100)).toBe(false);
  });

  it('uses the new verbs and strong and tired in the requests, with its own prefix and a cue list per line', () => {
    const asks = SPORTS_STEPS.map((s) => SPORTS_AUDIO_LINES[s.say].phrase.toLowerCase()).join(' ');
    for (const word of ['practice', 'run', 'jump', 'kick', 'throw', 'score', 'strong', 'tired']) expect(asks, word).toContain(word);
    expect(SPORTS_AUDIO_LINES.sports_done.phrase).toMatch(/win.*team/);
    for (const [key, line] of Object.entries(SPORTS_AUDIO_LINES)) {
      expect(key.startsWith('sports_'), key).toBe(true);
      expect(line.src).toBe(`/audio/lesson1/${key}.mp3`);
      expect(line.cues.at(-1)?.viseme, key).toBeNull();
    }
  });

  it('records the sports words, each with a line that says it, and reuses strong and tired', () => {
    const { concepts, heard = [] } = INTERIOR_TASKS.sports_done!;
    expect(concepts).toEqual(['run', 'jump', 'kick', 'throw', 'strong', 'tired', 'score']);
    expect(heard).toEqual(['practice', 'win', 'team']);
    for (const id of WORDS) {
      expect(CONCEPT_AUDIO_KEY[id]).toBe(`sports_word_${id}`);
      expect(SPORTS_AUDIO_LINES[`sports_word_${id}`].phrase.toLowerCase(), id).toContain(id);
    }
    expect(CONCEPT_AUDIO_KEY.strong).toBe('buildsite_word_strong');
    expect(CONCEPT_AUDIO_KEY.tired).toBe('wellness_word_tired');
  });

  it('has a recorded mp3 for every sports line', () => {
    const recorded = Object.keys(import.meta.glob('/public/audio/lesson1/sports_*.mp3'))
      .map((path) => path.split('/').pop()!.replace('.mp3', ''))
      .sort();
    expect(recorded).toEqual(Object.keys(SPORTS_AUDIO_LINES).sort());
  });
});
