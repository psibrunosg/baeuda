import type { SpeechLine } from './line';
import type { VisemeCue } from '../../domain/types';

// Open-Air Flea Market, A2: materials (antique, handmade, wooden, silver) and bargaining (discount, cheaper). Prefix is `flea_`.
export type FleaSpeechKey =
  | 'flea_welcome'
  | 'flea_ask_clock'
  | 'flea_ask_vase'
  | 'flea_ask_record'
  | 'flea_ask_camera'
  | 'flea_ask_price'
  | 'flea_ask_friend'
  | 'flea_done'
  | 'flea_seller_bye'
  | 'flea_artisan_bye'
  | 'flea_recast'
  | 'flea_camera'
  | 'flea_that_clock'
  | 'flea_that_vase'
  | 'flea_that_record'
  | 'flea_that_camera'
  | 'flea_that_artisan'
  | 'flea_that_card'
  | 'flea_word_antique'
  | 'flea_word_handmade'
  | 'flea_word_wooden'
  | 'flea_word_silver'
  | 'flea_word_discount'
  | 'flea_word_cheaper'
  | 'flea_word_bargain'
  | 'flea_word_worth';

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

const line = (key: FleaSpeechKey, phrase: string, ms: number): SpeechLine => ({
  src: `/audio/lesson1/${key}.mp3`,
  phrase,
  fallbackDurationMs: ms,
  cues: cuesFor(phrase, ms),
});

export const FLEA_AUDIO_LINES: Record<FleaSpeechKey, SpeechLine> = {
  flea_welcome: line('flea_welcome', "Hi! I'm Gus. Welcome to the flea market! Every old thing has a story. Tap me to start.", 5800),
  flea_ask_clock: line('flea_ask_clock', 'Great! Look at this clock. It is antique. It is very old. Tap the clock.', 5000),
  flea_ask_vase: line('flea_ask_vase', 'Yes, an antique clock! Now the vase. Mia made it by hand. It is handmade. Tap the vase.', 6200),
  flea_ask_record: line('flea_ask_record', 'Beautiful! Now the record player. It is wooden, and it plays old records. Tap the record player.', 6400),
  flea_ask_camera: line('flea_ask_camera', 'Nice! Now the camera. It is silver. Tap the camera.', 4200),
  flea_ask_price: line('flea_ask_price', 'This camera is twenty dollars. That is a lot! Do you want a discount?', 4800),
  flea_ask_friend: line('flea_ask_friend', 'OK, ten dollars! It is cheaper now. What a bargain! Look, Mia has a stall. Say hi.', 5800),
  flea_done: line('flea_done', 'Hi! A silver camera for ten dollars? That is a bargain! It is worth more! Come back soon!', 5600),
  flea_seller_bye: line('flea_seller_bye', 'Enjoy the flea market! See you!', 2400),
  flea_artisan_bye: line('flea_artisan_bye', 'See you! Come back soon!', 2000),
  flea_recast: line('flea_recast', 'You can pay twenty dollars, but a discount is cheaper. Do you want a discount?', 5200),
  flea_camera: line('flea_camera', 'A silver camera.', 1500),
  flea_that_clock: line('flea_that_clock', 'That is a clock.', 1600),
  flea_that_vase: line('flea_that_vase', 'That is a vase.', 1500),
  flea_that_record: line('flea_that_record', 'That is a record player.', 2000),
  flea_that_camera: line('flea_that_camera', 'That is a camera.', 1700),
  flea_that_artisan: line('flea_that_artisan', 'That is Mia. She makes vases.', 2400),
  flea_that_card: line('flea_that_card', 'That is a card for answering.', 2000),
  flea_word_antique: line('flea_word_antique', 'An antique clock.', 1500),
  flea_word_handmade: line('flea_word_handmade', 'A handmade vase.', 1500),
  flea_word_wooden: line('flea_word_wooden', 'A wooden record player.', 1900),
  flea_word_silver: line('flea_word_silver', 'A silver camera.', 1500),
  flea_word_discount: line('flea_word_discount', 'Can I have a discount?', 2000),
  flea_word_cheaper: line('flea_word_cheaper', 'It is cheaper.', 1300),
  flea_word_bargain: line('flea_word_bargain', 'What a bargain!', 1400),
  flea_word_worth: line('flea_word_worth', 'It is worth it!', 1400),
};
