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

export type StationAmenity =
  | 'turnstile'
  | 'kiosk'
  | 'locker'
  | 'trolley'
  | 'map'
  | 'vending'
  | 'newsstand'
  | 'cafe_cart';
export type StationConcourseTarget = 'traveler' | StationAmenity;
export type StationAnyTarget = StationTarget | StationConcourseTarget;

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

export interface ConcourseStep {
  target: StationAmenity;
  say: SpeechKey;
}

export const CONCOURSE_STEPS: readonly ConcourseStep[] = [
  { target: 'map', say: 'station_claire_start' },
  { target: 'locker', say: 'station_claire_locker' },
  { target: 'vending', say: 'station_claire_vending' },
  { target: 'cafe_cart', say: 'station_claire_cafe' },
];

const AMENITY_LINES: Record<StationAmenity, readonly [SpeechKey, SpeechKey]> = {
  turnstile: ['station_use_turnstile', 'station_use_turnstile_open'],
  kiosk: ['station_use_kiosk', 'station_use_kiosk_done'],
  locker: ['station_use_locker', 'station_use_locker_locked'],
  trolley: ['station_use_trolley', 'station_use_trolley_tag'],
  map: ['station_use_map', 'station_use_map_detail'],
  vending: ['station_use_vending', 'station_use_vending_full'],
  newsstand: ['station_use_newsstand', 'station_use_newsstand_card'],
  cafe_cart: ['station_use_cafe', 'station_use_cafe_enjoy'],
};

/** `step` indexes VISIT_STEPS; past the end means the visit is done. */
export interface StationState {
  step: number;
}

export interface ConcourseState {
  /** Null until the learner speaks to Claire; 0..CONCOURSE_STEPS.length once active. */
  errandStep: number | null;
  uses: Readonly<Record<StationAmenity, number>>;
}

export interface StationTap {
  state: StationState;
  say: SpeechKey;
  wrong: boolean;
}

export interface ConcourseTap {
  state: ConcourseState;
  say: SpeechKey;
  completedErrand: boolean;
  claireSpoke: boolean;
}

export const INITIAL: StationState = { step: 0 };

export const INITIAL_CONCOURSE: ConcourseState = {
  errandStep: null,
  uses: {
    turnstile: 0,
    kiosk: 0,
    locker: 0,
    trolley: 0,
    map: 0,
    vending: 0,
    newsstand: 0,
    cafe_cart: 0,
  },
};

export function expectedTarget({ step }: StationState): StationItem | null {
  return VISIT_STEPS[step]?.target ?? null;
}

export function expectedConcourseTarget({ errandStep }: ConcourseState): StationAmenity | null {
  if (errandStep === null) return null;
  return CONCOURSE_STEPS[errandStep]?.target ?? null;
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

/** Mechanical 3D states of the concourse amenities, derived from pure usage counts. */
export function concourseProps({ uses }: ConcourseState) {
  return {
    gateOpen: uses.turnstile > 0,
    passPrinted: uses.kiosk > 0,
    lockerOpen: uses.locker % 2 === 1,
    trolleyRock: uses.trolley,
    mapLit: uses.map > 0,
    bottleDispensed: uses.vending > 0,
    rackTurns: uses.newsstand,
    coffeeServed: uses.cafe_cart > 0,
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

export function tapConcourse(state: ConcourseState, target: StationConcourseTarget): ConcourseTap {
  if (target === 'traveler') {
    if (state.errandStep === null) {
      return {
        state: { ...state, errandStep: 0 },
        say: CONCOURSE_STEPS[0].say,
        completedErrand: false,
        claireSpoke: true,
      };
    }
    const active = CONCOURSE_STEPS[state.errandStep];
    return {
      state,
      say: active ? active.say : 'station_claire_done',
      completedErrand: false,
      claireSpoke: true,
    };
  }

  const prevUses = state.uses[target];
  const nextUses = { ...state.uses, [target]: prevUses + 1 };
  const active = state.errandStep !== null ? CONCOURSE_STEPS[state.errandStep] : undefined;

  if (active && active.target === target) {
    const nextStep = (state.errandStep ?? 0) + 1;
    const nextPrompt = CONCOURSE_STEPS[nextStep]?.say ?? 'station_claire_done';
    return {
      state: { errandStep: nextStep, uses: nextUses },
      say: nextPrompt,
      completedErrand: nextStep === CONCOURSE_STEPS.length,
      claireSpoke: true,
    };
  }

  const pair = AMENITY_LINES[target];
  return {
    state: { ...state, uses: nextUses },
    say: pair[prevUses % 2],
    completedErrand: false,
    claireSpoke: false,
  };
}

/** A double tap must not count as a mistake, nor talk over the final "great job". */
export function isRepeatTap(
  last: { target: StationAnyTarget; at: number } | null,
  target: StationAnyTarget,
  done: boolean,
  now: number,
): boolean {
  return last?.target === target && now - last.at < (done ? 2500 : 700);
}
