import type { SpeechLine } from './line';
import type { VisemeCue } from '../../domain/types';

// Waterfall & Kayak Park, A1-A2: weekend fun, water safety and invitations. Prefix is `lake_`.
export type LakeSpeechKey =
  | 'lake_welcome'
  | 'lake_ask_safety'
  | 'lake_ask_rent'
  | 'lake_ask_paddle'
  | 'lake_ask_waterfall'
  | 'lake_ask_bridge'
  | 'lake_ask_friend'
  | 'lake_invite'
  | 'lake_done'
  | 'lake_max_thanks'
  | 'lake_coach_bye'
  | 'lake_not_safe'
  | 'lake_recast'
  | 'lake_that_jacket'
  | 'lake_that_sunglasses'
  | 'lake_that_sandwich'
  | 'lake_that_kayak'
  | 'lake_that_paddle'
  | 'lake_that_waterfall'
  | 'lake_that_bridge'
  | 'lake_that_friend'
  | 'lake_that_card'
  | 'lake_word_waterfall'
  | 'lake_word_kayak'
  | 'lake_word_paddle'
  | 'lake_word_bridge'
  | 'lake_word_picnic'
  | 'lake_word_weekend'
  | 'lake_word_life_jacket'
  | 'lake_word_join';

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

const line = (key: LakeSpeechKey, phrase: string, ms: number): SpeechLine => ({
  src: `/audio/lesson1/${key}.mp3`,
  phrase,
  fallbackDurationMs: ms,
  cues: cuesFor(phrase, ms),
});

export const LAKE_AUDIO_LINES: Record<LakeSpeechKey, SpeechLine> = {
  // Coach Rita is friendly and clear
  lake_welcome: line('lake_welcome', "Hi! I'm Coach Rita. It's the weekend. Do you want to rent a kayak? Tap me to start.", 5300),
  lake_ask_safety: line('lake_ask_safety', 'Great! Safety first. What do you need on the water?', 3300),
  lake_ask_rent: line('lake_ask_rent', "Yes, put on a life jacket! Now let's rent a kayak. I'd like to rent a kayak, please!", 5400),
  lake_ask_paddle: line('lake_ask_paddle', 'Here is your kayak. Now take a paddle.', 2600),
  lake_ask_waterfall: line('lake_ask_waterfall', "Good! Let's paddle on the lake. Where is the waterfall?", 3500),
  lake_ask_bridge: line('lake_ask_bridge', 'Look! The waterfall! Now paddle under the bridge.', 3300),
  lake_ask_friend: line('lake_ask_friend', 'Well done! Look, your friend Max is having a picnic. Say hi.', 3900),
  // Max is casual
  lake_invite: line('lake_invite', 'Hi! Would you like to join our picnic?', 2500),
  lake_done: line('lake_done', 'Great! Sit down and have a sandwich. Happy weekend!', 3300),
  lake_max_thanks: line('lake_max_thanks', 'Thanks for coming! See you next weekend!', 2600),
  // Coach Rita, once the outing is over
  lake_coach_bye: line('lake_coach_bye', 'Great job today! Enjoy the picnic with Max.', 2800),
  lake_not_safe: line('lake_not_safe', 'Not that one! On the water, you need a life jacket.', 3200),
  lake_recast: line('lake_recast', "Almost! To say yes to a friend, we say: Yes, I'd love to!", 3500),
  lake_that_jacket: line('lake_that_jacket', 'That is a life jacket.', 1500),
  lake_that_sunglasses: line('lake_that_sunglasses', 'Those are sunglasses.', 1400),
  lake_that_sandwich: line('lake_that_sandwich', 'That is a sandwich.', 1300),
  lake_that_kayak: line('lake_that_kayak', 'That is a kayak.', 1200),
  lake_that_paddle: line('lake_that_paddle', 'That is a paddle.', 1200),
  lake_that_waterfall: line('lake_that_waterfall', 'That is the waterfall.', 1500),
  lake_that_bridge: line('lake_that_bridge', 'That is the bridge.', 1300),
  lake_that_friend: line('lake_that_friend', 'That is Max. He is having a picnic.', 2300),
  lake_that_card: line('lake_that_card', 'That is a card for answering Max.', 2200),
  lake_word_waterfall: line('lake_word_waterfall', 'Waterfall.', 1000),
  lake_word_kayak: line('lake_word_kayak', 'Kayak.', 850),
  lake_word_paddle: line('lake_word_paddle', 'Paddle.', 850),
  lake_word_bridge: line('lake_word_bridge', 'Bridge.', 800),
  lake_word_picnic: line('lake_word_picnic', 'Picnic.', 900),
  lake_word_weekend: line('lake_word_weekend', 'Weekend.', 950),
  lake_word_life_jacket: line('lake_word_life_jacket', 'Life jacket.', 1100),
  lake_word_join: line('lake_word_join', 'Join.', 800),
};
