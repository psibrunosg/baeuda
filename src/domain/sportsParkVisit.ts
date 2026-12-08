import type { SportsSpeechKey } from '../content/speech/sports';

export type SportsItem = 'cones' | 'hurdle' | 'goal' | 'hoop' | 'weights' | 'bottle' | 'scoreboard' | 'stopwatch';
export type SportsTarget = 'coach' | SportsItem;

export interface SportsStep {
  target: SportsTarget;
  /** The coach's request for this step (it also praises the step before). */
  say: SportsSpeechKey;
}

/** A warm-up: run, jump, kick, throw, lift, drink, then the score of the match. */
export const SPORTS_STEPS: readonly SportsStep[] = [
  { target: 'coach', say: 'sports_welcome' },
  { target: 'cones', say: 'sports_ask_run' },
  { target: 'hurdle', say: 'sports_ask_jump' },
  { target: 'goal', say: 'sports_ask_kick' },
  { target: 'hoop', say: 'sports_ask_throw' },
  { target: 'weights', say: 'sports_ask_strong' },
  { target: 'bottle', say: 'sports_ask_tired' },
  { target: 'scoreboard', say: 'sports_ask_score' },
];

/** `step` indexes SPORTS_STEPS; past the end means the visit is done. */
export interface SportsState {
  step: number;
}

export interface SportsTap {
  state: SportsState;
  say: SportsSpeechKey;
  wrong: boolean;
}

export const INITIAL: SportsState = { step: 0 };

export const SPORTS_REWARD_ID = 'trophy';

export function expectedTarget({ step }: SportsState): SportsTarget | null {
  return SPORTS_STEPS[step]?.target ?? null;
}

export function promptKey({ step }: SportsState): SportsSpeechKey {
  return SPORTS_STEPS[step]?.say ?? 'sports_done';
}

const passed = ({ step }: SportsState, target: SportsTarget) => step > SPORTS_STEPS.findIndex((s) => s.target === target);

export const ballInGoal = (state: SportsState): boolean => passed(state, 'goal');
export const ballInHoop = (state: SportsState): boolean => passed(state, 'hoop');

/** Home against guests: the guests lead 0-2 until the goal (1) and the basket (2) make it 3-2. */
export const homeScore = (state: SportsState): readonly [number, number] =>
  [(ballInGoal(state) ? 1 : 0) + (ballInHoop(state) ? 2 : 0), 2] as const;

export function tap(state: SportsState, target: SportsTarget): SportsTap {
  const current = SPORTS_STEPS[state.step];
  if (target === current?.target) {
    const next = { step: state.step + 1 };
    return { state: next, say: promptKey(next), wrong: false };
  }
  if (target === 'coach') return { state, say: promptKey(state), wrong: false };
  return { state, say: `sports_that_${target}`, wrong: current !== undefined };
}

/** A double tap must not count as a mistake, nor talk over the final line. */
export function isRepeatTap(
  last: { target: SportsTarget; at: number } | null,
  target: SportsTarget,
  done: boolean,
  now: number,
): boolean {
  return last?.target === target && now - last.at < (done ? 2500 : 700);
}
