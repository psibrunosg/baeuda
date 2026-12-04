import type { SpeechLine } from './line';
import type { VisemeCue } from '../../domain/types';

// Prefix is `lighthouse_`, never `world_`: that one counts toward the street badges.
export type LighthouseSpeechKey =
  | 'lighthouse_welcome'
  | 'lighthouse_ask_sand'
  | 'lighthouse_ask_wave'
  | 'lighthouse_ask_far'
  | 'lighthouse_ask_light'
  | 'lighthouse_ask_near'
  | 'lighthouse_done'
  | 'lighthouse_that_island'
  | 'lighthouse_that_sand'
  | 'lighthouse_that_wave'
  | 'lighthouse_that_boat'
  | 'lighthouse_that_lighthouse'
  | 'lighthouse_that_rowboat'
  | 'lighthouse_that_ring'
  | 'lighthouse_that_shells'
  | 'lighthouse_that_chair'
  | 'lighthouse_word_island'
  | 'lighthouse_word_boat'
  | 'lighthouse_word_lighthouse'
  | 'lighthouse_word_wave'
  | 'lighthouse_word_sand'
  | 'lighthouse_word_safe'
  | 'lighthouse_word_far'
  | 'lighthouse_word_near'
  | 'lighthouse_word_shell';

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

const line = (key: LighthouseSpeechKey, phrase: string, ms: number): SpeechLine => ({
  src: `/audio/lesson1/${key}.mp3`,
  phrase,
  fallbackDurationMs: ms,
  cues: cuesFor(phrase, ms),
});

export const LIGHTHOUSE_AUDIO_LINES: Record<LighthouseSpeechKey, SpeechLine> = {
  lighthouse_welcome: line('lighthouse_welcome', 'Welcome to my island! Look at the map. Touch the island.', 4010),
  lighthouse_ask_sand: line('lighthouse_ask_sand', 'Yes, our island! Now find the sand.', 2940),
  lighthouse_ask_wave: line('lighthouse_ask_wave', 'Soft, warm sand. Look at the sea. Where is a wave?', 4120),
  lighthouse_ask_far: line('lighthouse_ask_far', 'A big wave! Oh, look! The boat is far. Which boat is far?', 4120),
  lighthouse_ask_light: line('lighthouse_ask_light', 'Yes, that boat is far. It needs light. Turn on the lighthouse!', 4420),
  lighthouse_ask_near: line('lighthouse_ask_near', 'Look at the light! The boat is near. Call the boat!', 3540),
  lighthouse_done: line('lighthouse_done', 'The boat is safe. Great job! Thank you, my friend.', 3690),
  lighthouse_that_island: line('lighthouse_that_island', 'That is the island on the map.', 2520),
  lighthouse_that_sand: line('lighthouse_that_sand', 'That is the sand.', 1560),
  lighthouse_that_wave: line('lighthouse_that_wave', 'That is a wave.', 1470),
  lighthouse_that_boat: line('lighthouse_that_boat', 'That is a boat with a sail.', 2390),
  lighthouse_that_lighthouse: line('lighthouse_that_lighthouse', 'That is the lighthouse.', 1810),
  lighthouse_that_rowboat: line('lighthouse_that_rowboat', 'That little boat is near. It is not far.', 3290),
  lighthouse_that_ring: line('lighthouse_that_ring', 'That is a life ring.', 1710),
  lighthouse_that_shells: line('lighthouse_that_shells', 'Those are shells.', 1620),
  lighthouse_that_chair: line('lighthouse_that_chair', 'That is a beach chair.', 1660),
  lighthouse_word_island: line('lighthouse_word_island', 'An island.', 980),
  lighthouse_word_boat: line('lighthouse_word_boat', 'A boat.', 920),
  lighthouse_word_lighthouse: line('lighthouse_word_lighthouse', 'A lighthouse.', 1050),
  lighthouse_word_wave: line('lighthouse_word_wave', 'A wave.', 900),
  lighthouse_word_sand: line('lighthouse_word_sand', 'Sand.', 850),
  lighthouse_word_safe: line('lighthouse_word_safe', 'Safe.', 770),
  lighthouse_word_far: line('lighthouse_word_far', 'Far.', 790),
  lighthouse_word_near: line('lighthouse_word_near', 'Near.', 750),
  lighthouse_word_shell: line('lighthouse_word_shell', 'A shell.', 850),
};
