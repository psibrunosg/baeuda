import type { SpeechLine } from './line';
import type { VisemeCue } from '../../domain/types';

// Snowy Alpine Village (A2): winter words and "It's + adjective" (freezing, cozy). Prefix is `winter_`.
export type WinterSpeechKey =
  | 'winter_welcome'
  | 'winter_ask_snowman'
  | 'winter_ask_gloves'
  | 'winter_ask_skates'
  | 'winter_ask_cocoa'
  | 'winter_done'
  | 'winter_host_bye'
  | 'winter_that_snowman'
  | 'winter_that_gloves'
  | 'winter_that_skates'
  | 'winter_that_cocoa'
  | 'winter_that_sled'
  | 'winter_that_lake'
  | 'winter_word_snow'
  | 'winter_word_ice'
  | 'winter_word_skate'
  | 'winter_word_gloves'
  | 'winter_word_freezing'
  | 'winter_word_cozy'
  | 'winter_word_holiday'
  | 'winter_word_memories'
  | 'winter_word_hot_chocolate';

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

const line = (key: WinterSpeechKey, phrase: string, ms: number): SpeechLine => ({
  src: `/audio/lesson1/${key}.mp3`,
  phrase,
  fallbackDurationMs: ms,
  cues: cuesFor(phrase, ms),
});

export const WINTER_AUDIO_LINES: Record<WinterSpeechKey, SpeechLine> = {
  // Greta, the alpine guide: warm and calm
  winter_welcome: line('winter_welcome', "Hi! I'm Greta. Welcome to the winter village! It's snowing today. Tap me to start.", 5500),
  winter_ask_snowman: line('winter_ask_snowman', 'Look at all the snow! Someone made a snowman. Can you find the snowman?', 4500),
  winter_ask_gloves: line(
    'winter_ask_gloves',
    "Yes, the snowman has a red scarf! But it's freezing today. Your hands are cold. Can you find the gloves?",
    6600,
  ),
  winter_ask_skates: line('winter_ask_skates', "Now your hands are warm! Let's skate on the ice. Can you find the skates?", 4700),
  winter_ask_cocoa: line('winter_ask_cocoa', "Great skating! But now you're cold again. Let's find a hot chocolate. It's so cozy by the stall.", 6200),
  winter_done: line('winter_done', 'Mmm, hot chocolate! What a cozy holiday. We made good memories today. Thank you!', 5600),
  winter_host_bye: line('winter_host_bye', 'Enjoy the winter village! Stay warm.', 3000),
  winter_that_snowman: line('winter_that_snowman', 'That is the snowman. He has a red scarf.', 3100),
  winter_that_gloves: line('winter_that_gloves', 'Those are warm gloves.', 2100),
  winter_that_skates: line('winter_that_skates', 'Those are skates. They are for the ice.', 2800),
  winter_that_cocoa: line('winter_that_cocoa', 'That is the hot chocolate stall.', 2600),
  winter_that_sled: line('winter_that_sled', 'That is a wooden sled.', 2200),
  winter_that_lake: line('winter_that_lake', 'That is the frozen lake. The ice is thick.', 3300),
  winter_word_snow: line('winter_word_snow', 'Snow.', 1100),
  winter_word_ice: line('winter_word_ice', 'Ice.', 1100),
  winter_word_skate: line('winter_word_skate', 'Skate.', 1100),
  winter_word_gloves: line('winter_word_gloves', 'Gloves.', 1100),
  winter_word_freezing: line('winter_word_freezing', 'Freezing.', 1200),
  winter_word_cozy: line('winter_word_cozy', 'Cozy.', 1100),
  winter_word_holiday: line('winter_word_holiday', 'Holiday.', 1200),
  winter_word_memories: line('winter_word_memories', 'Memories.', 1200),
  winter_word_hot_chocolate: line('winter_word_hot_chocolate', 'Hot chocolate.', 1500),
};
