import type { SpeechLine } from './line';
import type { VisemeCue } from '../../domain/types';

// Amusement Pier & Boardwalk, A1-A2: feelings, height and speed, and invitations. Prefix is `pier_`, never `world_`.
export type AmusementSpeechKey =
  | 'pier_welcome'
  | 'pier_ask_ticket'
  | 'pier_ask_wheel'
  | 'pier_ask_carousel'
  | 'pier_ask_feel'
  | 'pier_ask_rings'
  | 'pier_ask_icecream'
  | 'pier_ask_friend'
  | 'pier_done'
  | 'pier_joe_bye'
  | 'pier_lia_bye'
  | 'pier_recast'
  | 'pier_prize'
  | 'pier_that_ticket'
  | 'pier_that_wheel'
  | 'pier_that_carousel'
  | 'pier_that_rings'
  | 'pier_that_icecream'
  | 'pier_that_friend'
  | 'pier_that_card'
  | 'pier_word_ferris_wheel'
  | 'pier_word_carousel'
  | 'pier_word_ride'
  | 'pier_word_spin'
  | 'pier_word_prize'
  | 'pier_word_ice_cream'
  | 'pier_word_excited'
  | 'pier_word_scared';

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

const line = (key: AmusementSpeechKey, phrase: string, ms: number): SpeechLine => ({
  src: `/audio/lesson1/${key}.mp3`,
  phrase,
  fallbackDurationMs: ms,
  cues: cuesFor(phrase, ms),
});

export const AMUSEMENT_AUDIO_LINES: Record<AmusementSpeechKey, SpeechLine> = {
  pier_welcome: line('pier_welcome', "Hi! I'm Joe. Welcome to the Baeuda Pier! Do you want to have fun? Tap me to start.", 5400),
  pier_ask_ticket: line('pier_ask_ticket', 'Great! First, buy a ticket at the ticket booth.', 3300),
  pier_ask_wheel: line('pier_ask_wheel', "Got your ticket! Look at the Ferris wheel. It is very high! Let's ride!", 5000),
  pier_ask_carousel: line('pier_ask_carousel', "Wow, what a view! Now the carousel. It spins round and round. Let's ride!", 5200),
  pier_ask_feel: line('pier_ask_feel', 'That was fun! Are you scared or excited?', 3000),
  pier_ask_rings: line('pier_ask_rings', "Me too, I'm excited! Now throw a ring at the bottles and win a prize!", 4800),
  pier_ask_icecream: line('pier_ask_icecream', 'Great throw! You win a prize! Now, do you want an ice cream?', 4200),
  pier_ask_friend: line('pier_ask_friend', 'Yummy! Look, your friend Lia is on the boardwalk. Say hi.', 4000),
  pier_done: line('pier_done', "Hi! Let's ride the Ferris wheel together! Come on, let's ride!", 4300),
  pier_joe_bye: line('pier_joe_bye', 'Have fun at the pier! See you!', 2400),
  pier_lia_bye: line('pier_lia_bye', "See you at the pier! Let's ride again!", 2800),
  pier_recast: line('pier_recast', "It's OK to be scared sometimes. But the carousel is gentle. I am excited! Are you excited?", 5600),
  pier_prize: line('pier_prize', 'A teddy bear prize.', 1700),
  pier_that_ticket: line('pier_that_ticket', 'That is the ticket booth. You buy a ticket there.', 3200),
  pier_that_wheel: line('pier_that_wheel', 'That is the Ferris wheel.', 2000),
  pier_that_carousel: line('pier_that_carousel', 'That is the carousel.', 1700),
  pier_that_rings: line('pier_that_rings', 'That is the ring toss. You throw a ring and win a prize.', 3800),
  pier_that_icecream: line('pier_that_icecream', 'That is the ice cream cart.', 2100),
  pier_that_friend: line('pier_that_friend', 'That is Lia. She is on the boardwalk.', 2700),
  pier_that_card: line('pier_that_card', 'That is a card for answering.', 2000),
  pier_word_ferris_wheel: line('pier_word_ferris_wheel', 'Ferris wheel.', 1200),
  pier_word_carousel: line('pier_word_carousel', 'Carousel.', 1000),
  pier_word_ride: line('pier_word_ride', "Let's ride!", 1200),
  pier_word_spin: line('pier_word_spin', 'It spins.', 1100),
  pier_word_prize: line('pier_word_prize', 'A prize!', 1100),
  pier_word_ice_cream: line('pier_word_ice_cream', 'Ice cream, please.', 1600),
  pier_word_excited: line('pier_word_excited', 'I am excited!', 1500),
  pier_word_scared: line('pier_word_scared', 'I am scared.', 1400),
};
