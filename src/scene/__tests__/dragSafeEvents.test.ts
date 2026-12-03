import { describe, expect, it } from 'vitest';
import { isDrag } from '../dragSafeEvents';

describe('isDrag', () => {
  it('lets a shaky tap through and drops a camera drag', () => {
    expect(isDrag([100, 100], { offsetX: 105, offsetY: 105 })).toBe(false);
    expect(isDrag([100, 100], { offsetX: 108, offsetY: 100 })).toBe(false);
    expect(isDrag([100, 100], { offsetX: 177, offsetY: 100 })).toBe(true);
  });
});
