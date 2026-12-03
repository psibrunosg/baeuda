import { describe, expect, it } from 'vitest';
import { ACTIVE_WORLD_MAPS } from '../../scene/worldNavigation';
import { WORLD_MAP_GROUPS } from '../CityMinimapModal';

describe('WORLD_MAP_GROUPS', () => {
  it('lists every active map exactly once', () => {
    expect(WORLD_MAP_GROUPS.flatMap((g) => g.maps).sort()).toEqual([...ACTIVE_WORLD_MAPS].sort());
  });
});
