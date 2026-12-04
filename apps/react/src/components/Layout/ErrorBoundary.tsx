import { Component, type ErrorInfo, type ReactNode } from 'react';
import { log } from '../../lib/logger';

interface Props {
  children: ReactNode;
}

interface State {
  failed: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    log(
      'error',
      `Erreur d'affichage : ${error.message}`,
      `${error.stack ?? ''}\n${info.componentStack ?? ''}`,
    );
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="container page-error" role="alert">
        <h1>Une erreur est survenue</h1>
        <p>L'équipe a été prévenue. Rechargez la page pour réessayer.</p>
        <button type="button" className="btn btn--primary" onClick={() => window.location.reload()}>
          Recharger la page
        </button>
      </main>
    );
  }
}
