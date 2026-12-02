import type { SpeechLine } from './line';
import type { VisemeCue } from '../../domain/types';

// Prefix is `hospital_`, never `world_`: that one counts toward the street badges.
export type HospitalSpeechKey =
  | 'hospital_welcome'
  | 'hospital_ask_head'
  | 'hospital_ask_cough'
  | 'hospital_ask_stomach'
  | 'hospital_ask_arm'
  | 'hospital_ask_water'
  | 'hospital_ask_rest'
  | 'hospital_done'
  | 'hospital_that_thermometer'
  | 'hospital_that_head'
  | 'hospital_that_stethoscope'
  | 'hospital_that_stomach'
  | 'hospital_that_arm'
  | 'hospital_that_water'
  | 'hospital_that_bed'
  | 'hospital_word_fever'
  | 'hospital_word_head'
  | 'hospital_word_headache'
  | 'hospital_word_cough'
  | 'hospital_word_stomach'
  | 'hospital_word_arm'
  | 'hospital_word_hurt'
  | 'hospital_word_should'
  | 'hospital_word_rest'
  | 'hospital_word_thermometer';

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

// Own `line`, as the supermarket's: it derives the mouth cues from the phrase instead of hand-written ones.
const line = (key: HospitalSpeechKey, phrase: string, ms: number): SpeechLine => ({
  src: `/audio/lesson1/${key}.mp3`,
  phrase,
  fallbackDurationMs: ms,
  cues: cuesFor(phrase, ms),
});

export const HOSPITAL_AUDIO_LINES: Record<HospitalSpeechKey, SpeechLine> = {
  hospital_welcome: line('hospital_welcome', 'Welcome to the clinic! Do you have a fever? Check the thermometer.', 4400),
  hospital_ask_head: line('hospital_ask_head', 'You have a fever. Do you have a headache? Show me your head.', 4100),
  hospital_ask_cough: line('hospital_ask_cough', 'Do you have a cough? Let me listen to your chest.', 3400),
  hospital_ask_stomach: line('hospital_ask_stomach', 'Does your stomach hurt? Show me your stomach.', 3100),
  hospital_ask_arm: line('hospital_ask_arm', 'Now give me your arm, please.', 2900),
  hospital_ask_water: line('hospital_ask_water', 'You are not very sick. You should drink water.', 3500),
  hospital_ask_rest: line('hospital_ask_rest', 'And you should rest. Lie down on the bed.', 3200),
  hospital_done: line('hospital_done', 'Very good! Drink water and rest. Get well soon!', 3900),
  hospital_that_thermometer: line('hospital_that_thermometer', 'That is the thermometer.', 2300),
  hospital_that_head: line('hospital_that_head', 'That is the head.', 2000),
  hospital_that_stethoscope: line('hospital_that_stethoscope', 'That is the stethoscope.', 2500),
  hospital_that_stomach: line('hospital_that_stomach', 'That is the stomach.', 2200),
  hospital_that_arm: line('hospital_that_arm', 'That is the arm.', 2100),
  hospital_that_water: line('hospital_that_water', 'That is the water.', 2100),
  hospital_that_bed: line('hospital_that_bed', 'That is the bed.', 2000),
  hospital_word_fever: line('hospital_word_fever', 'A fever.', 1100),
  hospital_word_head: line('hospital_word_head', 'My head.', 1100),
  hospital_word_headache: line('hospital_word_headache', 'A headache.', 1200),
  hospital_word_cough: line('hospital_word_cough', 'A cough.', 1000),
  hospital_word_stomach: line('hospital_word_stomach', 'My stomach.', 1200),
  hospital_word_arm: line('hospital_word_arm', 'My arm.', 1100),
  hospital_word_hurt: line('hospital_word_hurt', 'It hurts.', 1100),
  hospital_word_should: line('hospital_word_should', 'You should rest.', 1300),
  hospital_word_rest: line('hospital_word_rest', 'Rest.', 1000),
  hospital_word_thermometer: line('hospital_word_thermometer', 'A thermometer.', 1300),
};
