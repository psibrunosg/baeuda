import type { SpeechLine } from './line';
import type { VisemeCue } from '../../domain/types';

// Orchard Valley, A1-A2: harvest, tastes and seasons. Prefix is `orchard_`.
export type OrchardSpeechKey =
  | 'orchard_welcome'
  | 'orchard_ask_basket'
  | 'orchard_ask_ripe'
  | 'orchard_ask_sour'
  | 'orchard_ask_juicy'
  | 'orchard_ask_spring'
  | 'orchard_ask_juice'
  | 'orchard_done'
  | 'orchard_that_basket'
  | 'orchard_that_apple'
  | 'orchard_that_lemon'
  | 'orchard_that_orange'
  | 'orchard_that_blossom'
  | 'orchard_that_press'
  | 'orchard_word_harvest'
  | 'orchard_word_ripe'
  | 'orchard_word_sour'
  | 'orchard_word_juicy'
  | 'orchard_word_autumn'
  | 'orchard_word_spring'
  | 'orchard_word_pick'
  | 'orchard_word_basket';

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

const line = (key: OrchardSpeechKey, phrase: string, ms: number): SpeechLine => ({
  src: `/audio/lesson1/${key}.mp3`,
  phrase,
  fallbackDurationMs: ms,
  cues: cuesFor(phrase, ms),
});

export const ORCHARD_AUDIO_LINES: Record<OrchardSpeechKey, SpeechLine> = {
  orchard_welcome: line('orchard_welcome', 'Welcome to Orchard Valley! It is autumn, harvest time. Tap me to start.', 4600),
  orchard_ask_basket: line('orchard_ask_basket', 'First, we need a basket. Touch it.', 2300),
  orchard_ask_ripe: line('orchard_ask_ripe', 'Good, a basket! Now pick a ripe red apple.', 2750),
  orchard_ask_sour: line('orchard_ask_sour', 'Nice! Which fruit is yellow and very sour?', 2550),
  orchard_ask_juicy: line('orchard_ask_juicy', 'Yes, the lemon is sour! Which fruit is round, sweet and juicy?', 3900),
  orchard_ask_spring: line('orchard_ask_spring', 'Right, the orange! Which tree shows spring? It has flowers.', 3500),
  orchard_ask_juice: line('orchard_ask_juice', 'Yes! Flowers in spring, fruit in autumn. Now make juice. Touch the juice press.', 5100),
  orchard_done: line('orchard_done', 'Delicious! Fresh juice from our harvest. Thank you!', 3050),
  orchard_that_basket: line('orchard_that_basket', 'That is the basket.', 1300),
  orchard_that_apple: line('orchard_that_apple', 'That is the apple tree.', 1450),
  orchard_that_lemon: line('orchard_that_lemon', 'That is the lemon tree.', 1450),
  orchard_that_orange: line('orchard_that_orange', 'That is the orange tree.', 1500),
  orchard_that_blossom: line('orchard_that_blossom', 'That is the tree with flowers.', 1700),
  orchard_that_press: line('orchard_that_press', 'That is the juice press.', 1450),
  orchard_word_harvest: line('orchard_word_harvest', 'Harvest.', 950),
  orchard_word_ripe: line('orchard_word_ripe', 'Ripe.', 800),
  orchard_word_sour: line('orchard_word_sour', 'Sour.', 850),
  orchard_word_juicy: line('orchard_word_juicy', 'Juicy.', 900),
  orchard_word_autumn: line('orchard_word_autumn', 'Autumn.', 850),
  orchard_word_spring: line('orchard_word_spring', 'Spring.', 850),
  orchard_word_pick: line('orchard_word_pick', 'Pick.', 800),
  orchard_word_basket: line('orchard_word_basket', 'Basket.', 1000),
};
