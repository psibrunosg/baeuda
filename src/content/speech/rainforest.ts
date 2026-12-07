import type { SpeechLine } from './line';
import type { VisemeCue } from '../../domain/types';

// Rainforest Canopy Walk, A2-B2: biodiversity, protection, cause and effect. Prefix is `rainforest_`.
export type RainforestSpeechKey =
  | 'rainforest_welcome'
  | 'rainforest_ask_binoculars'
  | 'rainforest_ask_species'
  | 'rainforest_ask_oxygen'
  | 'rainforest_ask_climate'
  | 'rainforest_ask_endangered'
  | 'rainforest_ask_because'
  | 'rainforest_done'
  | 'rainforest_that_binoculars'
  | 'rainforest_that_toucan'
  | 'rainforest_that_tree'
  | 'rainforest_that_climate'
  | 'rainforest_that_monkey'
  | 'rainforest_that_stump'
  | 'rainforest_word_rainforest'
  | 'rainforest_word_species'
  | 'rainforest_word_oxygen'
  | 'rainforest_word_climate'
  | 'rainforest_word_endangered'
  | 'rainforest_word_because';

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

const line = (key: RainforestSpeechKey, phrase: string, ms: number): SpeechLine => ({
  src: `/audio/lesson1/${key}.mp3`,
  phrase,
  fallbackDurationMs: ms,
  cues: cuesFor(phrase, ms),
});

export const RAINFOREST_AUDIO_LINES: Record<RainforestSpeechKey, SpeechLine> = {
  rainforest_welcome: line('rainforest_welcome', 'Welcome to the rainforest! We are high up in the trees. Tap me to start.', 4400),
  rainforest_ask_binoculars: line('rainforest_ask_binoculars', 'I study the animals here. First, take the binoculars.', 3500),
  rainforest_ask_species: line('rainforest_ask_species', 'Great! Many bird species live here. Which one has a big orange beak?', 4050),
  rainforest_ask_oxygen: line('rainforest_ask_oxygen', 'Yes, a toucan! Now find the giant tree. Its leaves give us oxygen.', 4400),
  rainforest_ask_climate: line('rainforest_ask_climate', 'Right! Trees make the oxygen we breathe. Now find the sign about the climate.', 4650),
  rainforest_ask_endangered: line('rainforest_ask_endangered', 'Yes! The climate is hot and rainy. Now find an endangered animal. Only a few are left.', 5650),
  rainforest_ask_because: line('rainforest_ask_because', 'The golden monkey is endangered. We must protect it! Why are so few left? Find the cut tree.', 5400),
  rainforest_done: line('rainforest_done', "Yes! They are in danger because of the cut trees. Let's protect the rainforest. Thank you!", 5200),
  rainforest_that_binoculars: line('rainforest_that_binoculars', 'Those are the binoculars.', 1650),
  rainforest_that_toucan: line('rainforest_that_toucan', 'That is the toucan.', 1500),
  rainforest_that_tree: line('rainforest_that_tree', 'That is the giant tree.', 1750),
  rainforest_that_climate: line('rainforest_that_climate', 'That is the climate sign.', 1700),
  rainforest_that_monkey: line('rainforest_that_monkey', 'That is the golden monkey.', 1850),
  rainforest_that_stump: line('rainforest_that_stump', 'That is a cut tree.', 1500),
  rainforest_word_rainforest: line('rainforest_word_rainforest', 'Rainforest.', 1100),
  rainforest_word_species: line('rainforest_word_species', 'Species.', 1050),
  rainforest_word_oxygen: line('rainforest_word_oxygen', 'Oxygen.', 1000),
  rainforest_word_climate: line('rainforest_word_climate', 'Climate.', 850),
  rainforest_word_endangered: line('rainforest_word_endangered', 'Endangered.', 1000),
  rainforest_word_because: line('rainforest_word_because', 'Because of.', 1000),
};
