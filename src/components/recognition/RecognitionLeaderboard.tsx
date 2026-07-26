import { Trophy } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import type { LeaderboardEntry } from "@/hooks/useRecognition";

export interface RecognitionLeaderboardProps {
  entries: LeaderboardEntry[];
}

/** Ranking dos mais reconhecidos no período carregado. */
export function RecognitionLeaderboard({ entries }: RecognitionLeaderboardProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Trophy className="h-4 w-4 text-primary" aria-hidden="true" />
          Mais reconhecidos
        </CardTitle>
      </CardHeader>
      <CardContent>
        {entries.length === 0 ? (
          <EmptyState
            icon={Trophy}
            title="Sem dados ainda"
            description="O ranking aparece quando houver reconhecimentos no mural."
          />
        ) : (
          <ol className="space-y-2">
            {entries.map((entry, index) => (
              <li
                key={entry.userId}
                className="flex items-center justify-between gap-2 rounded-md border border-border p-2"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <Badge variant="outline" className="shrink-0">
                    {index + 1}º
                  </Badge>
                  <span className="truncate text-sm text-foreground">{entry.name}</span>
                </span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {entry.received} elogios · {entry.points} pts
                </span>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
