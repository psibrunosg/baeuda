import type { CinemaSpeechKey } from '../content/speech/cinema';
import { isRepeatTap as isHotelRepeatTap } from './hotelStay';

export type CinemaItem = 'posters' | 'ticket' | 'popcorn' | 'seat' | 'screen';
/** Sam the usher opens and closes the visit; any other time tapping him repeats the question. */
export type CinemaTarget = 'usher' | CinemaItem;

export interface CinemaStep {
  target: CinemaTarget;
  /** Sam's question for this step. */
  say: CinemaSpeechKey;
}

/** One show: choose a movie, buy the ticket and the popcorn, find the seat, watch, then recommend it to Sam. */
export const VISIT_STEPS: readonly CinemaStep[] = [
  { target: 'usher', say: 'cinema_welcome' },
  { target: 'posters', say: 'cinema_ask_movie' },
  { target: 'ticket', say: 'cinema_ask_ticket' },
  { target: 'popcorn', say: 'cinema_ask_popcorn' },
  { target: 'seat', say: 'cinema_ask_seat' },
  { target: 'screen', say: 'cinema_ask_screen' },
  { target: 'usher', say: 'cinema_ask_recommend' },
];

/** `step` indexes VISIT_STEPS; past the end means the show is over. */
export interface CinemaState {
  step: number;
}

export interface CinemaTap {
  state: CinemaState;
  say: CinemaSpeechKey;
  wrong: boolean;
}

export const INITIAL: CinemaState = { step: 0 };

export function expectedTarget({ step }: CinemaState): CinemaTarget | null {
  return VISIT_STEPS[step]?.target ?? null;
}

export function promptKey({ step }: CinemaState): CinemaSpeechKey {
  return VISIT_STEPS[step]?.say ?? 'cinema_done';
}

/** What the scene shows, derived from the step (each flag turns on once its step is done). */
export function progress({ step }: CinemaState) {
  return {
    movieChosen: step >= 2,
    ticketBought: step >= 3,
    popcornBought: step >= 4,
    seated: step >= 5,
    watched: step >= 6,
    recommended: step >= VISIT_STEPS.length,
  };
}

export function tap(state: CinemaState, target: CinemaTarget): CinemaTap {
  const current = VISIT_STEPS[state.step];
  if (target === current?.target) {
    const next = { step: state.step + 1 };
    return { state: next, say: promptKey(next), wrong: false };
  }
  // Sam repeats the question; after the end, the goodbye.
  if (target === 'usher') return { state, say: promptKey(state), wrong: false };
  return { state, say: `cinema_that_${target}`, wrong: current !== undefined };
}

/** Same double tap rule as the hotel, whose function only compares the values it receives. */
export const isRepeatTap = isHotelRepeatTap as unknown as (
  last: { target: CinemaTarget; at: number } | null,
  target: CinemaTarget,
  done: boolean,
  now: number,
) => boolean;
