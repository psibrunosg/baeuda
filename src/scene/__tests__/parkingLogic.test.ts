import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../cityLifeLogic';
import { BAYS, makeSpots, stepParking } from '../parkingLogic';

describe('car park', () => {
  it('moves one car at a time, parks and leaves, and uses several bays', () => {
    const rand = mulberry32(3);
    const spots = makeSpots(rand);
    const used = new Set<number>();
    let arrivals = 0;
    let prev = spots.map((s) => s.state);
    for (let t = 0; t < 600; t += 0.1) {
      stepParking(spots, 0.1, rand);
      expect(spots.filter((s) => s.state === 'arriving' || s.state === 'leaving').length).toBeLessThanOrEqual(1);
      spots.forEach((s, i) => {
        if (s.state === 'arriving' && prev[i] === 'empty') {
          arrivals++;
          used.add(i);
        }
        expect(Number.isFinite(s.x + s.z + s.yaw)).toBe(true);
      });
      prev = spots.map((s) => s.state);
    }
    expect(arrivals).toBeGreaterThan(6);
    expect(used.size).toBeGreaterThan(2);
    expect(BAYS.length).toBe(6);
  });
});
