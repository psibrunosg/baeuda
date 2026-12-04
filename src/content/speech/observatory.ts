import type { SpeechLine } from './line';
import type { VisemeCue } from '../../domain/types';

// Prefix is `observatory_`, never `world_`: that one counts toward the street badges.
export type ObservatorySpeechKey =
  | 'observatory_welcome'
  | 'observatory_ask_seeds'
  | 'observatory_ask_bed'
  | 'observatory_ask_can'
  | 'observatory_ask_plant'
  | 'observatory_ask_telescope'
  | 'observatory_ask_planet'
  | 'observatory_ask_star'
  | 'observatory_ask_chart'
  | 'observatory_done'
  | 'observatory_that_seeds'
  | 'observatory_that_bed'
  | 'observatory_that_can'
  | 'observatory_that_plant'
  | 'observatory_that_telescope'
  | 'observatory_that_planet'
  | 'observatory_that_star'
  | 'observatory_that_chart'
  | 'observatory_word_planet'
  | 'observatory_word_star'
  | 'observatory_word_telescope'
  | 'observatory_word_seed'
  | 'observatory_word_leaf'
  | 'observatory_word_grow'
  | 'observatory_word_discover'
  | 'observatory_word_wonder'
  | 'observatory_word_will'
  | 'observatory_word_going_to';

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

const line = (key: ObservatorySpeechKey, phrase: string, ms: number): SpeechLine => ({
  src: `/audio/lesson1/${key}.mp3`,
  phrase,
  fallbackDurationMs: ms,
  cues: cuesFor(phrase, ms),
});

export const OBSERVATORY_AUDIO_LINES: Record<ObservatorySpeechKey, SpeechLine> = {
  observatory_welcome: line('observatory_welcome', 'Welcome to the observatory garden! I am Nova. Come and say hello.', 4400),
  observatory_ask_seeds: line('observatory_ask_seeds', 'We are going to plant something. Take a seed, please.', 3600),
  observatory_ask_bed: line('observatory_ask_bed', 'Good! Now plant the seed in the garden bed.', 3200),
  observatory_ask_can: line('observatory_ask_can', 'The seed needs water. Take the copper watering can.', 3600),
  observatory_ask_plant: line('observatory_ask_plant', 'Look, a little leaf! It will grow. Touch the leaf.', 3900),
  observatory_ask_telescope: line('observatory_ask_telescope', 'I wonder what is in the sky. Look through the telescope.', 3800),
  observatory_ask_planet: line('observatory_ask_planet', 'What will we discover? Find the planet.', 3000),
  observatory_ask_star: line('observatory_ask_star', 'Wonderful! Now find the bright star.', 2800),
  observatory_ask_chart: line('observatory_ask_chart', 'We are going to draw it. Touch the star map.', 3200),
  observatory_done: line('observatory_done', 'This is the Baeuda Constellation! You will discover more stars.', 4300),
  observatory_that_seeds: line('observatory_that_seeds', 'Those are the seeds.', 2000),
  observatory_that_bed: line('observatory_that_bed', 'That is the garden bed.', 2200),
  observatory_that_can: line('observatory_that_can', 'That is the watering can.', 2300),
  observatory_that_plant: line('observatory_that_plant', 'That is the plant pot.', 2200),
  observatory_that_telescope: line('observatory_that_telescope', 'That is the telescope.', 2200),
  observatory_that_planet: line('observatory_that_planet', 'That is the planet.', 2100),
  observatory_that_star: line('observatory_that_star', 'That is the star.', 2000),
  observatory_that_chart: line('observatory_that_chart', 'That is the star map.', 2100),
  observatory_word_planet: line('observatory_word_planet', 'A planet.', 1100),
  observatory_word_star: line('observatory_word_star', 'A star.', 1100),
  observatory_word_telescope: line('observatory_word_telescope', 'A telescope.', 1300),
  observatory_word_seed: line('observatory_word_seed', 'A seed.', 1100),
  observatory_word_leaf: line('observatory_word_leaf', 'A leaf.', 1100),
  observatory_word_grow: line('observatory_word_grow', 'Grow.', 1000),
  observatory_word_discover: line('observatory_word_discover', 'Discover.', 1200),
  observatory_word_wonder: line('observatory_word_wonder', 'I wonder.', 1200),
  observatory_word_will: line('observatory_word_will', 'It will grow.', 1400),
  observatory_word_going_to: line('observatory_word_going_to', 'I am going to look.', 1700),
};
