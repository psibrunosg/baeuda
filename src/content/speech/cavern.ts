import type { VisemeCue } from '../../domain/types';
import type { SpeechLine } from './line';

// Prefix is `cavern_`, never `world_`: that one counts toward the street badges.
export type CavernSpeechKey =
  | 'cavern_welcome'
  | 'cavern_ask_blue'
  | 'cavern_ask_purple'
  | 'cavern_ask_green'
  | 'cavern_ask_red'
  | 'cavern_ask_echo'
  | 'cavern_echo'
  | 'cavern_done'
  | 'cavern_about_lantern'
  | 'cavern_about_blue'
  | 'cavern_about_purple'
  | 'cavern_about_green'
  | 'cavern_about_red'
  | 'cavern_about_echo'
  | 'cavern_word_dark'
  | 'cavern_word_light'
  | 'cavern_word_shine'
  | 'cavern_word_glow'
  | 'cavern_word_blue'
  | 'cavern_word_green'
  | 'cavern_word_purple'
  | 'cavern_word_red'
  | 'cavern_word_under'
  | 'cavern_word_behind'
  | 'cavern_word_inside'
  | 'cavern_word_across'
  | 'cavern_word_echo'
  | 'cavern_word_crystal';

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

// Own `line`, as the museum's: it derives the mouth cues from the phrase.
const line = (key: CavernSpeechKey, phrase: string, ms: number): SpeechLine => ({
  src: `/audio/lesson1/${key}.mp3`,
  phrase,
  fallbackDurationMs: ms,
  cues: cuesFor(phrase, ms),
});

export const CAVERN_AUDIO_LINES: Record<CavernSpeechKey, SpeechLine> = {
  cavern_welcome: line('cavern_welcome', 'Hello! It is dark here. Please light the lantern.', 3800),
  cavern_ask_blue: line('cavern_ask_blue', 'Good, now we have light! Find the blue crystal under the bridge.', 4300),
  cavern_ask_purple: line('cavern_ask_purple', 'Look at it shine! Now find the purple crystal behind the rock.', 4200),
  cavern_ask_green: line('cavern_ask_green', 'See it glow! Find the green crystal inside the old chest.', 4000),
  cavern_ask_red: line('cavern_ask_red', 'Great! Go across the bridge and find the red crystal.', 3600),
  cavern_ask_echo: line('cavern_ask_echo', 'This cave has an echo. Tap the wall and say: Hello!', 3800),
  cavern_echo: line('cavern_echo', 'Hello... hello... hello...', 2800),
  cavern_done: line('cavern_done', 'You did it! The cave says hello to you. Thank you!', 3600),
  cavern_about_lantern: line('cavern_about_lantern', 'This is a lantern. It gives light.', 2600),
  cavern_about_blue: line('cavern_about_blue', 'This crystal is blue. It is under the bridge.', 3200),
  cavern_about_purple: line('cavern_about_purple', 'This crystal is purple. It is behind the rock.', 3200),
  cavern_about_green: line('cavern_about_green', 'This crystal is green. It is inside the chest.', 3200),
  cavern_about_red: line('cavern_about_red', 'This crystal is red. It is across the river.', 3200),
  cavern_about_echo: line('cavern_about_echo', 'This is the echo wall. It repeats your words.', 3200),
  cavern_word_dark: line('cavern_word_dark', 'It is dark.', 1200),
  cavern_word_light: line('cavern_word_light', 'A light.', 1100),
  cavern_word_shine: line('cavern_word_shine', 'Crystals shine.', 1400),
  cavern_word_glow: line('cavern_word_glow', 'Crystals glow.', 1400),
  cavern_word_blue: line('cavern_word_blue', 'It is blue.', 1200),
  cavern_word_green: line('cavern_word_green', 'It is green.', 1200),
  cavern_word_purple: line('cavern_word_purple', 'It is purple.', 1300),
  cavern_word_red: line('cavern_word_red', 'It is red.', 1200),
  cavern_word_under: line('cavern_word_under', 'Under the bridge.', 1500),
  cavern_word_behind: line('cavern_word_behind', 'Behind the rock.', 1500),
  cavern_word_inside: line('cavern_word_inside', 'Inside the chest.', 1500),
  cavern_word_across: line('cavern_word_across', 'Across the river.', 1500),
  cavern_word_echo: line('cavern_word_echo', 'An echo.', 1200),
  cavern_word_crystal: line('cavern_word_crystal', 'A crystal.', 1200),
};
