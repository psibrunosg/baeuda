import type { MuseumSpeechKey } from '../content/speech/museum';

export type MuseumItem = 'guide' | 'fossil' | 'vase' | 'sea' | 'castle';
/** The curator is never a step: tapping her repeats the request. */
export type MuseumTarget = 'curator' | MuseumItem;

export interface MuseumStep {
  /** Any of these completes the step (the last one is a choice of painting). */
  targets: readonly MuseumItem[];
  say: MuseumSpeechKey;
}

export const VISIT_STEPS: readonly MuseumStep[] = [
  { targets: ['guide'], say: 'museum_welcome' },
  { targets: ['fossil'], say: 'museum_ask_fossil' },
  { targets: ['vase'], say: 'museum_ask_vase' },
  { targets: ['sea'], say: 'museum_ask_sea' },
  { targets: ['castle'], say: 'museum_ask_castle' },
  { targets: ['sea', 'castle'], say: 'museum_ask_favorite' },
];

/** `step` indexes VISIT_STEPS; past the end means the visit is done. */
export interface MuseumState {
  step: number;
}

export interface MuseumTap {
  state: MuseumState;
  say: MuseumSpeechKey;
  wrong: boolean;
}

export const INITIAL: MuseumState = { step: 0 };

export function expectedTargets({ step }: MuseumState): readonly MuseumItem[] {
  return VISIT_STEPS[step]?.targets ?? [];
}

export function isDone({ step }: MuseumState) {
  return step >= VISIT_STEPS.length;
}

export function promptKey({ step }: MuseumState): MuseumSpeechKey {
  return VISIT_STEPS[step]?.say ?? 'museum_done';
}

export function tap(state: MuseumState, target: MuseumTarget): MuseumTap {
  // The curator repeats the request; after the end, the closing line.
  if (target === 'curator') return { state, say: promptKey(state), wrong: false };
  if (expectedTargets(state).includes(target)) {
    const next = { step: state.step + 1 };
    return { state: next, say: promptKey(next), wrong: false };
  }
  // Any other piece plays its audio guide description; it only counts as a mistake during the visit.
  return { state, say: `museum_about_${target}`, wrong: !isDone(state) };
}

/** A double tap must not count as a mistake, nor talk over the final line. */
export function isRepeatTap(
  last: { target: MuseumTarget; at: number } | null,
  target: MuseumTarget,
  done: boolean,
  now: number,
): boolean {
  return last?.target === target && now - last.at < (done ? 2500 : 700);
}
