import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { logger } from "@/lib/logger";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

/**
 * Global error boundary. Prevents thrown errors during render from leaving
 * the user with a blank white screen. Logs the error to the console for
 * debugging in dev/prod.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    logger.error("[ErrorBoundary] Fallback acionado devido a erro crítico:", {
      message: error.message,
      stack: error.stack,
      componentStack: info.componentStack,
    });
    
    // Rastrear SLO de disponibilidade como impactado
    logger.trackSLO("availability", 0);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) return this.props.children;
    if (this.props.fallback) return this.props.fallback;

    return (
      <div className="min-h-[60vh] flex items-center justify-center p-6">
        <div className="max-w-md w-full text-center space-y-4">
          <div className="mx-auto h-12 w-12 rounded-full bg-destructive/10 flex items-center justify-center">
            <AlertTriangle className="h-6 w-6 text-destructive" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h2 className="text-xl font-semibold tracking-tight">Algo deu errado</h2>
            <p className="text-sm text-muted-foreground">
              Encontramos um problema ao renderizar esta tela. Tente novamente — se persistir, recarregue a página.
            </p>
          </div>
          {this.state.error?.message && (
            <p className="text-xs text-muted-foreground font-mono bg-muted/40 rounded p-2 break-all">
              {this.state.error.message}
            </p>
          )}
          <div className="flex gap-2 justify-center">
            <Button variant="outline" onClick={this.handleReset}>
              Tentar novamente
            </Button>
            <Button onClick={this.handleReload} className="gradient-primary">
              <RotateCcw className="h-4 w-4 mr-2" />
              Recarregar
            </Button>
          </div>
        </div>
      </div>
    );
  }
}

export default ErrorBoundary;

