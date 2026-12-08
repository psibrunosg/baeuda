import type { SpeechLine } from './line';
import type { VisemeCue } from '../../domain/types';

// Prefix is `restaurant_`, never `world_`: that one counts toward the street badges.
export type RestaurantSpeechKey =
  | 'restaurant_welcome'
  | 'restaurant_ask_book'
  | 'restaurant_ask_table'
  | 'restaurant_ask_menu'
  | 'restaurant_ask_starter'
  | 'restaurant_ask_main'
  | 'restaurant_ask_nuts'
  | 'restaurant_ask_dessert'
  | 'restaurant_ask_bill'
  | 'restaurant_ask_tip'
  | 'restaurant_done'
  | 'restaurant_voucher'
  | 'restaurant_that_book'
  | 'restaurant_that_table'
  | 'restaurant_that_menu'
  | 'restaurant_that_starter'
  | 'restaurant_that_main'
  | 'restaurant_that_nuts'
  | 'restaurant_that_dessert'
  | 'restaurant_that_bill'
  | 'restaurant_that_tip'
  | 'restaurant_word_menu'
  | 'restaurant_word_starter'
  | 'restaurant_word_main_course'
  | 'restaurant_word_dessert'
  | 'restaurant_word_allergic'
  | 'restaurant_word_delicious'
  | 'restaurant_word_bill'
  | 'restaurant_word_tip'
  | 'restaurant_word_would_you_like';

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

const line = (key: RestaurantSpeechKey, phrase: string, ms: number): SpeechLine => ({
  src: `/audio/lesson1/${key}.mp3`,
  phrase,
  fallbackDurationMs: ms,
  cues: cuesFor(phrase, ms),
});

export const RESTAURANT_AUDIO_LINES: Record<RestaurantSpeechKey, SpeechLine> = {
  restaurant_welcome: line('restaurant_welcome', "Good evening! Welcome to the Cozy Bistro. I'm Marco. Come and say hello.", 4600),
  restaurant_ask_book: line('restaurant_ask_book', 'Do you have a reservation? What name is it under? Find it in the book.', 4200),
  restaurant_ask_table: line('restaurant_ask_table', 'Yes, here is your reservation. Your table is by the window. Sit at the table.', 4800),
  restaurant_ask_menu: line('restaurant_ask_menu', 'Would you like to see the menu? Open the menu.', 3300),
  restaurant_ask_starter: line('restaurant_ask_starter', 'Would you like a starter? The tomato soup is very good. Take the starter.', 4600),
  restaurant_ask_main: line('restaurant_ask_main', 'And for the main course? Would you like the pasta? Take the main course.', 4600),
  restaurant_ask_nuts: line('restaurant_ask_nuts', 'Was it delicious? Before dessert: are you allergic to anything? Point to the nuts if you are.', 5000),
  restaurant_ask_dessert: line('restaurant_ask_dessert', 'You are allergic to nuts, no problem. Would you like the strawberry dessert? It has no nuts.', 5600),
  restaurant_ask_bill: line('restaurant_ask_bill', 'Would you like the bill? It is on the brass tray.', 3400),
  restaurant_ask_tip: line('restaurant_ask_tip', 'Would you like to leave a tip? Put a coin in the tip jar.', 3800),
  restaurant_done: line('restaurant_done', 'Thank you! Here is a dinner voucher for your next visit. Good night!', 4400),
  restaurant_voucher: line('restaurant_voucher', 'A dinner voucher.', 1600),
  restaurant_that_book: line('restaurant_that_book', 'That is the reservation book.', 2400),
  restaurant_that_table: line('restaurant_that_table', 'That is your table.', 2000),
  restaurant_that_menu: line('restaurant_that_menu', 'That is the menu.', 2000),
  restaurant_that_starter: line('restaurant_that_starter', 'That is the starter, a tomato soup.', 2700),
  restaurant_that_main: line('restaurant_that_main', 'That is the main course, the pasta.', 2700),
  restaurant_that_nuts: line('restaurant_that_nuts', 'Those are nuts.', 1900),
  restaurant_that_dessert: line('restaurant_that_dessert', 'That is the dessert.', 2100),
  restaurant_that_bill: line('restaurant_that_bill', 'That is the bill.', 2000),
  restaurant_that_tip: line('restaurant_that_tip', 'That is the tip jar.', 2100),
  restaurant_word_menu: line('restaurant_word_menu', 'The menu.', 1100),
  restaurant_word_starter: line('restaurant_word_starter', 'A starter.', 1200),
  restaurant_word_main_course: line('restaurant_word_main_course', 'The main course.', 1400),
  restaurant_word_dessert: line('restaurant_word_dessert', 'A dessert.', 1200),
  restaurant_word_allergic: line('restaurant_word_allergic', 'I am allergic to nuts.', 1900),
  restaurant_word_delicious: line('restaurant_word_delicious', 'It is delicious!', 1500),
  restaurant_word_bill: line('restaurant_word_bill', 'The bill, please.', 1500),
  restaurant_word_tip: line('restaurant_word_tip', 'A tip.', 1000),
  restaurant_word_would_you_like: line('restaurant_word_would_you_like', 'Would you like some water?', 1900),
};
