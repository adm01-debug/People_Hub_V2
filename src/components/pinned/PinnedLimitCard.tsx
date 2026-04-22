import { useEffect, useState } from "react";
import { Save, Settings2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import {
  usePinnedLimit,
  MIN_PINNED_LIMIT,
  MAX_PINNED_LIMIT,
} from "@/hooks/usePinnedLimit";
import { useAnnounce } from "@/hooks/useAnnounce";

interface PinnedLimitCardProps {
  /** Current count of pinned items, used to surface a warning when limit shrinks below it. */
  currentCount: number;
}

export function PinnedLimitCard({ currentCount }: PinnedLimitCardProps) {
  const { limit, setLimit, loading } = usePinnedLimit();
  const announce = useAnnounce();
  const [draft, setDraft] = useState<number>(limit);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(limit);
  }, [limit]);

  const dirty = draft !== limit;
  const overflow = currentCount > draft ? currentCount - draft : 0;

  const handleSave = async () => {
    if (draft < MIN_PINNED_LIMIT || draft > MAX_PINNED_LIMIT) {
      toast.error(`Limite deve estar entre ${MIN_PINNED_LIMIT} e ${MAX_PINNED_LIMIT}.`);
      return;
    }
    setSaving(true);
    try {
      await setLimit(draft);
      toast.success(`Limite atualizado para ${draft} fixados.`);
      announce(`Limite de fixados ajustado para ${draft}.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Não foi possível salvar o limite.";
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="shadow-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Settings2 className="h-5 w-5 text-primary" />
          Configurações de fixados
        </CardTitle>
        <CardDescription>
          Ajuste quantos itens podem ficar fixados no Cmd+K simultaneamente.
          Mínimo {MIN_PINNED_LIMIT}, máximo {MAX_PINNED_LIMIT}. Padrão: 10.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-3">
          <div className="flex items-end gap-3">
            <div className="flex-1 space-y-2">
              <Label htmlFor="pinned-limit-slider" className="text-xs text-muted-foreground">
                Limite máximo de itens fixados
              </Label>
              <Slider
                id="pinned-limit-slider"
                min={MIN_PINNED_LIMIT}
                max={MAX_PINNED_LIMIT}
                step={1}
                value={[draft]}
                onValueChange={(vals) => setDraft(vals[0] ?? draft)}
                disabled={loading || saving}
                aria-label="Ajustar limite de itens fixados"
              />
            </div>
            <Input
              type="number"
              min={MIN_PINNED_LIMIT}
              max={MAX_PINNED_LIMIT}
              value={draft}
              onChange={(e) => {
                const n = Number.parseInt(e.target.value, 10);
                if (!Number.isFinite(n)) return;
                setDraft(Math.max(MIN_PINNED_LIMIT, Math.min(MAX_PINNED_LIMIT, n)));
              }}
              disabled={loading || saving}
              className="w-20"
              aria-label="Valor numérico do limite de itens fixados"
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">
              Atual: <span className="font-medium">{limit}</span>
              {dirty && (
                <span className="ml-1">
                  · novo: <span className="font-medium text-primary">{draft}</span>
                </span>
              )}
            </p>
            <Button
              type="button"
              size="sm"
              onClick={handleSave}
              disabled={!dirty || saving || loading}
              className="gap-2"
            >
              <Save className="h-4 w-4" />
              {saving ? "Salvando…" : "Salvar"}
            </Button>
          </div>
        </div>

        {overflow > 0 && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-xs text-warning-foreground"
          >
            Você tem <strong>{currentCount}</strong> fixados; com o novo limite de{" "}
            <strong>{draft}</strong>, novos itens só poderão ser adicionados após desafixar{" "}
            <strong>{overflow}</strong>. Nenhum item será removido automaticamente.
          </div>
        )}
      </CardContent>
    </Card>
  );
}
