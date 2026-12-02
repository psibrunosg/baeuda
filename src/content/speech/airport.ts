import type { SpeechLine } from './line';
import type { VisemeCue } from '../../domain/types';

// Prefix is `airport_`, never `world_`: that one counts toward the street badges.
export type AirportSpeechKey =
  | 'airport_welcome'
  | 'airport_ask_luggage'
  | 'airport_ask_seat'
  | 'airport_ask_security'
  | 'airport_ask_gate'
  | 'airport_done'
  | 'airport_that_checkin'
  | 'airport_that_scale'
  | 'airport_that_window'
  | 'airport_that_aisle'
  | 'airport_that_security'
  | 'airport_that_gate'
  | 'airport_that_chairs'
  | 'airport_word_passport'
  | 'airport_word_boarding_pass'
  | 'airport_word_luggage'
  | 'airport_word_window_seat'
  | 'airport_word_aisle_seat'
  | 'airport_word_gate'
  | 'airport_word_delayed'
  | 'airport_word_customs';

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

// The shared `line` only takes keys of SpeechKey; these join it when the airport is wired in.
const line = (key: AirportSpeechKey, phrase: string, ms: number): SpeechLine => ({
  src: `/audio/lesson1/${key}.mp3`,
  phrase,
  fallbackDurationMs: ms,
  cues: cuesFor(phrase, ms),
});

export const AIRPORT_AUDIO_LINES: Record<AirportSpeechKey, SpeechLine> = {
  airport_welcome: line('airport_welcome', 'Welcome to Baeuda Airport! Check in here, please. Show your passport.', 6890),
  airport_ask_luggage: line('airport_ask_luggage', 'Thank you. Put your luggage on the scale, please.', 4370),
  airport_ask_seat: line('airport_ask_seat', 'Would you like a window seat or an aisle seat? Choose a window seat.', 5970),
  airport_ask_security: line('airport_ask_security', 'Here is your boarding pass. Go through security, please.', 5030),
  airport_ask_gate: line('airport_ask_gate', 'Your flight is delayed, but now it is boarding. Go to the gate.', 6420),
  airport_done: line('airport_done', 'Boarding pass, please. Welcome aboard! Great job. Have a nice flight!', 7000),
  airport_that_checkin: line('airport_that_checkin', 'That is the check-in desk.', 1920),
  airport_that_scale: line('airport_that_scale', 'That is the luggage scale.', 2030),
  airport_that_window: line('airport_that_window', 'That is a window seat.', 1810),
  airport_that_aisle: line('airport_that_aisle', 'That is an aisle seat.', 1940),
  airport_that_security: line('airport_that_security', 'That is security.', 1660),
  airport_that_gate: line('airport_that_gate', 'That is the gate.', 1490),
  airport_that_chairs: line('airport_that_chairs', 'Those are the chairs.', 1660),
  airport_word_passport: line('airport_word_passport', 'A passport.', 1070),
  airport_word_boarding_pass: line('airport_word_boarding_pass', 'A boarding pass.', 1150),
  airport_word_luggage: line('airport_word_luggage', 'Luggage.', 850),
  airport_word_window_seat: line('airport_word_window_seat', 'A window seat.', 1090),
  airport_word_aisle_seat: line('airport_word_aisle_seat', 'An aisle seat.', 1130),
  airport_word_gate: line('airport_word_gate', 'A gate.', 900),
  airport_word_delayed: line('airport_word_delayed', 'Delayed.', 900),
  airport_word_customs: line('airport_word_customs', 'Customs.', 940),
};
