import type { FestivalSpeechKey } from '../content/speech/festival';

export type FestivalItem = 'stage' | 'lantern' | 'popcorn' | 'wheel';
/** Answers on easels: yesterday (`built`, or the present-tense slip `build`) and tonight's plan (`going`, or the past `danced`). */
export type FestivalCard = 'built' | 'build' | 'going' | 'danced';
export type FestivalPerson = 'host' | 'musician';
export type FestivalTarget = FestivalPerson | FestivalItem | FestivalCard;

export interface FestivalStep {
  target: FestivalTarget;
  /** What is said when this step starts (it also answers the step before). */
  say: FestivalSpeechKey;
}

/** Meet the host, find the stage built yesterday, meet the band, bring a lantern, tell yesterday, plan tonight. */
export const FESTIVAL_STEPS: readonly FestivalStep[] = [
  { target: 'host', say: 'festival_welcome' },
  { target: 'stage', say: 'festival_ask_stage' },
  { target: 'musician', say: 'festival_ask_musician' },
  { target: 'lantern', say: 'festival_ask_lantern' },
  { target: 'built', say: 'festival_ask_yesterday' },
  { target: 'going', say: 'festival_ask_tonight' },
];

/** `step` indexes FESTIVAL_STEPS; past the end means the night is ready. */
export interface FestivalState {
  step: number;
}

export interface FestivalTap {
  state: FestivalState;
  say: FestivalSpeechKey;
  wrong: boolean;
}

export const INITIAL: FestivalState = { step: 0 };

export function expectedTarget({ step }: FestivalState): FestivalTarget | null {
  return FESTIVAL_STEPS[step]?.target ?? null;
}

export const isDone = (state: FestivalState): boolean => expectedTarget(state) === null;

export function promptKey({ step }: FestivalState): FestivalSpeechKey {
  return FESTIVAL_STEPS[step]?.say ?? 'festival_done';
}

/** Every target that moves the night on from here (one at a time). */
export function validTargets(state: FestivalState): readonly FestivalTarget[] {
  const target = expectedTarget(state);
  return target ? [target] : [];
}

/** Whether the learner already went past the step of `target` (the lantern is with Sam...). */
export function hasDone(state: FestivalState, target: FestivalTarget): boolean {
  const i = FESTIVAL_STEPS.findIndex((s) => s.target === target);
  return i >= 0 && i < state.step;
}

/** Sam voices these (scripts/generate_audio.py); Nina every other line. */
export const isMusicianLine = (key: FestivalSpeechKey): boolean => /^festival_(ask_lantern|musician_soon)$/.test(key);

const musicianStep = FESTIVAL_STEPS.findIndex((s) => s.target === 'musician');

export function tap(state: FestivalState, target: FestivalTarget): FestivalTap {
  const current = expectedTarget(state);
  const stay = (say: FestivalSpeechKey, wrong = false): FestivalTap => ({ state, say, wrong });
  if (target === current) {
    const next = { step: state.step + 1 };
    return { state: next, say: promptKey(next), wrong: false };
  }
  // Talking to someone is never a mistake: Nina repeats the task, Sam talks about the concert once met.
  // Nina never replays Sam's line in his voice: while he waits for his lantern she has her own reminder.
  if (target === 'host') {
    if (!current) return stay('festival_host_bye');
    return stay(isMusicianLine(promptKey(state)) ? 'festival_host_lantern' : promptKey(state));
  }
  if (target === 'musician') return stay(state.step > musicianStep ? 'festival_musician_soon' : 'festival_that_musician');
  if (current === 'lantern' && (target === 'popcorn' || target === 'wheel')) return stay('festival_not_light', true);
  if (current === 'built' && target === 'build') return stay('festival_recast_past', true);
  if (current === 'going' && target === 'danced') return stay('festival_recast_plan', true);
  if (target === 'built' || target === 'build' || target === 'going' || target === 'danced') return stay('festival_that_card', current !== null);
  return stay(`festival_that_${target}`, current !== null);
}

/**
 * A double tap must not count as a mistake, nor talk over the final line: once the night is done,
 * any tap within 2.5 s of the last one (the one that finished it, say a tap on Nina) is ignored.
 */
export function isRepeatTap(
  last: { target: FestivalTarget; at: number } | null,
  target: FestivalTarget,
  done: boolean,
  now: number,
): boolean {
  if (!last) return false;
  return done ? now - last.at < 2500 : last.target === target && now - last.at < 700;
}
