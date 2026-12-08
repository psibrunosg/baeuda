import type { SpeechLine } from './line';
import type { VisemeCue } from '../../domain/types';

// Community Fire & Police Station, A2-B1: lost things, an address, giving directions, safety.
// Prefix is `civic_`; Firefighter Rosa's requests start with `civic_rosa_` so she gets her own voice.
export type CivicSpeechKey =
  | 'civic_welcome'
  | 'civic_ask_address'
  | 'civic_ask_straight'
  | 'civic_ask_left'
  | 'civic_ask_right'
  | 'civic_rosa_hydrant'
  | 'civic_rosa_cone'
  | 'civic_rosa_radio'
  | 'civic_rosa_truck'
  | 'civic_done'
  | 'civic_that_backpack'
  | 'civic_that_umbrella'
  | 'civic_that_address'
  | 'civic_that_straight'
  | 'civic_that_left'
  | 'civic_that_right'
  | 'civic_that_hydrant'
  | 'civic_that_cone'
  | 'civic_that_radio'
  | 'civic_that_truck'
  | 'civic_word_lost'
  | 'civic_word_turn_left'
  | 'civic_word_turn_right'
  | 'civic_word_straight_ahead'
  | 'civic_word_corner'
  | 'civic_word_help'
  | 'civic_word_address';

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

const line = (key: CivicSpeechKey, phrase: string, ms: number): SpeechLine => ({
  src: `/audio/lesson1/${key}.mp3`,
  phrase,
  fallbackDurationMs: ms,
  cues: cuesFor(phrase, ms),
});

export const CIVIC_AUDIO_LINES: Record<CivicSpeechKey, SpeechLine> = {
  civic_welcome: line(
    'civic_welcome',
    'Hi! I am Officer Sam. A boy lost his red backpack. Can you find it in the lost and found box?',
    6200,
  ),
  civic_ask_address: line(
    'civic_ask_address',
    'You found it! There is an address on the tag: five Park Street. Find it on the map.',
    5600,
  ),
  civic_ask_straight: line(
    'civic_ask_straight',
    "Let's tell him the way. First, go straight ahead. Which arrow is straight ahead?",
    5200,
  ),
  civic_ask_left: line('civic_ask_left', 'Good. At the corner, turn left. Which arrow is left?', 3800),
  civic_ask_right: line('civic_ask_right', 'Then turn right. Park Street is there! Which arrow is right?', 4300),
  civic_rosa_hydrant: line(
    'civic_rosa_hydrant',
    'Help! There is smoke on Park Street. We need water. Where is the hydrant?',
    5000,
  ),
  civic_rosa_cone: line('civic_rosa_cone', 'Great! Now put a cone on the street. Keep people safe.', 3900),
  civic_rosa_radio: line('civic_rosa_radio', 'Now call the team on the radio, please.', 2900),
  civic_rosa_truck: line('civic_rosa_truck', "Turn on the lights on the fire truck. Let's go!", 3300),
  civic_done: line('civic_done', 'Everyone is safe. Thank you for your help! Take this badge.', 4200),
  civic_that_backpack: line('civic_that_backpack', 'That is the red backpack.', 1700),
  civic_that_umbrella: line('civic_that_umbrella', 'That is the blue umbrella.', 1800),
  civic_that_address: line('civic_that_address', 'That is the map.', 1300),
  civic_that_straight: line('civic_that_straight', 'That arrow is straight ahead.', 2000),
  civic_that_left: line('civic_that_left', 'That arrow is left.', 1500),
  civic_that_right: line('civic_that_right', 'That arrow is right.', 1500),
  civic_that_hydrant: line('civic_that_hydrant', 'That is the hydrant.', 1450),
  civic_that_cone: line('civic_that_cone', 'That is the cone.', 1300),
  civic_that_radio: line('civic_that_radio', 'That is the radio.', 1350),
  civic_that_truck: line('civic_that_truck', 'That is the fire truck.', 1600),
  civic_word_lost: line('civic_word_lost', 'Lost.', 800),
  civic_word_turn_left: line('civic_word_turn_left', 'Turn left.', 1000),
  civic_word_turn_right: line('civic_word_turn_right', 'Turn right.', 1000),
  civic_word_straight_ahead: line('civic_word_straight_ahead', 'Straight ahead.', 1150),
  civic_word_corner: line('civic_word_corner', 'Corner.', 850),
  civic_word_help: line('civic_word_help', 'Help.', 800),
  civic_word_address: line('civic_word_address', 'Address.', 900),
};
