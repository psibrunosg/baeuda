import { describe, expect, it } from 'vitest';
import { resolveWorldAtmosphere } from '../../domain/immersion';
import { autonomousMind, runSim } from '../npcHarness';
import { gameHour, SECS_PER_HOUR } from '../npcTown';

describe('the town under the atmospheres the game shows', { timeout: 120000 }, () => {
  it('loops the day 7-20h and the evening 19-22h', () => {
    for (let s = 0; s < 40 * SECS_PER_HOUR; s += 7) {
      expect(gameHour(s, false)).toBeGreaterThanOrEqual(7);
      expect(gameHour(s, false)).toBeLessThan(20);
      expect(gameHour(s, true)).toBeGreaterThanOrEqual(19);
      expect(gameHour(s, true)).toBeLessThan(22);
    }
  });

  // 0 lessons: sunny day, 1: rainy day, 2: night
  it.each([0, 1, 2])('with %i lessons done the streets stay busy and shops closed stay empty', (lessons) => {
    const atmosphere = resolveWorldAtmosphere(Array.from({ length: lessons }, (_, i) => `l${i}`));
    // two seeds: a single one passed by luck before
    for (const seed of [1, 77]) {
      const m = runSim(autonomousMind(), { days: 1, seed, atmosphere });
      expect(m.outdoorFraction).toBeGreaterThan(0.4);
      expect(m.closedVisits).toBeLessThan(m.visitsPerWalkerHour * m.walkerCount * m.simHours * 0.03);
      expect(m.goalSuccess!).toBeGreaterThan(0.95);
    }
  });
});
