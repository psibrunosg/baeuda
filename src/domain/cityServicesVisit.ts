import type { SpeechKey } from './types';

export type CityServicesItem =
  | 'ticket'
  | 'lamp'
  | 'receipt'
  | 'polite'
  | 'stamp'
  | 'flat'
  | 'contract'
  | 'phone'
  | 'keys';
/** `rude` (the other speech card) and `house` (the other model home) are never the right answer. */
export type CityServicesTarget = 'attendant' | CityServicesItem | 'rude' | 'house';

/** `step` indexes VISIT_ORDER; past the end means the visit is done. */
export interface CityServicesState {
  step: number;
}

export interface CityServicesTap {
  state: CityServicesState;
  say: SpeechKey;
  wrong: boolean;
}

export const VISIT_ORDER: readonly CityServicesItem[] = [
  'ticket',
  'lamp',
  'receipt',
  'polite',
  'stamp',
  'flat',
  'contract',
  'phone',
  'keys',
];

export const INITIAL: CityServicesState = { step: 0 };

const PROMPTS: Record<CityServicesItem, SpeechKey> = {
  ticket: 'services_welcome',
  lamp: 'services_ask_lamp',
  receipt: 'services_ask_receipt',
  polite: 'services_ask_polite',
  stamp: 'services_ask_stamp',
  flat: 'services_ask_flat',
  contract: 'services_ask_contract',
  phone: 'services_ask_phone',
  keys: 'services_ask_keys',
};

/** The object each request already names: tapping it shows the learner knew the word, so it is no mistake. */
const NAMED: Partial<Record<CityServicesItem, CityServicesItem>> = {
  lamp: 'ticket', // "Number twelve"
  receipt: 'lamp',
  keys: 'phone', // "Your appointment is on Monday"
};

export function expectedTarget({ step }: CityServicesState): CityServicesItem | null {
  return VISIT_ORDER[step] ?? null;
}

export function promptKey(state: CityServicesState): SpeechKey {
  const expected = expectedTarget(state);
  return expected === null ? 'services_done' : PROMPTS[expected];
}

export function reached({ step }: CityServicesState, target: CityServicesItem): boolean {
  return VISIT_ORDER.indexOf(target) < step;
}

/** The two speech cards are on the scene only while the attendant waits for the polite request. */
export function cardsVisible(state: CityServicesState): boolean {
  return expectedTarget(state) === 'polite';
}

export function tap(state: CityServicesState, target: CityServicesTarget): CityServicesTap {
  const expected = expectedTarget(state);
  if (target === expected) {
    const next = { step: state.step + 1 };
    return { state: next, say: promptKey(next), wrong: false };
  }
  const repeat = { state, say: promptKey(state), wrong: false };
  if (target === 'attendant') return repeat;
  // The cards are hidden outside their step, so a stray tap on one means nothing.
  if (target === 'polite' || target === 'rude') {
    return target === 'rude' && cardsVisible(state) ? { state, say: 'services_say_politely', wrong: true } : repeat;
  }
  if (expected && NAMED[expected] === target) return repeat;
  return { state, say: `services_that_${target}`, wrong: expected !== null };
}

/**
 * A double tap must not count as a mistake, nor talk over the final line.
 * The cards vanish on the polite tap, so its second click would land on whatever was behind them.
 * They appear over the receipt, so its second click must not answer for the learner either.
 */
export function isRepeatTap(
  last: { target: CityServicesTarget; at: number } | null,
  target: CityServicesTarget,
  done: boolean,
  now: number,
): boolean {
  if (!last) return false;
  if (last.target === 'polite' && now - last.at < 700) return true;
  const card = target === 'polite' || target === 'rude';
  if (card && last.target === 'receipt' && now - last.at < 700) return true;
  return last.target === target && now - last.at < (done ? 2500 : 700);
}
