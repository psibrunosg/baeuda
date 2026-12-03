import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useMapVisibleRef } from './mapVisibility';
import { npcDebugText } from './npcDebug';
import type { Npc, World } from './npcSim';

/** ?dev=1 overlay under the frame meter. Plain useFrame, so it can hide itself when the town is hidden. */
export function NpcDebugHud({ npcs, world }: { npcs: readonly Npc[]; world: World }) {
  const visible = useMapVisibleRef();
  const since = useRef(1);
  const el = useMemo(() => document.createElement('div'), []);

  useEffect(() => {
    el.dataset.testid = 'npc-hud';
    el.style.cssText =
      'position:fixed;left:8px;top:calc(50% + 62px);z-index:40;pointer-events:none;font:10px/1.35 monospace;white-space:pre;padding:4px 8px;border-radius:6px;background:rgba(0,0,0,.7);color:#fff;max-width:calc(100vw - 16px);overflow:hidden';
    document.body.appendChild(el);
    return () => el.remove();
  }, [el]);

  useFrame((_, delta) => {
    el.style.display = visible.current ? '' : 'none';
    since.current += delta;
    if (!visible.current || since.current < 0.5) return;
    since.current = 0;
    el.textContent = npcDebugText(npcs, world);
  });

  return null;
}
