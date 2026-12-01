import { describe, expect, it } from 'vitest';
import { CONSTRUCTION_AUDIO_LINES } from '../../content/speech/construction';
import { evaluateNeighborhoodBadges } from '../badgesAndGames';
import {
  expectedTarget,
  INITIAL,
  isRepeatTap,
  promptKey,
  tap,
  VISIT_STEPS,
  workshop,
  type ConstructionItem,
} from '../constructionVisit';
import { INTERIOR_TASKS } from '../interiorCompletion';
import { INVENTORY_CATALOG } from '../inventoryAndQuests';
import { createInitialProfile } from '../learnerMemory';

const DONE = { step: VISIT_STEPS.length };
const ITEMS: readonly ConstructionItem[] = ['helmet', 'stone', 'bricks', 'wall', 'tape', 'wood', 'hammer', 'saw'];
const STEPS = VISIT_STEPS.map((_, step) => ({ step }));
/** The wood lies on the wall while the hammer is asked for. */
const woodOnWall = (target: ConstructionItem, expected?: ConstructionItem) =>
  target === 'wall' && expected === 'hammer';
/** Helmet and tape are gone after their own step; the hammer once the job is done. */
const emptySpot = (target: ConstructionItem, step: number) =>
  (target === 'helmet' || target === 'tape' || target === 'hammer') &&
  step > VISIT_STEPS.findIndex((s) => s.target === target);

describe('constructionVisit', () => {
  it('goes through the seven steps in order', () => {
    let state = INITIAL;
    expect(promptKey(state)).toBe('buildsite_welcome');
    const said = VISIT_STEPS.map(({ target }) => {
      expect(expectedTarget(state)).toBe(target);
      const result = tap(state, target);
      expect(result.wrong).toBe(false);
      expect(result.state.step).toBe(state.step + 1);
      state = result.state;
      return result.say;
    });

    expect(VISIT_STEPS.map((s) => s.target)).toEqual(['helmet', 'stone', 'bricks', 'wall', 'tape', 'wood', 'hammer']);
    expect(said).toEqual([
      'buildsite_ask_stone',
      'buildsite_ask_brick',
      'buildsite_ask_build',
      'buildsite_ask_measure',
      'buildsite_ask_wood',
      'buildsite_ask_hammer',
      'buildsite_done',
    ]);
    expect(state).toEqual(DONE);
    expect(expectedTarget(state)).toBeNull();
  });

  it('names a wrong object without advancing, and only counts it during the visit', () => {
    for (const state of [...STEPS, DONE]) {
      const current = VISIT_STEPS[state.step];
      for (const target of ITEMS) {
        if (target === current?.target || target === current?.also || woodOnWall(target, current?.target)) continue;
        if (emptySpot(target, state.step)) continue;
        expect(tap(state, target), `${state.step} ${target}`).toEqual({
          state,
          say: `buildsite_that_${target}`,
          wrong: state !== DONE,
        });
      }
    }
  });

  it('repeats the request, without a mistake, for the object tied to it', () => {
    expect(VISIT_STEPS.map((s) => s.also ?? null)).toEqual([null, null, null, 'bricks', 'wall', 'wall', 'wood']);
    for (const state of STEPS) {
      const { also } = VISIT_STEPS[state.step];
      if (also) expect(tap(state, also)).toEqual({ state, say: promptKey(state), wrong: false });
    }
  });

  it('never counts the wall as a mistake while the wood on it must be hit', () => {
    const state = STEPS.find((s) => expectedTarget(s) === 'hammer')!;
    expect(tap(state, 'wall')).toEqual({ state, say: promptKey(state), wrong: false });
  });

  it('does not name an empty spot', () => {
    for (const state of [...STEPS, DONE]) {
      for (const target of ITEMS.filter((t) => emptySpot(t, state.step))) {
        expect(tap(state, target), `${state.step} ${target}`).toEqual({ state, say: promptKey(state), wrong: false });
      }
    }
    expect(emptySpot('helmet', 1) && emptySpot('tape', 5) && emptySpot('hammer', DONE.step)).toBe(true);
  });

  it('repeats the current line for the foreman', () => {
    for (const state of [...STEPS, DONE]) {
      expect(tap(state, 'foreman')).toEqual({ state, say: promptKey(state), wrong: false });
    }
    expect(promptKey(DONE)).toBe('buildsite_done');
  });

  it('shows the result of each step, one at a time', () => {
    const order = ['helmetTaken', 'stonePlaced', 'brickTaken', 'built', 'measured', 'woodPlaced', 'hammering'] as const;
    [...STEPS, DONE].forEach((state) => {
      const shown = workshop(state);
      expect(order.map((key) => shown[key])).toEqual(order.map((_, i) => i < state.step));
    });
  });

  it('ignores a double tap, for longer once the job is done', () => {
    const last = { target: 'wall' as const, at: 1000 };
    expect(isRepeatTap(null, 'wall', false, 1000)).toBe(false);
    expect(isRepeatTap(last, 'wall', false, 1699)).toBe(true);
    expect(isRepeatTap(last, 'wall', false, 1700)).toBe(false);
    expect(isRepeatTap(last, 'wall', true, 3499)).toBe(true);
    expect(isRepeatTap(last, 'wall', true, 3500)).toBe(false);
    expect(isRepeatTap(last, 'tape', false, 1100)).toBe(false);
  });

  it('speaks the building vocabulary without feeding the street badge', () => {
    const phrases = Object.values(CONSTRUCTION_AUDIO_LINES)
      .map((line) => line.phrase)
      .join(' ')
      .toLowerCase();
    const { concepts, heard = [] } = INTERIOR_TASKS.buildsite_done!;
    for (const word of [...concepts, ...heard]) expect(phrases).toMatch(new RegExp(`\\b${word}\\b`));
    for (const key of Object.keys(CONSTRUCTION_AUDIO_LINES)) expect(key.startsWith('buildsite_')).toBe(true);
    expect(INVENTORY_CATALOG.hammer.speechKey).toBe('buildsite_word_hammer');
  });

  it('keeps the street progress of the builder badge', () => {
    const profile = { ...createInitialProfile(), streetDiscoveries: ['world_construction_bricks'] };
    const badge = evaluateNeighborhoodBadges(profile).find((b) => b.id === 'badge_builder');
    expect([badge?.tier, badge?.progress]).toEqual(['bronze', 1]);
  });
});
