/**
 * The 3D scene takes every touch gesture, so a zoomed page could not be zoomed
 * back out from it. Flags <html> while zoomed; index.css then frees the gestures.
 */
export function watchPageZoom(
  viewport: Pick<VisualViewport, 'scale' | 'addEventListener'> | null,
  root: { classList: { toggle: (name: string, on: boolean) => unknown } },
) {
  viewport?.addEventListener('resize', () => {
    root.classList.toggle('page-zoomed', viewport.scale > 1.01);
  });
}
