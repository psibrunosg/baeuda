import { line, type SpeechLine } from './line';

// Prefix is `techshop_`, never `world_tech_`: that one counts toward the street badge.
export type TechShopSpeechKey =
  | 'techshop_welcome'
  | 'techshop_ask_screwdriver'
  | 'techshop_ask_fix'
  | 'techshop_ask_charger'
  | 'techshop_ask_charge'
  | 'techshop_ask_router'
  | 'techshop_ask_off'
  | 'techshop_done'
  | 'techshop_that_laptop'
  | 'techshop_that_screwdriver'
  | 'techshop_that_charger'
  | 'techshop_that_phone'
  | 'techshop_that_router'
  | 'techshop_that_headphones'
  | 'techshop_word_phone'
  | 'techshop_word_laptop'
  | 'techshop_word_battery'
  | 'techshop_word_charge'
  | 'techshop_word_screen'
  | 'techshop_word_broken'
  | 'techshop_word_fix'
  | 'techshop_word_turn_on'
  | 'techshop_word_turn_off';

export const TECH_SHOP_AUDIO_LINES: Record<TechShopSpeechKey, SpeechLine> = {
  techshop_welcome: line('techshop_welcome', 'Hello! Please turn on the laptop.', 2800, [
    { at: 0.0, viseme: 'viseme_ee' },
    { at: 0.3, viseme: 'viseme_oo' },
    { at: 0.8, viseme: 'viseme_mbp' },
    { at: 0.95, viseme: 'viseme_ee' },
    { at: 1.35, viseme: 'viseme_oo' },
    { at: 1.7, viseme: 'viseme_aa' },
    { at: 1.95, viseme: 'viseme_ee' },
    { at: 2.15, viseme: 'viseme_aa' },
    { at: 2.45, viseme: 'viseme_mbp' },
    { at: 2.65, viseme: null },
  ]),
  techshop_ask_screwdriver: line('techshop_ask_screwdriver', 'Oh no! The screen is broken. Take the screwdriver.', 4200, [
    { at: 0.0, viseme: 'viseme_oo' },
    { at: 0.35, viseme: 'viseme_oo' },
    { at: 0.9, viseme: 'viseme_ee' },
    { at: 1.4, viseme: 'viseme_ee' },
    { at: 1.7, viseme: 'viseme_mbp' },
    { at: 1.85, viseme: 'viseme_oo' },
    { at: 2.5, viseme: 'viseme_ee' },
    { at: 2.85, viseme: 'viseme_aa' },
    { at: 3.15, viseme: 'viseme_oo' },
    { at: 3.45, viseme: 'viseme_aa' },
    { at: 3.75, viseme: 'viseme_fv' },
    { at: 4.05, viseme: null },
  ]),
  techshop_ask_fix: line('techshop_ask_fix', 'Now fix the screen.', 1700, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.4, viseme: 'viseme_fv' },
    { at: 0.55, viseme: 'viseme_ee' },
    { at: 0.9, viseme: 'viseme_aa' },
    { at: 1.1, viseme: 'viseme_ee' },
    { at: 1.55, viseme: null },
  ]),
  techshop_ask_charger: line('techshop_ask_charger', 'The phone battery is low. Take the charger.', 3700, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.25, viseme: 'viseme_fv' },
    { at: 0.45, viseme: 'viseme_oo' },
    { at: 0.8, viseme: 'viseme_mbp' },
    { at: 0.95, viseme: 'viseme_aa' },
    { at: 1.3, viseme: 'viseme_ee' },
    { at: 1.75, viseme: 'viseme_oo' },
    { at: 2.4, viseme: 'viseme_ee' },
    { at: 2.8, viseme: 'viseme_aa' },
    { at: 3.05, viseme: 'viseme_aa' },
    { at: 3.55, viseme: null },
  ]),
  techshop_ask_charge: line('techshop_ask_charge', 'Charge the phone.', 1500, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.45, viseme: 'viseme_aa' },
    { at: 0.65, viseme: 'viseme_fv' },
    { at: 0.85, viseme: 'viseme_oo' },
    { at: 1.35, viseme: null },
  ]),
  techshop_ask_router: line('techshop_ask_router', 'The Wi-Fi is off. Turn on the router.', 3200, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.25, viseme: 'viseme_oo' },
    { at: 0.45, viseme: 'viseme_aa' },
    { at: 0.65, viseme: 'viseme_fv' },
    { at: 0.9, viseme: 'viseme_ee' },
    { at: 1.1, viseme: 'viseme_aa' },
    { at: 1.75, viseme: 'viseme_ee' },
    { at: 2.1, viseme: 'viseme_aa' },
    { at: 2.4, viseme: 'viseme_aa' },
    { at: 2.65, viseme: 'viseme_oo' },
    { at: 3.05, viseme: null },
  ]),
  techshop_ask_off: line('techshop_ask_off', 'Good! Now turn off the laptop.', 2800, [
    { at: 0.0, viseme: 'viseme_oo' },
    { at: 0.75, viseme: 'viseme_aa' },
    { at: 1.1, viseme: 'viseme_ee' },
    { at: 1.4, viseme: 'viseme_aa' },
    { at: 1.65, viseme: 'viseme_fv' },
    { at: 1.85, viseme: 'viseme_ee' },
    { at: 2.1, viseme: 'viseme_aa' },
    { at: 2.4, viseme: 'viseme_mbp' },
    { at: 2.65, viseme: null },
  ]),
  techshop_done: line('techshop_done', 'Great job! Everything works. Thank you!', 3300, [
    { at: 0.0, viseme: 'viseme_ee' },
    { at: 0.55, viseme: 'viseme_aa' },
    { at: 0.8, viseme: 'viseme_mbp' },
    { at: 1.25, viseme: 'viseme_ee' },
    { at: 1.45, viseme: 'viseme_fv' },
    { at: 1.65, viseme: 'viseme_ee' },
    { at: 1.95, viseme: 'viseme_oo' },
    { at: 2.55, viseme: 'viseme_aa' },
    { at: 2.85, viseme: 'viseme_oo' },
    { at: 3.15, viseme: null },
  ]),
  techshop_that_laptop: line('techshop_that_laptop', 'That is the laptop.', 1600, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.35, viseme: 'viseme_ee' },
    { at: 0.55, viseme: 'viseme_aa' },
    { at: 0.85, viseme: 'viseme_aa' },
    { at: 1.15, viseme: 'viseme_mbp' },
    { at: 1.45, viseme: null },
  ]),
  techshop_that_screwdriver: line('techshop_that_screwdriver', 'That is the screwdriver.', 1800, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.35, viseme: 'viseme_ee' },
    { at: 0.55, viseme: 'viseme_aa' },
    { at: 0.85, viseme: 'viseme_oo' },
    { at: 1.15, viseme: 'viseme_aa' },
    { at: 1.45, viseme: 'viseme_fv' },
    { at: 1.65, viseme: null },
  ]),
  techshop_that_charger: line('techshop_that_charger', 'That is the charger.', 1600, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.35, viseme: 'viseme_ee' },
    { at: 0.55, viseme: 'viseme_aa' },
    { at: 0.85, viseme: 'viseme_aa' },
    { at: 1.2, viseme: 'viseme_ee' },
    { at: 1.45, viseme: null },
  ]),
  techshop_that_phone: line('techshop_that_phone', 'That is the phone.', 1500, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.35, viseme: 'viseme_ee' },
    { at: 0.55, viseme: 'viseme_aa' },
    { at: 0.85, viseme: 'viseme_fv' },
    { at: 1.0, viseme: 'viseme_oo' },
    { at: 1.35, viseme: null },
  ]),
  techshop_that_router: line('techshop_that_router', 'That is the router.', 1550, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.35, viseme: 'viseme_ee' },
    { at: 0.55, viseme: 'viseme_aa' },
    { at: 0.85, viseme: 'viseme_aa' },
    { at: 1.15, viseme: 'viseme_oo' },
    { at: 1.4, viseme: null },
  ]),
  techshop_that_headphones: line('techshop_that_headphones', 'Those are the headphones.', 1900, [
    { at: 0.0, viseme: 'viseme_oo' },
    { at: 0.4, viseme: 'viseme_aa' },
    { at: 0.6, viseme: 'viseme_aa' },
    { at: 0.9, viseme: 'viseme_ee' },
    { at: 1.2, viseme: 'viseme_fv' },
    { at: 1.35, viseme: 'viseme_oo' },
    { at: 1.75, viseme: null },
  ]),
  techshop_word_phone: line('techshop_word_phone', 'A phone.', 900, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.25, viseme: 'viseme_fv' },
    { at: 0.4, viseme: 'viseme_oo' },
    { at: 0.8, viseme: null },
  ]),
  techshop_word_laptop: line('techshop_word_laptop', 'A laptop.', 1000, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.3, viseme: 'viseme_aa' },
    { at: 0.65, viseme: 'viseme_mbp' },
    { at: 0.9, viseme: null },
  ]),
  techshop_word_battery: line('techshop_word_battery', 'A battery.', 1050, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.25, viseme: 'viseme_mbp' },
    { at: 0.4, viseme: 'viseme_aa' },
    { at: 0.7, viseme: 'viseme_ee' },
    { at: 0.95, viseme: null },
  ]),
  techshop_word_charge: line('techshop_word_charge', 'Charge.', 850, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.45, viseme: 'viseme_ee' },
    { at: 0.75, viseme: null },
  ]),
  techshop_word_screen: line('techshop_word_screen', 'A screen.', 1000, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.3, viseme: 'viseme_ee' },
    { at: 0.9, viseme: null },
  ]),
  techshop_word_broken: line('techshop_word_broken', 'Broken.', 900, [
    { at: 0.0, viseme: 'viseme_mbp' },
    { at: 0.15, viseme: 'viseme_oo' },
    { at: 0.55, viseme: 'viseme_ee' },
    { at: 0.8, viseme: null },
  ]),
  techshop_word_fix: line('techshop_word_fix', 'Fix.', 800, [
    { at: 0.0, viseme: 'viseme_fv' },
    { at: 0.15, viseme: 'viseme_ee' },
    { at: 0.7, viseme: null },
  ]),
  techshop_word_turn_on: line('techshop_word_turn_on', 'Turn on.', 950, [
    { at: 0.0, viseme: 'viseme_ee' },
    { at: 0.4, viseme: 'viseme_aa' },
    { at: 0.85, viseme: null },
  ]),
  techshop_word_turn_off: line('techshop_word_turn_off', 'Turn off.', 1000, [
    { at: 0.0, viseme: 'viseme_ee' },
    { at: 0.4, viseme: 'viseme_aa' },
    { at: 0.7, viseme: 'viseme_fv' },
    { at: 0.9, viseme: null },
  ]),
};
