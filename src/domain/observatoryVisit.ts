import type { ObservatorySpeechKey } from '../content/speech/observatory';
import { isRepeatTap as isHotelRepeatTap } from './hotelStay';

export type ObservatoryItem = 'seeds' | 'bed' | 'can' | 'plant' | 'telescope' | 'planet' | 'star' | 'chart';
/** The astronomer is the first step; any other time tapping her repeats the request. */
export type ObservatoryTarget = 'astronomer' | ObservatoryItem;

export interface ObservatoryStep {
  target: ObservatoryTarget;
  /** The astronomer's request for this step. */
  say: ObservatorySpeechKey;
}

/** One visit: grow a seed in the greenhouse, then read the sky under the dome. */
export const VISIT_STEPS: readonly ObservatoryStep[] = [
  { target: 'astronomer', say: 'observatory_welcome' },
  { target: 'seeds', say: 'observatory_ask_seeds' },
  { target: 'bed', say: 'observatory_ask_bed' },
  { target: 'can', say: 'observatory_ask_can' },
  { target: 'plant', say: 'observatory_ask_plant' },
  { target: 'telescope', say: 'observatory_ask_telescope' },
  { target: 'planet', say: 'observatory_ask_planet' },
  { target: 'star', say: 'observatory_ask_star' },
  { target: 'chart', say: 'observatory_ask_chart' },
];

/** `step` indexes VISIT_STEPS; past the end means the visit is over. */
export interface ObservatoryState {
  step: number;
}

export interface ObservatoryTap {
  state: ObservatoryState;
  say: ObservatorySpeechKey;
  wrong: boolean;
}

export const INITIAL: ObservatoryState = { step: 0 };

export function expectedTarget({ step }: ObservatoryState): ObservatoryTarget | null {
  return VISIT_STEPS[step]?.target ?? null;
}

export function promptKey({ step }: ObservatoryState): ObservatorySpeechKey {
  return VISIT_STEPS[step]?.say ?? 'observatory_done';
}

/** What the scene shows, derived from the step (indexes of VISIT_STEPS). */
export function progress({ step }: ObservatoryState) {
  return {
    seedInHand: step === 2,
    seedPlanted: step >= 3,
    /** Watering makes the first leaf show. */
    watered: step >= 4,
    /** Touching the leaf ("It will grow") makes the plant taller. */
    grown: step >= 5,
    telescopeAimed: step >= 6,
    planetFound: step >= 7,
    starFound: step >= 8,
    /** The Baeuda Constellation appears on the chart. */
    constellationShown: step >= VISIT_STEPS.length,
  };
}

export function tap(state: ObservatoryState, target: ObservatoryTarget): ObservatoryTap {
  const current = VISIT_STEPS[state.step];
  // The pot stands in the garden bed, so planting in either one counts.
  if (target === current?.target || (current?.target === 'bed' && target === 'plant')) {
    const next = { step: state.step + 1 };
    return { state: next, say: promptKey(next), wrong: false };
  }
  // The astronomer repeats the request; after the end, the closing line.
  if (target === 'astronomer') return { state, say: promptKey(state), wrong: false };
  return { state, say: `observatory_that_${target}`, wrong: current !== undefined };
}

/** Same double tap rule as the hotel, whose function only compares the values it receives. */
export const isRepeatTap = isHotelRepeatTap as unknown as (
  last: { target: ObservatoryTarget; at: number } | null,
  target: ObservatoryTarget,
  done: boolean,
  now: number,
) => boolean;
