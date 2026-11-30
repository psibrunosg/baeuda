import type { SpeechKey } from './types';

export type BoutiqueItem = 'bigCoat' | 'mirror' | 'smallCoat' | 'curtain' | 'hat' | 'scarf' | 'register';
export type BoutiqueTarget = 'owner' | BoutiqueItem | 'redCoat';

/** `step` indexes VISIT_ORDER; past the end means the visit is done. */
export interface BoutiqueState {
  step: number;
}

export interface BoutiqueTap {
  state: BoutiqueState;
  say: SpeechKey;
  wrong: boolean;
  /** The job is over and the owner was tapped: open the Avatar Shop. */
  shop: boolean;
}

export const VISIT_ORDER: readonly BoutiqueItem[] = ['bigCoat', 'mirror', 'smallCoat', 'curtain', 'hat', 'scarf', 'register'];

export const INITIAL: BoutiqueState = { step: 0 };

const PROMPTS: Record<BoutiqueItem, SpeechKey> = {
  bigCoat: 'boutique_welcome',
  mirror: 'boutique_ask_mirror',
  smallCoat: 'boutique_ask_small',
  curtain: 'boutique_ask_curtain',
  hat: 'boutique_ask_hat',
  scarf: 'boutique_ask_scarf',
  register: 'boutique_ask_pay',
};

export function expectedTarget({ step }: BoutiqueState): BoutiqueItem | null {
  return VISIT_ORDER[step] ?? null;
}

export function promptKey(state: BoutiqueState): SpeechKey {
  const expected = expectedTarget(state);
  return expected === null ? 'boutique_done' : PROMPTS[expected];
}

export function reached({ step }: BoutiqueState, target: BoutiqueItem): boolean {
  return VISIT_ORDER.indexOf(target) < step;
}

/**
 * Whether the target is still in the shop to be tapped. A taken garment leaves its place;
 * the big coat goes back to the rack once the mirror shows it does not fit.
 * The hat stand stays, with its other hats.
 */
export function inShop(state: BoutiqueState, target: BoutiqueTarget): boolean {
  if (target === 'bigCoat') return !reached(state, 'bigCoat') || reached(state, 'mirror');
  if (target === 'smallCoat' || target === 'scarf') return !reached(state, target);
  return true;
}

export function tap(state: BoutiqueState, target: BoutiqueTarget): BoutiqueTap {
  const expected = expectedTarget(state);
  if (target === expected) {
    const next = { step: state.step + 1 };
    return { state: next, say: promptKey(next), wrong: false, shop: false };
  }
  if (target === 'owner') {
    return { state, say: promptKey(state), wrong: false, shop: expected === null };
  }
  return { state, say: `boutique_that_${target}`, wrong: expected !== null, shop: false };
}

/**
 * A double tap must not count as a mistake, nor talk over the final "great job".
 * Once done the owner only opens the shop, so a quick tap after closing it must count.
 */
export function isRepeatTap(
  last: { target: BoutiqueTarget; at: number } | null,
  target: BoutiqueTarget,
  done: boolean,
  now: number,
): boolean {
  if (done && target === 'owner') return false;
  return last?.target === target && now - last.at < (done ? 2500 : 700);
}
