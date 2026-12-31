import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { AlertTriangle, Clock, Coffee, Sun, ShieldAlert, Scale } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useShiftConfig } from "@/hooks/ponto/useShiftConfig";
import { toast } from "@/hooks/use-toast";

/**
 * Card de configuração de turno: leitura para colaboradores, edição para admins.
 * Admins editam a configuração global (user_id NULL) que serve como fallback
 * para todos os usuários sem override específico.
 */
export function ShiftConfigCard() {
  const { hasRole, user } = useAuth();
  const isAdmin = hasRole("admin");
  const { config, loading, error, saving, save, refetch } = useShiftConfig(user?.id);
  const [draft, setDraft] = useState({
    startTime: "",
    endTime: "",
    workHours: 8,
    breakMinutes: 60,
    allowOvertime: true,
    requirePhoto: false,
    compensationWindowDays: 180,
    maxPositiveHours: 40,
    maxNegativeHours: 20,
  });

  useEffect(() => {
    if (!config) return;
    setDraft({
      startTime: config.startTime ?? "",
      endTime: config.endTime ?? "",
      workHours: Math.round((config.workMinutesPerDay / 60) * 100) / 100,
      breakMinutes: config.breakMinutes,
      allowOvertime: config.allowOvertime,
      requirePhoto: config.requirePhoto,
      compensationWindowDays: config.compensationWindowDays,
      maxPositiveHours: config.maxPositiveHours,
      maxNegativeHours: config.maxNegativeHours,
    });
  }, [config]);

  async function handleSave() {
    const res = await save({
      startTime: draft.startTime || null,
      endTime: draft.endTime || null,
      workMinutesPerDay: Math.max(60, Math.round(draft.workHours * 60)),
      breakMinutes: Math.max(0, Math.round(draft.breakMinutes)),
      allowOvertime: draft.allowOvertime,
      requirePhoto: draft.requirePhoto,
      compensationWindowDays: Math.max(1, Math.round(draft.compensationWindowDays)),
      maxPositiveHours: Math.max(0, Math.round(draft.maxPositiveHours)),
      maxNegativeHours: Math.max(0, Math.round(draft.maxNegativeHours)),
    });
    if (res.ok) {
      toast({ title: "Configuração salva", description: "Turno padrão atualizado com sucesso." });
    } else {
      toast({ title: "Erro ao salvar", description: res.error ?? "Falha desconhecida.", variant: "destructive" });
    }
  }

  return (
    <Card>
      <CardHeader className="border-b bg-muted/30">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10 text-primary border border-primary/20">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <CardTitle>Turno & Escala</CardTitle>
              <CardDescription>
                Horário padrão, meta diária e regras de intervalo aplicadas à sua jornada.
              </CardDescription>
            </div>
          </div>
          {isAdmin ? (
            <Badge variant="outline" className="border-primary/40 text-primary">Modo admin</Badge>
          ) : config?.userId ? (
            <Badge variant="outline">Personalizado</Badge>
          ) : (
            <Badge variant="outline">Padrão da empresa</Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="pt-6">
        {error && (
          <div
            role="alert"
            className="mb-6 flex items-start gap-3 rounded-xl border border-destructive/40 bg-destructive/5 p-4"
          >
            <AlertTriangle className="w-4 h-4 mt-0.5 text-destructive shrink-0" aria-hidden="true" />
            <div className="flex-1">
              <p className="text-sm font-semibold">Não foi possível carregar a configuração do ponto</p>
              <p className="text-xs text-muted-foreground mt-1">
                Enquanto isso, o sistema aplica a regra mais restritiva: sem horas extras e com foto
                obrigatória. Nenhuma permissão é presumida.
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              Tentar de novo
            </Button>
          </div>
        )}
        {loading ? (
          <p className="text-sm text-muted-foreground">Carregando configuração…</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="start-time" className="flex items-center gap-2">
                <Sun className="w-4 h-4 text-warning" /> Início do turno
              </Label>
              <Input
                id="start-time"
                type="time"
                value={draft.startTime}
                disabled={!isAdmin}
                onChange={(e) => setDraft((d) => ({ ...d, startTime: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="end-time" className="flex items-center gap-2">
                <Sun className="w-4 h-4 text-warning" /> Fim do turno
              </Label>
              <Input
                id="end-time"
                type="time"
                value={draft.endTime}
                disabled={!isAdmin}
                onChange={(e) => setDraft((d) => ({ ...d, endTime: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="work-hours">Jornada diária (horas)</Label>
              <Input
                id="work-hours"
                type="number"
                min={1}
                max={12}
                step={0.5}
                value={draft.workHours}
                disabled={!isAdmin}
                onChange={(e) => setDraft((d) => ({ ...d, workHours: Number(e.target.value) || 0 }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="break-min" className="flex items-center gap-2">
                <Coffee className="w-4 h-4 text-warning" /> Intervalo (minutos)
              </Label>
              <Input
                id="break-min"
                type="number"
                min={0}
                max={240}
                step={5}
                value={draft.breakMinutes}
                disabled={!isAdmin}
                onChange={(e) => setDraft((d) => ({ ...d, breakMinutes: Number(e.target.value) || 0 }))}
              />
            </div>
            <div className="flex items-center justify-between p-4 border rounded-xl">
              <div>
                <p className="font-semibold text-sm">Permitir horas extras</p>
                <p className="text-xs text-muted-foreground">Aceita jornada além da meta diária.</p>
              </div>
              <Switch
                checked={draft.allowOvertime}
                disabled={!isAdmin}
                onCheckedChange={(v) => setDraft((d) => ({ ...d, allowOvertime: v }))}
              />
            </div>
            <div className="flex items-center justify-between p-4 border rounded-xl">
              <div>
                <p className="font-semibold text-sm">Foto obrigatória</p>
                <p className="text-xs text-muted-foreground">Exige selfie ao bater ponto.</p>
              </div>
              <Switch
                checked={draft.requirePhoto}
                disabled={!isAdmin}
                onCheckedChange={(v) => setDraft((d) => ({ ...d, requirePhoto: v }))}
              />
            </div>
          </div>
        )}

        {!loading && (
          <div className="mt-8 pt-6 border-t">
            <div className="flex items-center gap-2 mb-4">
              <Scale className="w-4 h-4 text-primary" aria-hidden="true" />
              <h3 className="font-semibold text-sm">Regras de compensação (banco de horas)</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="comp-window">Janela (dias)</Label>
                <Input
                  id="comp-window"
                  type="number"
                  min={1}
                  max={365}
                  step={1}
                  value={draft.compensationWindowDays}
                  disabled={!isAdmin}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, compensationWindowDays: Number(e.target.value) || 0 }))
                  }
                />
                <p className="text-xs text-muted-foreground">
                  Padrão CLT: 180 dias (acordo individual).
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="comp-max-pos">Teto horas extras (h)</Label>
                <Input
                  id="comp-max-pos"
                  type="number"
                  min={0}
                  max={500}
                  step={1}
                  value={draft.maxPositiveHours}
                  disabled={!isAdmin}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, maxPositiveHours: Number(e.target.value) || 0 }))
                  }
                />
                <p className="text-xs text-muted-foreground">
                  Acúmulo máximo positivo permitido no banco.
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="comp-max-neg">Teto débito (h)</Label>
                <Input
                  id="comp-max-neg"
                  type="number"
                  min={0}
                  max={500}
                  step={1}
                  value={draft.maxNegativeHours}
                  disabled={!isAdmin}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, maxNegativeHours: Number(e.target.value) || 0 }))
                  }
                />
                <p className="text-xs text-muted-foreground">
                  Débito máximo tolerado antes de ação.
                </p>
              </div>
            </div>
          </div>
        )}


        {isAdmin && !loading && (
          <div className="mt-6 flex items-center justify-end gap-3">
            <Button onClick={handleSave} disabled={saving}>
              {saving ? "Salvando…" : "Salvar configuração"}
            </Button>
          </div>
        )}
        {!isAdmin && (
          <p className="mt-6 text-xs text-muted-foreground flex items-center gap-2">
            <ShieldAlert className="w-3 h-3" /> Somente administradores podem alterar essa configuração.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
