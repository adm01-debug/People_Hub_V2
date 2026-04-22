import { Component, type ErrorInfo, type ReactNode } from "react";

interface DndErrorBoundaryProps {
  children: ReactNode;
  /** Called when an error is caught — typically to enable the fallback mode. */
  onError: (error: Error, info: ErrorInfo) => void;
  /** Rendered when the boundary has caught an error. Receives a reset callback. */
  fallback: (reset: () => void) => ReactNode;
}

interface DndErrorBoundaryState {
  hasError: boolean;
}

/**
 * Localized error boundary around the `@dnd-kit` `DndContext`.
 * Activates the fallback mode (buttons + arrows) instead of crashing the page.
 */
export class DndErrorBoundary extends Component<DndErrorBoundaryProps, DndErrorBoundaryState> {
  state: DndErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): DndErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // eslint-disable-next-line no-console
    console.error("[pinned] DnD error captured by boundary", error, info);
    this.props.onError(error, info);
  }

  reset = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      return this.props.fallback(this.reset);
    }
    return this.props.children;
  }
}
