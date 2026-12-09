import type { SpeechLine } from './line';
import type { VisemeCue } from '../../domain/types';

// Baeuda Harbor & Marina, A2-B1: the compass, boats, fresh fish and the weather forecast. Prefix is `harbor_`.
export type HarborSpeechKey =
  | 'harbor_welcome'
  | 'harbor_ask_compass'
  | 'harbor_ask_east'
  | 'harbor_ask_anchor'
  | 'harbor_ask_fish'
  | 'harbor_ask_forecast'
  | 'harbor_ask_sail'
  | 'harbor_done'
  | 'harbor_captain_bye'
  | 'harbor_not_east'
  | 'harbor_that_compass'
  | 'harbor_that_boatEast'
  | 'harbor_that_boatWest'
  | 'harbor_that_anchor'
  | 'harbor_that_fish'
  | 'harbor_that_board'
  | 'harbor_that_net'
  | 'harbor_word_harbor'
  | 'harbor_word_captain'
  | 'harbor_word_north'
  | 'harbor_word_south'
  | 'harbor_word_east'
  | 'harbor_word_west'
  | 'harbor_word_sail'
  | 'harbor_word_anchor'
  | 'harbor_word_fish'
  | 'harbor_word_fresh'
  | 'harbor_word_forecast';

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

const line = (key: HarborSpeechKey, phrase: string, ms: number): SpeechLine => ({
  src: `/audio/lesson1/${key}.mp3`,
  phrase,
  fallbackDurationMs: ms,
  cues: cuesFor(phrase, ms),
});

export const HARBOR_AUDIO_LINES: Record<HarborSpeechKey, SpeechLine> = {
  // Captain Marta is warm and brisk
  harbor_welcome: line('harbor_welcome', "Good morning! I'm Captain Marta, and this is our harbor. Tap me to start.", 5000),
  harbor_ask_compass: line('harbor_ask_compass', 'Look at the compass. North is up. South is down. East is right, and west is left. Tap the compass.', 7600),
  harbor_ask_east: line('harbor_ask_east', 'Good! Now, which boat is in the east? Tap it.', 3600),
  harbor_ask_anchor: line('harbor_ask_anchor', 'Yes, the red boat is in the east. We sail today! First, lift the anchor. Tap the anchor.', 6500),
  harbor_ask_fish: line('harbor_ask_fish', 'Well done! Now, breakfast. I would like some fresh fish, please. Tap the fresh fish.', 6200),
  harbor_ask_forecast: line('harbor_ask_forecast', "Mmm, delicious! Now, what's the weather forecast? Tap the board.", 4700),
  harbor_ask_sail: line('harbor_ask_sail', 'Sunny, and no rain. Perfect weather to sail! Tap me and we go.', 4800),
  harbor_done: line('harbor_done', 'All aboard! We sail now. Thanks for your help, sailor!', 3900),
  harbor_captain_bye: line('harbor_captain_bye', 'Great work today! The sea is waiting. See you next time!', 3900),
  harbor_not_east: line('harbor_not_east', 'Almost! That boat is in the west, on the left. East is on the right.', 5200),
  harbor_that_compass: line('harbor_that_compass', 'That is the compass. It shows north, south, east and west.', 4300),
  harbor_that_boatEast: line('harbor_that_boatEast', 'That is the red boat. It is in the east.', 3000),
  harbor_that_boatWest: line('harbor_that_boatWest', 'That is the blue boat. It is in the west.', 3000),
  harbor_that_anchor: line('harbor_that_anchor', 'That is a heavy iron anchor.', 2200),
  harbor_that_fish: line('harbor_that_fish', 'Those are fresh fish from the sea.', 2500),
  harbor_that_board: line('harbor_that_board', 'That is the weather board.', 2000),
  harbor_that_net: line('harbor_that_net', 'That is a fishing net.', 1800),
  harbor_word_harbor: line('harbor_word_harbor', 'Harbor.', 900),
  harbor_word_captain: line('harbor_word_captain', 'Captain.', 950),
  harbor_word_north: line('harbor_word_north', 'North.', 850),
  harbor_word_south: line('harbor_word_south', 'South.', 850),
  harbor_word_east: line('harbor_word_east', 'East.', 800),
  harbor_word_west: line('harbor_word_west', 'West.', 800),
  harbor_word_sail: line('harbor_word_sail', 'Sail.', 800),
  harbor_word_anchor: line('harbor_word_anchor', 'Anchor.', 950),
  harbor_word_fish: line('harbor_word_fish', 'Fish.', 800),
  harbor_word_fresh: line('harbor_word_fresh', 'Fresh.', 850),
  harbor_word_forecast: line('harbor_word_forecast', 'Forecast.', 1000),
};
