import { Component, type ReactNode } from 'react';

interface Props {
  /** Must close the panel that threw, or it throws again on the next render. */
  onError: () => void;
  children: ReactNode;
}

/** Keeps a crashing panel from blanking the whole game. */
export class PanelErrorBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError();
    this.setState({ failed: false });
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}
