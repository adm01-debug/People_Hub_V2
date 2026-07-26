import { useState } from "react";
import { AppLayout } from "@/components/layout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CycleForm, EvaluationForm } from "@/components/evaluation";
import { useEvaluationMutations } from "@/hooks/useEvaluationMutations";
import { useAuth } from "@/hooks/useAuth";
import { ActiveCycleBanner } from "./avaliacao/ActiveCycleBanner";
import { AnalyticsTab } from "./avaliacao/AnalyticsTab";
import { CalibrationTab } from "./avaliacao/CalibrationTab";
import { CyclesTab } from "./avaliacao/CyclesTab";
import { NineBoxTab } from "./avaliacao/NineBoxTab";
import { ReceivedTab } from "./avaliacao/ReceivedTab";
import { StatsGrid } from "./avaliacao/StatsGrid";
import { TodoTab } from "./avaliacao/TodoTab";
import { useAvaliacaoData } from "./avaliacao/useAvaliacaoData";

export default function Avaliacao() {
  const { hasRole } = useAuth();
  const isAdmin = hasRole("admin");
  const { upsertCycle, deleteCycle, bulkCreateEvaluations } = useEvaluationMutations();
  const {
    cycles,
    loading,
    activeCycle,
    myToDo,
    myReceived,
    stats,
    radarData,
    distribution,
  } = useAvaliacaoData();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingCycleId, setEditingCycleId] = useState<string | null>(null);
  const [generateCycleId, setGenerateCycleId] = useState<string | null>(null);
  const [createCycleOpen, setCreateCycleOpen] = useState(false);

  if (selectedId) {
    return (
      <AppLayout>
        <EvaluationForm evaluationId={selectedId} onClose={() => setSelectedId(null)} />
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="space-y-6 animate-fade-in">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Avaliação de Desempenho</h1>
            <p className="text-muted-foreground">
              Gerencie ciclos de avaliação e acompanhe o desempenho da equipe
            </p>
          </div>
          {isAdmin && (
            <CycleForm
              open={createCycleOpen}
              onOpenChange={setCreateCycleOpen}
              onSave={upsertCycle}
            />
          )}
        </div>

        {activeCycle && <ActiveCycleBanner cycle={activeCycle} />}

        <StatsGrid loading={loading} stats={stats} />

        <Tabs defaultValue="todo" className="space-y-6">
          <TabsList className="bg-muted/50">
            <TabsTrigger value="todo">Para avaliar ({myToDo.length})</TabsTrigger>
            <TabsTrigger value="received">Recebidas ({myReceived.length})</TabsTrigger>
            <TabsTrigger value="cycles">Ciclos</TabsTrigger>
            <TabsTrigger value="ninebox">Nine Box</TabsTrigger>
            <TabsTrigger value="calibration">Calibração</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
          </TabsList>

          <TabsContent value="todo" className="space-y-3">
            <TodoTab loading={loading} items={myToDo} onOpen={setSelectedId} />
          </TabsContent>

          <TabsContent value="received" className="space-y-3">
            <ReceivedTab loading={loading} items={myReceived} onOpen={setSelectedId} />
          </TabsContent>

          <TabsContent value="cycles" className="space-y-3">
            <CyclesTab
              loading={loading}
              cycles={cycles}
              isAdmin={isAdmin}
              editingCycleId={editingCycleId}
              generateCycleId={generateCycleId}
              setEditingCycleId={setEditingCycleId}
              setGenerateCycleId={setGenerateCycleId}
              upsertCycle={upsertCycle}
              deleteCycle={deleteCycle}
              bulkCreateEvaluations={bulkCreateEvaluations}
            />
          </TabsContent>

          <TabsContent value="ninebox" className="space-y-3">
            <NineBoxTab cycles={cycles} loading={loading} />
          </TabsContent>

          <TabsContent value="calibration" className="space-y-3">
            <CalibrationTab cycles={cycles} loading={loading} />
          </TabsContent>





          <TabsContent value="analytics" className="space-y-6">
            <AnalyticsTab
              radarData={radarData}
              distribution={distribution}
              receivedCount={myReceived.length}
            />
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
