import { describe, expect, it } from 'vitest';
import { frameStats, pinnedLevel, QUALITY_LEVELS, stepQuality } from '../perfQuality';

describe('perfQuality', () => {
  it('counts only real changes, then only goes down', () => {
    let state = { level: 0, changes: 0 };
    for (let i = 0; i < 20; i++) state = stepQuality(state, -1);
    expect(state).toEqual({ level: 0, changes: 0 });
    for (let i = 0; i < 20; i++) state = stepQuality(state, 1);
    expect(state.level).toBe(QUALITY_LEVELS.length - 1);
    for (let i = 0; i < 20; i++) state = stepQuality(state, i % 2 ? 1 : -1);
    // settled: never back up, but a slow scene can still step down
    expect(stepQuality(state, -1)).toBe(state);
    expect(stepQuality({ level: 0, changes: state.changes }, 1).level).toBe(1);
  });

  it('pins only a valid ?quality=', () => {
    expect(pinnedLevel('?dev=1&quality=2')).toBe(2);
    expect(pinnedLevel('?quality=7')).toBeNull();
    expect(pinnedLevel('?quality=')).toBeNull();
    expect(pinnedLevel('')).toBeNull();
  });

  it('reports average, fps and p95 of the frame times', () => {
    const stats = frameStats([...Array(19).fill(10), 210]);
    expect(stats.avg).toBe(20);
    expect(stats.fps).toBe(50);
    expect(stats.p95).toBe(210);
    expect(frameStats([]).fps).toBe(0);
  });
});
