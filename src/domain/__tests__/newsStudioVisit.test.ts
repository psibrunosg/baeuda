import { describe, expect, it } from 'vitest';
import { CONCEPT_AUDIO_KEY } from '../../content/audioManifest';
import { NEWS_AUDIO_LINES } from '../../content/speech/news';
import { getEffectiveCoins } from '../avatarShop';
import { INTERIOR_TASK_REWARD_COINS, INTERIOR_TASKS, recordInteriorCompletion } from '../interiorCompletion';
import { INVENTORY_CATALOG } from '../inventoryAndQuests';
import { createInitialProfile } from '../learnerMemory';
import type { ConceptId } from '../types';
import {
  cardsDated,
  cardsFor,
  expectedTarget,
  HEADLINE_ICONS,
  INITIAL,
  isRepeatTap,
  latestHeadline,
  NEW_CARD,
  NEWS_STEPS,
  NEWS_REWARD_ID,
  OLD_HEADLINE,
  promptKey,
  tap,
  type HeadlineId,
  type NewsBulletin,
  type NewsTarget,
} from '../newsStudioVisit';

const SUNNY: NewsBulletin = { weather: 'sunny', headline: 'cafe' };
const RAINY: NewsBulletin = { weather: 'rainy', headline: 'bakery' };
const HEADLINES = Object.keys(HEADLINE_ICONS) as HeadlineId[];
const BULLETINS = HEADLINES.flatMap((headline) => [
  { weather: 'sunny', headline } as const,
  { weather: 'rainy', headline } as const,
]);
const TARGETS: readonly NewsTarget[] = [
  'anchor',
  'headphones',
  'sun',
  'rain',
  'cloud',
  'card_a',
  'card_b',
  'microphone',
  'camera',
  'onair',
];
const STATES = Array.from({ length: NEWS_STEPS.length + 1 }, (_, step) => ({ step }));
const DONE = { step: NEWS_STEPS.length };
const WORDS = ['headphones', 'microphone', 'camera', 'weather', 'news', 'interview', 'headline', 'live'];

function play(bulletin: NewsBulletin, mission: readonly NewsTarget[]) {
  let state = INITIAL;
  const said = mission.map((target) => {
    const result = tap(state, target, bulletin);
    expect(result.wrong, target).toBe(false);
    expect(result.state.step, target).toBe(state.step + 1);
    state = result.state;
    return result.say;
  });
  expect(state).toEqual(DONE);
  expect(expectedTarget(state, bulletin)).toBeNull();
  return said;
}

const missionKeys = (bulletin: NewsBulletin) => STATES.map((state) => promptKey(state, bulletin));

describe('newsStudioVisit', () => {
  it('runs the show on a sunny day', () => {
    expect(play(SUNNY, ['headphones', 'sun', 'card_a', 'microphone', 'card_b', 'camera', 'onair'])).toEqual([
      'news_ask_weather',
      'news_headline_cafe',
      'news_ask_microphone',
      'news_ask_quote',
      'news_ask_camera',
      'news_ask_onair',
      'news_done',
    ]);
  });

  it('runs the show on a rainy day, with the new story on the other card', () => {
    const said = play(RAINY, ['headphones', 'rain', 'card_b', 'microphone', 'card_b', 'camera', 'onair']);
    expect(said[1]).toBe('news_headline_bakery');
  });

  it('reports the latest thing the learner did in town', () => {
    expect(latestHeadline([])).toBe('cafe');
    expect(latestHeadline(['interior_barber'])).toBe('cafe');
    expect(latestHeadline(['lesson1_cafe', 'interior_bakery'])).toBe('bakery');
    expect(latestHeadline(['map_station', 'map_orchard_valley', 'interior_barber'])).toBe('orchard');
    expect(latestHeadline(['interior_bakery', 'interior_bookshop'])).toBe('bookshop');
    expect(latestHeadline(['interior_bookshop', 'map_station'])).toBe('station');
  });

  it('shows the two stories, dates them once chosen and then shows lunch', () => {
    for (const bulletin of BULLETINS) {
      const { headline } = bulletin;
      const fresh = NEW_CARD[headline];
      const stale = fresh === 'card_a' ? 'card_b' : 'card_a';
      for (const state of STATES.slice(0, NEWS_STEPS.indexOf('quote'))) {
        expect(cardsFor(state, bulletin)[fresh]).toBe(HEADLINE_ICONS[headline]);
        expect(cardsFor(state, bulletin)[stale]).toBe(HEADLINE_ICONS[OLD_HEADLINE[headline]]);
      }
      for (const state of STATES.slice(NEWS_STEPS.indexOf('quote'))) {
        expect(cardsFor(state, bulletin)).toEqual({ card_a: '🍕', card_b: '☕' });
      }
    }
    expect(STATES.filter(cardsDated).map((s) => NEWS_STEPS[s.step])).toEqual(['microphone']);
  });

  it('puts the new story on either side', () => {
    expect(new Set(Object.values(NEW_CARD)).size).toBe(2);
  });

  it('does not advance on a wrong tap, answers with a recast and only counts it during the show', () => {
    for (const bulletin of BULLETINS) {
      for (const state of STATES) {
        for (const target of TARGETS) {
          const expected = expectedTarget(state, bulletin);
          if (target === expected || target === 'anchor') continue;
          const result = tap(state, target, bulletin);
          expect(result.state).toBe(state);
          expect(result.wrong).toBe(expected !== null);
          expect(NEWS_AUDIO_LINES[result.say], result.say).toBeDefined();
        }
      }
    }
  });

  it('corrects the old story and the eaten pizza in their own words', () => {
    expect(tap({ step: 2 }, 'card_b', SUNNY).say).toBe('news_that_old');
    expect(tap({ step: 4 }, 'card_a', SUNNY).say).toBe('news_that_pizza');
    expect(tap({ step: 0 }, 'card_a', SUNNY).say).toBe('news_that_card');
    expect(tap({ step: 1 }, 'rain', SUNNY).say).toBe('news_that_rain');
    expect(tap({ step: 1 }, 'sun', RAINY).say).toBe('news_that_sun');
  });

  it('repeats the request, without a mistake, for the presenter', () => {
    for (const state of STATES) {
      expect(tap(state, 'anchor', RAINY)).toEqual({ state, say: promptKey(state, RAINY), wrong: false });
    }
  });

  it('answers anything tapped after the show with the goodbye, never as a mistake', () => {
    for (const bulletin of BULLETINS) {
      for (const target of TARGETS) {
        expect(tap(DONE, target, bulletin), target).toEqual({ state: DONE, say: 'news_done', wrong: false });
      }
    }
  });

  it('names each found object right after it is found', () => {
    expect(NEWS_AUDIO_LINES.news_ask_weather.phrase).toMatch(/^Yes, the headphones!/);
    expect(NEWS_AUDIO_LINES.news_ask_quote.phrase).toMatch(/^Yes, the microphone!/);
    expect(NEWS_AUDIO_LINES.news_ask_onair.phrase).toMatch(/^Yes, the camera!/);
  });

  it('ignores a double tap, for longer once the show is over', () => {
    const last = { target: 'sun' as const, at: 1000 };
    expect(isRepeatTap(last, 'sun', false, 1699)).toBe(true);
    expect(isRepeatTap(last, 'sun', false, 1700)).toBe(false);
    expect(isRepeatTap(last, 'sun', true, 3499)).toBe(true);
    expect(isRepeatTap(last, 'rain', false, 1100)).toBe(false);
  });

  it('gives every line its own prefix, a duration and a closing cue', () => {
    for (const [key, line] of Object.entries(NEWS_AUDIO_LINES)) {
      expect(key.startsWith('news_'), key).toBe(true);
      expect(line.src).toBe(`/audio/lesson1/${key}.mp3`);
      expect(line.fallbackDurationMs, key).toBeGreaterThanOrEqual(line.phrase.split(' ').length * 330);
      expect(line.cues.at(-1)?.viseme, key).toBeNull();
    }
  });

  it('asks in riddles and still lets the learner hear the newsroom words', () => {
    for (const bulletin of BULLETINS) {
      const spoken = missionKeys(bulletin).map((key) => NEWS_AUDIO_LINES[key].phrase.toLowerCase());
      // a request never names its own object (it may name the one just found)
      for (const state of STATES) {
        const expected = expectedTarget(state, bulletin);
        if (expected === 'headphones' || expected === 'microphone' || expected === 'camera') {
          expect(spoken[state.step], expected).not.toContain(expected.replace(/s$/, ''));
        }
      }
      for (const word of ['weather', 'news', 'interview', 'headline', 'live']) expect(spoken.join(' ')).toContain(word);
    }
    // the same question for both skies, giving neither away
    expect(NEWS_AUDIO_LINES.news_ask_weather.phrase.toLowerCase()).not.toMatch(/\b(sun|sunny|rain|rainy)\b/);
    for (const word of WORDS) {
      expect(NEWS_AUDIO_LINES[`news_word_${word}` as keyof typeof NEWS_AUDIO_LINES].phrase.toLowerCase()).toBe(`${word}.`);
    }
  });

  it('records the newsroom words as heard only and hands out the press pass', () => {
    const { concepts, heard = [] } = INTERIOR_TASKS.news_done!;
    expect(concepts).toEqual([]);
    expect([...concepts, ...heard]).toEqual(WORDS);
    for (const id of [...concepts, ...heard]) expect(CONCEPT_AUDIO_KEY[id]).toBe(`news_word_${id}`);
    expect(INVENTORY_CATALOG[NEWS_REWARD_ID]?.speechKey).toBe('news_word_news');
  });

  it('completes the activity and pays the coins with no required word', () => {
    const start = createInitialProfile();
    const done = recordInteriorCompletion(start, 'news_done', '2026-12-05T12:00:00.000Z');
    expect(done.completedLessonIds).toContain('interior_news_studio');
    expect(getEffectiveCoins(done)).toBe(getEffectiveCoins(start) + INTERIOR_TASK_REWARD_COINS);
    for (const id of WORDS) expect(done.constellation[id as ConceptId]?.stage, id).toBe('seed');
  });

  it('has a headline line that tells the new story apart from yesterday', () => {
    for (const headline of HEADLINES) {
      const { phrase } = NEWS_AUDIO_LINES[`news_headline_${headline}`];
      expect(phrase).toContain('has just');
      expect(phrase).toContain('yesterday');
    }
  });
});
