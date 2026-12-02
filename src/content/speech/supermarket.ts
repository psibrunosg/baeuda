import type { SpeechLine } from './line';
import type { VisemeCue } from '../../domain/types';

// Prefix is `supermarket_`, never `world_`: that one counts toward the street badges.
export type SupermarketSpeechKey =
  | 'supermarket_welcome'
  | 'supermarket_ask_bread'
  | 'supermarket_ask_milk'
  | 'supermarket_ask_water'
  | 'supermarket_ask_cereal'
  | 'supermarket_ask_rice'
  | 'supermarket_ask_pay'
  | 'supermarket_done'
  | 'supermarket_that_apple'
  | 'supermarket_that_bread'
  | 'supermarket_that_milk'
  | 'supermarket_that_water'
  | 'supermarket_that_cereal'
  | 'supermarket_that_rice'
  | 'supermarket_word_apples'
  | 'supermarket_word_bread'
  | 'supermarket_word_milk'
  | 'supermarket_word_water'
  | 'supermarket_word_cereal'
  | 'supermarket_word_rice'
  | 'supermarket_word_cashier'
  | 'supermarket_word_some'
  | 'supermarket_word_a_lot_of'
  | 'supermarket_word_how_much'
  | 'supermarket_word_how_many'
  | 'supermarket_word_bag';

/** Mouth shapes from the vowels of each word, spread over the line; a pause between words. */
function cuesFor(phrase: string, ms: number): VisemeCue[] {
  const words = phrase.toLowerCase().match(/[a-z']+/g) ?? [];
  const step = (ms / 1000 - 0.3) / Math.max(words.length, 1);
  const cues: VisemeCue[] = [];
  words.forEach((word, i) => {
    const vowels = word.match(/[aeiouy]+/g) ?? [];
    const at = 0.1 + i * step;
    if (/^[bmp]/.test(word)) cues.push({ at, viseme: 'viseme_mbp' });
    else if (/^[fv]/.test(word)) cues.push({ at, viseme: 'viseme_fv' });
    vowels.slice(0, 2).forEach((v, j) => {
      const viseme = /[ou]/.test(v) ? 'viseme_oo' : v[0] === 'a' ? 'viseme_aa' : 'viseme_ee';
      cues.push({ at: at + 0.06 + (j * step) / 2, viseme });
    });
    cues.push({ at: at + step * 0.85, viseme: null });
  });
  return cues.sort((a, b) => a.at - b.at);
}

// The shared `line` only takes keys of SpeechKey; these join it when the supermarket is wired in.
// Durations are estimates until the lines are recorded.
const line = (key: SupermarketSpeechKey, phrase: string, ms: number): SpeechLine => ({
  src: `/audio/lesson1/${key}.mp3`,
  phrase,
  fallbackDurationMs: ms,
  cues: cuesFor(phrase, ms),
});

export const SUPERMARKET_AUDIO_LINES: Record<SupermarketSpeechKey, SpeechLine> = {
  supermarket_welcome: line('supermarket_welcome', 'Welcome! Here is our shopping list. We need some apples.', 4800),
  supermarket_ask_bread: line('supermarket_ask_bread', 'Good! Now we need some bread.', 2600),
  supermarket_ask_milk: line('supermarket_ask_milk', 'Next, a carton of milk, please.', 2800),
  supermarket_ask_water: line('supermarket_ask_water', 'We need a bottle of water, too.', 2800),
  supermarket_ask_cereal: line('supermarket_ask_cereal', 'Now a box of cereal.', 2200),
  supermarket_ask_rice: line('supermarket_ask_rice', 'And a bag of rice. That is all!', 3000),
  supermarket_ask_pay: line('supermarket_ask_pay', 'Go to the cashier, please.', 2300),
  supermarket_done: line('supermarket_done', 'That is nine dollars. Thank you!', 2900),
  supermarket_that_apple: line('supermarket_that_apple', 'Those are the apples.', 1800),
  supermarket_that_bread: line('supermarket_that_bread', 'That is the bread.', 1600),
  supermarket_that_milk: line('supermarket_that_milk', 'That is the milk.', 1500),
  supermarket_that_water: line('supermarket_that_water', 'That is the water.', 1600),
  supermarket_that_cereal: line('supermarket_that_cereal', 'That is the cereal.', 1700),
  supermarket_that_rice: line('supermarket_that_rice', 'That is the rice.', 1500),
  supermarket_word_apples: line('supermarket_word_apples', 'Some apples.', 1100),
  supermarket_word_bread: line('supermarket_word_bread', 'Some bread.', 1000),
  supermarket_word_milk: line('supermarket_word_milk', 'A carton of milk.', 1400),
  supermarket_word_water: line('supermarket_word_water', 'A bottle of water.', 1400),
  supermarket_word_cereal: line('supermarket_word_cereal', 'A box of cereal.', 1400),
  supermarket_word_rice: line('supermarket_word_rice', 'A bag of rice.', 1300),
  supermarket_word_cashier: line('supermarket_word_cashier', 'The cashier.', 1000),
  supermarket_word_some: line('supermarket_word_some', 'Some.', 700),
  supermarket_word_a_lot_of: line('supermarket_word_a_lot_of', 'A lot of apples.', 1300),
  supermarket_word_how_much: line('supermarket_word_how_much', 'How much milk?', 1200),
  supermarket_word_bag: line('supermarket_word_bag', 'A shopping bag.', 1200),
  supermarket_word_how_many: line('supermarket_word_how_many', 'How many apples?', 1300),
};
