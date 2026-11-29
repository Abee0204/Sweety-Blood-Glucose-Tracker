import { Component } from "react";
import type { ErrorInfo, ReactNode } from "react";

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export default class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    if (import.meta.env.DEV) {
      console.error("Unhandled application rendering error:", error, errorInfo);
    }
  }

  private tryAgain = (): void => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      return (
        <main className="error-page" role="alert" aria-labelledby="app-error-title">
          <section className="error-page-card">
            <span className="error-page-mark" aria-hidden="true">S</span>
            <p className="eyebrow">SWEETY · GLUCOSE TRACKER</p>
            <span className="error-page-symbol" aria-hidden="true">!</span>
            <h1 id="app-error-title">Something went wrong</h1>
            <p className="error-page-copy">
              We couldn’t display this page. Try again, or return to your dashboard.
            </p>
            <div className="error-page-actions">
              <button className="primary-button error-page-action" type="button" onClick={this.tryAgain}>
                Try again
              </button>
              <a className="error-page-secondary-action" href="/">
                Return to dashboard
              </a>
            </div>
          </section>
        </main>
      );
    }

    return this.props.children;
  }
}
