import { describe, expect, it } from 'vitest';
import { cityBrains } from '../cityBrains';
import { mulberry32 } from '../cityLifeLogic';
import { autonomousMind, legacyMind, runSim } from '../npcHarness';
import { npcBrains, steerEpisode } from '../npcBrains';
import { findPath, solidAt } from '../npcNav';
import { KIND, buildTown, placeUtility, type ChoiceCtx } from '../npcTown';
import { randomNet } from '../brain';

const town = buildTown();

describe('town navigation', () => {
  it('every place is on free ground and reachable from every other', () => {
    const home = town.pois[0];
    for (const p of town.pois) {
      expect(solidAt(town.grid, p.sx, p.sz), p.id).toBe(false);
      expect(Math.hypot(p.sx - p.x, p.sz - p.z), `${p.id} snapped far from its door`).toBeLessThan(2.5);
      expect(findPath(town.grid, { x: home.sx, z: home.sz }, { x: p.sx, z: p.sz }).length, p.id).toBeGreaterThan(1);
    }
  });

  it('paths never cross buildings, the river, or the avenue off a zebra', () => {
    const r = mulberry32(3);
    for (let n = 0; n < 40; n++) {
      const a = town.pois[Math.floor(r() * town.pois.length)];
      const b = town.pois[Math.floor(r() * town.pois.length)];
      const path = findPath(town.grid, { x: a.sx, z: a.sz }, { x: b.sx, z: b.sz });
      for (let i = 1; i < path.length; i++)
        for (let s = 0; s <= 10; s++) {
          const x = path[i - 1].x + ((path[i].x - path[i - 1].x) * s) / 10;
          const z = path[i - 1].z + ((path[i].z - path[i - 1].z) * s) / 10;
          expect(solidAt(town.grid, x, z)).toBe(false);
          if (x < 8.4 && z > -1.7 && z < 0.7) expect([-4, 0, 4].some((c) => Math.abs(x - c) < 1.05)).toBe(true);
        }
    }
  });
});

describe('neural brains', () => {
  const b = npcBrains();

  it('steering net beats an untrained one on seeded obstacle courses', () => {
    const score = (n: typeof b.steer) => [0, 1, 2, 3, 4, 5].reduce((s, e) => s + steerEpisode(n, e).score, 0);
    expect(score(b.steer)).toBeGreaterThan(score(randomNet(b.steer.sizes, mulberry32(9))) + 200);
  });

});

describe('where to go next', () => {
  const place = (kind: ChoiceCtx['kind'], over: Partial<ChoiceCtx> = {}) => placeUtility({ hour: 10, rain: false, kind, dist: 5, taste: 0.5, since: 99, ...over });

  it('follows the daily routine', () => {
    expect(place(KIND.home, { hour: 23 })).toBeGreaterThan(place(KIND.shop, { hour: 23 }));
    expect(place(KIND.home)).toBeLessThan(place(KIND.shop, { taste: 0.9 }));
    expect(place(KIND.outdoor, { rain: true })).toBeLessThan(place(KIND.outdoor));
    expect(place(KIND.food, { hour: 12.5 })).toBeGreaterThan(place(KIND.food));
  });

  it('prefers liked, near and not just visited places', () => {
    expect(place(KIND.shop, { taste: 0.9 })).toBeGreaterThan(place(KIND.shop, { taste: 0.1 }));
    expect(place(KIND.shop, { dist: 25 })).toBeLessThan(place(KIND.shop));
    expect(place(KIND.shop, { since: 0.5 })).toBeLessThan(place(KIND.shop));
  });
});

describe('autonomy simulation (seeded, no browser)', { timeout: 120000 }, () => {
  const after = runSim(autonomousMind(), { days: 2, seed: 77 });
  const visits = after.visitsPerWalkerHour * after.walkerCount * after.simHours;

  it('is deterministic', () => {
    const a = runSim(autonomousMind(), { days: 0.5, seed: 5 });
    const b = runSim(autonomousMind(), { days: 0.5, seed: 5 });
    expect({ ...a, msPerStep: 0 }).toEqual({ ...b, msPerStep: 0 });
  });

  // These thresholds fail if the NPCs' autonomy regresses.
  it('never walks through a building or the river', () => {
    expect(after.walkerCollisionSteps).toBe(0);
    expect(after.petCollisionSteps).toBe(0);
  });

  it('rarely gets stuck and reaches its destinations', () => {
    expect(after.stuckFraction).toBeLessThan(0.03);
    expect(after.goalSuccess!).toBeGreaterThan(0.95);
    expect(after.unstuck!).toBeLessThan(100);
  });

  it('keeps a daily routine: homes at night, no closed shops, shelter from rain', () => {
    expect(after.nightOutdoorFraction).toBeLessThan(0.15);
    expect(after.closedVisits).toBeLessThan(visits * 0.03);
    expect(after.routineCyclesPerDay).toBeGreaterThan(1);
    expect(after.outdoorVisitsRain).toBeLessThan(after.outdoorVisitsDry * 0.5);
  });

  it('spreads over the town and the traffic never gridlocks', () => {
    expect(after.coverage).toBeGreaterThan(0.4);
    expect(after.occupancyEntropy).toBeGreaterThan(0.7);
  });

  it('is better than the old graph walkers and cheap per step', () => {
    const before = runSim(legacyMind(), { days: 2, seed: 77 });
    expect(after.petCollisionSteps).toBeLessThan(before.petCollisionSteps);
    expect(after.coverage).toBeGreaterThan(before.coverage * 3);
    expect(after.walkerOverlaps).toBeLessThan(before.walkerOverlaps);
    expect(after.carNearMisses / after.walkerCount).toBeLessThanOrEqual(before.carNearMisses / before.walkerCount);
    expect(after.msPerStep).toBeLessThan(0.5); // a 33 ms frame: ten walkers and two pets stay far below 2%
  });
});

it('keeps the old city brains untouched', () => {
  expect(cityBrains().driver.sizes).toEqual([2, 6, 1]);
});
