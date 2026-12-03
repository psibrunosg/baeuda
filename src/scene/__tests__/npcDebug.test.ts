import { describe, expect, it } from 'vitest';
import { cityBrains } from '../cityBrains';
import { mulberry32 } from '../cityLifeLogic';
import { npcBrains } from '../npcBrains';
import { npcDebugText } from '../npcDebug';
import { makeNpc, stepNpc, type World } from '../npcSim';
import { buildTown } from '../npcTown';

const town = buildTown();

describe('?dev=1 resident readout', () => {
  const w: World = { town, brains: npcBrains(), critter: cityBrains().critter, cars: [], player: null, t: 0, hour: 10, rain: false, rand: mulberry32(1) };
  const npcs = Array.from({ length: 8 }, (_, i) => makeNpc(i, town));

  it('shows each nearby resident with its trip and three scored places', () => {
    stepNpc(npcs[0], npcs, w, 1 / 30);
    w.player = { x: npcs[0].x, z: npcs[0].z };
    const text = npcDebugText(npcs, w);
    expect(text.split('\n')).toHaveLength(1 + 5 * 2);
    expect(text).toContain(`#0 walk > ${town.pois[npcs[0].goal].id}`);
    expect(text.split('\n')[2].split('·')).toHaveLength(3);
  });

  it('does not use up randomness, so watching does not change the town', () => {
    const rand = mulberry32(7);
    const probe = { ...w, rand };
    npcDebugText(npcs, probe);
    expect(rand()).toBe(mulberry32(7)());
  });
});
