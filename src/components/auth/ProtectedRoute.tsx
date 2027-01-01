import { Navigate, useLocation } from "react-router-dom";
import { useAuth, AppRole } from "@/hooks/useAuth";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useEffect, useState } from "react";

export interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole?: AppRole;
}

export function ProtectedRoute({ children, requiredRole }: ProtectedRouteProps) {
  const { user, loading, hasRole, loadError, rolesLoaded, refreshProfile } = useAuth();
  const location = useLocation();
  const [retrying, setRetrying] = useState(false);

  // Enquanto os papeis do usuario atual nao chegaram, nao da para decidir permissao.
  const pendingRoles = Boolean(requiredRole) && Boolean(user) && !rolesLoaded;

  useEffect(() => {
    if (!loading && !pendingRoles && !loadError && user && requiredRole && !hasRole(requiredRole)) {
      toast.error("Acesso negado", {
        description: "Você não tem permissão para acessar esta área.",
      });
    }
  }, [loading, pendingRoles, loadError, user, requiredRole, hasRole]);

  const handleRetry = async () => {
    setRetrying(true);
    try {
      await refreshProfile();
    } finally {
      setRetrying(false);
    }
  };

  if (loading || pendingRoles) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="space-y-3 w-full max-w-md">
          <Skeleton className="h-8 w-1/2" />
          <Skeleton className="h-32 w-full" />
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" state={{ from: location }} replace />;
  }

  // Falha de leitura nao e ausencia de permissao: avisar e oferecer nova tentativa.
  if (loadError && requiredRole) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div role="alert" className="space-y-3 w-full max-w-md text-center">
          <p className="text-lg font-semibold">Não foi possível verificar suas permissões</p>
          <p className="text-sm text-muted-foreground">
            Tivemos um problema ao carregar seus dados de acesso. Tente de novo.
          </p>
          <Button onClick={handleRetry} disabled={retrying}>
            {retrying ? "Tentando..." : "Tentar de novo"}
          </Button>
        </div>
      </div>
    );
  }

  if (requiredRole && !hasRole(requiredRole)) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
