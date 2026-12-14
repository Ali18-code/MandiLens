import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('MandiLens UI ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-surface px-4">
          <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-lg">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-red-100 text-xl font-bold text-red-700">
              !
            </span>
            <h1 className="mt-4 text-xl font-bold text-ink">
              Something went wrong
            </h1>
            <p className="mt-2 text-sm text-ink-muted">{this.state.message}</p>
            <div className="mt-6 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="btn-3d rounded-lg bg-agri-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-agri-700"
              >
                Reload App
              </button>
              <a
                href="/"
                className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-ink hover:bg-slate-50"
              >
                Go Home
              </a>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
