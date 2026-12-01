import type { SpeechKey } from './types';

export type StationItem =
  | 'tickets'
  | 'suitcase'
  | 'departures'
  | 'clock'
  | 'arrivals'
  | 'platform1'
  | 'platform2'
  | 'train'
  | 'bench';
export type StationTarget = 'stationmaster' | StationItem;

export interface StationStep {
  target: StationItem;
  /** The stationmaster's request for this step. */
  say: SpeechKey;
  /** Object tied to the request: tapping it repeats the request and is no mistake. */
  also?: StationItem;
}

export const VISIT_STEPS: readonly StationStep[] = [
  { target: 'tickets', say: 'station_welcome' },
  { target: 'suitcase', say: 'station_ask_suitcase' },
  { target: 'departures', say: 'station_ask_departures', also: 'train' },
  { target: 'clock', say: 'station_ask_clock', also: 'departures' },
  { target: 'arrivals', say: 'station_ask_arrivals', also: 'train' },
  { target: 'platform2', say: 'station_ask_platform', also: 'arrivals' },
  { target: 'train', say: 'station_ask_train', also: 'platform2' },
];

/** `step` indexes VISIT_STEPS; past the end means the visit is done. */
export interface StationState {
  step: number;
}

export interface StationTap {
  state: StationState;
  say: SpeechKey;
  wrong: boolean;
}

export const INITIAL: StationState = { step: 0 };

export function expectedTarget({ step }: StationState): StationItem | null {
  return VISIT_STEPS[step]?.target ?? null;
}

export function promptKey({ step }: StationState): SpeechKey {
  return VISIT_STEPS[step]?.say ?? 'station_done';
}

/** What the scene shows, derived from the step (indexes of VISIT_STEPS). */
export function journey({ step }: StationState) {
  return {
    /** Gone from the ticket counter. */
    ticketTaken: step >= 1,
    /** Gone from the platform floor. */
    suitcaseTaken: step >= 2,
    /** The train pulls in at platform two. */
    trainArrived: step >= 6,
  };
}

export function tap(state: StationState, target: StationTarget): StationTap {
  const current = VISIT_STEPS[state.step];
  if (target === current?.target) {
    const next = { step: state.step + 1 };
    return { state: next, say: promptKey(next), wrong: false };
  }
  // Ticket and suitcase were collected: naming an empty spot would only confuse.
  const { ticketTaken, suitcaseTaken } = journey(state);
  const empty = (target === 'tickets' && ticketTaken) || (target === 'suitcase' && suitcaseTaken);
  if (target === 'stationmaster' || target === current?.also || empty) {
    return { state, say: promptKey(state), wrong: false };
  }
  return { state, say: `station_that_${target}`, wrong: current !== undefined };
}

/** A double tap must not count as a mistake, nor talk over the final "great job". */
export function isRepeatTap(
  last: { target: StationTarget; at: number } | null,
  target: StationTarget,
  done: boolean,
  now: number,
): boolean {
  return last?.target === target && now - last.at < (done ? 2500 : 700);
}
