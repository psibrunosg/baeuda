import { describe, expect, it } from 'vitest';
import { CONCEPT_AUDIO_KEY } from '../../content/audioManifest';
import { CINEMA_AUDIO_LINES } from '../../content/speech/cinema';
import { INTERIOR_TASKS } from '../interiorCompletion';
import { expectedTarget, INITIAL, isRepeatTap, progress, promptKey, tap, VISIT_STEPS, type CinemaTarget } from '../cinemaVisit';

const DONE = { step: VISIT_STEPS.length };
const ITEMS = ['posters', 'ticket', 'popcorn', 'seat', 'screen'] as const;
const STEPS = VISIT_STEPS.map((_, step) => ({ step }));

describe('cinemaVisit', () => {
  it('goes through the show in order: movie, ticket, popcorn, seat, screen, then back to Sam', () => {
    let state = INITIAL;
    expect(promptKey(state)).toBe('cinema_welcome');
    const said = VISIT_STEPS.map(({ target }) => {
      expect(expectedTarget(state)).toBe(target);
      const result = tap(state, target);
      expect(result.wrong).toBe(false);
      expect(result.state.step).toBe(state.step + 1);
      state = result.state;
      return result.say;
    });
    expect(VISIT_STEPS.map((s) => s.target)).toEqual<CinemaTarget[]>(['usher', ...ITEMS, 'usher']);
    expect(said).toEqual([...VISIT_STEPS.slice(1).map((s) => s.say), 'cinema_done']);
    expect(state).toEqual(DONE);
    expect(expectedTarget(state)).toBeNull();
  });

  it('names a wrong object without advancing, and only counts it during the show', () => {
    for (const state of [...STEPS, DONE]) {
      for (const target of ITEMS) {
        if (target === VISIT_STEPS[state.step]?.target) continue;
        expect(tap(state, target), `${state.step} ${target}`).toEqual({
          state, say: `cinema_that_${target}`, wrong: state.step < DONE.step,
        });
      }
    }
  });

  it('has Sam repeat his question when it is not his step', () => {
    for (const state of [...STEPS, DONE]) {
      if (expectedTarget(state) === 'usher') continue;
      expect(tap(state, 'usher')).toEqual({ state, say: promptKey(state), wrong: false });
    }
  });

  it('changes the scene only once each thing is done', () => {
    const first = { movieChosen: 2, ticketBought: 3, popcornBought: 4, seated: 5, watched: 6, recommended: 7 } as const;
    for (const state of [...STEPS, DONE]) {
      const shown = progress(state);
      expect(Object.keys(shown).sort()).toEqual(Object.keys(first).sort());
      for (const [key, from] of Object.entries(first)) {
        expect(shown[key as keyof typeof first], `${key} at ${state.step}`).toBe(state.step >= from);
      }
    }
  });

  it('ignores a double tap, for longer once the show is over', () => {
    const last = { target: 'seat' as const, at: 1000 };
    expect(isRepeatTap(null, 'seat', false, 1000)).toBe(false);
    expect(isRepeatTap(last, 'seat', false, 1699)).toBe(true);
    expect(isRepeatTap(last, 'seat', false, 1700)).toBe(false);
    expect(isRepeatTap(last, 'seat', true, 3499)).toBe(true);
    expect(isRepeatTap(last, 'screen', false, 1100)).toBe(false);
  });

  it('has a line for every key the show can say, all with the cinema_ prefix', () => {
    const keys = [...VISIT_STEPS.map((s) => s.say), 'cinema_done', ...ITEMS.map((t) => `cinema_that_${t}`)];
    for (const key of keys) expect(CINEMA_AUDIO_LINES, key).toHaveProperty(key);
    for (const [key, line] of Object.entries(CINEMA_AUDIO_LINES)) {
      expect(key.startsWith('cinema_')).toBe(true);
      expect(line.src).toBe(`/audio/lesson1/${key}.mp3`);
      expect(line.cues.length).toBeGreaterThan(0);
    }
  });

  it('has a recorded mp3 for every cinema_ line', () => {
    const recorded = Object.keys(import.meta.glob('/public/audio/lesson1/cinema_*.mp3'))
      .map((path) => path.split('/').pop()!.replace('.mp3', ''))
      .sort();
    expect(recorded).toEqual(Object.keys(CINEMA_AUDIO_LINES).sort());
  });

  it('tells the show time, asks for an opinion and Sam recommends the movie himself', () => {
    expect(CINEMA_AUDIO_LINES.cinema_ask_popcorn.phrase).toMatch(/The next show is at seven/);
    expect(CINEMA_AUDIO_LINES.cinema_ask_seat.phrase).toMatch(/Row C, seat five/);
    expect(CINEMA_AUDIO_LINES.cinema_ask_recommend.phrase).toMatch(/funny, exciting or boring\?/);
    // the game never checks a choice or an answer, so no line may claim the learner made one
    expect(CINEMA_AUDIO_LINES.cinema_done.phrase).toMatch(/I recommend this movie/);
    expect(CINEMA_AUDIO_LINES.cinema_ask_ticket.phrase).not.toMatch(/choice|You recommend/i);
  });

  it('speaks every concept the task records, and each word line says its concept', () => {
    const { concepts, heard = [] } = INTERIOR_TASKS.cinema_done!;
    const story = [...VISIT_STEPS.map((s) => s.say), 'cinema_done' as const]
      .map((key) => CINEMA_AUDIO_LINES[key].phrase)
      .join(' ')
      .toLowerCase();
    for (const concept of [...concepts, ...heard]) {
      const word = concept.replaceAll('_', ' ');
      expect(story, concept).toContain(word);
      if (concept === 'ticket') continue; // taught by the station
      const key = CONCEPT_AUDIO_KEY[concept];
      expect(key, concept).toBe(`cinema_word_${concept}`);
      expect(CINEMA_AUDIO_LINES[key as keyof typeof CINEMA_AUDIO_LINES].phrase.toLowerCase(), concept).toContain(word);
    }
  });
});
