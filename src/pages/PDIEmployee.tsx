import { useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { AlertTriangle, Inbox } from "lucide-react";
import { AppLayout } from "@/components/layout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import {
  PDIPlanCard,
  PDIPlanForm,
  PDIEmployeeHeader,
  PDIProgressSummary,
} from "@/components/pdi";
import { usePDIByEmployee } from "@/hooks/usePDIByEmployee";
import { useAuth } from "@/hooks/useAuth";
import { useAnnounce } from "@/hooks/useAnnounce";
import { useViewPreferences } from "@/hooks/useViewPreferences";

type TabKey = "active" | "completed" | "cancelled" | "all";

const VALID_TABS: TabKey[] = ["active", "completed", "cancelled", "all"];

function validateTab(raw: unknown): { tab: TabKey } | null {
  if (!raw || typeof raw !== "object") return null;
  const tab = (raw as { tab?: unknown }).tab;
  if (typeof tab === "string" && (VALID_TABS as string[]).includes(tab)) {
    return { tab: tab as TabKey };
  }
  return null;
}

export default function PDIEmployee() {
  const { employeeId } = useParams<{ employeeId: string }>();
  const { user } = useAuth();
  const announce = useAnnounce();
  const { profile, plans, metrics, loading, profileError } = usePDIByEmployee(employeeId);
  const [createOpen, setCreateOpen] = useState(false);

  const { values, setValues } = useViewPreferences<{ tab: TabKey }>(
    "pdi-employee-tab",
    { tab: "active" },
    validateTab
  );
  const tab = values.tab;

  // Polite announce on first successful load.
  const announcedRef = useRef(false);
  useEffect(() => {
    if (loading || announcedRef.current || !profile) return;
    announce(`Carregando plano PDI de ${profile.full_name}`, "polite");
    announcedRef.current = true;
  }, [loading, profile, announce]);

  const filteredPlans = useMemo(() => {
    if (tab === "all") return plans;
    return plans.filter((p) => {
      if (tab === "active") return p.status === "active" || p.status === "draft";
      if (tab === "completed") return p.status === "completed";
      if (tab === "cancelled") return p.status === "cancelled";
      return true;
    });
  }, [plans, tab]);

  const canCreate = useMemo(() => {
    if (!user || !employeeId) return false;
    if (user.id === employeeId) return true;
    if (profile?.manager_id && profile.manager_id === user.id) return true;
    return false;
  }, [user, employeeId, profile]);

  const counts = {
    active: plans.filter((p) => p.status === "active" || p.status === "draft").length,
    completed: plans.filter((p) => p.status === "completed").length,
    cancelled: plans.filter((p) => p.status === "cancelled").length,
    all: plans.length,
  };

  return (
    <AppLayout>
      <div className="space-y-6 animate-fade-in">
        {profileError && !loading && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <span>
              Não foi possível carregar os dados deste colaborador. {profileError}
            </span>
          </div>
        )}

        <PDIEmployeeHeader
          profile={profile}
          action={
            canCreate && (
              <PDIPlanForm
                open={createOpen}
                onOpenChange={setCreateOpen}
                defaultEmployeeId={employeeId}
              />
            )
          }
        />

        {loading ? (
          <Skeleton className="h-32 w-full" />
        ) : (
          <PDIProgressSummary
            metrics={metrics}
            employeeName={profile?.full_name || "este colaborador"}
          />
        )}

        {!loading && plans.length === 0 ? (
          <EmptyState
            icon={Inbox}
            illustration="target"
            title="Nenhum PDI para este colaborador"
            description={
              canCreate
                ? "Crie o primeiro plano de desenvolvimento para começar a acompanhar."
                : "Quando houver um plano cadastrado, ele aparecerá aqui."
            }
            cta={canCreate ? "Criar primeiro PDI" : undefined}
            onAction={canCreate ? () => setCreateOpen(true) : undefined}
          />
        ) : (
          <Tabs
            value={tab}
            onValueChange={(v) => setValues({ tab: v as TabKey })}
            className="space-y-4"
          >
            <TabsList className="bg-muted/50">
              <TabsTrigger value="active">Ativos ({counts.active})</TabsTrigger>
              <TabsTrigger value="completed">Concluídos ({counts.completed})</TabsTrigger>
              <TabsTrigger value="cancelled">Cancelados ({counts.cancelled})</TabsTrigger>
              <TabsTrigger value="all">Todos ({counts.all})</TabsTrigger>
            </TabsList>

            <TabsContent value={tab} className="space-y-4">
              {loading ? (
                <Skeleton className="h-48 w-full" />
              ) : filteredPlans.length === 0 ? (
                <EmptyState
                  icon={Inbox}
                  title="Nada nesta aba"
                  description="Troque o filtro para ver outros planos."
                />
              ) : (
                filteredPlans.map((p) => <PDIPlanCard key={p.id} plan={p} />)
              )}
            </TabsContent>
          </Tabs>
        )}
      </div>
    </AppLayout>
  );
}
