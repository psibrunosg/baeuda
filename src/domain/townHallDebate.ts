import type { HallSpeechKey } from '../content/speech/townHall';

export const HALL_RESIDENTS = ['sam', 'nina', 'omar'] as const;
export const HALL_IDEAS = ['trees', 'market', 'stage'] as const;
export type HallResident = (typeof HALL_RESIDENTS)[number];
export type HallIdea = (typeof HALL_IDEAS)[number];
export type HallCard = 'polite' | 'blunt';
export type HallTarget = 'mayor' | HallResident | HallIdea | 'urn' | HallCard;

export type HallPhase = 'welcome' | 'listen' | 'report' | 'vote' | 'ballot' | 'compromise' | 'propose' | 'done';

export interface HallState {
  phase: HallPhase;
  /** Residents heard while listening, in the order the learner chose. */
  heard: readonly HallResident[];
  /** The learner's vote and then the second idea of the compromise. */
  ideas: readonly HallIdea[];
}

export interface HallTap {
  state: HallState;
  say: HallSpeechKey;
  wrong: boolean;
}

export const INITIAL: HallState = { phase: 'welcome', heard: [], ideas: [] };

export const HALL_REWARD_ID = 'council_badge';

const isResident = (target: HallTarget): target is HallResident => (HALL_RESIDENTS as readonly string[]).includes(target);
const isIdea = (target: HallTarget): target is HallIdea => (HALL_IDEAS as readonly string[]).includes(target);

/** The mayor's line for a compromise; the order of the two ideas does not matter. */
export function pairKey(ideas: readonly HallIdea[]): HallSpeechKey {
  const [a, b] = HALL_IDEAS.filter((idea) => ideas.includes(idea));
  return `hall_pair_${a}_${b}` as HallSpeechKey;
}

/** Every target that moves the mission on from here. */
export function validTargets({ phase, heard, ideas }: HallState): readonly HallTarget[] {
  switch (phase) {
    case 'welcome':
    case 'report':
      return ['mayor'];
    case 'listen':
      return HALL_RESIDENTS.filter((r) => !heard.includes(r));
    case 'vote':
      return HALL_IDEAS;
    case 'ballot':
      return ['urn'];
    case 'compromise':
      return HALL_IDEAS.filter((idea) => !ideas.includes(idea));
    case 'propose':
      return ['polite'];
    case 'done':
      return [];
  }
}

/** What the hint marks: every idea while the choice is free, so it never suggests one. */
export function hintTargets(state: HallState): readonly HallTarget[] {
  const valid = validTargets(state);
  return state.phase === 'vote' || state.phase === 'compromise' ? valid : valid.slice(0, 1);
}

/** What the mayor says when asked again. */
export function promptKey({ phase, ideas }: HallState): HallSpeechKey {
  switch (phase) {
    case 'welcome':
      return 'hall_welcome';
    case 'listen':
    case 'report':
      return 'hall_ask_listen';
    case 'vote':
      return 'hall_ask_vote';
    case 'ballot':
      return `hall_vote_${ideas[0]!}`;
    case 'compromise':
      return 'hall_ask_second';
    case 'propose':
      return pairKey(ideas);
    case 'done':
      return 'hall_done';
  }
}

export function tap(state: HallState, target: HallTarget): HallTap {
  const { phase, heard, ideas } = state;
  const advance = (patch: Partial<HallState>, say?: HallSpeechKey): HallTap => {
    const next = { ...state, ...patch };
    return { state: next, say: say ?? promptKey(next), wrong: false };
  };
  const stay = (say: HallSpeechKey, wrong = false): HallTap => ({ state, say, wrong });

  // Listening to a neighbour is never a mistake; it only counts in its step.
  if (isResident(target)) {
    const say: HallSpeechKey = `hall_${target}`;
    if (phase !== 'listen' || heard.includes(target)) return stay(say);
    const now = [...heard, target];
    return advance({ heard: now, phase: now.length === HALL_RESIDENTS.length ? 'report' : 'listen' }, say);
  }
  if (target === 'mayor') {
    if (phase === 'welcome') return advance({ phase: 'listen' });
    if (phase === 'report') return advance({ phase: 'vote' });
    return stay(promptKey(state));
  }
  if (isIdea(target)) {
    // an opinion has no wrong answer
    if (phase === 'vote') return advance({ phase: 'ballot', ideas: [target] });
    // until the slip is in the box the vote can change
    if (phase === 'ballot') return target === ideas[0] ? stay(`hall_vote_${target}`) : advance({ ideas: [target] });
    if (phase === 'compromise') {
      return ideas.includes(target) ? stay('hall_same_idea') : advance({ phase: 'propose', ideas: [...ideas, target] });
    }
    return stay(`hall_that_${target}`, phase !== 'done');
  }
  if (target === 'urn') {
    return phase === 'ballot' ? advance({ phase: 'compromise' }) : stay('hall_that_urn', phase !== 'done');
  }
  if (phase === 'propose') return target === 'polite' ? advance({ phase: 'done' }) : stay('hall_recast', true);
  return stay('hall_that_card', phase !== 'done');
}

/** A double tap must not count as a mistake, nor talk over the final line. */
export function isRepeatTap(
  last: { target: HallTarget; at: number } | null,
  target: HallTarget,
  done: boolean,
  now: number,
): boolean {
  return last?.target === target && now - last.at < (done ? 2500 : 700);
}
