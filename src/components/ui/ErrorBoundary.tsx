import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, errorMessage: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('GradePilot ErrorBoundary caught an error:', error);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleResetStorage = () => {
    try {
      localStorage.removeItem('gradepilot_data_v1');
    } catch {
      // Ignore storage errors while recovering
    }
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#F6F7FB] p-6 text-slate-900 dark:bg-[#0B1120] dark:text-slate-100">
        <div
          role="alert"
          className="w-full max-w-md rounded-2xl border border-red-200 bg-white p-6 shadow-xl dark:border-red-900/60 dark:bg-slate-900"
        >
          <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-[#DC2626] dark:bg-red-950/60 dark:text-red-400">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-semibold tracking-tight">Something went wrong</h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            GradePilot ran into an unexpected error while displaying this screen. You can try reloading the page or reset corrupted local data.
          </p>
          {this.state.errorMessage && (
            <p className="mt-3 rounded-lg bg-slate-100 px-3 py-2 font-mono text-xs text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {this.state.errorMessage}
            </p>
          )}
          <div className="mt-5 flex flex-wrap gap-2.5">
            <button type="button" onClick={this.handleReload} className="action">
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reload page
            </button>
            <button type="button" onClick={this.handleResetStorage} className="action-secondary">
              Reset local data
            </button>
          </div>
        </div>
      </div>
    );
  }
}
