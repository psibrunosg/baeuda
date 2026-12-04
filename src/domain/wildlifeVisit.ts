import type { WildlifeSpeechKey } from '../content/speech/wildlife';

export type WildItem = 'giraffe' | 'elephant' | 'zebra' | 'panda' | 'bamboo' | 'flamingo' | 'turtle';
export type WildTarget = 'guide' | WildItem;

export interface WildStep {
  target: WildTarget;
  /** The ranger's request for this step (it also praises the step before). */
  say: WildlifeSpeechKey;
}

/** Compare, describe, find the habitat, then protect the turtle. */
export const WILD_STEPS: readonly WildStep[] = [
  { target: 'guide', say: 'wild_welcome' },
  { target: 'giraffe', say: 'wild_ask_tallest' },
  { target: 'elephant', say: 'wild_ask_heavier' },
  { target: 'zebra', say: 'wild_ask_stripes' },
  { target: 'flamingo', say: 'wild_ask_wings' },
  { target: 'bamboo', say: 'wild_ask_habitat' },
  { target: 'turtle', say: 'wild_ask_protect' },
];

/** `step` indexes WILD_STEPS; past the end means the visit is done. */
export interface WildState {
  step: number;
}

export interface WildTap {
  state: WildState;
  say: WildlifeSpeechKey;
  wrong: boolean;
}

export const INITIAL: WildState = { step: 0 };

export const WILD_REWARD_ID = 'turtle_badge';

export function expectedTarget({ step }: WildState): WildTarget | null {
  return WILD_STEPS[step]?.target ?? null;
}

export function promptKey({ step }: WildState): WildlifeSpeechKey {
  return WILD_STEPS[step]?.say ?? 'wild_done';
}

export const turtleSafe = (state: WildState): boolean => expectedTarget(state) === null;

export function tap(state: WildState, target: WildTarget): WildTap {
  const current = WILD_STEPS[state.step];
  if (target === current?.target) {
    const next = { step: state.step + 1 };
    return { state: next, say: promptKey(next), wrong: false };
  }
  if (target === 'guide') return { state, say: promptKey(state), wrong: false };
  return { state, say: `wild_that_${target}`, wrong: current !== undefined };
}

/** A double tap must not count as a mistake, nor talk over the final line. */
export function isRepeatTap(
  last: { target: WildTarget; at: number } | null,
  target: WildTarget,
  done: boolean,
  now: number,
): boolean {
  return last?.target === target && now - last.at < (done ? 2500 : 700);
}
