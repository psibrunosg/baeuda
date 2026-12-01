import { describe, expect, it } from 'vitest';
import { STATION_AUDIO_LINES } from '../../content/speech/station';
import { INTERIOR_TASKS, recordInteriorCompletion } from '../interiorCompletion';
import { INVENTORY_CATALOG } from '../inventoryAndQuests';
import { createInitialProfile } from '../learnerMemory';
import {
  expectedTarget,
  INITIAL,
  isRepeatTap,
  journey,
  promptKey,
  tap,
  VISIT_STEPS,
  type StationItem,
} from '../stationVisit';

const DONE = { step: VISIT_STEPS.length };
const ITEMS: readonly StationItem[] = [
  'tickets',
  'suitcase',
  'departures',
  'clock',
  'arrivals',
  'platform1',
  'platform2',
  'train',
  'bench',
];
const STEPS = VISIT_STEPS.map((_, step) => ({ step }));
/** The ticket and the suitcase are gone from their places once collected. */
const emptySpot = (target: StationItem, step: number) =>
  (target === 'tickets' || target === 'suitcase') && step > VISIT_STEPS.findIndex((s) => s.target === target);

describe('stationVisit', () => {
  it('goes through the seven steps in order', () => {
    let state = INITIAL;
    expect(promptKey(state)).toBe('station_welcome');
    const said = VISIT_STEPS.map(({ target }) => {
      expect(expectedTarget(state)).toBe(target);
      const result = tap(state, target);
      expect(result.wrong).toBe(false);
      expect(result.state.step).toBe(state.step + 1);
      state = result.state;
      return result.say;
    });

    expect(VISIT_STEPS.map((s) => s.target)).toEqual([
      'tickets',
      'suitcase',
      'departures',
      'clock',
      'arrivals',
      'platform2',
      'train',
    ]);
    expect(said).toEqual([
      'station_ask_suitcase',
      'station_ask_departures',
      'station_ask_clock',
      'station_ask_arrivals',
      'station_ask_platform',
      'station_ask_train',
      'station_done',
    ]);
    expect(state).toEqual(DONE);
    expect(expectedTarget(state)).toBeNull();
  });

  it('names a wrong object without advancing, and only counts it during the visit', () => {
    for (const state of [...STEPS, DONE]) {
      const current = VISIT_STEPS[state.step];
      for (const target of ITEMS) {
        if (target === current?.target || target === current?.also || emptySpot(target, state.step)) continue;
        expect(tap(state, target), `${state.step} ${target}`).toEqual({
          state,
          say: `station_that_${target}`,
          wrong: state !== DONE,
        });
      }
    }
  });

  it('names platform one while platform two is asked for', () => {
    const state = STEPS.find((s) => expectedTarget(s) === 'platform2')!;
    expect(tap(state, 'platform1')).toEqual({ state, say: 'station_that_platform1', wrong: true });
  });

  it('repeats the request, without a mistake, for the object tied to it', () => {
    expect(VISIT_STEPS.map((s) => s.also ?? null)).toEqual([
      null,
      null,
      'train',
      'departures',
      'train',
      'arrivals',
      'platform2',
    ]);
    for (const state of STEPS) {
      const { also } = VISIT_STEPS[state.step];
      if (also) expect(tap(state, also)).toEqual({ state, say: promptKey(state), wrong: false });
    }
  });

  it('does not name an empty spot', () => {
    for (const state of [...STEPS, DONE]) {
      for (const target of ITEMS.filter((t) => emptySpot(t, state.step))) {
        expect(tap(state, target), `${state.step} ${target}`).toEqual({ state, say: promptKey(state), wrong: false });
      }
    }
    expect(emptySpot('tickets', 1) && emptySpot('suitcase', 2) && !emptySpot('train', 6)).toBe(true);
  });

  it('repeats the current line for the stationmaster', () => {
    for (const state of [...STEPS, DONE]) {
      expect(tap(state, 'stationmaster')).toEqual({ state, say: promptKey(state), wrong: false });
    }
    expect(promptKey(DONE)).toBe('station_done');
  });

  it('shows the result of each step: ticket gone, suitcase gone, train in at platform two', () => {
    expect(journey(INITIAL)).toEqual({ ticketTaken: false, suitcaseTaken: false, trainArrived: false });
    expect(journey({ step: 1 })).toEqual({ ticketTaken: true, suitcaseTaken: false, trainArrived: false });
    expect(journey({ step: 2 })).toEqual({ ticketTaken: true, suitcaseTaken: true, trainArrived: false });
    // the train comes in once platform two is chosen; the last request is to board it
    const boarding = VISIT_STEPS.findIndex((s) => s.target === 'train');
    expect(journey({ step: boarding - 1 }).trainArrived).toBe(false);
    expect(journey({ step: boarding }).trainArrived).toBe(true);
    expect(journey(DONE).trainArrived).toBe(true);
  });

  it('ignores a double tap, for longer once the visit is done', () => {
    const last = { target: 'train' as const, at: 1000 };
    expect(isRepeatTap(null, 'train', false, 1000)).toBe(false);
    expect(isRepeatTap(last, 'train', false, 1699)).toBe(true);
    expect(isRepeatTap(last, 'train', false, 1700)).toBe(false);
    expect(isRepeatTap(last, 'train', true, 3499)).toBe(true);
    expect(isRepeatTap(last, 'train', true, 3500)).toBe(false);
    expect(isRepeatTap(last, 'clock', false, 1100)).toBe(false);
  });

  it('speaks the station vocabulary, with its own prefix, and gives a train ticket as reward', () => {
    const phrases = Object.values(STATION_AUDIO_LINES)
      .map((line) => line.phrase)
      .join(' ')
      .toLowerCase();
    const { activityId, concepts, heard = [] } = INTERIOR_TASKS.station_done!;
    expect(activityId).toBe('map_station');
    for (const word of [...concepts, ...heard]) expect(phrases).toMatch(new RegExp(`\\b${word.replace('_', ' ')}\\b`));
    for (const key of Object.keys(STATION_AUDIO_LINES)) expect(key.startsWith('station_')).toBe(true);
    expect(INVENTORY_CATALOG.train_ticket.speechKey).toBe('station_word_ticket');
    // requests and the final line, as the issue words them
    expect(STATION_AUDIO_LINES.station_welcome.phrase).toBe('Welcome to Grand Station! First, buy a ticket.');
    expect(STATION_AUDIO_LINES.station_done.phrase).toBe('All aboard! Great job. Have a nice trip!');
  });

  it('pays the task once, when the visit ends', () => {
    const done = recordInteriorCompletion(createInitialProfile(), 'station_done', '2026-12-01T12:00:00.000Z');
    expect(done.completedLessonIds).toContain('map_station');
    expect(done.constellation.train?.stage).toBe('root');
    expect(done.constellation.late?.stage).toBe('seed');
    expect(recordInteriorCompletion(done, 'station_done', '2026-12-01T12:00:00.000Z')).toBe(done);
  });

  // Fails until the lines are recorded: `python scripts/generate_audio.py` (voice am_echo for the stationmaster).
  it('has a recorded mp3 for every station_ line', () => {
    const recorded = Object.keys(import.meta.glob('/public/audio/lesson1/station_*.mp3'))
      .map((path) => path.split('/').pop()!.replace('.mp3', ''))
      .sort();
    expect(recorded).toEqual(Object.keys(STATION_AUDIO_LINES).sort());
  });
});
