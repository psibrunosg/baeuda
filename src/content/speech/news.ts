import type { SpeechLine } from './line';
import type { VisemeCue } from '../../domain/types';

// Baeuda Radio & Newsroom, B1: Present Perfect vs Past Simple and reported speech. Prefix is `news_`.
// The requests are riddles: they never name the thing to tap. No mp3 yet, the browser voice speaks them.
export type NewsSpeechKey =
  | 'news_welcome'
  | 'news_ask_weather'
  | 'news_headline_cafe'
  | 'news_headline_bakery'
  | 'news_headline_orchard'
  | 'news_headline_bookshop'
  | 'news_headline_station'
  | 'news_ask_microphone'
  | 'news_ask_quote'
  | 'news_ask_camera'
  | 'news_ask_onair'
  | 'news_done'
  | 'news_that_headphones'
  | 'news_that_sun'
  | 'news_that_rain'
  | 'news_that_cloud'
  | 'news_that_microphone'
  | 'news_that_camera'
  | 'news_that_onair'
  | 'news_that_old'
  | 'news_that_pizza'
  | 'news_that_card'
  | 'news_word_headphones'
  | 'news_word_microphone'
  | 'news_word_camera'
  | 'news_word_weather'
  | 'news_word_news'
  | 'news_word_interview'
  | 'news_word_headline'
  | 'news_word_live';

/** Mouth shapes from the vowels of each word, spread over the line; a pause between words. */
function cuesFor(phrase: string, ms: number): VisemeCue[] {
  const words = phrase.toLowerCase().match(/[a-zé']+/g) ?? [];
  const step = (ms / 1000 - 0.3) / Math.max(words.length, 1);
  const cues: VisemeCue[] = [];
  words.forEach((word, i) => {
    const vowels = word.match(/[aeéiouy]+/g) ?? [];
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

/** About 350 ms a word, never shorter than a single word needs. */
function line(key: NewsSpeechKey, phrase: string): SpeechLine {
  const ms = Math.max(900, phrase.split(/\s+/).length * 350);
  return { src: `/audio/lesson1/${key}.mp3`, phrase, fallbackDurationMs: ms, cues: cuesFor(phrase, ms) };
}

const PHRASES: Record<NewsSpeechKey, string> = {
  news_welcome: 'Welcome to Baeuda Radio! Have you ever been on the radio? First, put on the thing that covers your ears.',
  news_ask_weather: 'Yes, the headphones! Look at the weather screen. What is falling or shining today? Show it on the globe.',
  news_headline_cafe: 'Here are the headlines. The café has just served hot coffee. The bookshop sold a book yesterday. Which story has just happened?',
  news_headline_bakery: 'Here are the headlines. The café served coffee yesterday. The bakery has just sold fresh bread. Which story has just happened?',
  news_headline_orchard: 'Here are the headlines. The orchard has just made fresh juice. The bakery sold bread yesterday. Which story has just happened?',
  news_headline_bookshop: 'Here are the headlines. The orchard made juice yesterday. The bookshop has just sold a new book. Which story has just happened?',
  news_headline_station: 'Here are the headlines. A train has just arrived at the station. The bookshop sold a book yesterday. Which story has just happened?',
  news_ask_microphone: 'Great! Time for an interview. Take the thing that you speak into.',
  news_ask_quote:
    'Yes, the microphone! I asked Ana about lunch. She said that she had eaten the pizza, but she had not drunk the coffee yet. What is still on her table?',
  news_ask_camera: 'Right, the coffee! We film our show too. Find the thing that films it.',
  news_ask_onair: 'Yes, the camera! We are going live! Press the red button on the desk.',
  news_done: 'You were great! The news has just finished. It has been a good show.',
  news_that_headphones: 'Those are the headphones.',
  news_that_sun: 'That is the sun. Look at the weather screen again.',
  news_that_rain: 'That is the rain. Look at the weather screen again.',
  news_that_cloud: 'Yes, that is a cloud, but is anything falling or shining? Look again.',
  news_that_microphone: 'That is the microphone.',
  news_that_camera: 'That is the camera.',
  news_that_onair: 'That is the on air button. Not yet!',
  news_that_old: 'No, that happened yesterday. It is old news.',
  news_that_pizza: 'No, Ana said that she had eaten the pizza.',
  news_that_card: 'That is a picture for the news.',
  news_word_headphones: 'Headphones.',
  news_word_microphone: 'Microphone.',
  news_word_camera: 'Camera.',
  news_word_weather: 'Weather.',
  news_word_news: 'News.',
  news_word_interview: 'Interview.',
  news_word_headline: 'Headline.',
  news_word_live: 'Live.',
};

export const NEWS_AUDIO_LINES = Object.fromEntries(
  (Object.entries(PHRASES) as [NewsSpeechKey, string][]).map(([key, phrase]) => [key, line(key, phrase)]),
) as Record<NewsSpeechKey, SpeechLine>;
