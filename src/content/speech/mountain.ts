import type { SpeechLine } from './line';
import type { VisemeCue } from '../../domain/types';

// Prefix is `mountain_`, never `world_`: that one counts toward the street badges.
export type MountainSpeechKey =
  | 'mountain_welcome'
  | 'mountain_ask_climb'
  | 'mountain_ask_view'
  | 'mountain_ask_fire'
  | 'mountain_ask_colder'
  | 'mountain_done'
  | 'mountain_that_sign'
  | 'mountain_that_viewpoint'
  | 'mountain_that_binoculars'
  | 'mountain_that_fire'
  | 'mountain_that_cabin'
  | 'mountain_that_backpack'
  | 'mountain_word_trail'
  | 'mountain_word_climb'
  | 'mountain_word_view'
  | 'mountain_word_high'
  | 'mountain_word_windy'
  | 'mountain_word_badge';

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

const line = (key: MountainSpeechKey, phrase: string, ms: number): SpeechLine => ({
  src: `/audio/lesson1/${key}.mp3`,
  phrase,
  fallbackDurationMs: ms,
  cues: cuesFor(phrase, ms),
});

export const MOUNTAIN_AUDIO_LINES: Record<MountainSpeechKey, SpeechLine> = {
  mountain_welcome: line('mountain_welcome', 'Welcome to Misty Peak! Follow the trail. Find the trail sign.', 4290),
  mountain_ask_climb: line('mountain_ask_climb', 'Good! Now climb the trail. Go up to the viewpoint.', 3410),
  mountain_ask_view: line('mountain_ask_view', 'You are high up! See the view with the binoculars.', 3350),
  mountain_ask_fire: line('mountain_ask_fire', 'What a view! But it is windy and cold. Go to the campfire.', 4030),
  mountain_ask_colder: line('mountain_ask_colder', 'It is warm by the fire. Up there it is higher and colder. Go to the colder place.', 5460),
  mountain_done: line('mountain_done', 'Yes! Up there it is higher and colder. Great job, hiker!', 4310),
  mountain_that_sign: line('mountain_that_sign', 'That is the trail sign.', 2280),
  mountain_that_viewpoint: line('mountain_that_viewpoint', 'That is the viewpoint.', 1860),
  mountain_that_binoculars: line('mountain_that_binoculars', 'Those are the binoculars.', 2350),
  mountain_that_fire: line('mountain_that_fire', 'That is the campfire. It is warm.', 2900),
  mountain_that_cabin: line('mountain_that_cabin', 'That is the cabin.', 1710),
  mountain_that_backpack: line('mountain_that_backpack', 'That is a backpack and a water bottle.', 2970),
  mountain_word_trail: line('mountain_word_trail', 'A trail.', 960),
  mountain_word_climb: line('mountain_word_climb', 'Climb.', 810),
  mountain_word_view: line('mountain_word_view', 'A view.', 830),
  mountain_word_high: line('mountain_word_high', 'High.', 750),
  mountain_word_windy: line('mountain_word_windy', 'Windy.', 790),
  mountain_word_badge: line('mountain_word_badge', 'A trail badge.', 1150),
};
