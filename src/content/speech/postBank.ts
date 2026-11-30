import { line, type SpeechLine } from './line';

// Prefix is `postbank_`, never `world_post_` or `world_bank_`: those count toward the street badge.
export type PostBankSpeechKey =
  | 'postbank_welcome'
  | 'postbank_ask_stamp'
  | 'postbank_ask_mailbox'
  | 'postbank_ask_package'
  | 'postbank_ask_scale'
  | 'postbank_ask_coin'
  | 'postbank_ask_change'
  | 'post_bank_done'
  | 'postbank_that_letter'
  | 'postbank_that_stamp'
  | 'postbank_that_mailbox'
  | 'postbank_that_package'
  | 'postbank_that_scale'
  | 'postbank_that_coin'
  | 'postbank_that_change'
  | 'postbank_that_atm'
  | 'postbank_word_send'
  | 'postbank_word_letter'
  | 'postbank_word_package'
  | 'postbank_word_stamp'
  | 'postbank_word_weight'
  | 'postbank_word_pay'
  | 'postbank_word_change';

export const POST_BANK_AUDIO_LINES: Record<PostBankSpeechKey, SpeechLine> = {
  postbank_welcome: line('postbank_welcome', 'Hello! Please take the letter.', 2300, [
    { at: 0.0, viseme: 'viseme_oo' },
    { at: 0.65, viseme: 'viseme_mbp' },
    { at: 0.95, viseme: 'viseme_ee' },
    { at: 1.35, viseme: 'viseme_aa' },
    { at: 1.75, viseme: 'viseme_ee' },
    { at: 2.2, viseme: null },
  ]),
  postbank_ask_stamp: line('postbank_ask_stamp', 'Now take a stamp for the letter.', 2400, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.45, viseme: 'viseme_ee' },
    { at: 0.95, viseme: 'viseme_aa' },
    { at: 1.3, viseme: 'viseme_mbp' },
    { at: 1.5, viseme: 'viseme_fv' },
    { at: 1.9, viseme: 'viseme_ee' },
    { at: 2.3, viseme: null },
  ]),
  postbank_ask_mailbox: line('postbank_ask_mailbox', 'Send the letter. Use the mailbox.', 2700, [
    { at: 0.0, viseme: 'viseme_ee' },
    { at: 0.6, viseme: 'viseme_ee' },
    { at: 1.25, viseme: 'viseme_oo' },
    { at: 1.85, viseme: 'viseme_mbp' },
    { at: 2.05, viseme: 'viseme_ee' },
    { at: 2.35, viseme: 'viseme_aa' },
    { at: 2.6, viseme: null },
  ]),
  postbank_ask_package: line('postbank_ask_package', 'Great! Now take the package.', 2300, [
    { at: 0.0, viseme: 'viseme_ee' },
    { at: 0.65, viseme: 'viseme_aa' },
    { at: 1.1, viseme: 'viseme_ee' },
    { at: 1.55, viseme: 'viseme_mbp' },
    { at: 1.75, viseme: 'viseme_aa' },
    { at: 2.2, viseme: null },
  ]),
  postbank_ask_scale: line('postbank_ask_scale', 'Check its weight on the scale.', 2300, [
    { at: 0.0, viseme: 'viseme_ee' },
    { at: 0.55, viseme: 'viseme_oo' },
    { at: 0.8, viseme: 'viseme_ee' },
    { at: 1.2, viseme: 'viseme_aa' },
    { at: 1.65, viseme: 'viseme_ee' },
    { at: 2.2, viseme: null },
  ]),
  postbank_ask_coin: line('postbank_ask_coin', 'Now pay. Give me a coin.', 2300, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.45, viseme: 'viseme_mbp' },
    { at: 0.65, viseme: 'viseme_ee' },
    { at: 1.1, viseme: 'viseme_fv' },
    { at: 1.45, viseme: 'viseme_mbp' },
    { at: 1.8, viseme: 'viseme_oo' },
    { at: 2.2, viseme: null },
  ]),
  postbank_ask_change: line('postbank_ask_change', 'Here is your change. Take it.', 2300, [
    { at: 0.0, viseme: 'viseme_ee' },
    { at: 0.6, viseme: 'viseme_oo' },
    { at: 0.9, viseme: 'viseme_ee' },
    { at: 1.55, viseme: 'viseme_ee' },
    { at: 1.95, viseme: 'viseme_aa' },
    { at: 2.2, viseme: null },
  ]),
  post_bank_done: line('post_bank_done', 'All done. Great job! Tap me to talk.', 3300, [
    { at: 0.0, viseme: 'viseme_oo' },
    { at: 0.4, viseme: 'viseme_aa' },
    { at: 0.95, viseme: 'viseme_ee' },
    { at: 1.45, viseme: 'viseme_oo' },
    { at: 1.85, viseme: 'viseme_aa' },
    { at: 2.2, viseme: 'viseme_mbp' },
    { at: 2.5, viseme: 'viseme_oo' },
    { at: 2.8, viseme: 'viseme_aa' },
    { at: 3.2, viseme: null },
  ]),
  postbank_that_letter: line('postbank_that_letter', "That's a letter.", 1350, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.6, viseme: 'viseme_ee' },
    { at: 0.95, viseme: 'viseme_aa' },
    { at: 1.25, viseme: null },
  ]),
  postbank_that_stamp: line('postbank_that_stamp', "That's a stamp.", 1350, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.65, viseme: 'viseme_aa' },
    { at: 1.0, viseme: 'viseme_mbp' },
    { at: 1.25, viseme: null },
  ]),
  postbank_that_mailbox: line('postbank_that_mailbox', "That's the mailbox.", 1600, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.6, viseme: 'viseme_mbp' },
    { at: 0.8, viseme: 'viseme_ee' },
    { at: 1.1, viseme: 'viseme_aa' },
    { at: 1.5, viseme: null },
  ]),
  postbank_that_package: line('postbank_that_package', "That's a package.", 1500, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.55, viseme: 'viseme_mbp' },
    { at: 0.75, viseme: 'viseme_aa' },
    { at: 1.1, viseme: 'viseme_ee' },
    { at: 1.4, viseme: null },
  ]),
  postbank_that_scale: line('postbank_that_scale', "That's a scale.", 1350, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.65, viseme: 'viseme_ee' },
    { at: 1.0, viseme: 'viseme_oo' },
    { at: 1.25, viseme: null },
  ]),
  postbank_that_coin: line('postbank_that_coin', "That's a coin.", 1250, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.6, viseme: 'viseme_oo' },
    { at: 0.9, viseme: 'viseme_ee' },
    { at: 1.15, viseme: null },
  ]),
  postbank_that_change: line('postbank_that_change', "That's the change.", 1450, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.55, viseme: 'viseme_oo' },
    { at: 0.8, viseme: 'viseme_ee' },
    { at: 1.35, viseme: null },
  ]),
  postbank_that_atm: line('postbank_that_atm', "That's the bank machine.", 1900, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.6, viseme: 'viseme_mbp' },
    { at: 0.8, viseme: 'viseme_aa' },
    { at: 1.15, viseme: 'viseme_mbp' },
    { at: 1.35, viseme: 'viseme_ee' },
    { at: 1.8, viseme: null },
  ]),
  postbank_word_send: line('postbank_word_send', 'Send.', 800, [
    { at: 0.0, viseme: 'viseme_ee' },
    { at: 0.7, viseme: null },
  ]),
  postbank_word_letter: line('postbank_word_letter', 'A letter.', 900, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.25, viseme: 'viseme_ee' },
    { at: 0.6, viseme: 'viseme_aa' },
    { at: 0.8, viseme: null },
  ]),
  postbank_word_package: line('postbank_word_package', 'A package.', 1000, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.25, viseme: 'viseme_mbp' },
    { at: 0.45, viseme: 'viseme_aa' },
    { at: 0.7, viseme: 'viseme_ee' },
    { at: 0.9, viseme: null },
  ]),
  postbank_word_stamp: line('postbank_word_stamp', 'A stamp.', 900, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.35, viseme: 'viseme_aa' },
    { at: 0.65, viseme: 'viseme_mbp' },
    { at: 0.8, viseme: null },
  ]),
  postbank_word_weight: line('postbank_word_weight', 'Weight.', 850, [
    { at: 0.0, viseme: 'viseme_oo' },
    { at: 0.2, viseme: 'viseme_ee' },
    { at: 0.75, viseme: null },
  ]),
  postbank_word_pay: line('postbank_word_pay', 'Pay.', 800, [
    { at: 0.0, viseme: 'viseme_mbp' },
    { at: 0.2, viseme: 'viseme_ee' },
    { at: 0.7, viseme: null },
  ]),
  postbank_word_change: line('postbank_word_change', 'Change.', 900, [
    { at: 0.0, viseme: 'viseme_oo' },
    { at: 0.25, viseme: 'viseme_ee' },
    { at: 0.8, viseme: null },
  ]),
};
