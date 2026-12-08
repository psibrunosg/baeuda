import type { OfficeSpeechKey } from '../content/speech/office';

/** Maya, the mentor, repeats the request; every other target is a step of the mock interview. */
export type OfficeTarget = 'maya' | 'calendar' | 'clock' | 'table' | 'whiteboard' | 'screen' | 'microphone' | 'notes';

export const OFFICE_STEPS = ['calendar', 'clock', 'table', 'whiteboard', 'screen', 'microphone', 'notes'] as const;
export type OfficeStep = (typeof OFFICE_STEPS)[number];

/** `step` indexes OFFICE_STEPS; past the end means the interview is over. */
export interface OfficeState {
  step: number;
}

export interface OfficeTap {
  state: OfficeState;
  say: OfficeSpeechKey;
  wrong: boolean;
}

export const INITIAL: OfficeState = { step: 0 };

export const OFFICE_REWARD_ID = 'work_badge';

/** The request heard while each step waits; the line of step N also names what step N-1 found. */
const PROMPTS: Record<OfficeStep, OfficeSpeechKey> = {
  calendar: 'office_welcome',
  clock: 'office_ask_deadline',
  table: 'office_ask_meeting',
  whiteboard: 'office_ask_idea',
  screen: 'office_ask_presentation',
  microphone: 'office_ask_experience',
  notes: 'office_ask_teamwork',
};

export function expectedTarget({ step }: OfficeState): OfficeStep | null {
  return OFFICE_STEPS[step] ?? null;
}

export function promptKey(state: OfficeState): OfficeSpeechKey {
  const current = expectedTarget(state);
  return current === null ? 'office_done' : PROMPTS[current];
}

export function tap(state: OfficeState, target: OfficeTarget): OfficeTap {
  const expected = expectedTarget(state);
  // the interview is over: anything tapped just hears the goodbye again, with no "not yet"
  if (expected === null) return { state, say: 'office_done', wrong: false };
  if (target === expected) {
    const next = { step: state.step + 1 };
    return { state: next, say: promptKey(next), wrong: false };
  }
  if (target === 'maya') return { state, say: promptKey(state), wrong: false };
  return { state, say: `office_that_${target}`, wrong: true };
}

/** A double tap must not count as a mistake, nor talk over the final line. */
export function isRepeatTap(
  last: { target: OfficeTarget; at: number } | null,
  target: OfficeTarget,
  done: boolean,
  now: number,
): boolean {
  return last?.target === target && now - last.at < (done ? 2500 : 700);
}
