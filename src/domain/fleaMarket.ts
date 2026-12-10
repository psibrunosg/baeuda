import type { FleaSpeechKey } from '../content/speech/fleaMarket';

export type FleaItem = 'clock' | 'vase' | 'record' | 'camera';
/** The two answers to the price: the second is only recast. */
export type FleaCard = 'discount' | 'pay';
export type FleaPerson = 'seller' | 'artisan';
export type FleaTarget = FleaPerson | FleaItem | FleaCard;

export interface FleaStep {
  target: FleaTarget;
  /** What is said when this step starts (it also answers the step before). */
  say: FleaSpeechKey;
}

/** Gus opens the market; an antique clock, a handmade vase, a wooden record player, a silver camera, a discount, then Mia. */
export const FLEA_STEPS: readonly FleaStep[] = [
  { target: 'seller', say: 'flea_welcome' },
  { target: 'clock', say: 'flea_ask_clock' },
  { target: 'vase', say: 'flea_ask_vase' },
  { target: 'record', say: 'flea_ask_record' },
  { target: 'camera', say: 'flea_ask_camera' },
  { target: 'discount', say: 'flea_ask_price' },
  { target: 'artisan', say: 'flea_ask_friend' },
];

/** `step` indexes FLEA_STEPS; past the end means the day is done. */
export interface FleaState {
  step: number;
}

export interface FleaTap {
  state: FleaState;
  say: FleaSpeechKey;
  wrong: boolean;
}

export const INITIAL: FleaState = { step: 0 };

export function expectedTarget({ step }: FleaState): FleaTarget | null {
  return FLEA_STEPS[step]?.target ?? null;
}

export const isDone = (state: FleaState): boolean => expectedTarget(state) === null;

export function promptKey({ step }: FleaState): FleaSpeechKey {
  return FLEA_STEPS[step]?.say ?? 'flea_done';
}

/** Every target that moves the day on from here (one at a time). */
export function validTargets(state: FleaState): readonly FleaTarget[] {
  const target = expectedTarget(state);
  return target ? [target] : [];
}

/** Whether the learner already went past the step of `target` (the clock is found, the camera is bought...). */
export function hasDone(state: FleaState, target: FleaTarget): boolean {
  const i = FLEA_STEPS.findIndex((s) => s.target === target);
  return i >= 0 && i < state.step;
}

/** Mia voices these (scripts/generate_audio.py); Gus every other line. */
export const isMiaLine = (key: FleaSpeechKey): boolean => /^flea_(done|artisan_bye)$/.test(key);

export function tap(state: FleaState, target: FleaTarget): FleaTap {
  const current = expectedTarget(state);
  const stay = (say: FleaSpeechKey, wrong = false): FleaTap => ({ state, say, wrong });
  if (target === current) {
    const next = { step: state.step + 1 };
    return { state: next, say: promptKey(next), wrong: false };
  }
  // Talking to someone is never a mistake: Gus repeats the task, Mia says what she makes.
  if (target === 'seller') return stay(current ? promptKey(state) : 'flea_seller_bye');
  if (target === 'artisan') return stay(current ? 'flea_that_artisan' : 'flea_artisan_bye');
  // Paying the full price is fine too: a recast of the discount, not a scolding.
  if (current === 'discount' && target === 'pay') return stay('flea_recast', true);
  const say: FleaSpeechKey = target === 'discount' || target === 'pay' ? 'flea_that_card' : `flea_that_${target}`;
  return stay(say, current !== null);
}

/** A double tap must not count as a mistake, nor talk over the final line. */
export function isRepeatTap(
  last: { target: FleaTarget; at: number } | null,
  target: FleaTarget,
  done: boolean,
  now: number,
): boolean {
  return last?.target === target && now - last.at < (done ? 2500 : 700);
}
