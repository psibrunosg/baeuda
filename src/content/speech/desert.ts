import type { SpeechLine } from './line';
import type { VisemeCue } from '../../domain/types';

// Desert Oasis & Canyon, A2-B1: hot and dry weather, geography and adventure. Prefix is `desert_`.
export type DesertSpeechKey =
  | 'desert_welcome'
  | 'desert_ask_map'
  | 'desert_ask_compass'
  | 'desert_ask_water'
  | 'desert_ask_shade'
  | 'desert_ask_ancient'
  | 'desert_done'
  | 'desert_that_map'
  | 'desert_that_compass'
  | 'desert_that_oasis'
  | 'desert_that_palm'
  | 'desert_that_ruins'
  | 'desert_word_dry'
  | 'desert_word_thirsty'
  | 'desert_word_shade'
  | 'desert_word_map'
  | 'desert_word_compass'
  | 'desert_word_explore';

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

const line = (key: DesertSpeechKey, phrase: string, ms: number): SpeechLine => ({
  src: `/audio/lesson1/${key}.mp3`,
  phrase,
  fallbackDurationMs: ms,
  cues: cuesFor(phrase, ms),
});

export const DESERT_AUDIO_LINES: Record<DesertSpeechKey, SpeechLine> = {
  desert_welcome: line('desert_welcome', 'Welcome to the desert! The sand is hot and dry. Today we explore the canyon. Tap me to start.', 5300),
  desert_ask_map: line('desert_ask_map', 'First, we need a map. Touch the map.', 2200),
  desert_ask_compass: line('desert_ask_compass', 'Good, the map! Now find the compass. It shows north.', 3000),
  desert_ask_water: line('desert_ask_water', 'Yes, the compass! Phew, I am thirsty. Where can we find water?', 3300),
  desert_ask_shade: line('desert_ask_shade', 'Ahh, cool water! The sun is very hot. Where is the shade?', 3250),
  desert_ask_ancient: line('desert_ask_ancient', 'Nice and cool. Which place is ancient, very, very old?', 3400),
  desert_done: line('desert_done', 'Yes, the ancient ruins! Great job, explorer. Keep this compass!', 3800),
  desert_that_map: line('desert_that_map', 'That is the map.', 1300),
  desert_that_compass: line('desert_that_compass', 'That is the compass.', 1600),
  desert_that_oasis: line('desert_that_oasis', 'That is the oasis.', 1700),
  desert_that_palm: line('desert_that_palm', 'That is the palm tree.', 1700),
  desert_that_ruins: line('desert_that_ruins', 'Those are the ruins.', 1750),
  desert_word_dry: line('desert_word_dry', 'Dry.', 850),
  desert_word_thirsty: line('desert_word_thirsty', 'Thirsty.', 900),
  desert_word_shade: line('desert_word_shade', 'Shade.', 850),
  desert_word_map: line('desert_word_map', 'Map.', 750),
  desert_word_compass: line('desert_word_compass', 'Compass.', 900),
  desert_word_explore: line('desert_word_explore', 'Explore.', 950),
};
