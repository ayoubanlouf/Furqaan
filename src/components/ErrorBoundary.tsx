import React from "react";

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
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="h-screen w-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex items-center justify-center p-6">
          <div className="max-w-md w-full p-6 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] text-center space-y-4">
            <h1 className="text-xl font-bold">Something went wrong</h1>
            <p className="text-xs text-[var(--text-secondary)]">
              {this.state.message || "An unexpected UI error occurred."}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-full bg-[var(--accent-emerald)] text-[var(--accent-contrast)] text-sm font-semibold cursor-pointer"
            >
              Reload Furqaan
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
