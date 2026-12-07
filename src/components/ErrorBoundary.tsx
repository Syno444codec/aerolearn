import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected application error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      let parsedMsg = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed?.error) {
          parsedMsg = `${parsed.error} (${parsed.operationType} on ${parsed.path || 'database'})`;
        }
      } catch {
        // plain string message
      }

      return (
        <div className="min-h-screen bg-[var(--aero-bg)] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-[var(--aero-surface)] border border-[var(--aero-border)] rounded-[var(--aero-radius-xl)] p-6 shadow-[var(--aero-shadow-md)]">
            <div className="flex items-center gap-3 text-[var(--aero-warning-text)] mb-3">
              <AlertTriangle className="w-6 h-6 shrink-0 text-[var(--aero-warning)]" />
              <h2 className="text-lg font-display font-semibold text-[var(--aero-text-primary)]">
                Application Recovery Required
              </h2>
            </div>
            <p className="text-sm text-[var(--aero-text-secondary)] mb-5 break-words">{parsedMsg}</p>
            <button
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-[var(--aero-secondary)] hover:bg-[var(--aero-secondary-hover)] text-[var(--aero-secondary-contrast)] rounded-[var(--aero-radius-md)] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reload Platform
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
