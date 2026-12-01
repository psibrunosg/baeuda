import { line, type SpeechLine } from './line';

// Prefix is `station_`, never `world_`: that one counts toward the street badges.
export type StationSpeechKey =
  | 'station_welcome'
  | 'station_ask_suitcase'
  | 'station_ask_departures'
  | 'station_ask_clock'
  | 'station_ask_arrivals'
  | 'station_ask_platform'
  | 'station_ask_train'
  | 'station_done'
  | 'station_that_tickets'
  | 'station_that_suitcase'
  | 'station_that_departures'
  | 'station_that_clock'
  | 'station_that_arrivals'
  | 'station_that_platform1'
  | 'station_that_platform2'
  | 'station_that_train'
  | 'station_that_bench'
  | 'station_word_ticket'
  | 'station_word_platform'
  | 'station_word_departure'
  | 'station_word_arrival'
  | 'station_word_train'
  | 'station_word_on_time'
  | 'station_word_late'
  | 'station_word_next_train';

export const STATION_AUDIO_LINES: Record<StationSpeechKey, SpeechLine> = {
  station_welcome: line('station_welcome', 'Welcome to Grand Station! First, buy a ticket.', 3600, [
    { at: 0.1, viseme: 'viseme_oo' },
    { at: 0.3, viseme: 'viseme_ee' },
    { at: 0.5, viseme: 'viseme_mbp' },
    { at: 0.7, viseme: 'viseme_oo' },
    { at: 0.9, viseme: 'viseme_aa' },
    { at: 1.15, viseme: 'viseme_ee' },
    { at: 1.35, viseme: 'viseme_aa' },
    { at: 1.7, viseme: null },
    { at: 1.95, viseme: 'viseme_fv' },
    { at: 2.15, viseme: 'viseme_ee' },
    { at: 2.4, viseme: 'viseme_mbp' },
    { at: 2.55, viseme: 'viseme_aa' },
    { at: 2.75, viseme: 'viseme_ee' },
    { at: 3.0, viseme: null },
  ]),
  station_ask_suitcase: line('station_ask_suitcase', "Here is your ticket. Don't forget your suitcase.", 3500, [
    { at: 0.1, viseme: 'viseme_ee' },
    { at: 0.4, viseme: 'viseme_oo' },
    { at: 0.65, viseme: 'viseme_ee' },
    { at: 0.95, viseme: 'viseme_ee' },
    { at: 1.3, viseme: null },
    { at: 1.5, viseme: 'viseme_oo' },
    { at: 1.75, viseme: 'viseme_fv' },
    { at: 1.95, viseme: 'viseme_ee' },
    { at: 2.2, viseme: 'viseme_oo' },
    { at: 2.45, viseme: 'viseme_oo' },
    { at: 2.7, viseme: 'viseme_ee' },
    { at: 2.95, viseme: null },
  ]),
  station_ask_departures: line('station_ask_departures', 'When is the next train? Check the departures board.', 3700, [
    { at: 0.1, viseme: 'viseme_oo' },
    { at: 0.35, viseme: 'viseme_ee' },
    { at: 0.6, viseme: 'viseme_ee' },
    { at: 0.9, viseme: 'viseme_ee' },
    { at: 1.2, viseme: null },
    { at: 1.45, viseme: 'viseme_ee' },
    { at: 1.7, viseme: 'viseme_ee' },
    { at: 1.95, viseme: 'viseme_mbp' },
    { at: 2.15, viseme: 'viseme_aa' },
    { at: 2.4, viseme: 'viseme_oo' },
    { at: 2.65, viseme: 'viseme_mbp' },
    { at: 2.85, viseme: 'viseme_oo' },
    { at: 3.15, viseme: null },
  ]),
  station_ask_clock: line('station_ask_clock', "It leaves at nine o'clock. What time is it now? Look at the clock.", 4700, [
    { at: 0.1, viseme: 'viseme_ee' },
    { at: 0.4, viseme: 'viseme_ee' },
    { at: 0.65, viseme: 'viseme_aa' },
    { at: 0.9, viseme: 'viseme_aa' },
    { at: 1.15, viseme: 'viseme_oo' },
    { at: 1.4, viseme: 'viseme_aa' },
    { at: 1.65, viseme: null },
    { at: 1.9, viseme: 'viseme_oo' },
    { at: 2.15, viseme: 'viseme_aa' },
    { at: 2.4, viseme: 'viseme_mbp' },
    { at: 2.65, viseme: 'viseme_ee' },
    { at: 2.9, viseme: 'viseme_aa' },
    { at: 3.15, viseme: null },
    { at: 3.35, viseme: 'viseme_oo' },
    { at: 3.6, viseme: 'viseme_aa' },
    { at: 3.85, viseme: 'viseme_oo' },
    { at: 4.1, viseme: null },
  ]),
  station_ask_arrivals: line('station_ask_arrivals', "You have time. Is your friend's train late? Check the arrivals board.", 4900, [
    { at: 0.1, viseme: 'viseme_oo' },
    { at: 0.35, viseme: 'viseme_aa' },
    { at: 0.6, viseme: 'viseme_mbp' },
    { at: 0.85, viseme: null },
    { at: 1.1, viseme: 'viseme_ee' },
    { at: 1.35, viseme: 'viseme_oo' },
    { at: 1.6, viseme: 'viseme_fv' },
    { at: 1.85, viseme: 'viseme_ee' },
    { at: 2.1, viseme: 'viseme_ee' },
    { at: 2.35, viseme: 'viseme_ee' },
    { at: 2.65, viseme: null },
    { at: 2.9, viseme: 'viseme_ee' },
    { at: 3.15, viseme: 'viseme_aa' },
    { at: 3.4, viseme: 'viseme_aa' },
    { at: 3.65, viseme: 'viseme_fv' },
    { at: 3.9, viseme: 'viseme_mbp' },
    { at: 4.15, viseme: 'viseme_oo' },
    { at: 4.4, viseme: null },
  ]),
  station_ask_platform: line('station_ask_platform', 'That train is late, but yours is on time. Go to platform two.', 4300, [
    { at: 0.1, viseme: 'viseme_aa' },
    { at: 0.35, viseme: 'viseme_ee' },
    { at: 0.65, viseme: 'viseme_ee' },
    { at: 0.9, viseme: 'viseme_ee' },
    { at: 1.2, viseme: 'viseme_mbp' },
    { at: 1.4, viseme: 'viseme_oo' },
    { at: 1.65, viseme: 'viseme_aa' },
    { at: 1.9, viseme: 'viseme_aa' },
    { at: 2.15, viseme: 'viseme_mbp' },
    { at: 2.45, viseme: null },
    { at: 2.7, viseme: 'viseme_oo' },
    { at: 2.95, viseme: 'viseme_mbp' },
    { at: 3.15, viseme: 'viseme_aa' },
    { at: 3.4, viseme: 'viseme_fv' },
    { at: 3.65, viseme: 'viseme_oo' },
    { at: 3.95, viseme: null },
  ]),
  station_ask_train: line('station_ask_train', 'Here comes your train. Please get on!', 2900, [
    { at: 0.1, viseme: 'viseme_ee' },
    { at: 0.35, viseme: 'viseme_aa' },
    { at: 0.55, viseme: 'viseme_mbp' },
    { at: 0.75, viseme: 'viseme_oo' },
    { at: 1.0, viseme: 'viseme_ee' },
    { at: 1.35, viseme: null },
    { at: 1.55, viseme: 'viseme_mbp' },
    { at: 1.75, viseme: 'viseme_ee' },
    { at: 2.0, viseme: 'viseme_ee' },
    { at: 2.25, viseme: 'viseme_aa' },
    { at: 2.5, viseme: null },
  ]),
  station_done: line('station_done', 'All aboard! Great job. Have a nice trip!', 3300, [
    { at: 0.1, viseme: 'viseme_aa' },
    { at: 0.35, viseme: 'viseme_mbp' },
    { at: 0.55, viseme: 'viseme_oo' },
    { at: 0.85, viseme: null },
    { at: 1.05, viseme: 'viseme_ee' },
    { at: 1.3, viseme: 'viseme_aa' },
    { at: 1.6, viseme: null },
    { at: 1.8, viseme: 'viseme_aa' },
    { at: 2.0, viseme: 'viseme_fv' },
    { at: 2.2, viseme: 'viseme_aa' },
    { at: 2.45, viseme: 'viseme_ee' },
    { at: 2.7, viseme: 'viseme_mbp' },
    { at: 2.9, viseme: null },
  ]),
  station_that_tickets: line('station_that_tickets', 'That is the ticket office.', 2100, [
    { at: 0.1, viseme: 'viseme_aa' },
    { at: 0.3, viseme: 'viseme_ee' },
    { at: 0.6, viseme: 'viseme_ee' },
    { at: 0.95, viseme: 'viseme_aa' },
    { at: 1.2, viseme: 'viseme_fv' },
    { at: 1.4, viseme: 'viseme_ee' },
    { at: 1.7, viseme: null },
  ]),
  station_that_suitcase: line('station_that_suitcase', 'That is the suitcase.', 1800, [
    { at: 0.1, viseme: 'viseme_aa' },
    { at: 0.3, viseme: 'viseme_ee' },
    { at: 0.6, viseme: 'viseme_oo' },
    { at: 0.95, viseme: 'viseme_ee' },
    { at: 1.4, viseme: null },
  ]),
  station_that_departures: line('station_that_departures', 'That is the departures board.', 2200, [
    { at: 0.1, viseme: 'viseme_aa' },
    { at: 0.3, viseme: 'viseme_ee' },
    { at: 0.6, viseme: 'viseme_ee' },
    { at: 0.85, viseme: 'viseme_mbp' },
    { at: 1.05, viseme: 'viseme_aa' },
    { at: 1.35, viseme: 'viseme_mbp' },
    { at: 1.55, viseme: 'viseme_oo' },
    { at: 1.85, viseme: null },
  ]),
  station_that_clock: line('station_that_clock', 'That is the clock.', 1550, [
    { at: 0.1, viseme: 'viseme_aa' },
    { at: 0.3, viseme: 'viseme_ee' },
    { at: 0.6, viseme: 'viseme_ee' },
    { at: 0.9, viseme: 'viseme_aa' },
    { at: 1.2, viseme: null },
  ]),
  station_that_arrivals: line('station_that_arrivals', 'That is the arrivals board.', 2100, [
    { at: 0.1, viseme: 'viseme_aa' },
    { at: 0.3, viseme: 'viseme_ee' },
    { at: 0.6, viseme: 'viseme_ee' },
    { at: 0.85, viseme: 'viseme_aa' },
    { at: 1.05, viseme: 'viseme_fv' },
    { at: 1.3, viseme: 'viseme_mbp' },
    { at: 1.5, viseme: 'viseme_oo' },
    { at: 1.75, viseme: null },
  ]),
  station_that_platform1: line('station_that_platform1', 'That is platform one.', 1850, [
    { at: 0.1, viseme: 'viseme_aa' },
    { at: 0.3, viseme: 'viseme_ee' },
    { at: 0.55, viseme: 'viseme_mbp' },
    { at: 0.75, viseme: 'viseme_aa' },
    { at: 0.95, viseme: 'viseme_fv' },
    { at: 1.2, viseme: 'viseme_oo' },
    { at: 1.5, viseme: null },
  ]),
  station_that_platform2: line('station_that_platform2', 'That is platform two.', 1850, [
    { at: 0.1, viseme: 'viseme_aa' },
    { at: 0.3, viseme: 'viseme_ee' },
    { at: 0.55, viseme: 'viseme_mbp' },
    { at: 0.75, viseme: 'viseme_aa' },
    { at: 0.95, viseme: 'viseme_fv' },
    { at: 1.2, viseme: 'viseme_oo' },
    { at: 1.5, viseme: null },
  ]),
  station_that_train: line('station_that_train', 'That is the train.', 1550, [
    { at: 0.1, viseme: 'viseme_aa' },
    { at: 0.3, viseme: 'viseme_ee' },
    { at: 0.6, viseme: 'viseme_ee' },
    { at: 0.9, viseme: 'viseme_ee' },
    { at: 1.2, viseme: null },
  ]),
  station_that_bench: line('station_that_bench', 'That is a bench.', 1450, [
    { at: 0.1, viseme: 'viseme_aa' },
    { at: 0.3, viseme: 'viseme_ee' },
    { at: 0.55, viseme: 'viseme_aa' },
    { at: 0.75, viseme: 'viseme_mbp' },
    { at: 0.9, viseme: 'viseme_ee' },
    { at: 1.1, viseme: null },
  ]),
  station_word_ticket: line('station_word_ticket', 'A ticket.', 900, [
    { at: 0.05, viseme: 'viseme_aa' },
    { at: 0.25, viseme: 'viseme_ee' },
    { at: 0.65, viseme: null },
  ]),
  station_word_platform: line('station_word_platform', 'A platform.', 1000, [
    { at: 0.05, viseme: 'viseme_aa' },
    { at: 0.2, viseme: 'viseme_mbp' },
    { at: 0.35, viseme: 'viseme_aa' },
    { at: 0.55, viseme: 'viseme_fv' },
    { at: 0.75, viseme: null },
  ]),
  station_word_departure: line('station_word_departure', 'Departure.', 950, [
    { at: 0.05, viseme: 'viseme_ee' },
    { at: 0.2, viseme: 'viseme_mbp' },
    { at: 0.35, viseme: 'viseme_aa' },
    { at: 0.55, viseme: 'viseme_oo' },
    { at: 0.75, viseme: null },
  ]),
  station_word_arrival: line('station_word_arrival', 'Arrival.', 900, [
    { at: 0.05, viseme: 'viseme_aa' },
    { at: 0.3, viseme: 'viseme_aa' },
    { at: 0.45, viseme: 'viseme_fv' },
    { at: 0.65, viseme: null },
  ]),
  station_word_train: line('station_word_train', 'A train.', 900, [
    { at: 0.05, viseme: 'viseme_aa' },
    { at: 0.25, viseme: 'viseme_ee' },
    { at: 0.65, viseme: null },
  ]),
  station_word_on_time: line('station_word_on_time', 'On time.', 900, [
    { at: 0.05, viseme: 'viseme_aa' },
    { at: 0.3, viseme: 'viseme_aa' },
    { at: 0.5, viseme: 'viseme_mbp' },
    { at: 0.65, viseme: null },
  ]),
  station_word_late: line('station_word_late', 'Late.', 800, [
    { at: 0.05, viseme: 'viseme_ee' },
    { at: 0.55, viseme: null },
  ]),
  station_word_next_train: line('station_word_next_train', 'The next train.', 1200, [
    { at: 0.05, viseme: 'viseme_ee' },
    { at: 0.3, viseme: 'viseme_ee' },
    { at: 0.65, viseme: 'viseme_ee' },
    { at: 0.95, viseme: null },
  ]),
};
