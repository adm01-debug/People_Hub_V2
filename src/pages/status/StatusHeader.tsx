import { Activity, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RealtimeDebugToggle } from "@/components/layout/RealtimeDebugToggle";

interface StatusHeaderProps {
  onRefresh: () => void;
}

export function StatusHeader({ onRefresh }: StatusHeaderProps) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between bg-card p-6 rounded-2xl border shadow-sm relative overflow-hidden group">
      <div className="absolute inset-0 bg-gradient-to-r from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
      <div className="relative z-10">
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3 text-foreground">
          <div className="p-2 rounded-xl bg-primary/10 shadow-inner">
            <Activity className="h-8 w-8 text-primary" />
          </div>
          Monitor de Conectividade
        </h1>
        <p className="text-sm text-muted-foreground mt-2 max-w-2xl">
          Diagnóstico em tempo real da infraestrutura de dados. Esta página monitora a saúde das conexões bi-direcionais e a latência da rede.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2 relative z-10">
        <RealtimeDebugToggle />
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            if ("vibrate" in navigator) navigator.vibrate(5);
            onRefresh();
          }}
          className="hover:bg-primary/5 hover:text-primary transition-colors"
        >
          <RefreshCw className="h-4 w-4 mr-2" />
          Atualizar agora
        </Button>
      </div>
    </header>
  );
}
