import type { SpeechKey } from './types';

export type TechShopItem = 'laptop' | 'screwdriver' | 'charger' | 'phone' | 'router' | 'headphones';
export type TechShopTarget = 'technician' | TechShopItem;

export interface TechShopStep {
  target: TechShopItem;
  /** The technician's request for this step. */
  say: SpeechKey;
  /** Object tied to the request: tapping it repeats the request and is no mistake. */
  also?: TechShopItem;
}

/** A list of steps, not of targets, because the laptop comes back three times. */
export const VISIT_STEPS: readonly TechShopStep[] = [
  { target: 'laptop', say: 'techshop_welcome' },
  { target: 'screwdriver', say: 'techshop_ask_screwdriver', also: 'laptop' },
  { target: 'laptop', say: 'techshop_ask_fix' },
  { target: 'charger', say: 'techshop_ask_charger', also: 'phone' },
  // the charger is not named, but it is now plugged into the phone: tapping it is a fair try
  { target: 'phone', say: 'techshop_ask_charge', also: 'charger' },
  { target: 'router', say: 'techshop_ask_router' },
  { target: 'laptop', say: 'techshop_ask_off' },
];

/** `step` indexes VISIT_STEPS; past the end means the visit is done. */
export interface TechShopState {
  step: number;
}

export interface TechShopTap {
  state: TechShopState;
  say: SpeechKey;
  wrong: boolean;
}

export const INITIAL: TechShopState = { step: 0 };

export function expectedTarget({ step }: TechShopState): TechShopItem | null {
  return VISIT_STEPS[step]?.target ?? null;
}

export function promptKey({ step }: TechShopState): SpeechKey {
  return VISIT_STEPS[step]?.say ?? 'techshop_done';
}

/** What the scene shows, derived from the step (indexes of VISIT_STEPS). */
export function devices({ step }: TechShopState) {
  const done = step >= VISIT_STEPS.length;
  return {
    laptop: step === 0 || done ? ('off' as const) : step < 3 ? ('broken' as const) : ('fixed' as const),
    /** In the learner's hand, so not on the mat, only while fixing the screen. */
    screwdriverTaken: step === 2,
    pluggedIn: step >= 4,
    charged: step >= 5,
    wifi: step >= 6,
  };
}

export function tap(state: TechShopState, target: TechShopTarget): TechShopTap {
  const current = VISIT_STEPS[state.step];
  if (target === current?.target) {
    const next = { step: state.step + 1 };
    return { state: next, say: promptKey(next), wrong: false };
  }
  if (target === 'technician' || target === current?.also) return { state, say: promptKey(state), wrong: false };
  return { state, say: `techshop_that_${target}`, wrong: current !== undefined };
}

/** A double tap must not count as a mistake, nor talk over the final "great job". */
export function isRepeatTap(
  last: { target: TechShopTarget; at: number } | null,
  target: TechShopTarget,
  done: boolean,
  now: number,
): boolean {
  return last?.target === target && now - last.at < (done ? 2500 : 700);
}
