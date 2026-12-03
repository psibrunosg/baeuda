import { describe, expect, it, vi } from 'vitest';
import { watchPageZoom } from '../pageZoom';

describe('watchPageZoom', () => {
  it('flags the root only while the page is zoomed', () => {
    let onResize = () => {};
    const viewport = {
      scale: 1,
      addEventListener: (_: string, fn: () => void) => (onResize = fn),
    };
    const toggle = vi.fn();
    watchPageZoom(viewport as never, { classList: { toggle } });

    viewport.scale = 2;
    onResize();
    viewport.scale = 1;
    onResize();
    expect(toggle.mock.calls).toEqual([
      ['page-zoomed', true],
      ['page-zoomed', false],
    ]);
  });
});
