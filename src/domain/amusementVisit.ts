import type { AmusementSpeechKey } from '../content/speech/amusement';

export type AmusementItem = 'ticket' | 'wheel' | 'carousel' | 'rings' | 'icecream';
/** The two answers to "scared or excited?": the second is only recast. */
export type AmusementCard = 'excited' | 'scared';
export type AmusementPerson = 'operator' | 'friend';
export type AmusementTarget = AmusementPerson | AmusementItem | AmusementCard;

export interface AmusementStep {
  target: AmusementTarget;
  /** What is said when this step starts (it also answers the step before). */
  say: AmusementSpeechKey;
}

/** Joe opens the day; ticket, Ferris wheel, carousel, a feeling, the ring toss, ice cream, then Lia asks to ride. */
export const PIER_STEPS: readonly AmusementStep[] = [
  { target: 'operator', say: 'pier_welcome' },
  { target: 'ticket', say: 'pier_ask_ticket' },
  { target: 'wheel', say: 'pier_ask_wheel' },
  { target: 'carousel', say: 'pier_ask_carousel' },
  { target: 'excited', say: 'pier_ask_feel' },
  { target: 'rings', say: 'pier_ask_rings' },
  { target: 'icecream', say: 'pier_ask_icecream' },
  { target: 'friend', say: 'pier_ask_friend' },
];

/** `step` indexes PIER_STEPS; past the end means the day is done. */
export interface AmusementState {
  step: number;
}

export interface AmusementTap {
  state: AmusementState;
  say: AmusementSpeechKey;
  wrong: boolean;
}

export const INITIAL: AmusementState = { step: 0 };

export function expectedTarget({ step }: AmusementState): AmusementTarget | null {
  return PIER_STEPS[step]?.target ?? null;
}

export const isDone = (state: AmusementState): boolean => expectedTarget(state) === null;

export function promptKey({ step }: AmusementState): AmusementSpeechKey {
  return PIER_STEPS[step]?.say ?? 'pier_done';
}

/** Every target that moves the day on from here (one at a time). */
export function validTargets(state: AmusementState): readonly AmusementTarget[] {
  const target = expectedTarget(state);
  return target ? [target] : [];
}

/** Whether the learner already went past the step of `target` (the ticket is bought, the prize won...). */
export function hasDone(state: AmusementState, target: AmusementTarget): boolean {
  const i = PIER_STEPS.findIndex((s) => s.target === target);
  return i >= 0 && i < state.step;
}

/** Lia voices these (scripts/generate_audio.py); Joe every other line. */
export const isLiaLine = (key: AmusementSpeechKey): boolean => /^pier_(done|lia_bye)$/.test(key);

export function tap(state: AmusementState, target: AmusementTarget): AmusementTap {
  const current = expectedTarget(state);
  const stay = (say: AmusementSpeechKey, wrong = false): AmusementTap => ({ state, say, wrong });
  if (target === current) {
    const next = { step: state.step + 1 };
    return { state: next, say: promptKey(next), wrong: false };
  }
  // Talking to someone is never a mistake: Joe repeats the task, Lia says what she is.
  if (target === 'operator') return stay(current ? promptKey(state) : 'pier_joe_bye');
  if (target === 'friend') return stay(current ? 'pier_that_friend' : 'pier_lia_bye');
  // Scared is a fine feeling: a recast, not a scolding, and the carousel stays gentle.
  if (current === 'excited' && target === 'scared') return stay('pier_recast', true);
  const say: AmusementSpeechKey = target === 'excited' || target === 'scared' ? 'pier_that_card' : `pier_that_${target}`;
  return stay(say, current !== null);
}

/** A double tap must not count as a mistake, nor talk over the final line. */
export function isRepeatTap(
  last: { target: AmusementTarget; at: number } | null,
  target: AmusementTarget,
  done: boolean,
  now: number,
): boolean {
  return last?.target === target && now - last.at < (done ? 2500 : 700);
}
