import { useEffect, useMemo, useState } from "react";
import { Shield, RotateCcw } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { useSecurityAlertSettings } from "@/hooks/useSecurityAlertSettings";

const DEFAULTS = { threshold: 5, windowMinutes: 10, cooldownMinutes: 30 };

const RANGES = {
  threshold: { min: 2, max: 100 },
  windowMinutes: { min: 1, max: 1440 },
  cooldownMinutes: { min: 0, max: 1440 },
};

function validate(values: typeof DEFAULTS): Partial<Record<keyof typeof DEFAULTS, string>> {
  const errs: Partial<Record<keyof typeof DEFAULTS, string>> = {};
  if (
    !Number.isInteger(values.threshold) ||
    values.threshold < RANGES.threshold.min ||
    values.threshold > RANGES.threshold.max
  ) {
    errs.threshold = `Valor entre ${RANGES.threshold.min} e ${RANGES.threshold.max}.`;
  }
  if (
    !Number.isInteger(values.windowMinutes) ||
    values.windowMinutes < RANGES.windowMinutes.min ||
    values.windowMinutes > RANGES.windowMinutes.max
  ) {
    errs.windowMinutes = `Valor entre ${RANGES.windowMinutes.min} e ${RANGES.windowMinutes.max}.`;
  }
  if (
    !Number.isInteger(values.cooldownMinutes) ||
    values.cooldownMinutes < RANGES.cooldownMinutes.min ||
    values.cooldownMinutes > RANGES.cooldownMinutes.max
  ) {
    errs.cooldownMinutes = `Valor entre ${RANGES.cooldownMinutes.min} e ${RANGES.cooldownMinutes.max}.`;
  }
  return errs;
}

function formatDateTime(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export function SecurityAlertSettingsCard() {
  const { settings, loading, saving, error, save } = useSecurityAlertSettings();
  const [values, setValues] = useState(DEFAULTS);

  useEffect(() => {
    if (settings) {
      setValues({
        threshold: settings.threshold,
        windowMinutes: settings.window_minutes,
        cooldownMinutes: settings.cooldown_minutes,
      });
    }
  }, [settings]);

  const errs = useMemo(() => validate(values), [values]);
  const isValid = Object.keys(errs).length === 0;
  const isDirty = settings
    ? values.threshold !== settings.threshold ||
      values.windowMinutes !== settings.window_minutes ||
      values.cooldownMinutes !== settings.cooldown_minutes
    : false;

  const handleSave = async () => {
    if (!isValid || !isDirty) return;
    await save(values);
  };

  const handleRestore = () => setValues(DEFAULTS);

  return (
    <Card className="shadow-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="h-5 w-5" />
          Configuração do alerta de burst
        </CardTitle>
        <CardDescription>
          Define quando notificar admins sobre atividade sensível anômala (mudanças de papel,
          deleção de feedback, alteração de perfil por terceiros).
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="alert-threshold">Limiar de ações</Label>
              <Input
                id="alert-threshold"
                type="number"
                min={RANGES.threshold.min}
                max={RANGES.threshold.max}
                value={values.threshold}
                onChange={(e) =>
                  setValues((v) => ({ ...v, threshold: Number(e.target.value) }))
                }
                aria-invalid={!!errs.threshold}
                aria-describedby="alert-threshold-help"
              />
              <p id="alert-threshold-help" className="text-xs text-muted-foreground">
                Mínimo de ações sensíveis para disparar.
              </p>
              {errs.threshold && (
                <p className="text-xs text-destructive">{errs.threshold}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="alert-window">Janela (minutos)</Label>
              <Input
                id="alert-window"
                type="number"
                min={RANGES.windowMinutes.min}
                max={RANGES.windowMinutes.max}
                value={values.windowMinutes}
                onChange={(e) =>
                  setValues((v) => ({ ...v, windowMinutes: Number(e.target.value) }))
                }
                aria-invalid={!!errs.windowMinutes}
                aria-describedby="alert-window-help"
              />
              <p id="alert-window-help" className="text-xs text-muted-foreground">
                Período em que as ações são contadas.
              </p>
              {errs.windowMinutes && (
                <p className="text-xs text-destructive">{errs.windowMinutes}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="alert-cooldown">Cooldown (minutos)</Label>
              <Input
                id="alert-cooldown"
                type="number"
                min={RANGES.cooldownMinutes.min}
                max={RANGES.cooldownMinutes.max}
                value={values.cooldownMinutes}
                onChange={(e) =>
                  setValues((v) => ({ ...v, cooldownMinutes: Number(e.target.value) }))
                }
                aria-invalid={!!errs.cooldownMinutes}
                aria-describedby="alert-cooldown-help"
              />
              <p id="alert-cooldown-help" className="text-xs text-muted-foreground">
                Tempo mínimo antes de novo alerta para o mesmo ator.
              </p>
              {errs.cooldownMinutes && (
                <p className="text-xs text-destructive">{errs.cooldownMinutes}</p>
              )}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <div className="text-xs text-muted-foreground">
            {settings?.updated_at && (
              <>
                Última atualização: {formatDateTime(settings.updated_at)}
                {settings.updated_by_email && ` por ${settings.updated_by_name ?? settings.updated_by_email}`}
              </>
            )}
          </div>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleRestore}
              disabled={loading || saving}
            >
              <RotateCcw className="h-4 w-4 mr-1" />
              Restaurar padrões
            </Button>
            <Button
              type="button"
              onClick={handleSave}
              disabled={!isValid || !isDirty || loading || saving}
            >
              {saving ? "Salvando…" : "Salvar"}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
