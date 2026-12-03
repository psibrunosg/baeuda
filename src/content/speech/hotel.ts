import type { SpeechLine } from './line';
import type { VisemeCue } from '../../domain/types';

// Prefix is `hotel_`, never `world_`: that one counts toward the street badges.
export type HotelSpeechKey =
  | 'hotel_welcome'
  | 'hotel_ask_checkin'
  | 'hotel_ask_key'
  | 'hotel_ask_elevator'
  | 'hotel_ask_lamp'
  | 'hotel_ask_suitcase'
  | 'hotel_ask_pillow'
  | 'hotel_ask_phone'
  | 'hotel_ask_towel'
  | 'hotel_ask_checkout'
  | 'hotel_done'
  | 'hotel_that_bell'
  | 'hotel_that_key'
  | 'hotel_that_elevator'
  | 'hotel_that_lamp'
  | 'hotel_that_suitcase'
  | 'hotel_that_pillow'
  | 'hotel_that_phone'
  | 'hotel_that_towel'
  | 'hotel_word_reservation'
  | 'hotel_word_key'
  | 'hotel_word_room'
  | 'hotel_word_pillow'
  | 'hotel_word_towel'
  | 'hotel_word_floor'
  | 'hotel_word_elevator'
  | 'hotel_word_check_in'
  | 'hotel_word_check_out';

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

const line = (key: HotelSpeechKey, phrase: string, ms: number): SpeechLine => ({
  src: `/audio/lesson1/${key}.mp3`,
  phrase,
  fallbackDurationMs: ms,
  cues: cuesFor(phrase, ms),
});

export const HOTEL_AUDIO_LINES: Record<HotelSpeechKey, SpeechLine> = {
  hotel_welcome: line('hotel_welcome', 'Welcome to Harbor View Hotel! Please ring the bell.', 3800),
  hotel_ask_checkin: line('hotel_ask_checkin', 'Hello! Do you have a reservation? Come and check in.', 3800),
  hotel_ask_key: line('hotel_ask_key', 'Yes, I have your reservation. Here, take your room key.', 4000),
  hotel_ask_elevator: line('hotel_ask_elevator', 'Your room is on the second floor. Take the elevator, please.', 4200),
  hotel_ask_lamp: line('hotel_ask_lamp', 'This is your room. Turn on the lamp, please.', 3300),
  hotel_ask_suitcase: line('hotel_ask_suitcase', 'Very nice! Now open your suitcase.', 2800),
  hotel_ask_pillow: line('hotel_ask_pillow', 'Look at your bed. Touch the soft pillow.', 3000),
  hotel_ask_phone: line('hotel_ask_phone', 'Do you need a towel? Use the phone, please.', 3300),
  hotel_ask_towel: line('hotel_ask_towel', 'You say: Can I have a towel, please? Of course! Take your towel.', 4900),
  hotel_ask_checkout: line('hotel_ask_checkout', 'Good morning! It is time to check out. Come to the desk.', 4000),
  hotel_done: line('hotel_done', 'Your check out is done. Thank you for staying!', 3400),
  hotel_that_bell: line('hotel_that_bell', 'That is the bell.', 2000),
  hotel_that_key: line('hotel_that_key', 'That is the key.', 2000),
  hotel_that_elevator: line('hotel_that_elevator', 'That is the elevator.', 2300),
  hotel_that_lamp: line('hotel_that_lamp', 'That is the lamp.', 2000),
  hotel_that_suitcase: line('hotel_that_suitcase', 'That is the suitcase.', 2300),
  hotel_that_pillow: line('hotel_that_pillow', 'That is the pillow.', 2100),
  hotel_that_phone: line('hotel_that_phone', 'That is the phone.', 2000),
  hotel_that_towel: line('hotel_that_towel', 'That is the towel shelf.', 2300),
  hotel_word_reservation: line('hotel_word_reservation', 'A reservation.', 1400),
  hotel_word_key: line('hotel_word_key', 'A key.', 1000),
  hotel_word_room: line('hotel_word_room', 'A room.', 1000),
  hotel_word_pillow: line('hotel_word_pillow', 'A pillow.', 1100),
  hotel_word_towel: line('hotel_word_towel', 'A towel.', 1100),
  hotel_word_floor: line('hotel_word_floor', 'The second floor.', 1400),
  hotel_word_elevator: line('hotel_word_elevator', 'The elevator.', 1300),
  hotel_word_check_in: line('hotel_word_check_in', 'Check in.', 1100),
  hotel_word_check_out: line('hotel_word_check_out', 'Check out.', 1100),
};
