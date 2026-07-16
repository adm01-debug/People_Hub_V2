import { BookOpen, TrendingUp } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { TrainingsAnalytics } from "@/components/trainings";
import type {
  TrainingWithEnrollment,
  useTrainingsList,
} from "@/hooks/useTrainings";

interface Props {
  loading: boolean;
  stats: ReturnType<typeof useTrainingsList>["stats"];
  trainings: TrainingWithEnrollment[];
  allEnrollments: ReturnType<typeof useTrainingsList>["allEnrollments"];
}

export function TreinamentosAnalyticsTab({ loading, stats, trainings, allEnrollments }: Props) {
  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2 mb-2">
        <Card>
          <CardContent className="p-4 flex items-center gap-4">
            <div className="p-2 rounded-lg bg-success/10">
              <TrendingUp className="h-5 w-5 text-success" aria-hidden="true" />
            </div>
            <div>
              <p className="text-2xl font-bold">{stats.completionRate.toFixed(0)}%</p>
              <p className="text-sm text-muted-foreground">Taxa média de conclusão</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-4">
            <div className="p-2 rounded-lg bg-primary/10">
              <BookOpen className="h-5 w-5 text-primary" aria-hidden="true" />
            </div>
            <div>
              <p className="text-2xl font-bold">{allEnrollments.length}</p>
              <p className="text-sm text-muted-foreground">Matrículas totais</p>
            </div>
          </CardContent>
        </Card>
      </div>
      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <TrainingsAnalytics trainings={trainings} enrollments={allEnrollments} />
      )}
    </div>
  );
}
