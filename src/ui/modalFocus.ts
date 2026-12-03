const FOCUSABLE =
  'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

/** Where Tab must jump to keep focus in the dialog, or null to let the browser move it. */
export function wrapIndex(current: number, count: number, back: boolean): number | null {
  if (current === -1) return back ? count - 1 : 0;
  if (back) return current === 0 ? count - 1 : null;
  return current === count - 1 ? 0 : null;
}

/**
 * Ref for `aria-modal` dialogs: moves focus in, keeps Tab inside and gives focus back on close.
 * A field marked `data-autofocus` gets it first (React's `autoFocus` would run before we save the opener).
 */
export function modalFocus(node: HTMLElement | null) {
  if (!node) return;
  const opener = document.activeElement as HTMLElement | null;
  node.tabIndex = -1;
  (node.querySelector<HTMLElement>('[data-autofocus]') ?? node).focus();

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Tab') return;
    const modals = document.querySelectorAll('[aria-modal="true"]');
    if (modals[modals.length - 1] !== node) return;
    const items = Array.from(node.querySelectorAll<HTMLElement>(FOCUSABLE));
    if (items.length === 0) return e.preventDefault();
    const next = wrapIndex(items.indexOf(document.activeElement as HTMLElement), items.length, e.shiftKey);
    if (next === null) return;
    e.preventDefault();
    items[next].focus();
  };
  document.addEventListener('keydown', onKeyDown);

  return () => {
    document.removeEventListener('keydown', onKeyDown);
    if (opener?.isConnected) opener.focus();
  };
}
