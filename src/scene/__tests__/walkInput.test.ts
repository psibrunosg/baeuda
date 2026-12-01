import { describe, expect, it } from 'vitest';
import { walkDirection } from '../walkInput';

const page = (modalOpen: boolean) => ({
  querySelector: (selector: string) =>
    modalOpen && selector === '[aria-modal="true"]' ? ({} as Element) : null,
});

describe('walkDirection', () => {
  it('reads WASD and the arrows', () => {
    expect(walkDirection({ KeyA: true, ArrowDown: true }, page(false))).toEqual([-1, 1]);
    expect(walkDirection({ ArrowRight: true, KeyW: true }, page(false))).toEqual([1, -1]);
    expect(walkDirection({ KeyA: true, KeyD: true }, page(false))).toEqual([0, 0]);
  });

  it('stays still while a modal is open, even with a key held', () => {
    expect(walkDirection({ ArrowDown: true }, page(true))).toEqual([0, 0]);
  });
});
