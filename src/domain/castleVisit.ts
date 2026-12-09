import type { CastleSpeechKey } from '../content/speech/castle';

export type CastleItem = 'tower' | 'bridge' | 'stone' | 'king' | 'queen' | 'plaque' | 'well';
export type CastleTarget = 'guide' | CastleItem;

export interface CastleStep {
  target: CastleTarget;
  /** What the guide says when this step starts (it also answers the step before). */
  say: CastleSpeechKey;
}

/** Meet Edwin, then the tower, the bridge, the stone, the king, the queen and the plaque, and back to Edwin. */
export const CASTLE_STEPS: readonly CastleStep[] = [
  { target: 'guide', say: 'castle_welcome' },
  { target: 'tower', say: 'castle_ask_tower' },
  { target: 'bridge', say: 'castle_ask_bridge' },
  { target: 'stone', say: 'castle_ask_stone' },
  { target: 'king', say: 'castle_ask_king' },
  { target: 'queen', say: 'castle_ask_queen' },
  { target: 'plaque', say: 'castle_ask_plaque' },
  { target: 'guide', say: 'castle_ask_finish' },
];

/** `step` indexes CASTLE_STEPS; past the end means the visit is done. */
export interface CastleState {
  step: number;
}

export interface CastleTap {
  state: CastleState;
  say: CastleSpeechKey;
  wrong: boolean;
}

export const INITIAL: CastleState = { step: 0 };

export function expectedTarget({ step }: CastleState): CastleTarget | null {
  return CASTLE_STEPS[step]?.target ?? null;
}

export const isDone = (state: CastleState): boolean => expectedTarget(state) === null;

export function promptKey({ step }: CastleState): CastleSpeechKey {
  return CASTLE_STEPS[step]?.say ?? 'castle_done';
}

/** What the scene shows, derived from the step (each flag turns on once its step is done). */
export function progress({ step }: CastleState) {
  return {
    flagUp: step > 1,
    bridgeDown: step > 2,
    plaqueLit: step > 6,
    finished: step >= CASTLE_STEPS.length,
  };
}

export function tap(state: CastleState, target: CastleTarget): CastleTap {
  const current = expectedTarget(state);
  const stay = (say: CastleSpeechKey, wrong = false): CastleTap => ({ state, say, wrong });
  if (target === current) {
    const next = { step: state.step + 1 };
    return { state: next, say: promptKey(next), wrong: false };
  }
  // Talking to the guide is never a mistake: he repeats the task, or says goodbye once done.
  if (target === 'guide') return stay(current ? promptKey(state) : 'castle_guide_bye');
  if (current === 'king' && target === 'queen') return stay('castle_not_king', true);
  return stay(`castle_that_${target}`, current !== null);
}

/** A double tap must not count as a mistake, nor talk over the final line. */
export function isRepeatTap(
  last: { target: CastleTarget; at: number } | null,
  target: CastleTarget,
  done: boolean,
  now: number,
): boolean {
  return last?.target === target && now - last.at < (done ? 2500 : 700);
}
