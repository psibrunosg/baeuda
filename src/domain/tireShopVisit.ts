import type { SpeechKey } from './types';

export type TireShopItem = 'wheel' | 'pump' | 'wrench' | 'car' | 'jack' | 'toolbox' | 'oil';
export type TireShopTarget = 'mechanic' | TireShopItem;

export interface TireShopStep {
  target: TireShopItem;
  /** The mechanic's request for this step. */
  say: SpeechKey;
  /** Object tied to the request: tapping it repeats the request and is no mistake. */
  also?: TireShopItem;
}

/** A list of steps, not of targets, because the wheel comes back three times. */
export const VISIT_STEPS: readonly TireShopStep[] = [
  { target: 'wheel', say: 'tireshop_welcome' },
  { target: 'pump', say: 'tireshop_ask_pump', also: 'wheel' },
  { target: 'wheel', say: 'tireshop_ask_air', also: 'pump' },
  { target: 'wrench', say: 'tireshop_ask_wrench', also: 'wheel' },
  { target: 'wheel', say: 'tireshop_ask_tighten', also: 'wrench' },
  { target: 'car', say: 'tireshop_ask_check' },
];

/** `step` indexes VISIT_STEPS; past the end means the visit is done. */
export interface TireShopState {
  step: number;
}

export interface TireShopTap {
  state: TireShopState;
  say: SpeechKey;
  wrong: boolean;
}

export const INITIAL: TireShopState = { step: 0 };

export function expectedTarget({ step }: TireShopState): TireShopItem | null {
  return VISIT_STEPS[step]?.target ?? null;
}

export function promptKey({ step }: TireShopState): SpeechKey {
  return VISIT_STEPS[step]?.say ?? 'tireshop_done';
}

/** What the scene shows, derived from the step (indexes of VISIT_STEPS). */
export function workshop({ step }: TireShopState) {
  return {
    /** The compressor shakes while the tire still needs its air. */
    pumpOn: step === 2,
    /** The gauge needle stays up once the compressor was switched on. */
    pressure: step >= 2,
    inflated: step >= 3,
    /** Off the tool panel and on the wheel nuts while tightening. */
    wrenchTaken: step === 4,
    tight: step >= 5,
    /** The lift goes down and the headlights come on. */
    ready: step >= VISIT_STEPS.length,
  };
}

export function tap(state: TireShopState, target: TireShopTarget): TireShopTap {
  const current = VISIT_STEPS[state.step];
  if (target === current?.target) {
    const next = { step: state.step + 1 };
    return { state: next, say: promptKey(next), wrong: false };
  }
  // The wheel is on the car ("Look at the car"), and the car's box holds its rear wheel too.
  const ownCar = target === 'car' && current?.target === 'wheel';
  if (target === 'mechanic' || target === current?.also || ownCar) return { state, say: promptKey(state), wrong: false };
  return { state, say: `tireshop_that_${target}`, wrong: current !== undefined };
}

/** A double tap must not count as a mistake, nor talk over the final "good job". */
export function isRepeatTap(
  last: { target: TireShopTarget; at: number } | null,
  target: TireShopTarget,
  done: boolean,
  now: number,
): boolean {
  return last?.target === target && now - last.at < (done ? 2500 : 700);
}
