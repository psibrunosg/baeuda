import type { HospitalSpeechKey } from '../content/speech/hospital';

export type HospitalItem = 'thermometer' | 'head' | 'stethoscope' | 'stomach' | 'arm' | 'water' | 'bed';
/** The doctor is never a step: tapping her repeats what she asked for. */
export type HospitalTarget = 'doctor' | HospitalItem;

export interface HospitalStep {
  target: HospitalItem;
  /** The doctor's request for this step. */
  say: HospitalSpeechKey;
}

/** The consultation, west to east: fever, then the body parts, then the advice (water, rest). */
export const VISIT_STEPS: readonly HospitalStep[] = [
  { target: 'thermometer', say: 'hospital_welcome' },
  { target: 'head', say: 'hospital_ask_head' },
  { target: 'stethoscope', say: 'hospital_ask_cough' },
  { target: 'stomach', say: 'hospital_ask_stomach' },
  { target: 'arm', say: 'hospital_ask_arm' },
  { target: 'water', say: 'hospital_ask_water' },
  { target: 'bed', say: 'hospital_ask_rest' },
];

/** `step` indexes VISIT_STEPS; past the end means the visit is done. */
export interface HospitalState {
  step: number;
}

export interface HospitalTap {
  state: HospitalState;
  say: HospitalSpeechKey;
  wrong: boolean;
}

export const INITIAL: HospitalState = { step: 0 };

export function expectedTarget({ step }: HospitalState): HospitalItem | null {
  return VISIT_STEPS[step]?.target ?? null;
}

export function promptKey({ step }: HospitalState): HospitalSpeechKey {
  return VISIT_STEPS[step]?.say ?? 'hospital_done';
}

/** What the scene shows, derived from the step (indexes of VISIT_STEPS). */
export function progress({ step }: HospitalState) {
  return {
    /** The thermometer is read (it shows the fever). */
    checked: step >= 1,
    /** The water is poured for the patient. */
    watered: step >= 6,
    /** The patient is resting: the visit is over. */
    rested: step >= VISIT_STEPS.length,
  };
}

export function tap(state: HospitalState, target: HospitalTarget): HospitalTap {
  const current = VISIT_STEPS[state.step];
  if (target === current?.target) {
    const next = { step: state.step + 1 };
    return { state: next, say: promptKey(next), wrong: false };
  }
  // The doctor repeats the request; after the end, the closing line.
  if (target === 'doctor') return { state, say: promptKey(state), wrong: false };
  return { state, say: `hospital_that_${target}`, wrong: current !== undefined };
}

/** A double tap must not count as a mistake, nor talk over the final line. */
export function isRepeatTap(
  last: { target: HospitalTarget; at: number } | null,
  target: HospitalTarget,
  done: boolean,
  now: number,
): boolean {
  return last?.target === target && now - last.at < (done ? 2500 : 700);
}
