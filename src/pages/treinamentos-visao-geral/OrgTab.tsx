import { Link } from "react-router-dom";
import { TrendingDown, Users } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import type { TrainingWithEnrollment } from "@/hooks/useTrainings";
import { BucketCard } from "./BucketCard";

type OrgAlerts = {
  overdue: TrainingWithEnrollment[];
  today: TrainingWithEnrollment[];
  soon: TrainingWithEnrollment[];
};

export function OrgTab({
  loading,
  orgAlerts,
  totalActiveEnrollments,
  activeEnrollmentsByCourse,
  lowEngagement,
}: {
  loading: boolean;
  orgAlerts: OrgAlerts;
  totalActiveEnrollments: number;
  activeEnrollmentsByCourse: { training: TrainingWithEnrollment; active: number }[];
  lowEngagement: TrainingWithEnrollment[];
}) {
  return (
    <div className="mt-4 space-y-4">
      <div className="grid gap-4 md:grid-cols-3">
        <BucketCard bucket="overdue" list={orgAlerts.overdue} loading={loading} />
        <BucketCard bucket="today" list={orgAlerts.today} loading={loading} />
        <BucketCard bucket="soon" list={orgAlerts.soon} loading={loading} />
      </div>

      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Users className="h-4 w-4 text-primary" />
            Matrículas ativas por curso ({totalActiveEnrollments})
          </CardTitle>
          <CardDescription>
            Cursos com pessoas atualmente cursando (status diferente de Concluído).
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <Skeleton className="h-32 w-full" />
          ) : activeEnrollmentsByCourse.length === 0 ? (
            <EmptyState
              icon={Users}
              title="Sem matrículas ativas"
              description="Nenhum curso possui matrículas em andamento."
            />
          ) : (
            <ul className="divide-y">
              {activeEnrollmentsByCourse.slice(0, 8).map(({ training: t, active }) => (
                <li key={t.id} className="flex items-center justify-between gap-4 py-2.5">
                  <Link
                    to={`/treinamentos?id=${t.id}`}
                    className="truncate font-medium hover:underline"
                  >
                    {t.title}
                  </Link>
                  <Badge variant="secondary">
                    {active} aluno{active > 1 ? "s" : ""}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {lowEngagement.length > 0 && (
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <TrendingDown className="h-4 w-4 text-muted-foreground" />
              Cursos sem matrículas
            </CardTitle>
            <CardDescription>Considere divulgar ou revisar estes cursos.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="divide-y">
              {lowEngagement.map((t) => (
                <li key={t.id} className="py-2.5">
                  <Link to={`/treinamentos?id=${t.id}`} className="font-medium hover:underline">
                    {t.title}
                  </Link>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
