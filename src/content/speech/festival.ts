import type { SpeechLine } from './line';
import type { VisemeCue } from '../../domain/types';

// Festival Grounds, A2: tell what happened yesterday (Past Simple) and plan tonight (going to / will). Prefix is `festival_`.
export type FestivalSpeechKey =
  | 'festival_welcome'
  | 'festival_ask_stage'
  | 'festival_ask_musician'
  | 'festival_ask_lantern'
  | 'festival_ask_yesterday'
  | 'festival_ask_tonight'
  | 'festival_done'
  | 'festival_musician_soon'
  | 'festival_host_bye'
  | 'festival_host_lantern'
  | 'festival_not_light'
  | 'festival_recast_past'
  | 'festival_recast_plan'
  | 'festival_that_stage'
  | 'festival_that_lantern'
  | 'festival_that_popcorn'
  | 'festival_that_wheel'
  | 'festival_that_musician'
  | 'festival_that_card'
  | 'festival_word_concert'
  | 'festival_word_stage'
  | 'festival_word_lantern'
  | 'festival_word_celebrate'
  | 'festival_word_tonight'
  | 'festival_word_yesterday'
  | 'festival_word_paper_lantern';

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

const line = (key: FestivalSpeechKey, phrase: string, ms: number): SpeechLine => ({
  src: `/audio/lesson1/${key}.mp3`,
  phrase,
  fallbackDurationMs: ms,
  cues: cuesFor(phrase, ms),
});

export const FESTIVAL_AUDIO_LINES: Record<FestivalSpeechKey, SpeechLine> = {
  // Nina hosts the festival: warm and clear
  festival_welcome: line('festival_welcome', "Hi! I'm Nina. Welcome to the festival! Tonight we're going to celebrate. Tap me to start.", 5600),
  festival_ask_stage: line('festival_ask_stage', 'Yesterday we built a stage for the band. Can you find the stage?', 4400),
  festival_ask_musician: line('festival_ask_musician', "Yes, that's the stage! The band practiced there yesterday. Now say hi to Sam, the musician.", 5800),
  // Sam plays the guitar: relaxed
  festival_ask_lantern: line(
    'festival_ask_lantern',
    "Hi! Tonight we're going to play a concert. But the wind broke our lantern yesterday, so we need a new one. Can you find a lantern?",
    8500,
  ),
  festival_ask_yesterday: line('festival_ask_yesterday', 'Great, now Sam has a paper lantern! Tell me: what did we do yesterday?', 4900),
  festival_ask_tonight: line('festival_ask_tonight', 'Yes, we built the stage yesterday! And what are you going to do tonight?', 4300),
  festival_done: line('festival_done', "Great plan! First, the band will play. Then we will light the lanterns and dance. Let's celebrate!", 5800),
  festival_musician_soon: line('festival_musician_soon', 'The concert starts soon. See you at the stage!', 3100),
  festival_host_bye: line('festival_host_bye', 'Enjoy the concert tonight! Thanks for your help.', 3300),
  festival_host_lantern: line('festival_host_lantern', 'Sam needs a lantern. Find one!', 2800),
  festival_not_light: line('festival_not_light', 'Not that one! We need light for the concert. Find a lantern.', 4200),
  festival_recast_past: line('festival_recast_past', 'Almost! It happened yesterday, so we say: We built the stage.', 4000),
  festival_recast_plan: line('festival_recast_plan', "Almost! Tonight is later, so we say: I'm going to dance!", 3800),
  festival_that_stage: line('festival_that_stage', 'That is the stage.', 2100),
  festival_that_lantern: line('festival_that_lantern', 'That is a paper lantern.', 2300),
  festival_that_popcorn: line('festival_that_popcorn', 'That is popcorn. Yum!', 2200),
  festival_that_wheel: line('festival_that_wheel', 'That is the prize wheel. It spins!', 2900),
  festival_that_musician: line('festival_that_musician', 'That is Sam. He plays the guitar in the band.', 3300),
  festival_that_card: line('festival_that_card', 'That is an answer card.', 2400),
  festival_word_concert: line('festival_word_concert', 'Concert.', 1000),
  festival_word_stage: line('festival_word_stage', 'Stage.', 900),
  festival_word_lantern: line('festival_word_lantern', 'Lantern.', 1000),
  festival_word_celebrate: line('festival_word_celebrate', 'Celebrate.', 1000),
  festival_word_tonight: line('festival_word_tonight', 'Tonight.', 900),
  festival_word_yesterday: line('festival_word_yesterday', 'Yesterday.', 1000),
  festival_word_paper_lantern: line('festival_word_paper_lantern', 'Paper lantern.', 1200),
};
