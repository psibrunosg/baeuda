import { afterEach, describe, expect, it, vi } from 'vitest';
import { trapModal } from '../modalFocus';

const fake = (role: string | null = null) => ({
  inert: false,
  getAttribute: () => role,
  focus: vi.fn(),
});

describe('trapModal', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('focuses the panel, blocks what is behind and restores on close', () => {
    const opener = fake();
    const hud = fake();
    const toast = fake('status');
    const node = {
      ...fake('dialog'),
      style: {},
      parentElement: { children: [] as unknown[] },
    };
    node.parentElement.children = [hud, toast, node];
    vi.stubGlobal('document', { activeElement: opener });

    const close = trapModal(node as unknown as HTMLElement)!;
    expect(node.focus).toHaveBeenCalled();
    expect([hud.inert, toast.inert, node.inert]).toEqual([true, false, false]);

    close();
    expect(hud.inert).toBe(false);
    expect(opener.focus).toHaveBeenCalled();
  });
});
