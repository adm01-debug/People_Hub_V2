import { motion } from "framer-motion";
import { LayoutDashboard } from "lucide-react";

/**
 * Cabeçalho harmonizado do Dashboard.
 *
 * Puro: sem estado ou side-effects. O ping animado é decorativo (aria-hidden
 * implícito por não ter texto significativo) — SR lê apenas o parágrafo.
 */
export function DashboardHeader() {
  return (
    <div className="flex flex-col gap-2 mb-2">
      <div className="flex items-center gap-3">
        <motion.div
          initial={{ rotate: -10, scale: 0.9 }}
          animate={{ rotate: 0, scale: 1 }}
          className="p-3 rounded-2xl bg-primary/10 text-primary shadow-sm border border-primary/20"
        >
          <LayoutDashboard className="h-8 w-8" />
        </motion.div>
        <div>
          <h1 className="text-3xl font-black tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-foreground to-foreground/70">
            Dashboard de Evolução
          </h1>
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-success" />
            </span>
            <p className="text-sm text-muted-foreground font-medium">
              Sua jornada de crescimento — dados atualizados agora.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
