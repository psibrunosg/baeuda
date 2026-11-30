import type { SpeechKey } from './types';

export type PostBankItem = 'letter' | 'stamp' | 'mailbox' | 'package' | 'scale' | 'coin' | 'change';
export type PostBankTarget = 'clerk' | PostBankItem | 'atm';

/** `step` indexes VISIT_ORDER; past the end means the visit is done. */
export interface PostBankState {
  step: number;
}

export interface PostBankTap {
  state: PostBankState;
  say: SpeechKey;
  wrong: boolean;
  /** The job is over and the clerk was tapped: open the post office travel dialogue. */
  travel: boolean;
}

export const VISIT_ORDER: readonly PostBankItem[] = ['letter', 'stamp', 'mailbox', 'package', 'scale', 'coin', 'change'];

export const INITIAL: PostBankState = { step: 0 };

const PROMPTS: Record<PostBankItem, SpeechKey> = {
  letter: 'postbank_welcome',
  stamp: 'postbank_ask_stamp',
  mailbox: 'postbank_ask_mailbox',
  package: 'postbank_ask_package',
  scale: 'postbank_ask_scale',
  coin: 'postbank_ask_coin',
  change: 'postbank_ask_change',
};

/** The object each request already names: tapping it shows the learner knew the word, so it is no mistake. */
const NAMED: Partial<Record<PostBankItem, PostBankItem>> = {
  stamp: 'letter',
  mailbox: 'letter',
  scale: 'package',
};

export function expectedTarget({ step }: PostBankState): PostBankItem | null {
  return VISIT_ORDER[step] ?? null;
}

export function promptKey(state: PostBankState): SpeechKey {
  const expected = expectedTarget(state);
  return expected === null ? 'post_bank_done' : PROMPTS[expected];
}

export function reached({ step }: PostBankState, target: PostBankItem): boolean {
  return VISIT_ORDER.indexOf(target) < step;
}

export function tap(state: PostBankState, target: PostBankTarget): PostBankTap {
  const expected = expectedTarget(state);
  if (target === expected) {
    const next = { step: state.step + 1 };
    return { state: next, say: promptKey(next), wrong: false, travel: false };
  }
  if (target === 'clerk') {
    return { state, say: promptKey(state), wrong: false, travel: expected === null };
  }
  if (expected && NAMED[expected] === target) {
    return { state, say: promptKey(state), wrong: false, travel: false };
  }
  return { state, say: `postbank_that_${target}`, wrong: expected !== null, travel: false };
}

/**
 * A double tap must not count as a mistake, nor talk over the final "great job".
 * Once done the clerk only opens the dialogue, so a quick tap after closing it must count.
 */
export function isRepeatTap(
  last: { target: PostBankTarget; at: number } | null,
  target: PostBankTarget,
  done: boolean,
  now: number,
): boolean {
  if (done && target === 'clerk') return false;
  return last?.target === target && now - last.at < (done ? 2500 : 700);
}
