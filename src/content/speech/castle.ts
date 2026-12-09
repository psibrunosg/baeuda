import type { SpeechLine } from './line';
import type { VisemeCue } from '../../domain/types';

// Historic Castle Courtyard, A2-B1: king, queen, tower, bridge, stone, century, built, "used to". Prefix is `castle_`.
export type CastleSpeechKey =
  | 'castle_welcome'
  | 'castle_ask_tower'
  | 'castle_ask_bridge'
  | 'castle_ask_stone'
  | 'castle_ask_king'
  | 'castle_ask_queen'
  | 'castle_ask_plaque'
  | 'castle_ask_finish'
  | 'castle_done'
  | 'castle_guide_bye'
  | 'castle_not_king'
  | 'castle_that_tower'
  | 'castle_that_bridge'
  | 'castle_that_stone'
  | 'castle_that_king'
  | 'castle_that_queen'
  | 'castle_that_plaque'
  | 'castle_that_well'
  | 'castle_word_castle'
  | 'castle_word_tower'
  | 'castle_word_king'
  | 'castle_word_queen'
  | 'castle_word_century'
  | 'castle_word_used_to';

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

const line = (key: CastleSpeechKey, phrase: string, ms: number): SpeechLine => ({
  src: `/audio/lesson1/${key}.mp3`,
  phrase,
  fallbackDurationMs: ms,
  cues: cuesFor(phrase, ms),
});

export const CASTLE_AUDIO_LINES: Record<CastleSpeechKey, SpeechLine> = {
  // Edwin, the castle guide: proud and patient
  castle_welcome: line('castle_welcome', "Hello! I'm Edwin, your guide. Welcome to the old castle. Tap me to start.", 5200),
  castle_ask_tower: line('castle_ask_tower', 'This castle is very old. A guard used to watch from the tower. Tap the tower.', 5520),
  castle_ask_bridge: line('castle_ask_bridge', 'Yes, that is the tower. Now look at the water. People used to cross the bridge. Tap the bridge.', 6310),
  castle_ask_stone: line('castle_ask_stone', 'Good, the bridge is down! The whole castle is made of stone. Tap the big stone.', 5220),
  castle_ask_king: line('castle_ask_king', 'Yes, stone! Long ago, a king and a queen lived here. The king has a beard and a sword. Tap the king.', 6310),
  castle_ask_queen: line('castle_ask_queen', 'Yes, that is the king! The queen wears a long dress. Tap the queen.', 4860),
  castle_ask_plaque: line('castle_ask_plaque', 'Well done! Now, when was this castle built? Read the plaque. Tap it.', 4580),
  castle_ask_finish: line('castle_ask_finish', 'It was built in the twelfth century. That is a very long time ago! Tap me to finish.', 5710),
  castle_done: line('castle_done', 'Thank you! Kings and queens used to live here, and now you are my guest. Goodbye!', 5260),
  castle_guide_bye: line('castle_guide_bye', 'Come back soon! The old castle is always open.', 3880),
  castle_not_king: line('castle_not_king', 'Almost! That is the queen. The king has a beard and a sword.', 4390),
  castle_that_tower: line('castle_that_tower', 'That is the tower.', 1930),
  castle_that_bridge: line('castle_that_bridge', 'That is the bridge over the moat.', 2750),
  castle_that_stone: line('castle_that_stone', 'That is a big stone.', 2320),
  castle_that_king: line('castle_that_king', 'That is the king.', 1910),
  castle_that_queen: line('castle_that_queen', 'That is the queen.', 2020),
  castle_that_plaque: line('castle_that_plaque', 'That is the plaque. It tells the story of the castle.', 3850),
  castle_that_well: line('castle_that_well', 'That is the wishing well. People used to make wishes here.', 3960),
  castle_word_castle: line('castle_word_castle', 'Castle.', 970),
  castle_word_tower: line('castle_word_tower', 'Tower.', 950),
  castle_word_king: line('castle_word_king', 'King.', 850),
  castle_word_queen: line('castle_word_queen', 'Queen.', 930),
  castle_word_century: line('castle_word_century', 'Century.', 970),
  castle_word_used_to: line('castle_word_used_to', 'Used to.', 1120),
};
