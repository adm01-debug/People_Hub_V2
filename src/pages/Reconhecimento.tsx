import { useMemo, useState } from "react";
import { Award, Heart, Plus, Send, Sparkles } from "lucide-react";
import { AppLayout } from "@/components/layout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { NativeSelect } from "@/components/ui/native-select";
import { useAuth } from "@/hooks/useAuth";
import {
  useRecognition,
  type RecognitionFilters,
} from "@/hooks/useRecognition";
import { RecognitionForm } from "@/components/recognition/RecognitionForm";
import { RecognitionCard } from "@/components/recognition/RecognitionCard";
import { RecognitionLeaderboard } from "@/components/recognition/RecognitionLeaderboard";
import { CompanyValuesPanel } from "@/components/recognition/CompanyValuesPanel";

/** Módulo de Reconhecimento: mural de elogios, ranking e valores da empresa. */
export default function Reconhecimento() {
  const { user, hasRole } = useAuth();
  const isAdmin = hasRole("admin");
  const currentUserId = user?.id ?? "";

  const [scope, setScope] = useState<RecognitionFilters["scope"]>("all");
  const [valueId, setValueId] = useState<string>("");
  const [formOpen, setFormOpen] = useState(false);

  const filters = useMemo<RecognitionFilters>(
    () => ({ scope, valueId: valueId || null }),
    [scope, valueId],
  );

  const {
    values,
    valuesLoading,
    feed,
    feedLoading,
    people,
    leaderboard,
    stats,
    sendRecognition,
    deleteRecognition,
    toggleReaction,
    upsertValue,
    deleteValue,
  } = useRecognition(filters);

  const kpis = [
    { label: "No mural", value: stats.total, icon: Sparkles },
    { label: "Recebidos por você", value: stats.received, icon: Heart },
    { label: "Enviados por você", value: stats.sent, icon: Send },
    { label: "Seus pontos", value: stats.points, icon: Award },
  ];

  return (
    <AppLayout>
      <div className="space-y-6">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Reconhecimento</h1>
            <p className="text-sm text-muted-foreground">
              Celebre conquistas do time com elogios ligados aos valores da empresa.
            </p>
          </div>
          <Button onClick={() => setFormOpen(true)}>
            <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
            Reconhecer alguém
          </Button>
        </header>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {kpis.map((kpi) => (
            <Card key={kpi.label}>
              <CardContent className="flex items-center gap-3 p-4">
                <kpi.icon className="h-5 w-5 text-primary" aria-hidden="true" />
                <div>
                  <p className="text-2xl font-bold text-foreground">{kpi.value}</p>
                  <p className="text-xs text-muted-foreground">{kpi.label}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Tabs defaultValue="mural">
          <TabsList>
            <TabsTrigger value="mural">Mural</TabsTrigger>
            <TabsTrigger value="valores">Valores</TabsTrigger>
          </TabsList>

          <TabsContent value="mural" className="mt-4">
            <div className="grid gap-4 lg:grid-cols-3">
              <div className="space-y-4 lg:col-span-2">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label htmlFor="filter-scope">Exibir</Label>
                    <NativeSelect
                      id="filter-scope"
                      value={scope}
                      onValueChange={(v) =>
                        setScope(v as RecognitionFilters["scope"])
                      }
                      options={[
                        { value: "all", label: "Todos" },
                        { value: "received", label: "Recebidos por mim" },
                        { value: "sent", label: "Enviados por mim" },
                      ]}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="filter-value">Valor</Label>
                    <NativeSelect
                      id="filter-value"
                      value={valueId}
                      onValueChange={setValueId}
                      placeholder="Todos os valores"
                      options={values.map((v) => ({ value: v.id, label: v.name }))}
                    />
                  </div>
                </div>

                {feedLoading ? (
                  <div className="space-y-3">
                    {[0, 1, 2].map((i) => (
                      <Skeleton key={i} className="h-32 w-full" />
                    ))}
                  </div>
                ) : feed.length === 0 ? (
                  <EmptyState
                    icon={Sparkles}
                    title="Nenhum reconhecimento por aqui"
                    description="Seja a primeira pessoa a reconhecer um colega."
                  />
                ) : (
                  <div className="space-y-3">
                    {feed.map((item) => (
                      <RecognitionCard
                        key={item.id}
                        recognition={item}
                        currentUserId={currentUserId}
                        canDelete={isAdmin || item.sender_id === currentUserId}
                        onToggleReaction={toggleReaction}
                        onDelete={deleteRecognition}
                      />
                    ))}
                  </div>
                )}
              </div>

              <div className="lg:col-span-1">
                <RecognitionLeaderboard entries={leaderboard} />
              </div>
            </div>
          </TabsContent>

          <TabsContent value="valores" className="mt-4">
            <CompanyValuesPanel
              values={values}
              loading={valuesLoading}
              canManage={isAdmin}
              onUpsert={upsertValue}
              onDelete={deleteValue}
            />
          </TabsContent>
        </Tabs>

        <RecognitionForm
          open={formOpen}
          onOpenChange={setFormOpen}
          people={people}
          values={values}
          currentUserId={currentUserId}
          onSubmit={sendRecognition}
        />
      </div>
    </AppLayout>
  );
}
