import { describe, expect, it } from 'vitest';
import appSource from '../../App.tsx?raw';
import { ACTIVE_WORLD_MAPS } from '../../scene/worldNavigation';
import { CURIOSITY_CATALOG } from '../curiosityCatalog';
import { CITY_QUESTS } from '../inventoryAndQuests';
import { PLACES, questQueueProblems } from '../neighborhoodGraph';

const granted = new Set(Object.values(PLACES).flatMap((p) => p.grants));

describe('neighborhoodGraph', () => {
  it('has a node for every active map', () => {
    expect(ACTIVE_WORLD_MAPS.filter((id) => !PLACES[id])).toEqual([]);
  });

  it('lists every item the game hands out', () => {
    const inApp = [...appSource.matchAll(/\{ id: '(\w+)', toast: /g)].map((m) => m[1]);
    const inCuriosities = Object.values(CURIOSITY_CATALOG).flatMap((c) => c.collectible?.itemId ?? []);
    expect(inApp.length).toBeGreaterThan(0);
    expect([...inApp, ...inCuriosities, 'pizza', 'medicine'].filter((id) => !granted.has(id))).toEqual([]);
  });

  it('never queues an open quest behind a gated one', () => {
    expect(questQueueProblems(CITY_QUESTS)).toEqual([]);
    const banana = CITY_QUESTS.find((q) => q.targetItemId === 'banana')!;
    expect(questQueueProblems([banana, ...CITY_QUESTS.filter((q) => q !== banana)])).not.toEqual([]);
  });
});
