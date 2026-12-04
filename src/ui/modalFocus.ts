/**
 * Ref callback for a full-screen panel: focus moves in, everything beside it
 * becomes inert, and both are undone when it unmounts.
 * Not `<dialog>`: its top layer would hide the reward toast and subtitles.
 */
export function trapModal(node: HTMLElement | null) {
  if (!node) return;
  const opener = document.activeElement as HTMLElement | null;
  const behind = (Array.from(node.parentElement?.children ?? []) as HTMLElement[]).filter(
    (el) => el !== node && !el.inert && el.getAttribute('role') !== 'status',
  );
  for (const el of behind) el.inert = true;

  node.tabIndex = -1;
  node.style.outline = 'none';
  node.focus({ preventScroll: true });

  return () => {
    for (const el of behind) el.inert = false;
    opener?.focus({ preventScroll: true });
  };
}

/**
 * Ref callback for a floating card the world stays clickable around: focus starts
 * on `[data-autofocus]`, Tab wraps inside, and focus goes back on unmount.
 */
export function trapTab(node: HTMLElement | null) {
  if (!node) return;
  const opener = document.activeElement as HTMLElement | null;
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Tab') return;
    const items = node.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled)');
    const edge = items[e.shiftKey ? 0 : items.length - 1];
    if (document.activeElement !== edge) return;
    e.preventDefault();
    items[e.shiftKey ? items.length - 1 : 0].focus();
  };
  node.addEventListener('keydown', onKeyDown);
  node.querySelector<HTMLElement>('[data-autofocus]')?.focus({ preventScroll: true });

  return () => {
    node.removeEventListener('keydown', onKeyDown);
    opener?.focus({ preventScroll: true });
  };
}
