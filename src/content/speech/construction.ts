import { line, type SpeechLine } from './line';

// Prefix is `buildsite_`, never `world_construction_`: that one counts toward the street badge.
export type ConstructionSpeechKey =
  | 'buildsite_welcome'
  | 'buildsite_ask_stone'
  | 'buildsite_ask_brick'
  | 'buildsite_ask_build'
  | 'buildsite_ask_measure'
  | 'buildsite_ask_wood'
  | 'buildsite_ask_hammer'
  | 'buildsite_done'
  | 'buildsite_that_helmet'
  | 'buildsite_that_stone'
  | 'buildsite_that_bricks'
  | 'buildsite_that_wall'
  | 'buildsite_that_tape'
  | 'buildsite_that_wood'
  | 'buildsite_that_hammer'
  | 'buildsite_that_saw'
  | 'buildsite_word_wood'
  | 'buildsite_word_brick'
  | 'buildsite_word_stone'
  | 'buildsite_word_hammer'
  | 'buildsite_word_build'
  | 'buildsite_word_measure'
  | 'buildsite_word_tall'
  | 'buildsite_word_strong'
  | 'buildsite_word_careful';

export const CONSTRUCTION_AUDIO_LINES: Record<ConstructionSpeechKey, SpeechLine> = {
  buildsite_welcome: line('buildsite_welcome', 'Hi! Be careful. Take the helmet.', 2700, [
    { at: 0.1, viseme: 'viseme_aa' },
    { at: 0.25, viseme: 'viseme_mbp' },
    { at: 0.4, viseme: 'viseme_ee' },
    { at: 0.55, viseme: 'viseme_aa' },
    { at: 0.7, viseme: 'viseme_ee' },
    { at: 0.85, viseme: 'viseme_fv' },
    { at: 1.0, viseme: 'viseme_oo' },
    { at: 1.15, viseme: 'viseme_aa' },
    { at: 1.3, viseme: 'viseme_ee' },
    { at: 1.45, viseme: 'viseme_ee' },
    { at: 1.65, viseme: 'viseme_mbp' },
    { at: 1.8, viseme: 'viseme_ee' },
    { at: 1.95, viseme: null },
  ]),
  buildsite_ask_stone: line('buildsite_ask_stone', 'Good! Now take a strong stone.', 2750, [
    { at: 0.05, viseme: 'viseme_oo' },
    { at: 0.4, viseme: 'viseme_oo' },
    { at: 0.75, viseme: 'viseme_aa' },
    { at: 1.1, viseme: 'viseme_aa' },
    { at: 1.4, viseme: 'viseme_oo' },
    { at: 1.75, viseme: 'viseme_oo' },
    { at: 2.1, viseme: null },
  ]),
  buildsite_ask_brick: line('buildsite_ask_brick', 'Now take a brick.', 1550, [
    { at: 0.1, viseme: 'viseme_oo' },
    { at: 0.3, viseme: 'viseme_aa' },
    { at: 0.5, viseme: 'viseme_aa' },
    { at: 0.7, viseme: 'viseme_mbp' },
    { at: 0.95, viseme: 'viseme_ee' },
    { at: 1.15, viseme: null },
  ]),
  buildsite_ask_build: line('buildsite_ask_build', "Let's build! Put the brick on the wall.", 2750, [
    { at: 0.05, viseme: 'viseme_ee' },
    { at: 0.2, viseme: 'viseme_mbp' },
    { at: 0.35, viseme: 'viseme_oo' },
    { at: 0.5, viseme: 'viseme_ee' },
    { at: 0.65, viseme: 'viseme_mbp' },
    { at: 0.8, viseme: 'viseme_oo' },
    { at: 0.95, viseme: 'viseme_ee' },
    { at: 1.15, viseme: 'viseme_mbp' },
    { at: 1.3, viseme: 'viseme_ee' },
    { at: 1.45, viseme: 'viseme_oo' },
    { at: 1.6, viseme: 'viseme_ee' },
    { at: 1.75, viseme: 'viseme_oo' },
    { at: 1.9, viseme: 'viseme_aa' },
    { at: 2.05, viseme: null },
  ]),
  buildsite_ask_measure: line('buildsite_ask_measure', 'Is the wall tall? Measure it with the tape.', 3150, [
    { at: 0.05, viseme: 'viseme_ee' },
    { at: 0.25, viseme: 'viseme_ee' },
    { at: 0.4, viseme: 'viseme_oo' },
    { at: 0.55, viseme: 'viseme_aa' },
    { at: 0.75, viseme: 'viseme_aa' },
    { at: 0.9, viseme: 'viseme_mbp' },
    { at: 1.05, viseme: 'viseme_ee' },
    { at: 1.25, viseme: 'viseme_oo' },
    { at: 1.4, viseme: 'viseme_ee' },
    { at: 1.55, viseme: 'viseme_oo' },
    { at: 1.75, viseme: 'viseme_ee' },
    { at: 1.9, viseme: 'viseme_ee' },
    { at: 2.05, viseme: 'viseme_aa' },
    { at: 2.25, viseme: 'viseme_mbp' },
    { at: 2.4, viseme: null },
  ]),
  buildsite_ask_wood: line('buildsite_ask_wood', 'It is tall! Now take the wood.', 2600, [
    { at: 0.1, viseme: 'viseme_ee' },
    { at: 0.35, viseme: 'viseme_ee' },
    { at: 0.6, viseme: 'viseme_aa' },
    { at: 0.9, viseme: 'viseme_oo' },
    { at: 1.15, viseme: 'viseme_aa' },
    { at: 1.4, viseme: 'viseme_ee' },
    { at: 1.7, viseme: 'viseme_oo' },
    { at: 1.95, viseme: null },
  ]),
  buildsite_ask_hammer: line('buildsite_ask_hammer', 'Take the hammer. Hit the wood.', 2450, [
    { at: 0.1, viseme: 'viseme_aa' },
    { at: 0.35, viseme: 'viseme_ee' },
    { at: 0.55, viseme: 'viseme_aa' },
    { at: 0.75, viseme: 'viseme_mbp' },
    { at: 1.0, viseme: 'viseme_ee' },
    { at: 1.2, viseme: 'viseme_ee' },
    { at: 1.4, viseme: 'viseme_ee' },
    { at: 1.6, viseme: 'viseme_oo' },
    { at: 1.85, viseme: null },
  ]),
  buildsite_done: line('buildsite_done', 'Great job! The wall is tall and strong. Thank you!', 3600, [
    { at: 0.1, viseme: 'viseme_ee' },
    { at: 0.3, viseme: 'viseme_oo' },
    { at: 0.5, viseme: 'viseme_mbp' },
    { at: 0.75, viseme: 'viseme_ee' },
    { at: 0.95, viseme: 'viseme_oo' },
    { at: 1.15, viseme: 'viseme_aa' },
    { at: 1.35, viseme: 'viseme_ee' },
    { at: 1.6, viseme: 'viseme_aa' },
    { at: 1.8, viseme: 'viseme_aa' },
    { at: 2.0, viseme: 'viseme_oo' },
    { at: 2.2, viseme: 'viseme_aa' },
    { at: 2.4, viseme: 'viseme_ee' },
    { at: 2.65, viseme: 'viseme_oo' },
    { at: 2.85, viseme: null },
  ]),
  buildsite_that_helmet: line('buildsite_that_helmet', 'That is the helmet.', 1700, [
    { at: 0.1, viseme: 'viseme_aa' },
    { at: 0.3, viseme: 'viseme_ee' },
    { at: 0.5, viseme: 'viseme_ee' },
    { at: 0.65, viseme: 'viseme_ee' },
    { at: 0.85, viseme: 'viseme_mbp' },
    { at: 1.05, viseme: 'viseme_ee' },
    { at: 1.25, viseme: null },
  ]),
  buildsite_that_stone: line('buildsite_that_stone', 'That is the stone.', 1650, [
    { at: 0.1, viseme: 'viseme_aa' },
    { at: 0.4, viseme: 'viseme_ee' },
    { at: 0.7, viseme: null },
    { at: 0.9, viseme: 'viseme_ee' },
    { at: 1.15, viseme: 'viseme_oo' },
    { at: 1.35, viseme: null },
  ]),
  buildsite_that_bricks: line('buildsite_that_bricks', 'Those are the bricks.', 1500, [
    { at: 0.1, viseme: 'viseme_oo' },
    { at: 0.25, viseme: 'viseme_aa' },
    { at: 0.45, viseme: 'viseme_ee' },
    { at: 0.65, viseme: 'viseme_ee' },
    { at: 0.85, viseme: 'viseme_mbp' },
    { at: 1.0, viseme: 'viseme_ee' },
    { at: 1.2, viseme: null },
  ]),
  buildsite_that_wall: line('buildsite_that_wall', 'That is the wall.', 1500, [
    { at: 0.1, viseme: 'viseme_aa' },
    { at: 0.3, viseme: 'viseme_ee' },
    { at: 0.5, viseme: 'viseme_ee' },
    { at: 0.75, viseme: 'viseme_oo' },
    { at: 0.95, viseme: 'viseme_aa' },
    { at: 1.2, viseme: null },
  ]),
  buildsite_that_tape: line('buildsite_that_tape', 'That is the tape.', 1450, [
    { at: 0.05, viseme: 'viseme_aa' },
    { at: 0.3, viseme: 'viseme_ee' },
    { at: 0.5, viseme: 'viseme_ee' },
    { at: 0.7, viseme: 'viseme_aa' },
    { at: 0.9, viseme: 'viseme_mbp' },
    { at: 1.15, viseme: null },
  ]),
  buildsite_that_wood: line('buildsite_that_wood', 'That is the wood.', 1500, [
    { at: 0.1, viseme: 'viseme_aa' },
    { at: 0.35, viseme: 'viseme_ee' },
    { at: 0.6, viseme: 'viseme_ee' },
    { at: 0.9, viseme: 'viseme_oo' },
    { at: 1.15, viseme: null },
  ]),
  buildsite_that_hammer: line('buildsite_that_hammer', 'That is the hammer.', 1550, [
    { at: 0.1, viseme: 'viseme_aa' },
    { at: 0.25, viseme: 'viseme_ee' },
    { at: 0.45, viseme: 'viseme_ee' },
    { at: 0.65, viseme: 'viseme_aa' },
    { at: 0.85, viseme: 'viseme_mbp' },
    { at: 1.05, viseme: 'viseme_ee' },
    { at: 1.25, viseme: null },
  ]),
  buildsite_that_saw: line('buildsite_that_saw', 'That is the saw.', 1450, [
    { at: 0.1, viseme: 'viseme_aa' },
    { at: 0.3, viseme: 'viseme_ee' },
    { at: 0.5, viseme: 'viseme_ee' },
    { at: 0.7, viseme: null },
    { at: 0.85, viseme: 'viseme_aa' },
    { at: 1.05, viseme: 'viseme_oo' },
    { at: 1.2, viseme: null },
  ]),
  buildsite_word_wood: line('buildsite_word_wood', 'Wood.', 750, [
    { at: 0.05, viseme: 'viseme_oo' },
    { at: 0.5, viseme: null },
  ]),
  buildsite_word_brick: line('buildsite_word_brick', 'A brick.', 850, [
    { at: 0.05, viseme: 'viseme_aa' },
    { at: 0.25, viseme: 'viseme_mbp' },
    { at: 0.45, viseme: 'viseme_ee' },
    { at: 0.65, viseme: null },
  ]),
  buildsite_word_stone: line('buildsite_word_stone', 'A stone.', 950, [
    { at: 0.05, viseme: 'viseme_aa' },
    { at: 0.4, viseme: 'viseme_oo' },
    { at: 0.7, viseme: null },
  ]),
  buildsite_word_hammer: line('buildsite_word_hammer', 'A hammer.', 950, [
    { at: 0.05, viseme: 'viseme_aa' },
    { at: 0.2, viseme: 'viseme_aa' },
    { at: 0.35, viseme: 'viseme_mbp' },
    { at: 0.5, viseme: 'viseme_ee' },
    { at: 0.65, viseme: null },
  ]),
  buildsite_word_build: line('buildsite_word_build', 'Build.', 850, [
    { at: 0.05, viseme: 'viseme_mbp' },
    { at: 0.2, viseme: 'viseme_oo' },
    { at: 0.4, viseme: 'viseme_ee' },
    { at: 0.55, viseme: null },
  ]),
  buildsite_word_measure: line('buildsite_word_measure', 'Measure.', 800, [
    { at: 0.05, viseme: 'viseme_mbp' },
    { at: 0.2, viseme: 'viseme_ee' },
    { at: 0.4, viseme: 'viseme_oo' },
    { at: 0.6, viseme: null },
  ]),
  buildsite_word_tall: line('buildsite_word_tall', 'Tall.', 800, [
    { at: 0.0, viseme: 'viseme_aa' },
    { at: 0.55, viseme: null },
  ]),
  buildsite_word_strong: line('buildsite_word_strong', 'Strong.', 850, [
    { at: 0.0, viseme: 'viseme_oo' },
    { at: 0.65, viseme: null },
  ]),
  buildsite_word_careful: line('buildsite_word_careful', 'Careful!', 850, [
    { at: 0.05, viseme: 'viseme_aa' },
    { at: 0.2, viseme: 'viseme_ee' },
    { at: 0.35, viseme: 'viseme_fv' },
    { at: 0.5, viseme: 'viseme_oo' },
    { at: 0.65, viseme: null },
  ]),
};
