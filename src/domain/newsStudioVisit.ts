import type { NewsSpeechKey } from '../content/speech/news';

export type NewsWeather = 'sunny' | 'rainy';
export type HeadlineId = 'cafe' | 'bakery' | 'orchard' | 'bookshop' | 'station';
export type NewsCard = 'card_a' | 'card_b';
export type NewsTarget =
  | 'anchor'
  | 'headphones'
  | 'sun'
  | 'rain'
  | 'cloud'
  | NewsCard
  | 'microphone'
  | 'camera'
  | 'onair';

/** What is going on in town, photographed when the learner walks in. */
export interface NewsBulletin {
  weather: NewsWeather;
  headline: HeadlineId;
}

export const HEADLINE_ICONS: Record<HeadlineId, string> = {
  cafe: '☕',
  bakery: '🥖',
  orchard: '🧃',
  bookshop: '📖',
  station: '🚆',
};

/** Yesterday's story shown beside each new one; the `news_headline_*` lines name the same pair. */
export const OLD_HEADLINE: Record<HeadlineId, HeadlineId> = {
  cafe: 'bookshop',
  bakery: 'cafe',
  orchard: 'bakery',
  bookshop: 'orchard',
  station: 'bookshop',
};

/** The card holding the new story, so the answer is not always on the same side. */
export const NEW_CARD: Record<HeadlineId, NewsCard> = {
  cafe: 'card_a',
  bakery: 'card_b',
  orchard: 'card_a',
  bookshop: 'card_b',
  station: 'card_a',
};

/** The interview is always the same: the pizza (eaten) on card_a, the coffee (still there) on card_b. */
export const QUOTE_CARDS: Record<NewsCard, string> = { card_a: '🍕', card_b: '☕' };
export const QUOTE_ANSWER: NewsCard = 'card_b';

const ACTIVITY_HEADLINES: Record<string, HeadlineId> = {
  lesson1_cafe: 'cafe',
  interior_bakery: 'bakery',
  map_orchard_valley: 'orchard',
  interior_bookshop: 'bookshop',
  map_station: 'station',
};

/**
 * The last recognised activity in `completedLessonIds` makes the headline. The list keeps the order of
 * FIRST completion only: doing an activity again does not change the headline.
 */
export function latestHeadline(completedLessonIds: readonly string[]): HeadlineId {
  for (let i = completedLessonIds.length - 1; i >= 0; i--) {
    const headline = ACTIVITY_HEADLINES[completedLessonIds[i]!];
    if (headline) return headline;
  }
  return 'cafe';
}

export const NEWS_STEPS = ['headphones', 'weather', 'headline', 'microphone', 'quote', 'camera', 'onair'] as const;
export type NewsStep = (typeof NEWS_STEPS)[number];

/** `step` indexes NEWS_STEPS; past the end means the show is over. */
export interface NewsState {
  step: number;
}

export interface NewsTap {
  state: NewsState;
  say: NewsSpeechKey;
  wrong: boolean;
}

export const INITIAL: NewsState = { step: 0 };

export const NEWS_REWARD_ID = 'press_pass';

export function expectedTarget({ step }: NewsState, { weather, headline }: NewsBulletin): NewsTarget | null {
  const current = NEWS_STEPS[step];
  if (current === undefined) return null;
  if (current === 'weather') return weather === 'sunny' ? 'sun' : 'rain';
  if (current === 'headline') return NEW_CARD[headline];
  if (current === 'quote') return QUOTE_ANSWER;
  return current;
}

const PROMPTS: Record<Exclude<NewsStep, 'headline'>, NewsSpeechKey> = {
  headphones: 'news_welcome',
  weather: 'news_ask_weather',
  microphone: 'news_ask_microphone',
  quote: 'news_ask_quote',
  camera: 'news_ask_camera',
  onair: 'news_ask_onair',
};

export function promptKey({ step }: NewsState, { headline }: NewsBulletin): NewsSpeechKey {
  const current = NEWS_STEPS[step];
  if (current === undefined) return 'news_done';
  return current === 'headline' ? `news_headline_${headline}` : PROMPTS[current];
}

/** Icons on the headline panel: the two stories first, the interview's food and drink from the quote on. */
export function cardsFor({ step }: NewsState, { headline }: NewsBulletin): Record<NewsCard, string> {
  if (step >= NEWS_STEPS.indexOf('quote')) return QUOTE_CARDS;
  const fresh = HEADLINE_ICONS[headline];
  const old = HEADLINE_ICONS[OLD_HEADLINE[headline]];
  return NEW_CARD[headline] === 'card_a' ? { card_a: fresh, card_b: old } : { card_a: old, card_b: fresh };
}

/** "Just now" / "yesterday" bands: only after the right story was picked, while both are still up. */
export function cardsDated({ step }: NewsState): boolean {
  return step > NEWS_STEPS.indexOf('headline') && step < NEWS_STEPS.indexOf('quote');
}

function recast(state: NewsState, target: Exclude<NewsTarget, 'anchor'>): NewsSpeechKey {
  if (target !== 'card_a' && target !== 'card_b') return `news_that_${target}`;
  const current = NEWS_STEPS[state.step];
  if (current === 'headline') return 'news_that_old';
  return current === 'quote' ? 'news_that_pizza' : 'news_that_card';
}

export function tap(state: NewsState, target: NewsTarget, bulletin: NewsBulletin): NewsTap {
  const expected = expectedTarget(state, bulletin);
  // the show is over: anything tapped just hears the goodbye again, with no "not yet"
  if (expected === null) return { state, say: 'news_done', wrong: false };
  if (target === expected) {
    const next = { step: state.step + 1 };
    return { state: next, say: promptKey(next, bulletin), wrong: false };
  }
  if (target === 'anchor') return { state, say: promptKey(state, bulletin), wrong: false };
  return { state, say: recast(state, target), wrong: true };
}

/** A double tap must not count as a mistake, nor talk over the final line. */
export function isRepeatTap(
  last: { target: NewsTarget; at: number } | null,
  target: NewsTarget,
  done: boolean,
  now: number,
): boolean {
  return last?.target === target && now - last.at < (done ? 2500 : 700);
}
