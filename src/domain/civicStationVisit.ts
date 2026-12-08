import type { SpeechKey } from './types';

export type CivicItem =
  | 'backpack'
  | 'address'
  | 'straight'
  | 'left'
  | 'right'
  | 'hydrant'
  | 'cone'
  | 'radio'
  | 'truck';
/** `sam` and `rosa` repeat the current request; `umbrella` (in the same lost and found box) is never the answer. */
export type CivicTarget = 'sam' | 'rosa' | CivicItem | 'umbrella';

/** `step` indexes VISIT_ORDER; past the end means the visit is done. */
export interface CivicState {
  step: number;
}

export interface CivicTap {
  state: CivicState;
  say: SpeechKey;
  wrong: boolean;
}

export const VISIT_ORDER: readonly CivicItem[] = [
  'backpack',
  'address',
  'straight',
  'left',
  'right',
  'hydrant',
  'cone',
  'radio',
  'truck',
];

export const INITIAL: CivicState = { step: 0 };

const PROMPTS: Record<CivicItem, SpeechKey> = {
  backpack: 'civic_welcome',
  address: 'civic_ask_address',
  straight: 'civic_ask_straight',
  left: 'civic_ask_left',
  right: 'civic_ask_right',
  hydrant: 'civic_rosa_hydrant',
  cone: 'civic_rosa_cone',
  radio: 'civic_rosa_radio',
  truck: 'civic_rosa_truck',
};

export function expectedTarget({ step }: CivicState): CivicItem | null {
  return VISIT_ORDER[step] ?? null;
}

export function promptKey(state: CivicState): SpeechKey {
  const expected = expectedTarget(state);
  return expected === null ? 'civic_done' : PROMPTS[expected];
}

export function reached({ step }: CivicState, target: CivicItem): boolean {
  return VISIT_ORDER.indexOf(target) < step;
}

export function tap(state: CivicState, target: CivicTarget): CivicTap {
  const expected = expectedTarget(state);
  if (target === expected) {
    const next = { step: state.step + 1 };
    return { state: next, say: promptKey(next), wrong: false };
  }
  // The address request names the tag on the backpack: tapping it again is no mistake.
  if (target === 'sam' || target === 'rosa' || (expected === 'address' && target === 'backpack')) {
    return { state, say: promptKey(state), wrong: false };
  }
  return { state, say: `civic_that_${target}`, wrong: expected !== null };
}

/** A double tap must not count as a mistake, nor talk over the final line. */
export function isRepeatTap(
  last: { target: CivicTarget; at: number } | null,
  target: CivicTarget,
  done: boolean,
  now: number,
): boolean {
  return !!last && last.target === target && now - last.at < (done ? 2500 : 700);
}
