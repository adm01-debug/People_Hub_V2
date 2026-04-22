import { useEffect, useMemo, useState } from "react";
import { History, RotateCcw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useRemovalHistory } from "@/hooks/usePinnedSearches";
import { recentIconFor } from "@/components/layout/global-search/icons";
import type { RecentKind } from "@/hooks/useRecentSearches";

const KIND_LABEL: Record<RecentKind, string> = {
  profile: "Pessoa",
  objective: "Objetivo",
  feedback: "Feedback",
  training: "Treino",
  command: "Comando",
};

const VISIBLE_LIMIT = 10;

const rtf = new Intl.RelativeTimeFormat("pt-BR", { numeric: "auto" });

function formatRelative(ms: number): string {
  const diffSec = Math.round((ms - Date.now()) / 1000);
  const absSec = Math.abs(diffSec);
  if (absSec < 60) return rtf.format(diffSec, "second");
  const diffMin = Math.round(diffSec / 60);
  return rtf.format(diffMin, "minute");
}

interface RemovalHistoryPanelProps {
  onRestoreAnnounce?: (msg: string) => void;
}

export function RemovalHistoryPanel({ onRestoreAnnounce }: RemovalHistoryPanelProps) {
  const { entries, restoreOne, clearHistory } = useRemovalHistory();
  const [showAll, setShowAll] = useState(false);

  // Tick every 30s so relative timestamps stay fresh.
  const [, setTick] = useState(0);
  useEffect(() => {
    if (entries.length === 0) return;
    const id = setInterval(() => setTick((t) => t + 1), 30_000);
    return () => clearInterval(id);
  }, [entries.length]);

  // Newest first.
  const sorted = useMemo(
    () => [...entries].sort((a, b) => b.removedAt - a.removedAt),
    [entries],
  );

  const visible = showAll ? sorted : sorted.slice(0, VISIBLE_LIMIT);

  if (entries.length === 0) return null;

  const handleRestore = (id: string, kind: RecentKind, label: string) => {
    const ok = restoreOne(id, kind);
    if (ok) {
      onRestoreAnnounce?.(`Favorito ${label} restaurado`);
    } else {
      onRestoreAnnounce?.(`Não foi possível restaurar ${label}`);
    }
  };

  return (
    <Card
      className="shadow-card"
      role="region"
      aria-label="Favoritos removidos recentemente"
    >
      <CardHeader>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="flex items-center gap-2 text-base">
            <History className="h-4 w-4 text-muted-foreground" />
            Removidos recentemente
            <span className="text-sm font-normal text-muted-foreground">
              ({entries.length})
            </span>
          </CardTitle>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              const n = entries.length;
              clearHistory();
              onRestoreAnnounce?.(`Histórico limpo, ${n} entradas removidas`);
            }}
            className="gap-2 text-muted-foreground hover:text-foreground"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Limpar histórico
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        <ul className="space-y-1.5">
          {visible.map((entry) => {
            const Icon = recentIconFor(entry.item.kind);
            return (
              <li
                key={`${entry.batchId}:${entry.item.kind}:${entry.item.id}`}
                className="flex items-center gap-3 rounded-md border border-border bg-muted/30 px-3 py-2"
              >
                <Icon className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">
                    {entry.item.label}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {KIND_LABEL[entry.item.kind]} · removido {formatRelative(entry.removedAt)}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleRestore(entry.item.id, entry.item.kind, entry.item.label)}
                  className="gap-1.5"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Restaurar
                </Button>
              </li>
            );
          })}
        </ul>
        {sorted.length > VISIBLE_LIMIT && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setShowAll((s) => !s)}
            className="w-full"
          >
            {showAll ? "Mostrar menos" : `Ver mais (${sorted.length - VISIBLE_LIMIT})`}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
