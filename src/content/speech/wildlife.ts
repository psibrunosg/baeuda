import type { SpeechLine } from './line';
import type { VisemeCue } from '../../domain/types';

// Wildlife Sanctuary, A1-A2: comparisons, features and habitats. Prefix is `wild_`.
export type WildlifeSpeechKey =
  | 'wild_welcome'
  | 'wild_ask_tallest'
  | 'wild_ask_heavier'
  | 'wild_ask_stripes'
  | 'wild_ask_wings'
  | 'wild_ask_habitat'
  | 'wild_ask_protect'
  | 'wild_done'
  | 'wild_that_giraffe'
  | 'wild_that_elephant'
  | 'wild_that_zebra'
  | 'wild_that_panda'
  | 'wild_that_bamboo'
  | 'wild_that_flamingo'
  | 'wild_that_turtle'
  | 'wild_word_giraffe'
  | 'wild_word_elephant'
  | 'wild_word_zebra'
  | 'wild_word_panda'
  | 'wild_word_turtle'
  | 'wild_word_flamingo'
  | 'wild_word_habitat'
  | 'wild_word_protect';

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

const line = (key: WildlifeSpeechKey, phrase: string, ms: number): SpeechLine => ({
  src: `/audio/lesson1/${key}.mp3`,
  phrase,
  fallbackDurationMs: ms,
  cues: cuesFor(phrase, ms),
});

export const WILDLIFE_AUDIO_LINES: Record<WildlifeSpeechKey, SpeechLine> = {
  wild_welcome: line('wild_welcome', 'Welcome to the wildlife sanctuary! I protect wild animals. Tap me to start.', 5600),
  wild_ask_tallest: line('wild_ask_tallest', 'Which animal is the tallest? Touch it.', 2450),
  wild_ask_heavier: line('wild_ask_heavier', 'Yes, the giraffe! Which animal is heavier than the zebra and has a very long nose?', 5550),
  wild_ask_stripes: line('wild_ask_stripes', 'Right, the elephant! Which animal has black and white stripes?', 3700),
  wild_ask_wings: line('wild_ask_wings', 'Good, the zebra! Which animal has pink wings?', 2800),
  wild_ask_habitat: line('wild_ask_habitat', 'Yes, the flamingo! Now find the habitat of the panda. Where does it live?', 4750),
  wild_ask_protect: line('wild_ask_protect', 'Great, a bamboo forest! Now protect the turtle. It is small and slow. Touch it.', 5250),
  wild_done: line('wild_done', 'Thank you! The turtle is safe. We protect wild animals and their habitat.', 5000),
  wild_that_giraffe: line('wild_that_giraffe', 'That is the giraffe.', 1250),
  wild_that_elephant: line('wild_that_elephant', 'That is the elephant.', 1300),
  wild_that_zebra: line('wild_that_zebra', 'That is the zebra.', 1200),
  wild_that_panda: line('wild_that_panda', 'That is the panda.', 1150),
  wild_that_bamboo: line('wild_that_bamboo', 'That is the bamboo forest.', 1650),
  wild_that_flamingo: line('wild_that_flamingo', 'That is the flamingo.', 1300),
  wild_that_turtle: line('wild_that_turtle', 'That is the turtle.', 1200),
  wild_word_giraffe: line('wild_word_giraffe', 'Giraffe.', 900),
  wild_word_elephant: line('wild_word_elephant', 'Elephant.', 950),
  wild_word_zebra: line('wild_word_zebra', 'Zebra.', 900),
  wild_word_panda: line('wild_word_panda', 'Panda.', 800),
  wild_word_turtle: line('wild_word_turtle', 'Turtle.', 850),
  wild_word_flamingo: line('wild_word_flamingo', 'Flamingo.', 1000),
  wild_word_habitat: line('wild_word_habitat', 'Habitat.', 1000),
  wild_word_protect: line('wild_word_protect', 'Protect.', 900),
};
