import type { SpeechLine } from './line';
import type { VisemeCue } from '../../domain/types';

// Sports Arena & Gym, A1-A2: the coach's warm-up, action verbs in the imperative. Prefix is `sports_`.
export type SportsSpeechKey =
  | 'sports_welcome'
  | 'sports_ask_run'
  | 'sports_ask_jump'
  | 'sports_ask_kick'
  | 'sports_ask_throw'
  | 'sports_ask_strong'
  | 'sports_ask_tired'
  | 'sports_ask_score'
  | 'sports_done'
  | 'sports_that_cones'
  | 'sports_that_hurdle'
  | 'sports_that_goal'
  | 'sports_that_hoop'
  | 'sports_that_weights'
  | 'sports_that_bottle'
  | 'sports_that_scoreboard'
  | 'sports_that_stopwatch'
  | 'sports_word_run'
  | 'sports_word_jump'
  | 'sports_word_kick'
  | 'sports_word_throw'
  | 'sports_word_win'
  | 'sports_word_team'
  | 'sports_word_score'
  | 'sports_word_practice';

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

const line = (key: SportsSpeechKey, phrase: string, ms: number): SpeechLine => ({
  src: `/audio/lesson1/${key}.mp3`,
  phrase,
  fallbackDurationMs: ms,
  cues: cuesFor(phrase, ms),
});

export const SPORTS_AUDIO_LINES: Record<SportsSpeechKey, SpeechLine> = {
  sports_welcome: line('sports_welcome', 'Welcome to the sports park! I am your coach. Tap me to start.', 3900),
  sports_ask_run: line('sports_ask_run', "Let's practice! First, run. Touch the cones.", 3000),
  sports_ask_jump: line('sports_ask_jump', 'Good run! Now jump. Touch the hurdle.', 2800),
  sports_ask_kick: line('sports_ask_kick', 'Great jump! Now kick the ball into the goal.', 3000),
  sports_ask_throw: line('sports_ask_throw', 'Goal! We score! Now throw the ball into the basket.', 3500),
  sports_ask_strong: line('sports_ask_strong', 'Nice throw! Now lift the weights. You are strong!', 3300),
  sports_ask_tired: line('sports_ask_tired', 'Phew, I am tired. Are you tired too? Drink some water.', 3700),
  sports_ask_score: line('sports_ask_score', 'Now look at the score. Who wins?', 2700),
  sports_done: line('sports_done', 'Three to two! We win! Great team! This trophy is for you.', 4200),
  sports_that_cones: line('sports_that_cones', 'Those are the cones.', 1900),
  sports_that_hurdle: line('sports_that_hurdle', 'That is the hurdle.', 1900),
  sports_that_goal: line('sports_that_goal', 'That is the goal.', 1800),
  sports_that_hoop: line('sports_that_hoop', 'That is the basket.', 1900),
  sports_that_weights: line('sports_that_weights', 'Those are the weights.', 2000),
  sports_that_bottle: line('sports_that_bottle', 'That is the water bottle.', 2200),
  sports_that_scoreboard: line('sports_that_scoreboard', 'That is the scoreboard.', 2200),
  sports_that_stopwatch: line('sports_that_stopwatch', 'That is the stopwatch.', 2100),
  sports_word_run: line('sports_word_run', 'Run.', 800),
  sports_word_jump: line('sports_word_jump', 'Jump.', 800),
  sports_word_kick: line('sports_word_kick', 'Kick.', 800),
  sports_word_throw: line('sports_word_throw', 'Throw.', 850),
  sports_word_win: line('sports_word_win', 'Win.', 800),
  sports_word_team: line('sports_word_team', 'Team.', 800),
  sports_word_score: line('sports_word_score', 'Score.', 850),
  sports_word_practice: line('sports_word_practice', 'Practice.', 1000),
};
