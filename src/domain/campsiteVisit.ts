import type { CampsiteSpeechKey } from '../content/speech/campsite';

export type CampItem =
  | 'tent'
  | 'sleeping_bag'
  | 'flashlight'
  | 'campfire'
  | 'lake'
  | 'canoe'
  | 'lantern'
  | 'backpack'
  | 'sign';
export type CampTarget = 'guide' | CampItem;

export interface CampStep {
  target: CampTarget;
  /** The guide's request for this step (it also praises the step before). */
  say: CampsiteSpeechKey;
  /** A past-tense riddle: the hint must not answer it while it is still being told. */
  story?: boolean;
}

/** Set up camp, find the light, light the fire, then two questions about last night. */
export const CAMP_STEPS: readonly CampStep[] = [
  { target: 'guide', say: 'camp_welcome' },
  { target: 'tent', say: 'camp_ask_tent' },
  { target: 'sleeping_bag', say: 'camp_ask_bag' },
  { target: 'flashlight', say: 'camp_ask_flashlight' },
  { target: 'campfire', say: 'camp_ask_fire' },
  { target: 'lake', say: 'camp_ask_lake', story: true },
  { target: 'sleeping_bag', say: 'camp_ask_warm', story: true },
];

/** `step` indexes CAMP_STEPS; past the end means the visit is done. */
export interface CampState {
  step: number;
}

export interface CampTap {
  state: CampState;
  say: CampsiteSpeechKey;
  wrong: boolean;
}

export const INITIAL: CampState = { step: 0 };

export const CAMP_REWARD_ID = 'flashlight';

export function expectedTarget({ step }: CampState): CampTarget | null {
  return CAMP_STEPS[step]?.target ?? null;
}

export function promptKey({ step }: CampState): CampsiteSpeechKey {
  return CAMP_STEPS[step]?.say ?? 'campsite_done';
}

const passed = ({ step }: CampState, target: CampTarget) => step > CAMP_STEPS.findIndex((s) => s.target === target);

export const bagInTent = (state: CampState): boolean => passed(state, 'sleeping_bag');
export const flashlightOn = (state: CampState): boolean => passed(state, 'flashlight');
export const fireLit = (state: CampState): boolean => passed(state, 'campfire');

/** How long to wait before the hint: a story is heard to the end first. */
export function hintDelayMs(state: CampState, baseMs: number, lineMs: number): number {
  return CAMP_STEPS[state.step]?.story ? baseMs + lineMs : baseMs;
}

export function tap(state: CampState, target: CampTarget): CampTap {
  const current = CAMP_STEPS[state.step];
  if (target === current?.target) {
    const next = { step: state.step + 1 };
    return { state: next, say: promptKey(next), wrong: false };
  }
  if (target === 'guide') return { state, say: promptKey(state), wrong: false };
  return { state, say: `camp_that_${target}`, wrong: current !== undefined };
}

/** A double tap must not count as a mistake, nor talk over the final line. */
export function isRepeatTap(
  last: { target: CampTarget; at: number } | null,
  target: CampTarget,
  done: boolean,
  now: number,
): boolean {
  return last?.target === target && now - last.at < (done ? 2500 : 700);
}
