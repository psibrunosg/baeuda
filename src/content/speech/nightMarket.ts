import type { SpeechLine } from './line';
import type { VisemeCue } from '../../domain/types';

// Street Food Night Market, A1-A2: ordering street food (spicy / mild / crunchy), take away, "Try this!" and
// "What do you recommend?". Prefix is `night_`, never `world_`. The speaker is the second part of the key.
export type NightMarketSpeechKey =
  | 'night_mia_welcome'
  | 'night_mia_ask_taco'
  | 'night_luis_ask_sauce'
  | 'night_luis_recast'
  | 'night_luis_give'
  | 'night_mei_ask'
  | 'night_mei_give'
  | 'night_sam_ask'
  | 'night_sam_recommend'
  | 'night_sam_give'
  | 'night_mia_done'
  | 'night_mia_bye'
  | 'night_box'
  | 'night_that_taco'
  | 'night_that_noodles'
  | 'night_that_waffle'
  | 'night_that_bag'
  | 'night_that_berry'
  | 'night_that_card'
  | 'night_word_taco'
  | 'night_word_noodles'
  | 'night_word_waffle'
  | 'night_word_spicy'
  | 'night_word_mild'
  | 'night_word_crunchy'
  | 'night_word_take_away';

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

const line = (key: NightMarketSpeechKey, phrase: string, ms: number): SpeechLine => ({
  src: `/audio/lesson1/${key}.mp3`,
  phrase,
  fallbackDurationMs: ms,
  cues: cuesFor(phrase, ms),
});

export const NIGHT_MARKET_AUDIO_LINES: Record<NightMarketSpeechKey, SpeechLine> = {
  night_mia_welcome: line('night_mia_welcome', "Hi! I'm Mia. Welcome to the Night Market! I'm hungry. Tap me to start.", 5400),
  night_mia_ask_taco: line('night_mia_ask_taco', "Look, a taco truck! I can't eat spicy food. Let's get a taco. Tap the taco truck.", 6200),
  night_luis_ask_sauce: line('night_luis_ask_sauce', 'Hello! A taco, great! Spicy or mild?', 3400),
  night_luis_recast: line('night_luis_recast', "Spicy is hot. Your friend can't eat spicy food. Mild, please! Tap mild.", 5200),
  night_luis_give: line('night_luis_give', "Here is your mild taco. It's crunchy! Now tap the noodle truck.", 4600),
  night_mei_ask: line('night_mei_ask', 'Hi! Hot noodles, coming up! Take away? Tap the bag.', 4200),
  night_mei_give: line('night_mei_give', 'Here you go. Noodles, take away! Now something sweet. Tap the waffle truck.', 5600),
  night_sam_ask: line('night_sam_ask', "Hi! I'm Sam. What would you like? Tap: What do you recommend?", 4800),
  night_sam_recommend: line('night_sam_recommend', 'Try this! The strawberry waffle is my favorite. I recommend it! Tap the waffle.', 6000),
  night_sam_give: line('night_sam_give', 'Here you go, a strawberry waffle! Your friend Mia is at the table. Say hi.', 5200),
  night_mia_done: line('night_mia_done', 'Mmm, my taco is crunchy and mild. Thank you! Try this waffle with me!', 5000),
  night_mia_bye: line('night_mia_bye', 'Have a great night! See you at the market!', 3000),
  night_box: line('night_box', 'A street food box.', 1700),
  night_that_taco: line('night_that_taco', 'That is the taco truck.', 2000),
  night_that_noodles: line('night_that_noodles', 'That is the noodle truck.', 2100),
  night_that_waffle: line('night_that_waffle', 'That is the waffle truck.', 2100),
  night_that_bag: line('night_that_bag', 'That is a bag for take away.', 2500),
  night_that_berry: line('night_that_berry', 'That is a strawberry waffle.', 2500),
  night_that_card: line('night_that_card', 'That is a card for answering.', 2000),
  night_word_taco: line('night_word_taco', 'A taco, please.', 1500),
  night_word_noodles: line('night_word_noodles', 'Noodles, please.', 1600),
  night_word_waffle: line('night_word_waffle', 'A waffle!', 1200),
  night_word_spicy: line('night_word_spicy', 'It is spicy!', 1400),
  night_word_mild: line('night_word_mild', 'It is mild.', 1400),
  night_word_crunchy: line('night_word_crunchy', 'It is crunchy!', 1500),
  night_word_take_away: line('night_word_take_away', 'Take away, please.', 1700),
};
