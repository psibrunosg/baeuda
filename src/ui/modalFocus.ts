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
