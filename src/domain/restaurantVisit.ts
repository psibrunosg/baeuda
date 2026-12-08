import type { RestaurantSpeechKey } from '../content/speech/restaurant';
import { isRepeatTap as isHotelRepeatTap } from './hotelStay';

export type RestaurantItem = 'book' | 'table' | 'menu' | 'starter' | 'main' | 'nuts' | 'dessert' | 'bill' | 'tip';
/** Marco the waiter is the first step; any other time tapping him repeats the question. */
export type RestaurantTarget = 'waiter' | RestaurantItem;

export interface RestaurantStep {
  target: RestaurantTarget;
  /** The waiter's question for this step. */
  say: RestaurantSpeechKey;
}

/** One dinner: reservation, table, menu, three courses with an allergy check, then the bill and the tip. */
export const VISIT_STEPS: readonly RestaurantStep[] = [
  { target: 'waiter', say: 'restaurant_welcome' },
  { target: 'book', say: 'restaurant_ask_book' },
  { target: 'table', say: 'restaurant_ask_table' },
  { target: 'menu', say: 'restaurant_ask_menu' },
  { target: 'starter', say: 'restaurant_ask_starter' },
  { target: 'main', say: 'restaurant_ask_main' },
  { target: 'nuts', say: 'restaurant_ask_nuts' },
  { target: 'dessert', say: 'restaurant_ask_dessert' },
  { target: 'bill', say: 'restaurant_ask_bill' },
  { target: 'tip', say: 'restaurant_ask_tip' },
];

/** `step` indexes VISIT_STEPS; past the end means the dinner is over. */
export interface RestaurantState {
  step: number;
}

export interface RestaurantTap {
  state: RestaurantState;
  say: RestaurantSpeechKey;
  wrong: boolean;
}

export const INITIAL: RestaurantState = { step: 0 };

export function expectedTarget({ step }: RestaurantState): RestaurantTarget | null {
  return VISIT_STEPS[step]?.target ?? null;
}

export function promptKey({ step }: RestaurantState): RestaurantSpeechKey {
  return VISIT_STEPS[step]?.say ?? 'restaurant_done';
}

/** What the scene shows, derived from the step (each flag turns on once its step is done). */
export function progress({ step }: RestaurantState) {
  return {
    booked: step >= 2,
    seated: step >= 3,
    menuOpen: step >= 4,
    starterServed: step >= 5,
    mainServed: step >= 6,
    nutsMarked: step >= 7,
    dessertServed: step >= 8,
    billOpen: step >= 9,
    tipped: step >= VISIT_STEPS.length,
  };
}

export function tap(state: RestaurantState, target: RestaurantTarget): RestaurantTap {
  const current = VISIT_STEPS[state.step];
  if (target === current?.target) {
    const next = { step: state.step + 1 };
    return { state: next, say: promptKey(next), wrong: false };
  }
  // The waiter repeats the question; after the end, the goodbye.
  if (target === 'waiter') return { state, say: promptKey(state), wrong: false };
  return { state, say: `restaurant_that_${target}`, wrong: current !== undefined };
}

/** Same double tap rule as the hotel, whose function only compares the values it receives. */
export const isRepeatTap = isHotelRepeatTap as unknown as (
  last: { target: RestaurantTarget; at: number } | null,
  target: RestaurantTarget,
  done: boolean,
  now: number,
) => boolean;
