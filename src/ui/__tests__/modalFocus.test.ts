import { afterEach, describe, expect, it, vi } from 'vitest';
import { trapModal, trapTab } from '../modalFocus';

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

describe('trapTab', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('wraps Tab at both ends and gives focus back on close', () => {
    const [opener, first, last] = [fake(), fake(), fake()];
    let onKeyDown!: (e: unknown) => void;
    const node = {
      addEventListener: (_: string, fn: typeof onKeyDown) => (onKeyDown = fn),
      removeEventListener: vi.fn(),
      querySelector: () => first,
      querySelectorAll: () => [first, last],
    };
    const doc = { activeElement: opener };
    vi.stubGlobal('document', doc);

    const close = trapTab(node as unknown as HTMLElement)!;
    expect(first.focus).toHaveBeenCalledTimes(1);

    const press = (shiftKey: boolean) => onKeyDown({ key: 'Tab', shiftKey, preventDefault: vi.fn() });
    doc.activeElement = last;
    press(false);
    expect(first.focus).toHaveBeenCalledTimes(2);
    doc.activeElement = first;
    press(true);
    expect(last.focus).toHaveBeenCalledTimes(1);

    close();
    expect(opener.focus).toHaveBeenCalled();
  });
});
