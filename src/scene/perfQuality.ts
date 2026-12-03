/** Quality ladder (docs/PERFORMANCE.md). Every step costs something even on a dpr 1 screen. */
export const QUALITY_LEVELS = [
  { dpr: [1, 1.5] as [number, number], msaa: 4, shadowSize: 2048 },
  { dpr: 1, msaa: 0, shadowSize: 2048 },
  { dpr: 0.75, msaa: 0, shadowSize: 1024 },
];

/** After this many real changes quality only goes down, so a borderline device does not flicker. */
export const MAX_CHANGES = 4;

export interface QualityState {
  level: number;
  changes: number;
}

// only real changes count: a fast device asking to go above level 0 must stay monitored
export function stepQuality(state: QualityState, by: number): QualityState {
  const level = Math.max(0, Math.min(QUALITY_LEVELS.length - 1, state.level + by));
  if (level === state.level || (by < 0 && state.changes >= MAX_CHANGES)) return state;
  return { level, changes: state.changes + 1 };
}

/** `?quality=0|1|2` pins a level (for measuring); anything else leaves it automatic. */
export function pinnedLevel(search: string): number | null {
  const raw = new URLSearchParams(search).get('quality');
  return raw !== null && /^[0-2]$/.test(raw) ? Number(raw) : null;
}

export function frameStats(frameMs: readonly number[]) {
  if (frameMs.length === 0) return { fps: 0, avg: 0, p95: 0 };
  const sorted = [...frameMs].sort((a, b) => a - b);
  const avg = sorted.reduce((sum, ms) => sum + ms, 0) / sorted.length;
  return { fps: 1000 / avg, avg, p95: sorted[Math.floor(sorted.length * 0.95)] };
}
