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

import { cityBrains } from '../cityBrains';
import { npcBrains } from '../npcBrains';
import { buildTown, POIS } from '../npcTown';
import { emerge, makeVisitor, stepNpc, type World } from '../npcSim';
import { solidAt } from '../npcNav';
import { AISLE_X } from '../parkingLogic';

describe('car park visitors', () => {
  it('step out of the car, visit a place that is open, and walk back to the car', () => {
    const town = buildTown();
    const b = cityBrains();
    const w: World = { town, brains: npcBrains(), crosser: b.crosser, critter: b.critter, cars: [], player: null, t: 0, hour: 10, rain: false, rand: mulberry32(9) };
    for (let bay = 0; bay < 6; bay++) {
      const v = makeVisitor(bay, town);
      expect(v.state).toBe('gone');
      emerge(v, AISLE_X, BAYS[bay].z, w);
      expect(solidAt(town.grid, v.x, v.z)).toBe(false);
      const seen = new Set<string>();
      let steps = 0;
      for (; v.state !== 'gone' && steps < 30 * 600; steps++) {
        w.t = steps / 30;
        stepNpc(v, [v], w, 1 / 30);
        if (v.state === 'inside') seen.add(POIS[v.at].id);
      }
      expect(v.state, `bay ${bay} never got back to the car`).toBe('gone');
      expect(seen.size).toBeGreaterThanOrEqual(1);
      expect(seen.has('carpark')).toBe(false);
    }
  });
});
