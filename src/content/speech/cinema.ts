import type { SpeechLine } from './line';
import type { VisemeCue } from '../../domain/types';

// Prefix is `cinema_`, never `world_`: that one counts toward the street badges.
export type CinemaSpeechKey =
  | 'cinema_welcome'
  | 'cinema_ask_movie'
  | 'cinema_ask_ticket'
  | 'cinema_ask_popcorn'
  | 'cinema_ask_seat'
  | 'cinema_ask_screen'
  | 'cinema_ask_recommend'
  | 'cinema_done'
  | 'cinema_stub'
  | 'cinema_that_posters'
  | 'cinema_that_ticket'
  | 'cinema_that_popcorn'
  | 'cinema_that_seat'
  | 'cinema_that_screen'
  | 'cinema_word_movie'
  | 'cinema_word_seat'
  | 'cinema_word_row'
  | 'cinema_word_popcorn'
  | 'cinema_word_funny'
  | 'cinema_word_exciting'
  | 'cinema_word_boring'
  | 'cinema_word_recommend';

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

const line = (key: CinemaSpeechKey, phrase: string, ms: number): SpeechLine => ({
  src: `/audio/lesson1/${key}.mp3`,
  phrase,
  fallbackDurationMs: ms,
  cues: cuesFor(phrase, ms),
});

export const CINEMA_AUDIO_LINES: Record<CinemaSpeechKey, SpeechLine> = {
  cinema_welcome: line('cinema_welcome', "Hello! Welcome to the Baeuda Cinema. I'm Sam, the usher. Come and say hello.", 4800),
  cinema_ask_movie: line('cinema_ask_movie', 'Look at the movie posters! This one is funny, that one is exciting, and that one is boring.', 6200),
  cinema_ask_ticket: line('cinema_ask_ticket', "Laugh Party is a funny movie. Let's watch it! Now buy a ticket at the box office.", 5900),
  cinema_ask_popcorn: line('cinema_ask_popcorn', 'The next show is at seven, in ten minutes. Would you like some popcorn? Take a bucket.', 5600),
  cinema_ask_seat: line('cinema_ask_seat', 'Let me see your ticket. Row C, seat five. Row C is the third row. Find your seat.', 5400),
  cinema_ask_screen: line('cinema_ask_screen', "Yes, that's your seat! Sit down. The lights go down and the movie starts. Look at the screen.", 6300),
  cinema_ask_recommend: line(
    'cinema_ask_recommend',
    'What a great movie! Was it funny, exciting or boring? I think it was really funny! Come and see me.',
    7100,
  ),
  cinema_done: line('cinema_done', "Did you like it? I recommend this movie to my friends! Here's your ticket stub. See you at the next show!", 6700),
  cinema_stub: line('cinema_stub', 'A movie ticket stub.', 1600),
  cinema_that_posters: line('cinema_that_posters', 'Those are the movie posters.', 2300),
  cinema_that_ticket: line('cinema_that_ticket', 'That is the box office. You buy a ticket there.', 3000),
  cinema_that_popcorn: line('cinema_that_popcorn', 'That is the popcorn machine.', 2300),
  cinema_that_seat: line('cinema_that_seat', 'That is row C, seat five.', 2100),
  cinema_that_screen: line('cinema_that_screen', 'That is the screen.', 1900),
  cinema_word_movie: line('cinema_word_movie', 'A movie.', 1100),
  cinema_word_seat: line('cinema_word_seat', 'This is my seat.', 1400),
  cinema_word_row: line('cinema_word_row', 'Row C.', 1000),
  cinema_word_popcorn: line('cinema_word_popcorn', 'Popcorn, please.', 1400),
  cinema_word_funny: line('cinema_word_funny', 'It was funny!', 1300),
  cinema_word_exciting: line('cinema_word_exciting', 'It was exciting!', 1400),
  cinema_word_boring: line('cinema_word_boring', 'It was boring.', 1300),
  cinema_word_recommend: line('cinema_word_recommend', 'I recommend this movie.', 1900),
};
