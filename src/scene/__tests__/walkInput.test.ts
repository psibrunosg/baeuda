import { describe, expect, it } from 'vitest';
import { listenWalkKeys, walkDirection } from '../walkInput';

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

describe('listenWalkKeys', () => {
  const press = (target: EventTarget, type: string, code: string) =>
    target.dispatchEvent(Object.assign(new Event(type), { code }));

  it('holds walk keys until keyup, and releases them all on blur', () => {
    const target = new EventTarget();
    const keys = { current: {} as Record<string, boolean> };
    let walks = 0;
    const stop = listenWalkKeys(keys, () => walks++, target);

    press(target, 'keydown', 'KeyE');
    press(target, 'keydown', 'KeyW');
    press(target, 'keydown', 'ArrowLeft');
    press(target, 'keyup', 'KeyW');
    expect(keys.current).toEqual({ KeyW: false, ArrowLeft: true });
    expect(walks).toBe(2);

    target.dispatchEvent(new Event('blur'));
    expect(keys.current).toEqual({});

    stop();
    press(target, 'keydown', 'KeyW');
    expect(keys.current).toEqual({});
  });
});
