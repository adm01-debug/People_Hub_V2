import { Link } from "react-router-dom";
import { AlertTriangle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatLocalDateBR } from "@/lib/dates";
import type { TrainingWithEnrollment } from "@/hooks/useTrainings";
import { bucketMeta, type AlertBucket } from "./types";

export function BucketCard({
  bucket,
  list,
  loading,
}: {
  bucket: AlertBucket;
  list: TrainingWithEnrollment[];
  loading: boolean;
}) {
  const meta = bucketMeta[bucket];
  return (
    <Card className="shadow-card">
      <CardHeader className="pb-3">
        <CardTitle className={`flex items-center justify-between text-base ${meta.tone}`}>
          <span className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" />
            {meta.label}
          </span>
          <Badge variant={meta.variant}>{list.length}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-16 w-full" />
        ) : list.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhum curso nesta categoria.</p>
        ) : (
          <ul className="space-y-2">
            {list.slice(0, 5).map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-2 text-sm">
                <Link to={`/treinamentos?id=${t.id}`} className="truncate hover:underline">
                  {t.title}
                </Link>
                <span className="text-xs text-muted-foreground tabular-nums shrink-0">
                  {formatLocalDateBR(t.due_date)}
                </span>
              </li>
            ))}
            {list.length > 5 && (
              <li className="pt-1 text-xs text-muted-foreground">
                + {list.length - 5} outro{list.length - 5 > 1 ? "s" : ""}
              </li>
            )}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
