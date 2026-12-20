import { Component, type ReactNode } from 'react';
import { reportError } from './telemetry';

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error) {
    reportError('render', error);
  }
  render() {
    if (this.state.failed)
      return (
        <main>
          <p>Ocurrió un error inesperado.</p>
          <button onClick={() => this.setState({ failed: false })}>Reintentar</button>
        </main>
      );
    return this.props.children;
  }
}
