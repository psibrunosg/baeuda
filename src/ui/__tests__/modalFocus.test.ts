import { describe, expect, it } from 'vitest';
import { wrapIndex } from '../modalFocus';

describe('wrapIndex', () => {
  it('wraps at both ends, pulls outside focus in and otherwise leaves Tab alone', () => {
    expect(wrapIndex(2, 3, false)).toBe(0);
    expect(wrapIndex(0, 3, true)).toBe(2);
    expect(wrapIndex(-1, 3, false)).toBe(0);
    expect(wrapIndex(-1, 3, true)).toBe(2);
    expect(wrapIndex(1, 3, false)).toBeNull();
    expect(wrapIndex(1, 3, true)).toBeNull();
  });
});
