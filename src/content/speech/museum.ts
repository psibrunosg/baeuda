import type { SpeechLine } from './line';
import type { VisemeCue } from '../../domain/types';

// Prefix is `museum_`, never `world_`: that one counts toward the street badges.
export type MuseumSpeechKey =
  | 'museum_welcome'
  | 'museum_ask_fossil'
  | 'museum_ask_vase'
  | 'museum_ask_sea'
  | 'museum_ask_castle'
  | 'museum_ask_favorite'
  | 'museum_done'
  | 'museum_about_guide'
  | 'museum_about_fossil'
  | 'museum_about_vase'
  | 'museum_about_sea'
  | 'museum_about_castle'
  | 'museum_word_dinosaur'
  | 'museum_word_painting'
  | 'museum_word_vase'
  | 'museum_word_ancient'
  | 'museum_word_enormous'
  | 'museum_word_delicate'
  | 'museum_word_colorful'
  | 'museum_word_rare'
  | 'museum_word_lived'
  | 'museum_word_painted'
  | 'museum_word_built'
  | 'museum_word_found'
  | 'museum_word_think'
  | 'museum_word_postcard';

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

// Own `line`, as the clinic's: it derives the mouth cues from the phrase.
const line = (key: MuseumSpeechKey, phrase: string, ms: number): SpeechLine => ({
  src: `/audio/lesson1/${key}.mp3`,
  phrase,
  fallbackDurationMs: ms,
  cues: cuesFor(phrase, ms),
});

export const MUSEUM_AUDIO_LINES: Record<MuseumSpeechKey, SpeechLine> = {
  museum_welcome: line('museum_welcome', 'Welcome to the museum! Press the audio guide.', 2900),
  museum_ask_fossil: line('museum_ask_fossil', 'Hello! Walk around and listen. First, find something enormous.', 3900),
  museum_ask_vase: line('museum_ask_vase', 'This dinosaur lived a long time ago. Someone found it here. Now find something delicate.', 5200),
  museum_ask_sea: line('museum_ask_sea', 'People painted this ancient vase. It is very rare. Now find the painting of the sea.', 4900),
  museum_ask_castle: line('museum_ask_castle', 'An artist painted the sea. I think it is colorful. Now find the castle.', 4300),
  museum_ask_favorite: line('museum_ask_favorite', 'People built this castle long ago. In my opinion, it is beautiful. Which painting do you like? Tap it.', 5700),
  museum_done: line('museum_done', 'Great choice! In my opinion, your painting is wonderful. Thank you for your visit!', 4300),
  museum_about_guide: line('museum_about_guide', 'This is the audio guide. A curator recorded it. It is helpful.', 4000),
  museum_about_fossil: line('museum_about_fossil', 'This is a dinosaur. It lived long ago. It is enormous.', 3500),
  museum_about_vase: line('museum_about_vase', 'This is a vase. People painted it long ago. It is delicate.', 3600),
  museum_about_sea: line('museum_about_sea', 'This is a painting of the sea. An artist painted it. It is colorful.', 3800),
  museum_about_castle: line('museum_about_castle', 'This is a painting of a castle. People built the castle long ago. It is ancient.', 4500),
  museum_word_dinosaur: line('museum_word_dinosaur', 'A dinosaur.', 1200),
  museum_word_painting: line('museum_word_painting', 'A painting.', 1200),
  museum_word_vase: line('museum_word_vase', 'A vase.', 1100),
  museum_word_ancient: line('museum_word_ancient', 'It is ancient.', 1300),
  museum_word_enormous: line('museum_word_enormous', 'It is enormous.', 1400),
  museum_word_delicate: line('museum_word_delicate', 'It is delicate.', 1400),
  museum_word_colorful: line('museum_word_colorful', 'It is colorful.', 1400),
  museum_word_rare: line('museum_word_rare', 'It is rare.', 1200),
  museum_word_lived: line('museum_word_lived', 'It lived.', 1100),
  museum_word_painted: line('museum_word_painted', 'They painted it.', 1300),
  museum_word_built: line('museum_word_built', 'They built it.', 1300),
  museum_word_found: line('museum_word_found', 'They found it.', 1300),
  museum_word_think: line('museum_word_think', 'I think so.', 1200),
  museum_word_postcard: line('museum_word_postcard', 'A postcard.', 1200),
};
