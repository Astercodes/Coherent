import { Component, type ReactNode } from "react";
import { useQueryErrorResetBoundary } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/api";
import { isMissingFile } from "@/lib/stale-page";

class Boundary extends Component<{ children: ReactNode; onRetry: () => void }, { error: unknown }> {
  state: { error: unknown } = { error: null };

  static getDerivedStateFromError(error: unknown) {
    return { error };
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center text-center" role="alert">
        <h1 className="text-2xl font-bold">This page didn't load</h1>
        <p className="mt-2 max-w-md text-muted-foreground text-pretty">{errorMessage(this.state.error)}</p>
        <Button
          className="mt-6"
          onClick={() => {
            if (isMissingFile(this.state.error)) return window.location.reload();
            this.props.onRetry();
            this.setState({ error: null });
          }}
        >
          Try again
        </Button>
      </div>
    );
  }
}

/** Catches a failed page, and clears itself when the person moves to another one. */
export function PageErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { reset } = useQueryErrorResetBoundary();
  return (
    <Boundary key={location} onRetry={reset}>
      {children}
    </Boundary>
  );
}
