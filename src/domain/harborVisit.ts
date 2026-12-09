import type { HarborSpeechKey } from '../content/speech/harbor';

export type HarborItem = 'compass' | 'boatEast' | 'boatWest' | 'anchor' | 'fish' | 'board' | 'net';
export type HarborTarget = 'captain' | HarborItem;

export interface HarborStep {
  target: HarborTarget;
  /** What the captain says when this step starts (it also answers the step before). */
  say: HarborSpeechKey;
}

/** Read the compass, find the boat in the east, lift the anchor, ask for fresh fish, read the forecast, sail. */
export const HARBOR_STEPS: readonly HarborStep[] = [
  { target: 'captain', say: 'harbor_welcome' },
  { target: 'compass', say: 'harbor_ask_compass' },
  { target: 'boatEast', say: 'harbor_ask_east' },
  { target: 'anchor', say: 'harbor_ask_anchor' },
  { target: 'fish', say: 'harbor_ask_fish' },
  { target: 'board', say: 'harbor_ask_forecast' },
  { target: 'captain', say: 'harbor_ask_sail' },
];

/** `step` indexes HARBOR_STEPS; past the end means the boat has sailed. */
export interface HarborState {
  step: number;
}

export interface HarborTap {
  state: HarborState;
  say: HarborSpeechKey;
  wrong: boolean;
}

export const INITIAL: HarborState = { step: 0 };

export function expectedTarget({ step }: HarborState): HarborTarget | null {
  return HARBOR_STEPS[step]?.target ?? null;
}

export const isDone = (state: HarborState): boolean => expectedTarget(state) === null;

export function promptKey({ step }: HarborState): HarborSpeechKey {
  return HARBOR_STEPS[step]?.say ?? 'harbor_done';
}

/** What the scene shows, derived from the step (each flag turns on once its step is done). */
export function progress({ step }: HarborState) {
  return {
    anchorUp: step > 3,
    fishTaken: step > 4,
    sailed: step >= HARBOR_STEPS.length,
  };
}

export function tap(state: HarborState, target: HarborTarget): HarborTap {
  const current = expectedTarget(state);
  const stay = (say: HarborSpeechKey, wrong = false): HarborTap => ({ state, say, wrong });
  if (target === current) {
    const next = { step: state.step + 1 };
    return { state: next, say: promptKey(next), wrong: false };
  }
  // Talking to the captain is never a mistake: she repeats the task, or says goodbye once done.
  if (target === 'captain') return stay(current ? promptKey(state) : 'harbor_captain_bye');
  if (current === 'boatEast' && target === 'boatWest') return stay('harbor_not_east', true);
  return stay(`harbor_that_${target}`, current !== null);
}

/** A double tap must not count as a mistake, nor talk over the final line. */
export function isRepeatTap(
  last: { target: HarborTarget; at: number } | null,
  target: HarborTarget,
  done: boolean,
  now: number,
): boolean {
  return last?.target === target && now - last.at < (done ? 2500 : 700);
}
