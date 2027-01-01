import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { useAnnounceError, useAnnounceSuccess } from "@/hooks/useAnnounce";
import { Flag, RefreshCw } from "lucide-react";
import { AppLayout } from "@/components/layout";

interface FeatureFlag {
  id: string;
  key: string;
  description: string | null;
  enabled: boolean;
  rollout_percentage: number;
  updated_at: string;
}

const QUERY_KEY = ["admin-feature-flags"] as const;
// Chave consumida por `useFeatureFlag` — invalidamos para refletir na UI dos usuários.
const HOOK_QUERY_KEY = ["feature-flags"] as const;

export default function AdminFeatureFlags() {
  const qc = useQueryClient();
  const announceSuccess = useAnnounceSuccess();
  const announceError = useAnnounceError();
  const [rolloutDraft, setRolloutDraft] = useState<Record<string, string>>({});

  const { data: flags = [], isLoading, isError, error } = useQuery({
    queryKey: QUERY_KEY,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("feature_flags")
        .select("id, key, description, enabled, rollout_percentage, updated_at")
        .order("key");
      if (error) throw error;
      return ( data ?? [] ) as FeatureFlag[];
    },
  });

  const invalidateAll = () => {
    qc.invalidateQueries({ queryKey: QUERY_KEY });
    qc.invalidateQueries({ queryKey: HOOK_QUERY_KEY });
  };

  const toggleMut = useMutation({
    mutationFn: async ({ id, enabled }: { id: string; enabled: boolean }) => {
      const { error } = await supabase.from("feature_flags").update({ enabled }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: (_d, v) => {
      toast.success(v.enabled ? "Funcionalidade ativada" : "Funcionalidade desativada");
      announceSuccess(v.enabled ? "Funcionalidade ativada" : "Funcionalidade desativada");
      invalidateAll();
    },
    onError: (e: Error) => {
      toast.error(e.message);
      announceError("Erro ao alterar funcionalidade");
    },
  });

  const rolloutMut = useMutation({
    mutationFn: async ({ id, rollout }: { id: string; rollout: number }) => {
      const { error } = await supabase
        .from("feature_flags")
        .update({ rollout_percentage: rollout })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Percentual de liberação atualizado");
      announceSuccess("Percentual de liberação atualizado");
      invalidateAll();
    },
    onError: (e: Error) => {
      toast.error(e.message);
      announceError("Erro ao atualizar percentual de liberação");
    },
  });

  const commitRollout = (flag: FeatureFlag) => {
    const raw = rolloutDraft[flag.id];
    if (raw === undefined) return;
    const parsed = Number(raw);
    if (!Number.isInteger(parsed) || parsed < 0 || parsed > 100) {
      toast.error("O percentual deve ser um número inteiro entre 0 e 100");
      announceError("O percentual deve ser um número inteiro entre 0 e 100");
      return;
    }
    if (parsed === flag.rollout_percentage) {
      setRolloutDraft((d) => {
        const next = { ...d };
        delete next[flag.id];
        return next;
      });
      return;
    }
    rolloutMut.mutate({ id: flag.id, rollout: parsed });
  };

  return (
    <AppLayout>
      <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Funcionalidades</h1>
          <p className="text-muted-foreground text-sm">
            Interruptores de liberação progressiva. O percentual define quantos usuários recebem a
            funcionalidade — a escolha é determinística por usuário.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            invalidateAll();
            toast.success("Atualizado");
            announceSuccess("Atualizado");
          }}
        >
          <RefreshCw className="mr-2 h-4 w-4" /> Atualizar
        </Button>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Flag className="h-5 w-5" />
              Feature flags
            </CardTitle>
            <CardDescription>Alterações valem imediatamente para todos os usuários.</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-muted-foreground text-sm">Carregando...</p>
          ) : isError ? (
            <p className="text-destructive text-sm">
              Não foi possível carregar as funcionalidades: {(error as Error)?.message}
            </p>
          ) : flags.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              Nenhuma funcionalidade cadastrada. Crie registros em <code>feature_flags</code> para
              controlá-las por aqui.
            </p>
          ) : (
            <div className="space-y-2">
              {flags.map((flag) => {
                const draft = rolloutDraft[flag.id] ?? String(flag.rollout_percentage);
                return (
                  <div
                    key={flag.id}
                    className="flex flex-col gap-3 rounded-md border p-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium">{flag.key}</span>
                        <Badge variant={flag.enabled ? "default" : "secondary"}>
                          {flag.enabled ? "ativa" : "inativa"}
                        </Badge>
                        <Badge variant="outline">{flag.rollout_percentage}%</Badge>
                      </div>
                      <div className="text-muted-foreground text-xs">
                        {flag.description ?? "Sem descrição"} · atualizada em{" "}
                        {new Date(flag.updated_at).toLocaleString()}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-2">
                        <label
                          htmlFor={`rollout-${flag.id}`}
                          className="text-muted-foreground text-xs"
                        >
                          Liberação
                        </label>
                        <Input
                          id={`rollout-${flag.id}`}
                          type="number"
                          min={0}
                          max={100}
                          step={1}
                          className="h-8 w-20"
                          value={draft}
                          onChange={(e) =>
                            setRolloutDraft((d) => ({ ...d, [flag.id]: e.target.value }))
                          }
                          onBlur={() => commitRollout(flag)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") commitRollout(flag);
                          }}
                        />
                      </div>
                      <Switch
                        checked={flag.enabled}
                        aria-label={`Ativar ${flag.key}`}
                        onCheckedChange={(checked) =>
                          toggleMut.mutate({ id: flag.id, enabled: checked })
                        }
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
      </div>
    </AppLayout>
  );
}
