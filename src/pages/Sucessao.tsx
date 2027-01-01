import { useState } from "react";
import { AlertTriangle, Crown, Pencil, Plus, Sparkles, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { AppLayout } from "@/components/layout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { useSuccession, type SuccessionCandidate, type SuccessionPlan } from "@/hooks/useSuccession";
import { SuccessionPlanForm } from "@/components/succession/SuccessionPlanForm";
import { SuccessionCandidateForm } from "@/components/succession/SuccessionCandidateForm";
import { SuccessionCandidatesList } from "@/components/succession/SuccessionCandidatesList";
import { TalentPoolsPanel } from "@/components/succession/TalentPoolsPanel";
import { CRITICALITY_LABEL, RISK_LABEL, severityVariant } from "@/components/succession/labels";

/** Módulo de Sucessão: cargos-chave, sucessores e grupos de talentos. */
export default function Sucessao() {
  const { hasRole, loading: authLoading } = useAuth();
  const canManage = hasRole("admin");

  const [planId, setPlanId] = useState<string | null>(null);
  const [poolId, setPoolId] = useState<string | null>(null);
  const [planFormOpen, setPlanFormOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<SuccessionPlan | null>(null);
  const [candidateFormOpen, setCandidateFormOpen] = useState(false);
  const [editingCandidate, setEditingCandidate] = useState<SuccessionCandidate | null>(null);
  const [planToDelete, setPlanToDelete] = useState<SuccessionPlan | null>(null);
  const [deletingPlan, setDeletingPlan] = useState(false);

  const {
    plans,
    plansLoading,
    plansError,
    candidates,
    candidatesLoading,
    candidatesError,
    pools,
    poolsLoading,
    poolsError,
    poolMembers,
    poolMembersLoading,
    poolMembersError,
    people,
    peopleError,
    stats,
    retry,
    upsertPlan,
    deletePlan,
    upsertCandidate,
    deleteCandidate,
    upsertPool,
    deletePool,
    addPoolMember,
    removePoolMember,
  } = useSuccession(planId, poolId);

  const selectedPlan = plans.find((p) => p.id === planId) ?? null;

  const kpis = [
    { label: "Cargos-chave", value: stats.totalPlans, icon: Crown },
    { label: "Críticos", value: stats.criticalPlans, icon: AlertTriangle },
    { label: "Ocupantes em risco", value: stats.atRisk, icon: Users },
    { label: "Talent pools", value: stats.pools, icon: Sparkles },
  ];

  return (
    <AppLayout>
      <div className="space-y-6 animate-fade-in">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Sucessão e Talentos</h1>
            <p className="text-muted-foreground">
              Mapeie cargos-chave, sucessores e grupos de alto potencial
            </p>
          </div>
          {canManage && (
            <Button
              onClick={() => {
                setEditingPlan(null);
                setPlanFormOpen(true);
              }}
            >
              <Plus className="h-4 w-4 mr-2" />
              Novo cargo-chave
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {kpis.map(({ label, value, icon: Icon }) => (
            <Card key={label}>
              <CardContent className="p-4 flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Icon className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{plansLoading || authLoading ? "—" : value}</p>
                  <p className="text-xs text-muted-foreground">{label}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Tabs defaultValue="plans" className="space-y-6">
          <TabsList className="bg-muted/50">
            <TabsTrigger value="plans">Cargos-chave</TabsTrigger>
            <TabsTrigger value="pools">Talent Pools</TabsTrigger>
          </TabsList>

          <TabsContent value="plans" className="space-y-4">
            {plansLoading || authLoading ? (
              <Skeleton className="h-64 w-full" />
            ) : plansError ? (
              <EmptyState
                icon={AlertTriangle}
                title="Não foi possível carregar os cargos-chave"
                description="Verifique sua conexão e tente novamente. Nenhum dado foi alterado."
              >
                <Button variant="outline" onClick={retry}>
                  Tentar novamente
                </Button>
              </EmptyState>
            ) : plans.length === 0 ? (
              <EmptyState
                icon={Crown}
                title="Nenhum cargo-chave mapeado"
                description="Comece cadastrando posições críticas para planejar a sucessão."
              />
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="space-y-2 lg:col-span-1">
                  {plans.map((p) => (
                    <Card
                      key={p.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => setPlanId(p.id === planId ? null : p.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setPlanId(p.id === planId ? null : p.id);
                        }
                      }}
                      className={cn(
                        "cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        p.id === planId ? "border-primary bg-primary/5" : "hover:bg-muted/50",
                      )}
                    >
                      <CardContent className="p-4 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-medium truncate">{p.position_title}</p>
                            <p className="text-xs text-muted-foreground truncate">
                              {p.incumbentName ?? "Vago"}
                              {p.department ? ` · ${p.department}` : ""}
                            </p>
                          </div>
                          <Badge variant={severityVariant(p.criticality)}>
                            {CRITICALITY_LABEL[p.criticality]}
                          </Badge>
                        </div>
                        <div className="flex items-center justify-between">
                          <Badge variant="outline">
                            Risco de saída: {RISK_LABEL[p.incumbent_risk]}
                          </Badge>
                          {canManage && (
                            <div className="flex gap-1">
                              <Button
                                size="icon"
                                variant="ghost"
                                aria-label={`Editar ${p.position_title}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setEditingPlan(p);
                                  setPlanFormOpen(true);
                                }}
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                aria-label={`Excluir ${p.position_title}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setPlanToDelete(p);
                                }}
                              >
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                <div className="lg:col-span-2">
                  {selectedPlan ? (
                    <Card>
                      <CardContent className="p-4 space-y-4">
                        <div>
                          <h2 className="text-lg font-semibold">
                            {selectedPlan.position_title}
                          </h2>
                          {selectedPlan.notes && (
                            <p className="text-sm text-muted-foreground mt-1">
                              {selectedPlan.notes}
                            </p>
                          )}
                        </div>
                        <SuccessionCandidatesList
                          candidates={candidates}
                          loading={candidatesLoading}
                          error={candidatesError}
                          onRetry={retry}
                          canManage={canManage}
                          onAdd={() => {
                            setEditingCandidate(null);
                            setCandidateFormOpen(true);
                          }}
                          onEdit={(c) => {
                            setEditingCandidate(c);
                            setCandidateFormOpen(true);
                          }}
                          onDelete={deleteCandidate}
                        />
                      </CardContent>
                    </Card>
                  ) : (
                    <EmptyState
                      icon={Users}
                      title="Selecione um cargo-chave"
                      description="Escolha uma posição à esquerda para ver e gerenciar seus sucessores."
                    />
                  )}
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="pools">
            <TalentPoolsPanel
              pools={pools}
              poolsLoading={poolsLoading}
              poolsError={poolsError}
              onRetry={retry}
              selectedPoolId={poolId}
              onSelectPool={setPoolId}
              members={poolMembers}
              membersLoading={poolMembersLoading}
              membersError={poolMembersError}
              people={people}
              peopleError={peopleError}
              canManage={canManage}
              onSavePool={upsertPool}
              onDeletePool={deletePool}
              onAddMember={addPoolMember}
              onRemoveMember={removePoolMember}
            />
          </TabsContent>
        </Tabs>

        <SuccessionPlanForm
          plan={editingPlan}
          people={people}
          open={planFormOpen}
          onOpenChange={setPlanFormOpen}
          onSave={upsertPlan}
        />

        <AlertDialog
          open={planToDelete !== null}
          onOpenChange={(open) => {
            if (!open && !deletingPlan) setPlanToDelete(null);
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Excluir cargo-chave?</AlertDialogTitle>
              <AlertDialogDescription>
                {planToDelete ? `O cargo-chave "${planToDelete.position_title}" e os sucessores mapeados nele serão excluídos.` : ""} Esta ação não pode ser desfeita.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={deletingPlan}>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                className={cn(buttonVariants({ variant: "destructive" }))}
                disabled={deletingPlan}
                onClick={async (e) => {
                  e.preventDefault();
                  if (!planToDelete || deletingPlan) return;
                  const target = planToDelete;
                  setDeletingPlan(true);
                  try {
                    const ok = await deletePlan(target.id);
                    if (ok) {
                      if (target.id === planId) setPlanId(null);
                      setPlanToDelete(null);
                    }
                  } catch {
                    toast.error("Erro ao excluir plano", { description: "Não foi possível excluir o cargo-chave agora. Tente novamente." });
                  } finally {
                    setDeletingPlan(false);
                  }
                }}
              >
                {deletingPlan ? "Excluindo…" : "Excluir"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {planId && (
          <SuccessionCandidateForm
            planId={planId}
            candidate={editingCandidate}
            people={people}
            takenIds={candidates.map((c) => c.user_id)}
            open={candidateFormOpen}
            onOpenChange={setCandidateFormOpen}
            onSave={upsertCandidate}
          />
        )}
      </div>
    </AppLayout>
  );
}
