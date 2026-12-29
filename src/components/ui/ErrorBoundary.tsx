import React from 'react';
import { RecoveryPage } from '../../pages/RecoveryPage';
import { STORAGE_KEY } from '../../data/storage';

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

  render() {
    if (!this.state.hasError) return this.props.children;

    let raw = null;
    try {
      raw = localStorage.getItem(STORAGE_KEY);
    } catch {
      // Storage permissions may be the cause of the original failure.
    }
    return (
      <RecoveryPage raw={raw} message={this.state.errorMessage}
        onRecovered={() => window.location.reload()} />
    );
  }
}
