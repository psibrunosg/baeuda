/**
 * Unnormalised walk direction [dx, dz] from the held WASD / arrow keys, shared by every map.
 * An open modal (`aria-modal="true"`) stops the walk, including a key already held when it opened.
 */
export function walkDirection(
  keys: Readonly<Record<string, boolean>>,
  root: Pick<Document, 'querySelector'> = document,
): [number, number] {
  let dx = 0;
  let dz = 0;
  if (keys.KeyA || keys.ArrowLeft) dx -= 1;
  if (keys.KeyD || keys.ArrowRight) dx += 1;
  if (keys.KeyW || keys.ArrowUp) dz -= 1;
  if (keys.KeyS || keys.ArrowDown) dz += 1;
  // The DOM is only queried while a key is held, so idle frames cost nothing.
  if ((dx !== 0 || dz !== 0) && root.querySelector('[aria-modal="true"]')) return [0, 0];
  return [dx, dz];
}

const WALK_CODES = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

/**
 * Keeps `keys.current` in step with the held walk keys and returns the cleanup.
 * `blur` releases everything: after Alt+Tab the `keyup` never arrives.
 */
export function listenWalkKeys(
  keys: { current: Record<string, boolean> },
  onWalkKey: () => void,
  target: EventTarget = window,
): () => void {
  const onKeyDown = (event: Event) => {
    const e = event as KeyboardEvent;
    const el = e.target as HTMLElement | null;
    if (el?.tagName === 'INPUT' || el?.tagName === 'TEXTAREA' || el?.isContentEditable) return;
    if (!WALK_CODES.has(e.code)) return;
    keys.current[e.code] = true;
    onWalkKey();
  };
  const onKeyUp = (e: Event) => {
    keys.current[(e as KeyboardEvent).code] = false;
  };
  const onBlur = () => {
    keys.current = {};
  };
  target.addEventListener('keydown', onKeyDown);
  target.addEventListener('keyup', onKeyUp);
  target.addEventListener('blur', onBlur);
  return () => {
    target.removeEventListener('keydown', onKeyDown);
    target.removeEventListener('keyup', onKeyUp);
    target.removeEventListener('blur', onBlur);
  };
}
