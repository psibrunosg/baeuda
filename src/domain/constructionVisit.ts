import type { SpeechKey } from './types';

export type ConstructionItem = 'helmet' | 'stone' | 'bricks' | 'wall' | 'tape' | 'wood' | 'hammer' | 'saw';
export type ConstructionTarget = 'foreman' | ConstructionItem;

export interface ConstructionStep {
  target: ConstructionItem;
  /** The foreman's request for this step. */
  say: SpeechKey;
  /** Object tied to the request: tapping it repeats the request and is no mistake. */
  also?: ConstructionItem;
}

export const VISIT_STEPS: readonly ConstructionStep[] = [
  { target: 'helmet', say: 'buildsite_welcome' },
  { target: 'stone', say: 'buildsite_ask_stone' },
  { target: 'bricks', say: 'buildsite_ask_brick' },
  { target: 'wall', say: 'buildsite_ask_build', also: 'bricks' },
  { target: 'tape', say: 'buildsite_ask_measure', also: 'wall' },
  { target: 'wood', say: 'buildsite_ask_wood', also: 'wall' },
  { target: 'hammer', say: 'buildsite_ask_hammer', also: 'wood' },
];

/** `step` indexes VISIT_STEPS; past the end means the visit is done. */
export interface ConstructionState {
  step: number;
}

export interface ConstructionTap {
  state: ConstructionState;
  say: SpeechKey;
  wrong: boolean;
}

export const INITIAL: ConstructionState = { step: 0 };

export function expectedTarget({ step }: ConstructionState): ConstructionItem | null {
  return VISIT_STEPS[step]?.target ?? null;
}

export function promptKey({ step }: ConstructionState): SpeechKey {
  return VISIT_STEPS[step]?.say ?? 'buildsite_done';
}

/** What the scene shows, derived from the step (indexes of VISIT_STEPS). */
export function workshop({ step }: ConstructionState) {
  return {
    /** Off its hook. */
    helmetTaken: step >= 1,
    /** At the foot of the wall. */
    stonePlaced: step >= 2,
    /** Up from the pile, waiting to go on the wall. */
    brickTaken: step >= 3,
    /** The wall has one more course. */
    built: step >= 4,
    /** The tape stands stretched beside the wall. */
    measured: step >= 5,
    /** The board lies on top of the wall. */
    woodPlaced: step >= 6,
    /** The hammer hits the board: the job is done. */
    hammering: step >= VISIT_STEPS.length,
  };
}

export function tap(state: ConstructionState, target: ConstructionTarget): ConstructionTap {
  const current = VISIT_STEPS[state.step];
  if (target === current?.target) {
    const next = { step: state.step + 1 };
    return { state: next, say: promptKey(next), wrong: false };
  }
  // The wood is on the wall by then ("Hit the wood"), so a tap on it lands on the wall.
  const woodOnWall = target === 'wall' && current?.target === 'hammer';
  // Helmet, tape and hammer leave their place: naming an empty spot would only confuse.
  const { helmetTaken, measured, hammering } = workshop(state);
  const empty =
    (target === 'helmet' && helmetTaken) || (target === 'tape' && measured) || (target === 'hammer' && hammering);
  if (target === 'foreman' || target === current?.also || woodOnWall || empty) {
    return { state, say: promptKey(state), wrong: false };
  }
  return { state, say: `buildsite_that_${target}`, wrong: current !== undefined };
}

/** A double tap must not count as a mistake, nor talk over the final "great job". */
export function isRepeatTap(
  last: { target: ConstructionTarget; at: number } | null,
  target: ConstructionTarget,
  done: boolean,
  now: number,
): boolean {
  return last?.target === target && now - last.at < (done ? 2500 : 700);
}
