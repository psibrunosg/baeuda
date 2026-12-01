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
