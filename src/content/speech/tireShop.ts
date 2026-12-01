import { line, type SpeechLine } from './line';

// Prefix is `tireshop_`, never `world_tire_`: that one counts toward the street badge.
export type TireShopSpeechKey =
  | 'tireshop_welcome'
  | 'tireshop_ask_pump'
  | 'tireshop_ask_air'
  | 'tireshop_ask_wrench'
  | 'tireshop_ask_tighten'
  | 'tireshop_ask_check'
  | 'tireshop_done'
  | 'tireshop_that_wheel'
  | 'tireshop_that_pump'
  | 'tireshop_that_wrench'
  | 'tireshop_that_car'
  | 'tireshop_that_jack'
  | 'tireshop_that_toolbox'
  | 'tireshop_that_oil'
  | 'tireshop_word_wheel'
  | 'tireshop_word_tire'
  | 'tireshop_word_air'
  | 'tireshop_word_pump'
  | 'tireshop_word_wrench'
  | 'tireshop_word_tight'
  | 'tireshop_word_flat'
  | 'tireshop_word_ready';

export const TIRE_SHOP_AUDIO_LINES: Record<TireShopSpeechKey, SpeechLine> = {
  tireshop_welcome: line('tireshop_welcome', 'Hi! Look at the car. The tire is flat.', 2150, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.15, viseme: null },
    { at: 0.3, viseme: 'viseme_oo' },
    { at: 0.5, viseme: 'viseme_aa' },
    { at: 0.65, viseme: 'viseme_ee' },
    { at: 0.85, viseme: 'viseme_aa' },
    { at: 1.05, viseme: null },
    { at: 1.2, viseme: 'viseme_ee' },
    { at: 1.4, viseme: 'viseme_aa' },
    { at: 1.5, viseme: 'viseme_ee' },
    { at: 1.6, viseme: 'viseme_ee' },
    { at: 1.75, viseme: 'viseme_fv' },
    { at: 1.9, viseme: 'viseme_aa' },
    { at: 2.0, viseme: null },
  ]),
  tireshop_ask_pump: line('tireshop_ask_pump', 'It needs air. Turn on the pump.', 1750, [
    { at: 0.0, viseme: 'viseme_ee' },
    { at: 0.15, viseme: 'viseme_ee' },
    { at: 0.4, viseme: 'viseme_aa' },
    { at: 0.6, viseme: null },
    { at: 0.75, viseme: 'viseme_oo' },
    { at: 1.0, viseme: 'viseme_aa' },
    { at: 1.15, viseme: 'viseme_ee' },
    { at: 1.3, viseme: 'viseme_mbp' },
    { at: 1.4, viseme: 'viseme_aa' },
    { at: 1.45, viseme: 'viseme_mbp' },
    { at: 1.55, viseme: null },
  ]),
  tireshop_ask_air: line('tireshop_ask_air', 'Good! Now put air in the tire.', 1650, [
    { at: 0.0, viseme: 'viseme_oo' },
    { at: 0.25, viseme: null },
    { at: 0.35, viseme: 'viseme_aa' },
    { at: 0.45, viseme: 'viseme_oo' },
    { at: 0.55, viseme: 'viseme_mbp' },
    { at: 0.65, viseme: 'viseme_oo' },
    { at: 0.7, viseme: 'viseme_aa' },
    { at: 0.9, viseme: 'viseme_ee' },
    { at: 1.05, viseme: 'viseme_ee' },
    { at: 1.2, viseme: 'viseme_aa' },
    { at: 1.35, viseme: 'viseme_ee' },
    { at: 1.45, viseme: null },
  ]),
  tireshop_ask_wrench: line('tireshop_ask_wrench', 'The wheel is not tight. Take the wrench.', 2100, [
    { at: 0.0, viseme: 'viseme_ee' },
    { at: 0.2, viseme: 'viseme_oo' },
    { at: 0.3, viseme: 'viseme_ee' },
    { at: 0.45, viseme: 'viseme_ee' },
    { at: 0.6, viseme: 'viseme_aa' },
    { at: 0.75, viseme: 'viseme_aa' },
    { at: 0.9, viseme: 'viseme_ee' },
    { at: 1.05, viseme: null },
    { at: 1.2, viseme: 'viseme_ee' },
    { at: 1.4, viseme: 'viseme_ee' },
    { at: 1.6, viseme: 'viseme_oo' },
    { at: 1.75, viseme: 'viseme_ee' },
    { at: 1.9, viseme: null },
  ]),
  tireshop_ask_tighten: line('tireshop_ask_tighten', 'Now make the wheel tight.', 1400, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.1, viseme: 'viseme_oo' },
    { at: 0.2, viseme: 'viseme_mbp' },
    { at: 0.3, viseme: 'viseme_ee' },
    { at: 0.45, viseme: 'viseme_ee' },
    { at: 0.65, viseme: 'viseme_oo' },
    { at: 0.8, viseme: 'viseme_ee' },
    { at: 0.95, viseme: 'viseme_aa' },
    { at: 1.1, viseme: 'viseme_ee' },
    { at: 1.25, viseme: null },
  ]),
  tireshop_ask_check: line('tireshop_ask_check', 'Great! Now check the car.', 1600, [
    { at: 0.0, viseme: 'viseme_ee' },
    { at: 0.3, viseme: null },
    { at: 0.45, viseme: 'viseme_aa' },
    { at: 0.55, viseme: 'viseme_oo' },
    { at: 0.65, viseme: 'viseme_ee' },
    { at: 1.0, viseme: 'viseme_ee' },
    { at: 1.2, viseme: 'viseme_aa' },
    { at: 1.4, viseme: null },
  ]),
  tireshop_done: line('tireshop_done', 'Good job! The car is ready to drive. Thank you!', 2850, [
    { at: 0.0, viseme: 'viseme_oo' },
    { at: 0.25, viseme: 'viseme_aa' },
    { at: 0.35, viseme: 'viseme_mbp' },
    { at: 0.5, viseme: null },
    { at: 0.65, viseme: 'viseme_ee' },
    { at: 0.85, viseme: 'viseme_aa' },
    { at: 1.05, viseme: 'viseme_ee' },
    { at: 1.2, viseme: 'viseme_ee' },
    { at: 1.55, viseme: 'viseme_oo' },
    { at: 1.7, viseme: 'viseme_aa' },
    { at: 1.85, viseme: 'viseme_fv' },
    { at: 2.0, viseme: null },
    { at: 2.15, viseme: 'viseme_aa' },
    { at: 2.5, viseme: 'viseme_oo' },
    { at: 2.7, viseme: null },
  ]),
  tireshop_that_wheel: line('tireshop_that_wheel', 'That is the wheel.', 1150, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.25, viseme: 'viseme_ee' },
    { at: 0.4, viseme: 'viseme_ee' },
    { at: 0.65, viseme: 'viseme_oo' },
    { at: 0.8, viseme: 'viseme_ee' },
    { at: 0.95, viseme: null },
  ]),
  tireshop_that_pump: line('tireshop_that_pump', 'That is the pump.', 1100, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.25, viseme: 'viseme_ee' },
    { at: 0.4, viseme: 'viseme_ee' },
    { at: 0.65, viseme: 'viseme_mbp' },
    { at: 0.7, viseme: 'viseme_aa' },
    { at: 0.8, viseme: 'viseme_mbp' },
    { at: 0.9, viseme: null },
  ]),
  tireshop_that_wrench: line('tireshop_that_wrench', 'That is the wrench.', 1100, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.25, viseme: 'viseme_ee' },
    { at: 0.4, viseme: 'viseme_ee' },
    { at: 0.6, viseme: 'viseme_oo' },
    { at: 0.75, viseme: 'viseme_ee' },
    { at: 0.95, viseme: null },
  ]),
  tireshop_that_car: line('tireshop_that_car', 'That is the car.', 1150, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.3, viseme: 'viseme_ee' },
    { at: 0.5, viseme: 'viseme_ee' },
    { at: 0.75, viseme: 'viseme_aa' },
    { at: 1.0, viseme: null },
  ]),
  tireshop_that_jack: line('tireshop_that_jack', 'That is the jack.', 1150, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.3, viseme: 'viseme_ee' },
    { at: 0.45, viseme: 'viseme_ee' },
    { at: 0.7, viseme: 'viseme_aa' },
    { at: 1.0, viseme: null },
  ]),
  tireshop_that_toolbox: line('tireshop_that_toolbox', 'That is the toolbox.', 1300, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.3, viseme: 'viseme_ee' },
    { at: 0.45, viseme: 'viseme_ee' },
    { at: 0.7, viseme: 'viseme_oo' },
    { at: 0.85, viseme: 'viseme_mbp' },
    { at: 1.0, viseme: 'viseme_aa' },
    { at: 1.15, viseme: null },
  ]),
  tireshop_that_oil: line('tireshop_that_oil', 'That is the oil.', 1100, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.3, viseme: 'viseme_ee' },
    { at: 0.45, viseme: 'viseme_ee' },
    { at: 0.7, viseme: 'viseme_oo' },
    { at: 0.8, viseme: 'viseme_ee' },
    { at: 0.9, viseme: null },
  ]),
  tireshop_word_wheel: line('tireshop_word_wheel', 'A wheel.', 900, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.2, viseme: 'viseme_oo' },
    { at: 0.45, viseme: 'viseme_ee' },
    { at: 0.7, viseme: null },
  ]),
  tireshop_word_tire: line('tireshop_word_tire', 'A tire.', 950, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.25, viseme: 'viseme_aa' },
    { at: 0.5, viseme: 'viseme_ee' },
    { at: 0.8, viseme: null },
  ]),
  tireshop_word_air: line('tireshop_word_air', 'Air.', 750, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.6, viseme: null },
  ]),
  tireshop_word_pump: line('tireshop_word_pump', 'A pump.', 850, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.2, viseme: 'viseme_mbp' },
    { at: 0.35, viseme: 'viseme_aa' },
    { at: 0.55, viseme: 'viseme_mbp' },
    { at: 0.7, viseme: null },
  ]),
  tireshop_word_wrench: line('tireshop_word_wrench', 'A wrench.', 900, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.15, viseme: 'viseme_oo' },
    { at: 0.45, viseme: 'viseme_ee' },
    { at: 0.7, viseme: null },
  ]),
  tireshop_word_tight: line('tireshop_word_tight', 'Tight.', 850, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.35, viseme: 'viseme_ee' },
    { at: 0.7, viseme: null },
  ]),
  tireshop_word_flat: line('tireshop_word_flat', 'Flat.', 800, [
    { at: 0.0, viseme: 'viseme_fv' },
    { at: 0.3, viseme: 'viseme_aa' },
    { at: 0.65, viseme: null },
  ]),
  tireshop_word_ready: line('tireshop_word_ready', 'Ready to drive.', 1200, [
    { at: 0.0, viseme: 'viseme_ee' },
    { at: 0.4, viseme: 'viseme_oo' },
    { at: 0.6, viseme: 'viseme_aa' },
    { at: 0.8, viseme: 'viseme_fv' },
    { at: 1.0, viseme: null },
  ]),
};
