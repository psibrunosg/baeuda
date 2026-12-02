import type { SupermarketSpeechKey } from '../content/speech/supermarket';

export type SupermarketItem = 'apple' | 'bread' | 'milk' | 'water' | 'cereal' | 'rice';
export type SupermarketTarget = 'cashier' | SupermarketItem;

export interface SupermarketStep {
  target: SupermarketTarget;
  /** The request for this step (a narrator voice for the list, the cashier at the end). */
  say: SupermarketSpeechKey;
  /** Object tied to the request: tapping it repeats the request and is no mistake. */
  also?: SupermarketItem;
}

/** Shopping list, aisle by aisle (produce, bakery, dairy and drinks, grocery), then the cashier. */
export const VISIT_STEPS: readonly SupermarketStep[] = [
  { target: 'apple', say: 'supermarket_welcome' },
  { target: 'bread', say: 'supermarket_ask_bread' },
  { target: 'milk', say: 'supermarket_ask_milk' },
  { target: 'water', say: 'supermarket_ask_water' },
  { target: 'cereal', say: 'supermarket_ask_cereal' },
  { target: 'rice', say: 'supermarket_ask_rice' },
  { target: 'cashier', say: 'supermarket_ask_pay', also: 'rice' },
];

/** `step` indexes VISIT_STEPS; past the end means the visit is done. */
export interface SupermarketState {
  step: number;
}

export interface SupermarketTap {
  state: SupermarketState;
  say: SupermarketSpeechKey;
  wrong: boolean;
}

export const INITIAL: SupermarketState = { step: 0 };

export function expectedTarget({ step }: SupermarketState): SupermarketTarget | null {
  return VISIT_STEPS[step]?.target ?? null;
}

export function promptKey({ step }: SupermarketState): SupermarketSpeechKey {
  return VISIT_STEPS[step]?.say ?? 'supermarket_done';
}

/** What the scene shows, derived from the step (indexes of VISIT_STEPS). */
export function basket({ step }: SupermarketState) {
  return {
    apple: step >= 1,
    bread: step >= 2,
    milk: step >= 3,
    water: step >= 4,
    cereal: step >= 5,
    rice: step >= 6,
    /** The bag is paid for and the till rings. */
    paid: step >= VISIT_STEPS.length,
  };
}

export function tap(state: SupermarketState, target: SupermarketTarget): SupermarketTap {
  const current = VISIT_STEPS[state.step];
  if (target === current?.target) {
    const next = { step: state.step + 1 };
    return { state: next, say: promptKey(next), wrong: false };
  }
  // Before the end, the cashier only repeats the list; after it, the closing line.
  if (target === 'cashier' || target === current?.also) {
    return { state, say: promptKey(state), wrong: false };
  }
  return { state, say: `supermarket_that_${target}`, wrong: current !== undefined };
}

/** A double tap must not count as a mistake, nor talk over the final "thank you". */
export function isRepeatTap(
  last: { target: SupermarketTarget; at: number } | null,
  target: SupermarketTarget,
  done: boolean,
  now: number,
): boolean {
  return last?.target === target && now - last.at < (done ? 2500 : 700);
}
