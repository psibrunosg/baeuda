import { describe, expect, it, vi } from 'vitest';
import { PanelErrorBoundary } from '../PanelErrorBoundary';

describe('PanelErrorBoundary', () => {
  it('hides the broken panel, asks to close it and recovers', () => {
    const onError = vi.fn();
    const boundary = new PanelErrorBoundary({ onError, children: 'panel' });
    boundary.setState = (next) => Object.assign(boundary.state, next);

    Object.assign(boundary.state, PanelErrorBoundary.getDerivedStateFromError());
    expect(boundary.render()).toBeNull();

    boundary.componentDidCatch();
    expect(onError).toHaveBeenCalledOnce();
    expect(boundary.render()).toBe('panel');
  });
});
