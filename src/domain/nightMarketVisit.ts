import type { NightMarketSpeechKey } from '../content/speech/nightMarket';

export type NightMarketTruck = 'taco' | 'noodles' | 'waffle';
/** The cards: only "mild" answers Luis (spicy is recast), "ask" is Sam's question. */
export type NightMarketCard = 'mild' | 'spicy' | 'ask';
export type NightMarketItem = 'bag' | 'berry';
export type NightMarketTarget = 'mia' | NightMarketTruck | NightMarketCard | NightMarketItem;

export interface NightMarketStep {
  target: NightMarketTarget;
  /** What is said when this step starts (it also answers the step before). */
  say: NightMarketSpeechKey;
}

/** Mia opens the evening; taco truck, the mild sauce, noodle truck, the bag, waffle truck, the question, the waffle, Mia. */
export const NIGHT_STEPS: readonly NightMarketStep[] = [
  { target: 'mia', say: 'night_mia_welcome' },
  { target: 'taco', say: 'night_mia_ask_taco' },
  { target: 'mild', say: 'night_luis_ask_sauce' },
  { target: 'noodles', say: 'night_luis_give' },
  { target: 'bag', say: 'night_mei_ask' },
  { target: 'waffle', say: 'night_mei_give' },
  { target: 'ask', say: 'night_sam_ask' },
  { target: 'berry', say: 'night_sam_recommend' },
  { target: 'mia', say: 'night_sam_give' },
];

/** `step` indexes NIGHT_STEPS; past the end means the evening is done. */
export interface NightMarketState {
  step: number;
}

export interface NightMarketTap {
  state: NightMarketState;
  say: NightMarketSpeechKey;
  wrong: boolean;
}

export const INITIAL: NightMarketState = { step: 0 };

export function expectedTarget({ step }: NightMarketState): NightMarketTarget | null {
  return NIGHT_STEPS[step]?.target ?? null;
}

export const isDone = (state: NightMarketState): boolean => expectedTarget(state) === null;

export function promptKey({ step }: NightMarketState): NightMarketSpeechKey {
  return NIGHT_STEPS[step]?.say ?? 'night_mia_done';
}

/** Every target that moves the evening on from here (one at a time). */
export function validTargets(state: NightMarketState): readonly NightMarketTarget[] {
  const target = expectedTarget(state);
  return target ? [target] : [];
}

/**
 * Whether the learner already went past the step of `target` (the taco is served, the bag is packed...).
 * Mia opens and closes the evening, so she counts as done only at the end.
 */
export function hasDone(state: NightMarketState, target: NightMarketTarget): boolean {
  if (target === 'mia') return isDone(state);
  const i = NIGHT_STEPS.findIndex((s) => s.target === target);
  return i >= 0 && i < state.step;
}

export type NightMarketSpeaker = 'mia' | 'luis' | 'mei' | 'sam';

/** Who says the line (scripts/generate_audio.py gives each one a voice). The "that is..." lines are Mia's. */
export function speakerOf(key: NightMarketSpeechKey): NightMarketSpeaker {
  const named = /^night_(luis|mei|sam)_/.exec(key)?.[1];
  return (named as NightMarketSpeaker | undefined) ?? 'mia';
}

export function tap(state: NightMarketState, target: NightMarketTarget): NightMarketTap {
  const current = expectedTarget(state);
  const stay = (say: NightMarketSpeechKey, wrong = false): NightMarketTap => ({ state, say, wrong });
  if (target === current) {
    const next = { step: state.step + 1 };
    return { state: next, say: promptKey(next), wrong: false };
  }
  // Talking to Mia is never a mistake: she repeats the task, or says goodbye.
  if (target === 'mia') return stay(current ? promptKey(state) : 'night_mia_bye');
  // Mia cannot eat spicy food: a recast, not a scolding.
  if (current === 'mild' && target === 'spicy') return stay('night_luis_recast', true);
  const say: NightMarketSpeechKey = target === 'mild' || target === 'spicy' || target === 'ask' ? 'night_that_card' : `night_that_${target}`;
  return stay(say, current !== null);
}

/** A double tap must not count as a mistake, nor talk over the final line. */
export function isRepeatTap(
  last: { target: NightMarketTarget; at: number } | null,
  target: NightMarketTarget,
  done: boolean,
  now: number,
): boolean {
  return last?.target === target && now - last.at < (done ? 2500 : 700);
}
