import type { SpeechLine } from './line';
import type { VisemeCue } from '../../domain/types';

// Camping & National Forest, A1-A2: set up camp, then "last night" in the past. Prefix is `camp_`.
export type CampsiteSpeechKey =
  | 'camp_welcome'
  | 'camp_ask_tent'
  | 'camp_ask_bag'
  | 'camp_ask_flashlight'
  | 'camp_ask_fire'
  | 'camp_ask_lake'
  | 'camp_ask_warm'
  | 'campsite_done'
  | 'camp_that_tent'
  | 'camp_that_sleeping_bag'
  | 'camp_that_flashlight'
  | 'camp_that_campfire'
  | 'camp_that_lake'
  | 'camp_that_canoe'
  | 'camp_that_lantern'
  | 'camp_that_backpack'
  | 'camp_that_sign'
  | 'camp_word_tent'
  | 'camp_word_campfire'
  | 'camp_word_sleeping_bag'
  | 'camp_word_flashlight'
  | 'camp_word_forest'
  | 'camp_word_lake'
  | 'camp_word_last_night';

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

const line = (key: CampsiteSpeechKey, phrase: string, ms: number): SpeechLine => ({
  src: `/audio/lesson1/${key}.mp3`,
  phrase,
  fallbackDurationMs: ms,
  cues: cuesFor(phrase, ms),
});

export const CAMPSITE_AUDIO_LINES: Record<CampsiteSpeechKey, SpeechLine> = {
  camp_welcome: line('camp_welcome', 'Welcome to the forest! I am your guide. Tap me to start.', 3900),
  camp_ask_tent: line('camp_ask_tent', "Let's set up camp. First, touch the tent.", 3000),
  camp_ask_bag: line('camp_ask_bag', 'Good! Now touch the sleeping bag. It goes in the tent.', 3650),
  camp_ask_flashlight: line('camp_ask_flashlight', 'It is dark in the forest. Find the flashlight.', 3450),
  camp_ask_fire: line('camp_ask_fire', 'You found it! Now touch the campfire and light it.', 3250),
  camp_ask_lake: line('camp_ask_lake', 'Last night I sat by the fire and saw stars on the lake. Where did I see the stars?', 5300),
  camp_ask_warm: line('camp_ask_warm', 'Then I was cold, so I slept in something warm. What did I sleep in?', 4650),
  campsite_done: line('campsite_done', 'Yes! I slept in my sleeping bag. We had a great night!', 3800),
  camp_that_tent: line('camp_that_tent', 'That is the tent.', 1900),
  camp_that_sleeping_bag: line('camp_that_sleeping_bag', 'That is the sleeping bag.', 2300),
  camp_that_flashlight: line('camp_that_flashlight', 'That is the flashlight.', 2200),
  camp_that_campfire: line('camp_that_campfire', 'That is the campfire.', 2150),
  camp_that_lake: line('camp_that_lake', 'That is the lake.', 1750),
  camp_that_canoe: line('camp_that_canoe', 'That is the canoe.', 2050),
  camp_that_lantern: line('camp_that_lantern', 'That is the lantern.', 2050),
  camp_that_backpack: line('camp_that_backpack', 'That is the backpack.', 2000),
  camp_that_sign: line('camp_that_sign', 'That is the trail sign.', 2350),
  camp_word_tent: line('camp_word_tent', 'Tent.', 800),
  camp_word_campfire: line('camp_word_campfire', 'Campfire.', 1000),
  camp_word_sleeping_bag: line('camp_word_sleeping_bag', 'Sleeping bag.', 1150),
  camp_word_flashlight: line('camp_word_flashlight', 'Flashlight.', 1000),
  camp_word_forest: line('camp_word_forest', 'Forest.', 900),
  camp_word_lake: line('camp_word_lake', 'Lake.', 800),
  camp_word_last_night: line('camp_word_last_night', 'Last night.', 1000),
};
