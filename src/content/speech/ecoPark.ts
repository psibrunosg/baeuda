import type { SpeechLine } from './line';
import type { VisemeCue } from '../../domain/types';

// Eco-Park, A2-B1: because / so and if / might. Prefix is `eco_`.
export type EcoParkSpeechKey =
  | 'eco_welcome'
  | 'eco_ask_paper'
  | 'eco_ask_plastic'
  | 'eco_ask_glass'
  | 'eco_ask_organic'
  | 'eco_ask_energy'
  | 'eco_wind'
  | 'eco_sun'
  | 'eco_ask_water'
  | 'eco_park_done'
  | 'eco_that_paper'
  | 'eco_that_plastic'
  | 'eco_that_glass'
  | 'eco_that_organic'
  | 'eco_that_turbine'
  | 'eco_that_panel'
  | 'eco_that_garden'
  | 'eco_that_can'
  | 'eco_that_composter'
  | 'eco_word_recycle'
  | 'eco_word_paper'
  | 'eco_word_plastic'
  | 'eco_word_glass'
  | 'eco_word_energy'
  | 'eco_word_seedling';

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

const line = (key: EcoParkSpeechKey, phrase: string, ms: number): SpeechLine => ({
  src: `/audio/lesson1/${key}.mp3`,
  phrase,
  fallbackDurationMs: ms,
  cues: cuesFor(phrase, ms),
});

export const ECO_PARK_AUDIO_LINES: Record<EcoParkSpeechKey, SpeechLine> = {
  eco_welcome: line('eco_welcome', 'Welcome to the Eco-Park! There is waste here, so I need your help. Tap me to start.', 5400),
  eco_ask_paper: line('eco_ask_paper', 'Look, an old newspaper. It is paper, so put it in the paper bin.', 4200),
  eco_ask_plastic: line('eco_ask_plastic', 'Yes! We recycle paper because it comes from trees, so we save trees. Now, the plastic bottle.', 5900),
  eco_ask_glass: line('eco_ask_glass', 'Good! Plastic does not rot, so we recycle it to protect nature. Now, the glass jar.', 5300),
  eco_ask_organic: line('eco_ask_organic', 'Great! We recycle glass because we can reuse it. Now, the banana peel. It is food, so put it in the brown bin.', 8100),
  eco_ask_energy: line('eco_ask_energy', 'Well done! Food can become soil, so it goes in the organic bin. Now touch the wind turbine or the solar panel.', 6900),
  eco_wind: line('eco_wind', 'If the wind blows, the turbine makes clean energy. Now water the garden.', 4600),
  eco_sun: line('eco_sun', 'If the sun shines, the panels make clean energy, so we save energy. Now water the garden.', 6700),
  eco_ask_water: line('eco_ask_water', 'Now water the garden. If you water the plants, they might grow.', 4200),
  eco_park_done: line('eco_park_done', 'Great job! You helped, so the park is clean. If we all recycled, the planet would be greener.', 6100),
  eco_that_paper: line('eco_that_paper', 'That is the blue bin. It is for paper.', 2600),
  eco_that_plastic: line('eco_that_plastic', 'That is the red bin. It is for plastic.', 2600),
  eco_that_glass: line('eco_that_glass', 'That is the green bin. It is for glass.', 2600),
  eco_that_organic: line('eco_that_organic', 'That is the brown bin. It is for food waste.', 2900),
  eco_that_turbine: line('eco_that_turbine', 'That is the wind turbine. It turns if the wind blows.', 3500),
  eco_that_panel: line('eco_that_panel', 'That is a solar panel. It uses light from the sun.', 3300),
  eco_that_garden: line('eco_that_garden', 'That is the vegetable garden.', 2000),
  eco_that_can: line('eco_that_can', 'That is the watering can.', 1800),
  eco_that_composter: line('eco_that_composter', 'That is the composter. Old food becomes soil there.', 3400),
  eco_word_recycle: line('eco_word_recycle', 'Recycle.', 900),
  eco_word_paper: line('eco_word_paper', 'Paper.', 850),
  eco_word_plastic: line('eco_word_plastic', 'Plastic.', 900),
  eco_word_glass: line('eco_word_glass', 'Glass.', 850),
  eco_word_energy: line('eco_word_energy', 'Energy.', 900),
  eco_word_seedling: line('eco_word_seedling', 'A seedling.', 1100),
};
