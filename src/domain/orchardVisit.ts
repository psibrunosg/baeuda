import type { OrchardSpeechKey } from '../content/speech/orchard';

export type OrchardItem = 'basket' | 'apple' | 'lemon' | 'orange' | 'blossom' | 'press';
export type OrchardTarget = 'guide' | OrchardItem;

export interface OrchardStep {
  target: OrchardTarget;
  /** The farmer's request for this step (it also praises the step before). */
  say: OrchardSpeechKey;
}

/** Take a basket, pick by colour and taste, find spring, then make juice. */
export const ORCHARD_STEPS: readonly OrchardStep[] = [
  { target: 'guide', say: 'orchard_welcome' },
  { target: 'basket', say: 'orchard_ask_basket' },
  { target: 'apple', say: 'orchard_ask_ripe' },
  { target: 'lemon', say: 'orchard_ask_sour' },
  { target: 'orange', say: 'orchard_ask_juicy' },
  { target: 'blossom', say: 'orchard_ask_spring' },
  { target: 'press', say: 'orchard_ask_juice' },
];

/** `step` indexes ORCHARD_STEPS; past the end means the visit is done. */
export interface OrchardState {
  step: number;
}

export interface OrchardTap {
  state: OrchardState;
  say: OrchardSpeechKey;
  wrong: boolean;
}

export const INITIAL: OrchardState = { step: 0 };

export const ORCHARD_REWARD_ID = 'harvest_basket';

export function expectedTarget({ step }: OrchardState): OrchardTarget | null {
  return ORCHARD_STEPS[step]?.target ?? null;
}

export function promptKey({ step }: OrchardState): OrchardSpeechKey {
  return ORCHARD_STEPS[step]?.say ?? 'orchard_done';
}

export const juiceReady = (state: OrchardState): boolean => expectedTarget(state) === null;

export function tap(state: OrchardState, target: OrchardTarget): OrchardTap {
  const current = ORCHARD_STEPS[state.step];
  if (target === current?.target) {
    const next = { step: state.step + 1 };
    return { state: next, say: promptKey(next), wrong: false };
  }
  if (target === 'guide') return { state, say: promptKey(state), wrong: false };
  return { state, say: `orchard_that_${target}`, wrong: current !== undefined };
}

/** A double tap must not count as a mistake, nor talk over the final line. */
export function isRepeatTap(
  last: { target: OrchardTarget; at: number } | null,
  target: OrchardTarget,
  done: boolean,
  now: number,
): boolean {
  return last?.target === target && now - last.at < (done ? 2500 : 700);
}
