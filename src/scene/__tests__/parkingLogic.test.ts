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

describe('car park randomness', () => {
  const run = (seed: number) => {
    const rand = mulberry32(seed);
    const spots = makeSpots(rand);
    let prev = spots.map((s) => s.state);
    const starts: number[] = [];
    const seq: number[] = [];
    for (let t = 0; t < 1800; t += 0.05) {
      stepParking(spots, 0.05, rand);
      spots.forEach((s, i) => {
        if (s.state !== prev[i] && (s.state === 'arriving' || s.state === 'leaving')) {
          starts.push(t);
          if (s.state === 'arriving') seq.push(i);
        }
      });
      prev = spots.map((s) => s.state);
    }
    return { gaps: starts.slice(1).map((v, i) => v - starts[i]), seq };
  };

  it('never moves two cars close together: a random pause separates every manoeuvre', () => {
    for (const seed of [1, 2, 3, 515]) {
      const { gaps } = run(seed);
      expect(gaps.length).toBeGreaterThan(50);
      expect(Math.min(...gaps)).toBeGreaterThan(6.5); // a manoeuvre takes ~6 s, then at least 6 s of calm... minus overlap
      const mean = gaps.reduce((a, v) => a + v, 0) / gaps.length;
      const sd = Math.sqrt(gaps.reduce((a, v) => a + (v - mean) ** 2, 0) / gaps.length);
      expect(sd / mean).toBeGreaterThan(0.2); // irregular, not a metronome
    }
  });

  it('picks bays unpredictably and differs by seed', () => {
    const a = run(1).seq;
    const b = run(2).seq;
    expect(a.slice(0, 20)).not.toEqual(b.slice(0, 20));
    // not a round-robin: some bay is used clearly more than another
    const use = new Array(6).fill(0);
    a.forEach((i) => use[i]++);
    expect(Math.max(...use)).toBeGreaterThan(Math.min(...use) + 1);
    // no bay repeats forever
    expect(new Set(a.slice(0, 12)).size).toBeGreaterThan(3);
  });
});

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
