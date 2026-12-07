import type { SpeechLine } from './line';
import type { VisemeCue } from '../../domain/types';

// Town Hall, B1: opinions, voting and a polite compromise. Prefix is `hall_`.
export type HallSpeechKey =
  | 'hall_welcome'
  | 'hall_ask_listen'
  | 'hall_sam'
  | 'hall_nina'
  | 'hall_omar'
  | 'hall_ask_vote'
  | 'hall_vote_trees'
  | 'hall_vote_market'
  | 'hall_vote_stage'
  | 'hall_ask_second'
  | 'hall_same_idea'
  | 'hall_pair_trees_market'
  | 'hall_pair_trees_stage'
  | 'hall_pair_market_stage'
  | 'hall_recast'
  | 'hall_done'
  | 'hall_that_trees'
  | 'hall_that_market'
  | 'hall_that_stage'
  | 'hall_that_urn'
  | 'hall_that_card'
  | 'hall_word_vote'
  | 'hall_word_agree'
  | 'hall_word_could'
  | 'hall_word_opinion'
  | 'hall_word_however'
  | 'hall_word_actually'
  | 'hall_word_would'
  | 'hall_word_council';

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

const line = (key: HallSpeechKey, phrase: string, ms: number): SpeechLine => ({
  src: `/audio/lesson1/${key}.mp3`,
  phrase,
  fallbackDurationMs: ms,
  cues: cuesFor(phrase, ms),
});

export const HALL_AUDIO_LINES: Record<HallSpeechKey, SpeechLine> = {
  // the mayor is formal
  hall_welcome: line('hall_welcome', 'Good evening, and welcome to our town council. Please tap me to begin.', 4900),
  hall_ask_listen: line('hall_ask_listen', 'Could you listen to Sam, Nina and Omar? Each one has an opinion. Then come back to me.', 5900),
  // Sam is casual, Nina polite, Omar full of ideas
  hall_sam: line('hall_sam', 'Hey! In my opinion, we need a weekend market. It would be really fun.', 4700),
  hall_nina: line('hall_nina', 'I would like more trees. However, I understand that shops need space.', 4700),
  hall_omar: line('hall_omar', 'Actually, I think a music stage would be great. Could we try it on Fridays?', 5000),
  hall_ask_vote: line('hall_ask_vote', 'Thank you for listening. Now it is time to vote. Which idea would you choose?', 5200),
  hall_vote_trees: line('hall_vote_trees', 'More trees, a thoughtful choice. Please put your vote in the ballot box.', 4800),
  hall_vote_market: line('hall_vote_market', 'A weekend market, a lively choice. Please put your vote in the ballot box.', 5000),
  hall_vote_stage: line('hall_vote_stage', 'A music stage, a creative choice. Please put your vote in the ballot box.', 4900),
  hall_ask_second: line('hall_ask_second', 'Thank you. However, not everyone agrees... Could we add a second idea?', 5000),
  hall_same_idea: line('hall_same_idea', 'We already have that one. Could we add a different idea?', 3800),
  hall_pair_trees_market: line('hall_pair_trees_market', 'Trees for shade and a market for the shops. How would you ask the council?', 4900),
  hall_pair_trees_stage: line('hall_pair_trees_stage', 'Trees and a stage: music in the shade. How would you ask the council?', 4600),
  hall_pair_market_stage: line('hall_pair_market_stage', 'A market and a stage: a busy weekend. How would you ask the council?', 4600),
  hall_recast: line('hall_recast', 'In a council, we say: Could we try both, please?', 3300),
  hall_done: line('hall_done', 'Yes, we could try both. The council agrees! Thank you for your opinion.', 4900),
  hall_that_trees: line('hall_that_trees', 'That is the idea for more trees.', 2300),
  hall_that_market: line('hall_that_market', 'That is the idea for a weekend market.', 2600),
  hall_that_stage: line('hall_that_stage', 'That is the idea for a music stage.', 2500),
  hall_that_urn: line('hall_that_urn', 'That is the ballot box.', 1600),
  hall_that_card: line('hall_that_card', 'That is a card for speaking to the council.', 2800),
  hall_word_vote: line('hall_word_vote', 'Vote.', 800),
  hall_word_agree: line('hall_word_agree', 'Agree.', 850),
  hall_word_could: line('hall_word_could', 'Could.', 800),
  hall_word_opinion: line('hall_word_opinion', 'Opinion.', 1000),
  hall_word_however: line('hall_word_however', 'However.', 1000),
  hall_word_actually: line('hall_word_actually', 'Actually.', 1000),
  hall_word_would: line('hall_word_would', 'Would.', 800),
  hall_word_council: line('hall_word_council', 'Council.', 950),
};
