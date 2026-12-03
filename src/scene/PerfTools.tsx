import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import { frameStats, MAX_CHANGES, pinnedLevel, stepQuality } from './perfQuality';

/** ?dev=1 overlay: frame time, draw calls and triangles of the whole frame (all passes). */
function PerfHud({ level }: { level: number }) {
  const gl = useThree((s) => s.gl);
  const frames = useRef<number[]>([]);
  const since = useRef(0);
  const el = useMemo(() => document.createElement('div'), []);

  useEffect(() => {
    el.dataset.testid = 'perf-hud';
    el.style.cssText =
      'position:fixed;left:8px;top:50%;z-index:40;pointer-events:none;font:11px/1.4 monospace;white-space:pre;padding:4px 8px;border-radius:6px;background:rgba(0,0,0,.7);color:#fff';
    document.body.appendChild(el);
    // the composer renders several passes per frame, so the counters are reset by hand
    gl.info.autoReset = false;
    return () => {
      gl.info.autoReset = true;
      el.remove();
    };
  }, [el, gl]);

  // priority 0 runs before the composer renders: the counters still hold the previous frame
  useFrame((_, delta) => {
    frames.current.push(delta * 1000);
    since.current += delta;
    if (since.current >= 0.5) {
      const { fps, avg, p95 } = frameStats(frames.current);
      const { calls, triangles } = gl.info.render;
      el.textContent =
        `${fps.toFixed(0)} fps  ${avg.toFixed(1)} ms  p95 ${p95.toFixed(1)}\n` +
        `${calls} draws  ${(triangles / 1000).toFixed(0)}k tris\n` +
        `quality ${level}  dpr ${gl.getPixelRatio()}`;
      frames.current = [];
      since.current = 0;
    }
    gl.info.reset();
  });

  return null;
}

/** Level 0 is full quality. Steps down under 30 fps, back up above 55 fps. */
export function useQualityLevel() {
  const pinned = useMemo(() => pinnedLevel(window.location.search), []);
  const [{ level, changes }, setState] = useState({ level: pinned ?? 0, changes: 0 });
  return {
    level,
    monitoring: pinned === null && changes < MAX_CHANGES,
    step: (by: number) => setState((s) => stepQuality(s, by)),
  };
}

export function PerfTools({ quality }: { quality: ReturnType<typeof useQualityLevel> }) {
  const dev = useMemo(() => new URLSearchParams(window.location.search).get('dev') === '1', []);
  return (
    <>
      {quality.monitoring && (
        <PerformanceMonitor bounds={() => [30, 55]} onDecline={() => quality.step(1)} onIncline={() => quality.step(-1)} />
      )}
      {dev && <PerfHud level={quality.level} />}
    </>
  );
}
