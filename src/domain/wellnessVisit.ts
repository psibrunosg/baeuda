import type { WellnessSpeechKey } from '../content/speech/wellness';

export type WellnessItem = 'mat' | 'teapot' | 'bench' | 'chimes' | 'pond' | 'herbs';
export type WellnessTarget = 'guide' | WellnessItem;

export interface WellnessStep {
  target: WellnessTarget;
  /** Robin's request for this step (it also answers the step before). */
  say: WellnessSpeechKey;
}

/** Stretch, make tea, find a place to talk, listen, watch the fish and pick mint. */
export const WELLNESS_STEPS: readonly WellnessStep[] = [
  { target: 'guide', say: 'wellness_welcome' },
  { target: 'mat', say: 'wellness_ask_stressed' },
  { target: 'teapot', say: 'wellness_ask_tired' },
  { target: 'bench', say: 'wellness_ask_worried' },
  { target: 'chimes', say: 'wellness_ask_sound' },
  { target: 'pond', say: 'wellness_ask_calm' },
  { target: 'herbs', say: 'wellness_ask_grateful' },
];

/** `step` indexes WELLNESS_STEPS; past the end means the visit is done. */
export interface WellnessState {
  step: number;
}

export interface WellnessTap {
  state: WellnessState;
  say: WellnessSpeechKey;
  wrong: boolean;
}

export const INITIAL: WellnessState = { step: 0 };

export const WELLNESS_REWARD_ID = 'mint_tea';

export function expectedTarget({ step }: WellnessState): WellnessTarget | null {
  return WELLNESS_STEPS[step]?.target ?? null;
}

export function promptKey({ step }: WellnessState): WellnessSpeechKey {
  return WELLNESS_STEPS[step]?.say ?? 'wellness_done';
}

export const teaReady = (state: WellnessState): boolean => expectedTarget(state) === null;

export function tap(state: WellnessState, target: WellnessTarget): WellnessTap {
  const current = WELLNESS_STEPS[state.step];
  if (target === current?.target) {
    const next = { step: state.step + 1 };
    return { state: next, say: promptKey(next), wrong: false };
  }
  if (target === 'guide') return { state, say: promptKey(state), wrong: false };
  return { state, say: `wellness_that_${target}`, wrong: current !== undefined };
}

/** A double tap must not count as a mistake, nor talk over the final line. */
export function isRepeatTap(
  last: { target: WellnessTarget; at: number } | null,
  target: WellnessTarget,
  done: boolean,
  now: number,
): boolean {
  return last?.target === target && now - last.at < (done ? 2500 : 700);
}
