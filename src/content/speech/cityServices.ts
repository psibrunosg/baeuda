import type { SpeechLine } from './line';
import type { VisemeCue } from '../../domain/types';

// City Services & Real Estate Office, A2-B1: asking politely, refunds and renting. Prefix is `services_`.
export type CityServicesSpeechKey =
  | 'services_welcome'
  | 'services_ask_lamp'
  | 'services_ask_receipt'
  | 'services_ask_polite'
  | 'services_say_politely'
  | 'services_ask_stamp'
  | 'services_ask_flat'
  | 'services_ask_contract'
  | 'services_ask_phone'
  | 'services_ask_keys'
  | 'services_done'
  | 'services_that_ticket'
  | 'services_that_lamp'
  | 'services_that_receipt'
  | 'services_that_stamp'
  | 'services_that_flat'
  | 'services_that_house'
  | 'services_that_contract'
  | 'services_that_phone'
  | 'services_that_keys'
  | 'services_word_receipt'
  | 'services_word_refund'
  | 'services_word_rent'
  | 'services_word_contract'
  | 'services_word_appointment';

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

const line = (key: CityServicesSpeechKey, phrase: string, ms: number): SpeechLine => ({
  src: `/audio/lesson1/${key}.mp3`,
  phrase,
  fallbackDurationMs: ms,
  cues: cuesFor(phrase, ms),
});

export const CITY_SERVICES_AUDIO_LINES: Record<CityServicesSpeechKey, SpeechLine> = {
  services_welcome: line('services_welcome', 'Hello! Welcome to City Services. Please take a number.', 4000),
  services_ask_lamp: line('services_ask_lamp', 'Number twelve, please. What is broken?', 2900),
  services_ask_receipt: line('services_ask_receipt', 'I am sorry about your lamp. Could you show me your receipt?', 4100),
  services_ask_polite: line('services_ask_polite', 'Thank you. What would you like? Ask me politely.', 3600),
  services_say_politely: line('services_say_politely', 'I understand. Please say: Could you help me? I would like a refund.', 4600),
  services_ask_stamp: line('services_ask_stamp', 'Of course. I can give you a refund. Could you pass me the stamp?', 4500),
  services_ask_flat: line('services_ask_flat', 'Now, you would like to rent a home. Which one has a lower rent?', 4400),
  services_ask_contract: line('services_ask_contract', 'Good choice. Please read and sign the contract.', 3300),
  services_ask_phone: line('services_ask_phone', 'The heater there is broken. Could you make an appointment on the phone?', 4600),
  services_ask_keys: line('services_ask_keys', 'Your appointment is on Monday. Now take your keys.', 3600),
  services_done: line('services_done', 'All done. Enjoy your new home!', 2300),
  services_that_ticket: line('services_that_ticket', 'That is the ticket machine.', 1800),
  services_that_lamp: line('services_that_lamp', 'That is the lamp.', 1300),
  services_that_receipt: line('services_that_receipt', 'That is the receipt.', 1450),
  services_that_stamp: line('services_that_stamp', 'That is the stamp.', 1350),
  services_that_flat: line('services_that_flat', 'That is the flat.', 1350),
  services_that_house: line('services_that_house', 'That is the house.', 1350),
  services_that_contract: line('services_that_contract', 'That is the contract.', 1500),
  services_that_phone: line('services_that_phone', 'That is the phone.', 1350),
  services_that_keys: line('services_that_keys', 'Those are the keys.', 1450),
  services_word_receipt: line('services_word_receipt', 'Receipt.', 900),
  services_word_refund: line('services_word_refund', 'Refund.', 900),
  services_word_rent: line('services_word_rent', 'Rent.', 800),
  services_word_contract: line('services_word_contract', 'Contract.', 950),
  services_word_appointment: line('services_word_appointment', 'Appointment.', 1100),
};
