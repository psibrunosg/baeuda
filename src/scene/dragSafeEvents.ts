import { events as createPointerEvents, type CanvasProps } from '@react-three/fiber';

/** CSS pixels a pointer may wander between down and up and still count as a click or tap. */
const CLICK_SLOP_PX = 8;

export function isDrag(start: readonly number[], end: { offsetX: number; offsetY: number }): boolean {
  return Math.hypot(end.offsetX - start[0], end.offsetY - start[1]) > CLICK_SLOP_PX;
}

/**
 * R3F fires `onClick` even after a drag, so rotating the camera would walk or enter a door.
 * Dropping those clicks here covers every 3D handler at once.
 */
export const dragSafeEvents: NonNullable<CanvasProps['events']> = (store) => {
  const manager = createPointerEvents(store);
  const handlers = manager.handlers!;
  const click = handlers.onClick;
  handlers.onClick = (e) => {
    if (!isDrag(store.getState().internal.initialClick, e as MouseEvent)) click(e);
  };
  return manager;
};
