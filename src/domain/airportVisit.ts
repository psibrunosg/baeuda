import type { AirportSpeechKey } from '../content/speech/airport';

export type AirportItem = 'checkin' | 'scale' | 'window' | 'aisle' | 'security' | 'gate' | 'chairs';
export type AirportTarget = 'attendant' | AirportItem;

export interface AirportStep {
  target: AirportItem;
  /** The attendant's request for this step. */
  say: AirportSpeechKey;
  /** Object tied to the request: tapping it repeats the request and is no mistake. */
  also?: AirportItem;
}

/** Passport, luggage, seat, security, gate. The aisle seat is the wrong answer to the seat request. */
export const VISIT_STEPS: readonly AirportStep[] = [
  { target: 'checkin', say: 'airport_welcome' },
  { target: 'scale', say: 'airport_ask_luggage', also: 'checkin' },
  { target: 'window', say: 'airport_ask_seat' },
  { target: 'security', say: 'airport_ask_security' },
  { target: 'gate', say: 'airport_ask_gate', also: 'security' },
];

/** `step` indexes VISIT_STEPS; past the end means the visit is done. */
export interface AirportState {
  step: number;
}

export interface AirportTap {
  state: AirportState;
  say: AirportSpeechKey;
  wrong: boolean;
}

export const INITIAL: AirportState = { step: 0 };

/** The boarding pass is the backpack reward of the visit. */
export const AIRPORT_REWARD_ID = 'boarding_pass';

export function expectedTarget({ step }: AirportState): AirportItem | null {
  return VISIT_STEPS[step]?.target ?? null;
}

export function promptKey({ step }: AirportState): AirportSpeechKey {
  return VISIT_STEPS[step]?.say ?? 'airport_done';
}

/** What the scene shows, derived from the step (indexes of VISIT_STEPS). */
export function journey({ step }: AirportState) {
  return {
    /** The suitcase rides the belt away. */
    bagOnBelt: step >= 2,
    /** Seat chosen: the boarding pass is printed. */
    passIssued: step >= 3,
    /** The gate board turns to BOARDING. */
    gateOpen: step >= 4,
  };
}

export function tap(state: AirportState, target: AirportTarget): AirportTap {
  const current = VISIT_STEPS[state.step];
  if (target === current?.target) {
    const next = { step: state.step + 1 };
    return { state: next, say: promptKey(next), wrong: false };
  }
  if (target === 'attendant' || target === current?.also) {
    return { state, say: promptKey(state), wrong: false };
  }
  return { state, say: `airport_that_${target}`, wrong: current !== undefined };
}

/** A double tap must not count as a mistake, nor talk over the final "great job". */
export function isRepeatTap(
  last: { target: AirportTarget; at: number } | null,
  target: AirportTarget,
  done: boolean,
  now: number,
): boolean {
  return last?.target === target && now - last.at < (done ? 2500 : 700);
}
