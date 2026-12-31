import { useEffect, useState, Suspense } from "react";
import { useNavigate } from "react-router-dom";
import { AlertCircle, ArrowLeft, BarChart3, Info, RefreshCw } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/useAuth";
import { useAnnounce } from "@/hooks/useAnnounce";
import { useDevelopmentReport, type DevReportFilters } from "@/hooks/useDevelopmentReport";
import {
  DevDashboardFilters,
  DevDashboardKPIs,
  CompletionsTrendChart,
  TopOwnersChart,
  DepartmentBreakdownChart,
  PdiActionStatusPieChart,
} from "@/components/reports";
import { toLocalDateString } from "@/lib/dates";

const today = new Date();
const initialTo = toLocalDateString(today);
const initialFromDate = new Date(today);
initialFromDate.setDate(initialFromDate.getDate() - 29);
const initialFrom = toLocalDateString(initialFromDate);

export default function RelatorioDesenvolvimento() {
  const navigate = useNavigate();
  const { roles, loading: authLoading } = useAuth();
  const announce = useAnnounce();
  const isAdmin = roles.includes("admin");
  const isManager = roles.includes("gestor");
  const allowed = isAdmin || isManager;

  const [filters, setFilters] = useState<DevReportFilters>({
    from: initialFrom,
    to: initialTo,
    department: "",
    ownerId: "",
  });

  const report = useDevelopmentReport(filters);

  useEffect(() => {
    announce("Painel de desenvolvimento carregado", "polite");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (authLoading) {
    return (
      <AppLayout>
        <div className="space-y-4 p-6">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-32 w-full" />
        </div>
      </AppLayout>
    );
  }

  if (!allowed) {
    return (
      <AppLayout>
        <div className="p-6 max-w-lg mx-auto text-center space-y-3">
          <h1 className="text-2xl font-bold">Acesso restrito</h1>
          <p className="text-muted-foreground">
            Este painel está disponível apenas para administradores e gestores.
          </p>
          <Button onClick={() => navigate(-1)} variant="outline">
            <ArrowLeft className="h-4 w-4 mr-2" /> Voltar
          </Button>
        </div>
      </AppLayout>
    );
  }

  const totalResults =
    report.kpis.enrollmentsCount + report.kpis.pdiCompletedCount + report.kpis.pdiOverdueCount;

  return (
    <AppLayout>
      <Suspense fallback={<div className="p-8"><Skeleton className="h-96 w-full" /></div>}>

      <div className="p-4 md:p-6 space-y-6 animate-fade-in">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => navigate(-1)} aria-label="Voltar">
            <ArrowLeft className="h-4 w-4 mr-1" /> Voltar
          </Button>
          <div className="flex items-center gap-2">
            <BarChart3 className="h-6 w-6 text-primary" aria-hidden="true" />
            <h1 className="text-2xl font-bold">Painel de Desenvolvimento</h1>
          </div>
        </div>

        <DevDashboardFilters
          departments={report.departments}
          owners={report.owners}
          resultsCount={totalResults}
          onChange={setFilters}
          onRefresh={report.refetch}
        />

        {report.loading ? (
          <div className="grid gap-4 lg:grid-cols-2">
            <Skeleton className="h-72 w-full" />
            <Skeleton className="h-72 w-full" />
            <Skeleton className="h-72 w-full" />
            <Skeleton className="h-72 w-full" />
          </div>
        ) : report.error ? (
          <Alert variant="destructive" role="alert" aria-live="polite">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Não foi possível carregar o relatório</AlertTitle>
            <AlertDescription className="space-y-3">
              <p>{report.error}</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => report.refetch()}
                disabled={report.loading}
                className="gap-2"
              >
                <RefreshCw className={`h-4 w-4 ${report.loading ? "animate-spin" : ""}`} />
                Tentar de novo
              </Button>
            </AlertDescription>
          </Alert>
        ) : (
          <>
            {report.truncated && (
              <Alert role="status" aria-live="polite">
                <Info className="h-4 w-4" />
                <AlertTitle>O período tem mais registros do que o relatório carrega</AlertTitle>
                <AlertDescription>
                  Os números e gráficos abaixo consideram apenas os 1000 registros mais recentes de
                  cada lista. Para ver o período completo, reduza o intervalo de datas.
                </AlertDescription>
              </Alert>
            )}
            <DevDashboardKPIs kpis={report.kpis} />
            <div className="grid gap-4 lg:grid-cols-2">
              <CompletionsTrendChart data={report.completionsByMonth} />
              <TopOwnersChart data={report.topOwners} />
              <DepartmentBreakdownChart data={report.byDepartment} />
              <PdiActionStatusPieChart data={report.pdiStatus} />
            </div>
          </>
        )}
      </div>
      </Suspense>
    </AppLayout>
  );
}

