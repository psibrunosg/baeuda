import type { SpeechKey } from './types';

export type LighthouseItem =
  | 'island'
  | 'sand'
  | 'wave'
  | 'boat'
  | 'lighthouse'
  | 'rowboat'
  | 'ring'
  | 'shells'
  | 'chair';
export type LighthouseTarget = 'keeper' | LighthouseItem;

export interface LighthouseStep {
  target: LighthouseItem;
  /** The keeper's request for this step. */
  say: SpeechKey;
  /** Object tied to the request: tapping it repeats the request and is no mistake. */
  also?: LighthouseItem;
}

export const VISIT_STEPS: readonly LighthouseStep[] = [
  { target: 'island', say: 'lighthouse_welcome' },
  { target: 'sand', say: 'lighthouse_ask_sand' },
  { target: 'wave', say: 'lighthouse_ask_wave' },
  // meaning choice: two boats on the water, one far and one near
  { target: 'boat', say: 'lighthouse_ask_far' },
  { target: 'lighthouse', say: 'lighthouse_ask_light', also: 'boat' },
  { target: 'boat', say: 'lighthouse_ask_near', also: 'rowboat' },
];

/** `step` indexes VISIT_STEPS; past the end means the visit is done. */
export interface LighthouseState {
  step: number;
}

export interface LighthouseTap {
  state: LighthouseState;
  say: SpeechKey;
  wrong: boolean;
}

export const INITIAL: LighthouseState = { step: 0 };

export function expectedTarget({ step }: LighthouseState): LighthouseItem | null {
  return VISIT_STEPS[step]?.target ?? null;
}

export function promptKey({ step }: LighthouseState): SpeechKey {
  return VISIT_STEPS[step]?.say ?? 'lighthouse_done';
}

/** What the scene shows, derived from the step (indexes of VISIT_STEPS). */
export function voyage({ step }: LighthouseState) {
  return {
    /** The lamp and its beam are on. */
    lit: step >= 5,
    /** Where the sailing boat is: it comes with the light, then in to the pier. */
    boat: step >= 6 ? ('docked' as const) : step >= 5 ? ('near' as const) : ('far' as const),
  };
}

export function tap(state: LighthouseState, target: LighthouseTarget): LighthouseTap {
  const current = VISIT_STEPS[state.step];
  if (target === current?.target) {
    const next = { step: state.step + 1 };
    return { state: next, say: promptKey(next), wrong: false };
  }
  if (target === 'keeper' || target === current?.also) {
    return { state, say: promptKey(state), wrong: false };
  }
  return { state, say: `lighthouse_that_${target}`, wrong: current !== undefined };
}

/** A double tap must not count as a mistake, nor talk over the final "thank you". */
export function isRepeatTap(
  last: { target: LighthouseTarget; at: number } | null,
  target: LighthouseTarget,
  done: boolean,
  now: number,
): boolean {
  return last?.target === target && now - last.at < (done ? 2500 : 700);
}
