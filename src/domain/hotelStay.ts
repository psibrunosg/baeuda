import type { HotelSpeechKey } from '../content/speech/hotel';

export type HotelItem = 'bell' | 'key' | 'elevator' | 'lamp' | 'suitcase' | 'pillow' | 'phone' | 'towel';
/** The receptionist is a step twice (check in, check out); any other time tapping him repeats the request. */
export type HotelTarget = 'receptionist' | HotelItem;

export interface HotelStep {
  target: HotelTarget;
  /** The receptionist's request for this step. */
  say: HotelSpeechKey;
}

/** One stay: check in at the lobby, use the suite, check out at the lobby. */
export const STAY_STEPS: readonly HotelStep[] = [
  { target: 'bell', say: 'hotel_welcome' },
  { target: 'receptionist', say: 'hotel_ask_checkin' },
  { target: 'key', say: 'hotel_ask_key' },
  { target: 'elevator', say: 'hotel_ask_elevator' },
  { target: 'lamp', say: 'hotel_ask_lamp' },
  { target: 'suitcase', say: 'hotel_ask_suitcase' },
  { target: 'pillow', say: 'hotel_ask_pillow' },
  { target: 'phone', say: 'hotel_ask_phone' },
  { target: 'towel', say: 'hotel_ask_towel' },
  { target: 'receptionist', say: 'hotel_ask_checkout' },
];

/** `step` indexes STAY_STEPS; past the end means the stay is over. */
export interface HotelState {
  step: number;
}

export interface HotelTap {
  state: HotelState;
  say: HotelSpeechKey;
  wrong: boolean;
}

export const INITIAL: HotelState = { step: 0 };

export function expectedTarget({ step }: HotelState): HotelTarget | null {
  return STAY_STEPS[step]?.target ?? null;
}

export function promptKey({ step }: HotelState): HotelSpeechKey {
  return STAY_STEPS[step]?.say ?? 'hotel_done';
}

/** What the scene shows, derived from the step (indexes of STAY_STEPS). */
export function progress({ step }: HotelState) {
  const done = step >= STAY_STEPS.length;
  return {
    checkedIn: step >= 2,
    /** The room key hangs on the panel until taken, and again after check out. */
    keyOnPanel: step < 3 || done,
    elevatorOpen: step >= 4,
    lampOn: step >= 5,
    suitcaseOpen: step >= 6,
    pillowReady: step >= 7,
    /** The call is made: the handset is up and a fresh towel waits on the shelf. */
    towelHere: step === 8,
  };
}

export function tap(state: HotelState, target: HotelTarget): HotelTap {
  const current = STAY_STEPS[state.step];
  if (target === current?.target) {
    const next = { step: state.step + 1 };
    return { state: next, say: promptKey(next), wrong: false };
  }
  // The receptionist repeats the request; after the end, the closing line.
  if (target === 'receptionist') return { state, say: promptKey(state), wrong: false };
  return { state, say: `hotel_that_${target}`, wrong: current !== undefined };
}

/** A double tap must not count as a mistake, nor talk over the final line. */
export function isRepeatTap(
  last: { target: HotelTarget; at: number } | null,
  target: HotelTarget,
  done: boolean,
  now: number,
): boolean {
  return last?.target === target && now - last.at < (done ? 2500 : 700);
}
