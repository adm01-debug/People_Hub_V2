import { Link } from "react-router-dom";
import { ArrowLeft, Bell } from "lucide-react";
import { Button } from "@/components/ui/button";

export function VisaoGeralHeader({
  isAdmin,
  firing,
  onFire,
}: {
  isAdmin: boolean;
  firing: boolean;
  onFire: () => void;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-1">
        <Button asChild variant="ghost" size="sm" className="-ml-2 h-7 px-2 text-muted-foreground">
          <Link to="/treinamentos">
            <ArrowLeft className="mr-1 h-3.5 w-3.5" />
            Voltar para Treinamentos
          </Link>
        </Button>
        <h1 className="text-3xl font-bold tracking-tight">Visão Geral</h1>
        <p className="text-muted-foreground">
          Cursos, matrículas ativas e alertas de prazo em um só lugar.
        </p>
      </div>
      {isAdmin && (
        <Button
          variant="outline"
          onClick={onFire}
          disabled={firing}
          aria-busy={firing}
          title="Reprocessa todos os marcadores (D-7, D-3, D-1, D+0, D+7) — útil para testes"
        >
          <Bell className="mr-2 h-4 w-4" />
          {firing ? "Reprocessando..." : "Reprocessar notificações de prazo"}
        </Button>
      )}
    </div>
  );
}
