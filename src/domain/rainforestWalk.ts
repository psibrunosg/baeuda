import type { RainforestSpeechKey } from '../content/speech/rainforest';

export type RainforestItem = 'binoculars' | 'toucan' | 'tree' | 'climate' | 'monkey' | 'stump';
export type RainforestTarget = 'guide' | RainforestItem;

export interface RainforestStep {
  target: RainforestTarget;
  /** The researcher's request for this step (it also praises the step before). */
  say: RainforestSpeechKey;
}

/** Look for species, find oxygen and climate, then an endangered animal and why: "because of". */
export const RAINFOREST_STEPS: readonly RainforestStep[] = [
  { target: 'guide', say: 'rainforest_welcome' },
  { target: 'binoculars', say: 'rainforest_ask_binoculars' },
  { target: 'toucan', say: 'rainforest_ask_species' },
  { target: 'tree', say: 'rainforest_ask_oxygen' },
  { target: 'climate', say: 'rainforest_ask_climate' },
  { target: 'monkey', say: 'rainforest_ask_endangered' },
  { target: 'stump', say: 'rainforest_ask_because' },
];

/** `step` indexes RAINFOREST_STEPS; past the end means the walk is done. */
export interface RainforestState {
  step: number;
}

export interface RainforestTap {
  state: RainforestState;
  say: RainforestSpeechKey;
  wrong: boolean;
}

export const INITIAL: RainforestState = { step: 0 };

export const RAINFOREST_REWARD_ID = 'field_binoculars';

export function expectedTarget({ step }: RainforestState): RainforestTarget | null {
  return RAINFOREST_STEPS[step]?.target ?? null;
}

export function promptKey({ step }: RainforestState): RainforestSpeechKey {
  return RAINFOREST_STEPS[step]?.say ?? 'rainforest_done';
}

export const walkDone = (state: RainforestState): boolean => expectedTarget(state) === null;

export function tap(state: RainforestState, target: RainforestTarget): RainforestTap {
  const current = RAINFOREST_STEPS[state.step];
  if (target === current?.target) {
    const next = { step: state.step + 1 };
    return { state: next, say: promptKey(next), wrong: false };
  }
  if (target === 'guide') return { state, say: promptKey(state), wrong: false };
  return { state, say: `rainforest_that_${target}`, wrong: current !== undefined };
}

/** A double tap must not count as a mistake, nor talk over the final line. */
export function isRepeatTap(
  last: { target: RainforestTarget; at: number } | null,
  target: RainforestTarget,
  done: boolean,
  now: number,
): boolean {
  return last?.target === target && now - last.at < (done ? 2500 : 700);
}
