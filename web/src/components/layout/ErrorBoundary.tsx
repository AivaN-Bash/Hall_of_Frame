import * as React from "react";
import { Button } from "@/components/ui/button";

interface ErrorBoundaryState {
  hasError: boolean;
}

/**
 * Top-level React error boundary so unexpected render failures show a calm recovery view
 * instead of a blank screen.
 */
export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("Unhandled UI error:", error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-svh flex-col items-center justify-center bg-[var(--hof-bg)] px-4 text-center">
          <div className="max-w-md space-y-4 rounded-2xl border border-[var(--hof-border-subtle)] bg-[var(--hof-surface)] p-8">
            <h1 className="font-display text-2xl uppercase tracking-tight text-[var(--hof-text)]">
              Something went wrong
            </h1>
            <p className="text-sm text-[var(--hof-muted)]">
              An unexpected error interrupted this page. Reloading usually clears it up.
            </p>
            <Button type="button" onClick={() => window.location.reload()}>
              Reload Page
            </Button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
