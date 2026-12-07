import type { DesertSpeechKey } from '../content/speech/desert';

export type DesertItem = 'map' | 'compass' | 'oasis' | 'palm' | 'ruins';
export type DesertTarget = 'guide' | DesertItem;

export interface DesertStep {
  target: DesertTarget;
  /** The guide's request for this step (it also praises the step before). */
  say: DesertSpeechKey;
}

/** Map and compass first, then water when thirsty, shade from the sun, and the ancient ruins. */
export const DESERT_STEPS: readonly DesertStep[] = [
  { target: 'guide', say: 'desert_welcome' },
  { target: 'map', say: 'desert_ask_map' },
  { target: 'compass', say: 'desert_ask_compass' },
  { target: 'oasis', say: 'desert_ask_water' },
  { target: 'palm', say: 'desert_ask_shade' },
  { target: 'ruins', say: 'desert_ask_ancient' },
];

/** `step` indexes DESERT_STEPS; past the end means the visit is done. */
export interface DesertState {
  step: number;
}

export interface DesertTap {
  state: DesertState;
  say: DesertSpeechKey;
  wrong: boolean;
}

export const INITIAL: DesertState = { step: 0 };

export const DESERT_REWARD_ID = 'compass';

export function expectedTarget({ step }: DesertState): DesertTarget | null {
  return DESERT_STEPS[step]?.target ?? null;
}

export function promptKey({ step }: DesertState): DesertSpeechKey {
  return DESERT_STEPS[step]?.say ?? 'desert_done';
}

export function tap(state: DesertState, target: DesertTarget): DesertTap {
  const current = DESERT_STEPS[state.step];
  if (target === current?.target) {
    const next = { step: state.step + 1 };
    return { state: next, say: promptKey(next), wrong: false };
  }
  if (target === 'guide') return { state, say: promptKey(state), wrong: false };
  return { state, say: `desert_that_${target}`, wrong: current !== undefined };
}

/** A double tap must not count as a mistake, nor talk over the final line. */
export function isRepeatTap(
  last: { target: DesertTarget; at: number } | null,
  target: DesertTarget,
  done: boolean,
  now: number,
): boolean {
  return last?.target === target && now - last.at < (done ? 2500 : 700);
}
