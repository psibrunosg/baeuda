import type { MountainSpeechKey } from '../content/speech/mountain';

export type MountainItem = 'sign' | 'viewpoint' | 'binoculars' | 'fire' | 'cabin' | 'backpack';
export type MountainTarget = 'ranger' | MountainItem;

export interface MountainStep {
  target: MountainItem;
  /** The ranger's request for this step. */
  say: MountainSpeechKey;
  /** Object tied to the request: tapping it repeats the request and is no mistake. */
  also?: MountainItem;
}

/** Trail sign, climb, view, campfire, then the comparison: the campfire is the warm, wrong answer to "colder". */
export const VISIT_STEPS: readonly MountainStep[] = [
  { target: 'sign', say: 'mountain_welcome' },
  { target: 'viewpoint', say: 'mountain_ask_climb', also: 'sign' },
  { target: 'binoculars', say: 'mountain_ask_view', also: 'viewpoint' },
  { target: 'fire', say: 'mountain_ask_fire' },
  { target: 'viewpoint', say: 'mountain_ask_colder', also: 'binoculars' },
];

/** `step` indexes VISIT_STEPS; past the end means the visit is done. */
export interface MountainState {
  step: number;
}

export interface MountainTap {
  state: MountainState;
  say: MountainSpeechKey;
  wrong: boolean;
}

export const INITIAL: MountainState = { step: 0 };

/** The trail badge is the backpack reward of the visit. */
export const MOUNTAIN_REWARD_ID = 'trail_badge';

export function expectedTarget({ step }: MountainState): MountainItem | null {
  return VISIT_STEPS[step]?.target ?? null;
}

export function promptKey({ step }: MountainState): MountainSpeechKey {
  return VISIT_STEPS[step]?.say ?? 'mountain_done';
}

export function tap(state: MountainState, target: MountainTarget): MountainTap {
  const current = VISIT_STEPS[state.step];
  if (target === current?.target) {
    const next = { step: state.step + 1 };
    return { state: next, say: promptKey(next), wrong: false };
  }
  if (target === 'ranger' || target === current?.also) {
    return { state, say: promptKey(state), wrong: false };
  }
  return { state, say: `mountain_that_${target}`, wrong: current !== undefined };
}

/** A double tap must not count as a mistake, nor talk over the final "great job". */
export function isRepeatTap(
  last: { target: MountainTarget; at: number } | null,
  target: MountainTarget,
  done: boolean,
  now: number,
): boolean {
  return last?.target === target && now - last.at < (done ? 2500 : 700);
}
