import type { CavernSpeechKey } from '../content/speech/cavern';

export type CavernItem = 'lantern' | 'blue' | 'purple' | 'green' | 'red' | 'echo';
/** The geologist is never a step: tapping her repeats the request. */
export type CavernTarget = 'geologist' | CavernItem;
export type VoiceOutcome = 'detected' | 'unavailable' | 'timeout';

export const CAVERN_CONCEPTS = [
  'dark', 'light', 'shine', 'glow', 'blue', 'green', 'purple', 'red', 'under', 'behind', 'inside', 'across', 'echo',
] as const;

export const CAVERN_STEPS: readonly { target: CavernItem; say: CavernSpeechKey }[] = [
  { target: 'lantern', say: 'cavern_welcome' },
  { target: 'blue', say: 'cavern_ask_blue' },
  { target: 'purple', say: 'cavern_ask_purple' },
  { target: 'green', say: 'cavern_ask_green' },
  { target: 'red', say: 'cavern_ask_red' },
  { target: 'echo', say: 'cavern_ask_echo' },
];

/** `step` indexes CAVERN_STEPS (past the end is done); `tried` means the microphone was already offered. */
export interface CavernState {
  step: number;
  tried?: boolean;
}

export interface CavernTap {
  state: CavernState;
  /** null: stay silent, the microphone is about to listen. */
  say: CavernSpeechKey | null;
  wrong: boolean;
  listen: boolean;
}

export const INITIAL: CavernState = { step: 0 };

export const expectedTarget = ({ step }: CavernState): CavernItem | undefined => CAVERN_STEPS[step]?.target;
export const isDone = ({ step }: CavernState) => step >= CAVERN_STEPS.length;
export const promptKey = ({ step }: CavernState): CavernSpeechKey => CAVERN_STEPS[step]?.say ?? 'cavern_done';

const next = ({ step }: CavernState): CavernState => ({ step: step + 1 });

/** `crossed`: the learner stands north of the river, which the red crystal asks for. */
export function tap(state: CavernState, target: CavernTarget, crossed: boolean): CavernTap {
  const quiet = { state, wrong: false, listen: false };
  if (target === 'geologist') return { ...quiet, say: promptKey(state) };
  if (target !== expectedTarget(state)) return { ...quiet, say: `cavern_about_${target}`, wrong: !isDone(state) };
  if (target === 'red' && !crossed) return { ...quiet, say: promptKey(state) };
  if (target === 'echo') {
    // The first tap listens; a second one finishes without voice: the microphone is never required.
    if (!state.tried) return { ...quiet, state: { ...state, tried: true }, say: null, listen: true };
    return { ...quiet, state: next(state), say: 'cavern_echo' };
  }
  const after = next(state);
  return { ...quiet, state: after, say: promptKey(after) };
}

/** What the microphone reports: only silence keeps the step open, repeating the request. */
export function voiceResult(state: CavernState, outcome: VoiceOutcome): { state: CavernState; say: CavernSpeechKey } {
  if (expectedTarget(state) !== 'echo' || outcome === 'timeout') return { state, say: promptKey(state) };
  return { state: next(state), say: 'cavern_echo' };
}

/** A double tap must not count as a mistake, skip the microphone, nor talk over the final line. */
export function isRepeatTap(
  last: { target: CavernTarget; at: number } | null,
  target: CavernTarget,
  state: CavernState,
  now: number,
): boolean {
  const slow = isDone(state) || (target === 'echo' && state.tried);
  return last?.target === target && now - last.at < (slow ? 2500 : 700);
}
