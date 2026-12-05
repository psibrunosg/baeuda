import type { SpeechLine } from './line';
import type { VisemeCue } from '../../domain/types';

// Wellness Garden, A2-B1: feelings and advice. Prefix is `wellness_`.
export type WellnessSpeechKey =
  | 'wellness_welcome'
  | 'wellness_ask_stressed'
  | 'wellness_ask_tired'
  | 'wellness_ask_worried'
  | 'wellness_ask_sound'
  | 'wellness_ask_calm'
  | 'wellness_ask_grateful'
  | 'wellness_done'
  | 'wellness_that_mat'
  | 'wellness_that_teapot'
  | 'wellness_that_bench'
  | 'wellness_that_chimes'
  | 'wellness_that_pond'
  | 'wellness_that_herbs'
  | 'wellness_word_stressed'
  | 'wellness_word_calm'
  | 'wellness_word_worried'
  | 'wellness_word_grateful'
  | 'wellness_word_tired'
  | 'wellness_word_tea';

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

const line = (key: WellnessSpeechKey, phrase: string, ms: number): SpeechLine => ({
  src: `/audio/lesson1/${key}.mp3`,
  phrase,
  fallbackDurationMs: ms,
  cues: cuesFor(phrase, ms),
});

export const WELLNESS_AUDIO_LINES: Record<WellnessSpeechKey, SpeechLine> = {
  wellness_welcome: line('wellness_welcome', "Welcome to the Wellness Garden! I'm Robin. Tap me to start.", 4500),
  wellness_ask_stressed: line('wellness_ask_stressed', 'I feel stressed today. Have you tried yoga? Touch the place where we can stretch.', 6000),
  wellness_ask_tired: line('wellness_ask_tired', 'That helps! But now I am tired. If I were you, I would make something warm to drink.', 6000),
  wellness_ask_worried: line('wellness_ask_worried', 'Thank you. My friend is worried. They should talk to someone. Where can two people sit and talk?', 6600),
  wellness_ask_sound: line('wellness_ask_sound', 'Good idea. Take a break and listen. What rings softly in the wind?', 4800),
  wellness_ask_calm: line('wellness_ask_calm', 'Lovely. To feel calm, you should watch the fish. Where are they?', 4600),
  wellness_ask_grateful: line('wellness_ask_grateful', "I feel calm now. I am grateful for our garden. Let's pick some mint for the tea.", 5600),
  wellness_done: line('wellness_done', 'Thank you! I am grateful for your good advice. Remember to take a break.', 5000),
  wellness_that_mat: line('wellness_that_mat', 'That is the yoga mat.', 1600),
  wellness_that_teapot: line('wellness_that_teapot', 'That is the teapot.', 1400),
  wellness_that_bench: line('wellness_that_bench', 'That is the bench.', 1300),
  wellness_that_chimes: line('wellness_that_chimes', 'Those are the wind chimes.', 1800),
  wellness_that_pond: line('wellness_that_pond', 'That is the fish pond.', 1500),
  wellness_that_herbs: line('wellness_that_herbs', 'Those are the herbs.', 1400),
  wellness_word_stressed: line('wellness_word_stressed', 'Stressed.', 1000),
  wellness_word_calm: line('wellness_word_calm', 'Calm.', 850),
  wellness_word_worried: line('wellness_word_worried', 'Worried.', 950),
  wellness_word_grateful: line('wellness_word_grateful', 'Grateful.', 1000),
  wellness_word_tired: line('wellness_word_tired', 'Tired.', 900),
  wellness_word_tea: line('wellness_word_tea', 'Mint tea.', 1100),
};
