import type { EcoParkSpeechKey } from '../content/speech/ecoPark';

export type EcoBin = 'paper' | 'plastic' | 'glass' | 'organic';
export type EcoItem = EcoBin | 'turbine' | 'panel' | 'garden' | 'can' | 'composter';
export type EcoTarget = 'educator' | EcoItem;

export interface EcoStep {
  /** Any of these finishes the step. */
  accept: readonly EcoTarget[];
  /** The educator's request for this step (it also praises the step before). */
  say: EcoParkSpeechKey;
}

/** Talk, sort four pieces of waste, touch clean energy, water the garden. */
export const ECO_STEPS: readonly EcoStep[] = [
  { accept: ['educator'], say: 'eco_welcome' },
  { accept: ['paper'], say: 'eco_ask_paper' },
  { accept: ['plastic'], say: 'eco_ask_plastic' },
  { accept: ['glass'], say: 'eco_ask_glass' },
  { accept: ['organic'], say: 'eco_ask_organic' },
  { accept: ['turbine', 'panel'], say: 'eco_ask_energy' },
  { accept: ['garden', 'can'], say: 'eco_ask_water' },
];

/** `step` indexes ECO_STEPS; past the end means the visit is done. */
export interface EcoState {
  step: number;
}

export interface EcoTap {
  state: EcoState;
  say: EcoParkSpeechKey;
  wrong: boolean;
}

export const INITIAL: EcoState = { step: 0 };

export const ECO_REWARD_ID = 'seedling';

export function expectedTarget({ step }: EcoState): EcoTarget | null {
  return ECO_STEPS[step]?.accept[0] ?? null;
}

export function promptKey({ step }: EcoState): EcoParkSpeechKey {
  return ECO_STEPS[step]?.say ?? 'eco_park_done';
}

/** The piece of waste waiting to be sorted, named after its bin. */
export function currentWaste(state: EcoState): EcoBin | null {
  const target = expectedTarget(state);
  return target === 'paper' || target === 'plastic' || target === 'glass' || target === 'organic' ? target : null;
}

export function tap(state: EcoState, target: EcoTarget): EcoTap {
  const current = ECO_STEPS[state.step];
  if (current?.accept.includes(target)) {
    const next = { step: state.step + 1 };
    // each source of energy has its own "if" sentence
    const say = target === 'turbine' ? 'eco_wind' : target === 'panel' ? 'eco_sun' : promptKey(next);
    return { state: next, say, wrong: false };
  }
  if (target === 'educator') return { state, say: promptKey(state), wrong: false };
  return { state, say: `eco_that_${target}`, wrong: current !== undefined };
}

/** A double tap must not count as a mistake, nor talk over the final "great job". */
export function isRepeatTap(
  last: { target: EcoTarget; at: number } | null,
  target: EcoTarget,
  done: boolean,
  now: number,
): boolean {
  return last?.target === target && now - last.at < (done ? 2500 : 700);
}
