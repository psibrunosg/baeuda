import type { WinterSpeechKey } from '../content/speech/winterVillage';

export type WinterItem = 'snowman' | 'gloves' | 'skates' | 'cocoa';
/** Things to look at that are not asked for: a wrong tap says what they are. */
export type WinterScenery = 'sled' | 'lake';
export type WinterTarget = 'host' | WinterItem | WinterScenery;

export interface WinterStep {
  target: WinterTarget;
  /** What is said when this step starts (it also answers the step before). */
  say: WinterSpeechKey;
}

/** Meet Greta, then find the snowman, the gloves, the skates and the hot chocolate. */
export const WINTER_STEPS: readonly WinterStep[] = [
  { target: 'host', say: 'winter_welcome' },
  { target: 'snowman', say: 'winter_ask_snowman' },
  { target: 'gloves', say: 'winter_ask_gloves' },
  { target: 'skates', say: 'winter_ask_skates' },
  { target: 'cocoa', say: 'winter_ask_cocoa' },
];

/** `step` indexes WINTER_STEPS; past the end means the visit is done. */
export interface WinterState {
  step: number;
}

export interface WinterTap {
  state: WinterState;
  say: WinterSpeechKey;
  wrong: boolean;
}

export const INITIAL: WinterState = { step: 0 };

export function expectedTarget({ step }: WinterState): WinterTarget | null {
  return WINTER_STEPS[step]?.target ?? null;
}

export const isDone = (state: WinterState): boolean => expectedTarget(state) === null;

export function promptKey({ step }: WinterState): WinterSpeechKey {
  return WINTER_STEPS[step]?.say ?? 'winter_done';
}

/** Every target that moves the visit on from here (one at a time). */
export function validTargets(state: WinterState): readonly WinterTarget[] {
  const target = expectedTarget(state);
  return target ? [target] : [];
}

/** Whether the learner already went past the step of `target` (the gloves are found, the cocoa is drunk...). */
export function hasDone(state: WinterState, target: WinterTarget): boolean {
  const i = WINTER_STEPS.findIndex((s) => s.target === target);
  return i >= 0 && i < state.step;
}

export function tap(state: WinterState, target: WinterTarget): WinterTap {
  const current = expectedTarget(state);
  if (target === current) {
    const next = { step: state.step + 1 };
    return { state: next, say: promptKey(next), wrong: false };
  }
  // Talking to Greta is never a mistake: she repeats the task, or says goodbye.
  if (target === 'host') return { state, say: current ? promptKey(state) : 'winter_host_bye', wrong: false };
  return { state, say: `winter_that_${target}`, wrong: current !== null };
}

/**
 * A double tap must not count as a mistake, nor talk over the final line: once the visit is done,
 * any tap within 2.5 s of the last one (the one that finished it, say a tap on Greta) is ignored.
 */
export function isRepeatTap(
  last: { target: WinterTarget; at: number } | null,
  target: WinterTarget,
  done: boolean,
  now: number,
): boolean {
  if (!last) return false;
  return done ? now - last.at < 2500 : last.target === target && now - last.at < 700;
}
