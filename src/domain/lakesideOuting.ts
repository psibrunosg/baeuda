import type { LakeSpeechKey } from '../content/speech/lakeside';

export type LakeItem = 'jacket' | 'sunglasses' | 'sandwich' | 'kayak' | 'paddle' | 'waterfall' | 'bridge';
/** The two answers to Max's invitation: the polite one and the blunt one. */
export type LakeCard = 'love' | 'want';
export type LakePerson = 'coach' | 'friend';
export type LakeTarget = LakePerson | LakeItem | LakeCard;

export interface LakeStep {
  target: LakeTarget;
  /** What is said when this step starts (it also answers the step before). */
  say: LakeSpeechKey;
}

/** Safety first, rent a kayak and a paddle, see the waterfall and the bridge, then join the picnic. */
export const LAKE_STEPS: readonly LakeStep[] = [
  { target: 'coach', say: 'lake_welcome' },
  { target: 'jacket', say: 'lake_ask_safety' },
  { target: 'kayak', say: 'lake_ask_rent' },
  { target: 'paddle', say: 'lake_ask_paddle' },
  { target: 'waterfall', say: 'lake_ask_waterfall' },
  { target: 'bridge', say: 'lake_ask_bridge' },
  { target: 'friend', say: 'lake_ask_friend' },
  { target: 'love', say: 'lake_invite' },
];

/** `step` indexes LAKE_STEPS; past the end means the outing is done. */
export interface LakeState {
  step: number;
}

export interface LakeTap {
  state: LakeState;
  say: LakeSpeechKey;
  wrong: boolean;
}

export const INITIAL: LakeState = { step: 0 };

export function expectedTarget({ step }: LakeState): LakeTarget | null {
  return LAKE_STEPS[step]?.target ?? null;
}

export const isDone = (state: LakeState): boolean => expectedTarget(state) === null;

export function promptKey({ step }: LakeState): LakeSpeechKey {
  return LAKE_STEPS[step]?.say ?? 'lake_done';
}

/** Every target that moves the outing on from here (one at a time). */
export function validTargets(state: LakeState): readonly LakeTarget[] {
  const target = expectedTarget(state);
  return target ? [target] : [];
}

/** Whether the learner already went past the step of `target` (the jacket is on, the kayak rented...). */
export function hasDone(state: LakeState, target: LakeTarget): boolean {
  const i = LAKE_STEPS.findIndex((s) => s.target === target);
  return i >= 0 && i < state.step;
}

/** Max voices these (scripts/generate_audio.py); Coach Rita every other line. */
export const isMaxLine = (key: LakeSpeechKey): boolean => /^lake_(invite|done|max_thanks)$/.test(key);

const friendStep = LAKE_STEPS.findIndex((s) => s.target === 'friend');

export function tap(state: LakeState, target: LakeTarget): LakeTap {
  const current = expectedTarget(state);
  const stay = (say: LakeSpeechKey, wrong = false): LakeTap => ({ state, say, wrong });
  if (target === current) {
    const next = { step: state.step + 1 };
    return { state: next, say: promptKey(next), wrong: false };
  }
  // Talking to someone is never a mistake: the coach repeats the task, Max invites again once met.
  // Once done, each answers in their own voice instead of replaying the last line (Max's).
  if (target === 'coach') return stay(current ? promptKey(state) : 'lake_coach_bye');
  if (target === 'friend') return stay(!current ? 'lake_max_thanks' : state.step > friendStep ? 'lake_invite' : 'lake_that_friend');
  if (current === 'jacket' && (target === 'sunglasses' || target === 'sandwich')) return stay('lake_not_safe', true);
  if (current === 'love' && target === 'want') return stay('lake_recast', true);
  const say: LakeSpeechKey = target === 'love' || target === 'want' ? 'lake_that_card' : `lake_that_${target}`;
  return stay(say, current !== null);
}

/** A double tap must not count as a mistake, nor talk over the final line. */
export function isRepeatTap(
  last: { target: LakeTarget; at: number } | null,
  target: LakeTarget,
  done: boolean,
  now: number,
): boolean {
  return last?.target === target && now - last.at < (done ? 2500 : 700);
}
