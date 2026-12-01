import { line, type SpeechLine } from './line';

// Prefix is `boutique_`, never `world_clothes_`: that one counts toward the street badge.
export type BoutiqueSpeechKey =
  | 'boutique_welcome'
  | 'boutique_ask_mirror'
  | 'boutique_ask_small'
  | 'boutique_ask_curtain'
  | 'boutique_ask_hat'
  | 'boutique_ask_scarf'
  | 'boutique_ask_pay'
  | 'boutique_done'
  | 'boutique_that_bigCoat'
  | 'boutique_that_smallCoat'
  | 'boutique_that_redCoat'
  | 'boutique_that_mirror'
  | 'boutique_that_curtain'
  | 'boutique_that_hat'
  | 'boutique_that_scarf'
  | 'boutique_that_register'
  | 'boutique_word_coat'
  | 'boutique_word_hat'
  | 'boutique_word_scarf'
  | 'boutique_word_mirror'
  | 'boutique_word_try';

export const BOUTIQUE_AUDIO_LINES: Record<BoutiqueSpeechKey, SpeechLine> = {
  boutique_welcome: line('boutique_welcome', 'Hello! Take the big blue coat.', 2700, [
    { at: 0.0, viseme: 'viseme_ee' },
    { at: 0.55, viseme: 'viseme_oo' },
    { at: 0.95, viseme: 'viseme_ee' },
    { at: 1.25, viseme: 'viseme_aa' },
    { at: 1.5, viseme: 'viseme_mbp' },
    { at: 1.65, viseme: 'viseme_ee' },
    { at: 1.95, viseme: 'viseme_mbp' },
    { at: 2.1, viseme: 'viseme_oo' },
    { at: 2.35, viseme: 'viseme_oo' },
    { at: 2.6, viseme: null },
  ]),
  boutique_ask_mirror: line('boutique_ask_mirror', 'Try it on. Look in the mirror.', 2700, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.4, viseme: 'viseme_ee' },
    { at: 0.7, viseme: 'viseme_aa' },
    { at: 1.2, viseme: 'viseme_oo' },
    { at: 1.55, viseme: 'viseme_ee' },
    { at: 1.8, viseme: 'viseme_aa' },
    { at: 2.05, viseme: 'viseme_mbp' },
    { at: 2.2, viseme: 'viseme_ee' },
    { at: 2.6, viseme: null },
  ]),
  boutique_ask_small: line('boutique_ask_small', 'Oh! It is too big. Take the small coat.', 3400, [
    { at: 0.0, viseme: 'viseme_oo' },
    { at: 0.55, viseme: 'viseme_ee' },
    { at: 0.95, viseme: 'viseme_oo' },
    { at: 1.2, viseme: 'viseme_mbp' },
    { at: 1.35, viseme: 'viseme_ee' },
    { at: 1.85, viseme: 'viseme_ee' },
    { at: 2.15, viseme: 'viseme_aa' },
    { at: 2.45, viseme: 'viseme_mbp' },
    { at: 2.6, viseme: 'viseme_aa' },
    { at: 2.95, viseme: 'viseme_oo' },
    { at: 3.3, viseme: null },
  ]),
  boutique_ask_curtain: line('boutique_ask_curtain', 'Try it on in the fitting room.', 2400, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.35, viseme: 'viseme_ee' },
    { at: 0.6, viseme: 'viseme_aa' },
    { at: 0.85, viseme: 'viseme_ee' },
    { at: 1.25, viseme: 'viseme_fv' },
    { at: 1.4, viseme: 'viseme_ee' },
    { at: 1.9, viseme: 'viseme_oo' },
    { at: 2.15, viseme: 'viseme_mbp' },
    { at: 2.3, viseme: null },
  ]),
  boutique_ask_hat: line('boutique_ask_hat', 'It fits! Now take the hat.', 2300, [
    { at: 0.0, viseme: 'viseme_ee' },
    { at: 0.25, viseme: 'viseme_fv' },
    { at: 0.4, viseme: 'viseme_ee' },
    { at: 0.9, viseme: 'viseme_aa' },
    { at: 1.25, viseme: 'viseme_ee' },
    { at: 1.6, viseme: 'viseme_aa' },
    { at: 1.85, viseme: 'viseme_aa' },
    { at: 2.2, viseme: null },
  ]),
  boutique_ask_scarf: line('boutique_ask_scarf', 'Take the scarf, too.', 1900, [
    { at: 0.0, viseme: 'viseme_ee' },
    { at: 0.45, viseme: 'viseme_aa' },
    { at: 0.75, viseme: 'viseme_aa' },
    { at: 1.05, viseme: 'viseme_fv' },
    { at: 1.35, viseme: 'viseme_oo' },
    { at: 1.8, viseme: null },
  ]),
  boutique_ask_pay: line('boutique_ask_pay', 'Please pay at the counter.', 2300, [
    { at: 0.0, viseme: 'viseme_mbp' },
    { at: 0.2, viseme: 'viseme_ee' },
    { at: 0.65, viseme: 'viseme_mbp' },
    { at: 0.8, viseme: 'viseme_ee' },
    { at: 1.1, viseme: 'viseme_aa' },
    { at: 1.5, viseme: 'viseme_aa' },
    { at: 1.9, viseme: 'viseme_ee' },
    { at: 2.2, viseme: null },
  ]),
  boutique_done: line('boutique_done', 'Great job! You look nice. Tap me to shop.', 3600, [
    { at: 0.0, viseme: 'viseme_ee' },
    { at: 0.55, viseme: 'viseme_aa' },
    { at: 1.0, viseme: 'viseme_oo' },
    { at: 1.3, viseme: 'viseme_oo' },
    { at: 1.65, viseme: 'viseme_aa' },
    { at: 2.2, viseme: 'viseme_aa' },
    { at: 2.5, viseme: 'viseme_mbp' },
    { at: 2.8, viseme: 'viseme_oo' },
    { at: 3.05, viseme: 'viseme_aa' },
    { at: 3.4, viseme: 'viseme_mbp' },
    { at: 3.5, viseme: null },
  ]),
  boutique_that_bigCoat: line('boutique_that_bigCoat', 'This coat is too big.', 1700, [
    { at: 0.0, viseme: 'viseme_ee' },
    { at: 0.35, viseme: 'viseme_oo' },
    { at: 0.7, viseme: 'viseme_ee' },
    { at: 0.95, viseme: 'viseme_oo' },
    { at: 1.2, viseme: 'viseme_mbp' },
    { at: 1.35, viseme: 'viseme_ee' },
    { at: 1.6, viseme: null },
  ]),
  boutique_that_smallCoat: line('boutique_that_smallCoat', 'That is the small coat.', 1800, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.35, viseme: 'viseme_ee' },
    { at: 0.55, viseme: 'viseme_aa' },
    { at: 0.85, viseme: 'viseme_mbp' },
    { at: 1.0, viseme: 'viseme_aa' },
    { at: 1.35, viseme: 'viseme_oo' },
    { at: 1.7, viseme: null },
  ]),
  boutique_that_redCoat: line('boutique_that_redCoat', 'That is the red coat.', 1700, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.35, viseme: 'viseme_ee' },
    { at: 0.55, viseme: 'viseme_aa' },
    { at: 0.9, viseme: 'viseme_ee' },
    { at: 1.25, viseme: 'viseme_oo' },
    { at: 1.6, viseme: null },
  ]),
  boutique_that_mirror: line('boutique_that_mirror', 'That is the mirror.', 1500, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.35, viseme: 'viseme_ee' },
    { at: 0.55, viseme: 'viseme_aa' },
    { at: 0.85, viseme: 'viseme_mbp' },
    { at: 1.0, viseme: 'viseme_ee' },
    { at: 1.4, viseme: null },
  ]),
  boutique_that_curtain: line('boutique_that_curtain', 'That is the fitting room.', 1800, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.35, viseme: 'viseme_ee' },
    { at: 0.55, viseme: 'viseme_aa' },
    { at: 0.85, viseme: 'viseme_fv' },
    { at: 1.0, viseme: 'viseme_ee' },
    { at: 1.35, viseme: 'viseme_oo' },
    { at: 1.6, viseme: 'viseme_mbp' },
    { at: 1.7, viseme: null },
  ]),
  boutique_that_hat: line('boutique_that_hat', 'That is the hat.', 1350, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.35, viseme: 'viseme_ee' },
    { at: 0.6, viseme: 'viseme_aa' },
    { at: 0.85, viseme: 'viseme_aa' },
    { at: 1.25, viseme: null },
  ]),
  boutique_that_scarf: line('boutique_that_scarf', 'That is the scarf.', 1500, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.35, viseme: 'viseme_ee' },
    { at: 0.55, viseme: 'viseme_aa' },
    { at: 0.95, viseme: 'viseme_aa' },
    { at: 1.25, viseme: 'viseme_fv' },
    { at: 1.4, viseme: null },
  ]),
  boutique_that_register: line('boutique_that_register', 'That is the counter.', 1600, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.35, viseme: 'viseme_ee' },
    { at: 0.55, viseme: 'viseme_aa' },
    { at: 0.9, viseme: 'viseme_aa' },
    { at: 1.25, viseme: 'viseme_ee' },
    { at: 1.5, viseme: null },
  ]),
  boutique_word_coat: line('boutique_word_coat', 'A coat.', 900, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.3, viseme: 'viseme_oo' },
    { at: 0.8, viseme: null },
  ]),
  boutique_word_hat: line('boutique_word_hat', 'A hat.', 850, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.3, viseme: 'viseme_aa' },
    { at: 0.75, viseme: null },
  ]),
  boutique_word_scarf: line('boutique_word_scarf', 'A scarf.', 950, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.35, viseme: 'viseme_aa' },
    { at: 0.7, viseme: 'viseme_fv' },
    { at: 0.85, viseme: null },
  ]),
  boutique_word_mirror: line('boutique_word_mirror', 'A mirror.', 1000, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.25, viseme: 'viseme_mbp' },
    { at: 0.4, viseme: 'viseme_ee' },
    { at: 0.7, viseme: 'viseme_aa' },
    { at: 0.9, viseme: null },
  ]),
  boutique_word_try: line('boutique_word_try', 'Try it on.', 1100, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.35, viseme: 'viseme_ee' },
    { at: 0.7, viseme: 'viseme_aa' },
    { at: 1.0, viseme: null },
  ]),
};
