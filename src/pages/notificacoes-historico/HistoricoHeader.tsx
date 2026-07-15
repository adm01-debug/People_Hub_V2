import { Link } from "react-router-dom";
import { ArrowLeft, Download } from "lucide-react";
import { Button } from "@/components/ui/button";

type Props = {
  isAdmin: boolean;
  canExport: boolean;
  onExport: () => void;
};

export function HistoricoHeader({ isAdmin, canExport, onExport }: Props) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-1">
        <Button asChild variant="ghost" size="sm" className="-ml-2 h-7 px-2 text-muted-foreground">
          <Link to="/notificacoes">
            <ArrowLeft className="mr-1 h-3.5 w-3.5" />
            Voltar para notificações
          </Link>
        </Button>
        <h1 className="text-3xl font-bold tracking-tight">Histórico de Notificações</h1>
        <p className="text-muted-foreground">
          {isAdmin
            ? "Todas as notificações enviadas pelo sistema."
            : "Notificações enviadas aos seus liderados diretos."}
        </p>
      </div>
      <Button variant="outline" onClick={onExport} disabled={!canExport}>
        <Download className="mr-2 h-4 w-4" />
        Exportar CSV
      </Button>
    </div>
  );
}
