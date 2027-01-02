import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/native-select";
import { READINESS_OPTIONS, RISK_OPTIONS } from "./labels";
import {
  SUCCESSION_TEXT_LIMIT_MESSAGE,
  SUCCESSION_TEXT_MAX,
  type PersonOption,
  type Readiness,
  type RiskLevel,
  type SuccessionCandidate,
  type SuccessionCandidateInput,
} from "@/hooks/useSuccession";

interface Props {
  planId: string;
  candidate?: SuccessionCandidate | null;
  people: PersonOption[];
  /** Ids já mapeados no plano (evita violar a unicidade plano+pessoa). */
  takenIds: string[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (
    planId: string,
    input: SuccessionCandidateInput,
    id?: string,
  ) => Promise<boolean>;
}

/** Cadastro de um sucessor com prontidão e risco/impacto de perda. */
export function SuccessionCandidateForm({
  planId,
  candidate,
  people,
  takenIds,
  open,
  onOpenChange,
  onSave,
}: Props) {
  const [userId, setUserId] = useState("");
  const [readiness, setReadiness] = useState<Readiness>("developing");
  const [riskOfLoss, setRiskOfLoss] = useState<RiskLevel>("low");
  const [impactOfLoss, setImpactOfLoss] = useState<RiskLevel>("medium");
  const [strengths, setStrengths] = useState("");
  const [gaps, setGaps] = useState("");
  const [position, setPosition] = useState("0");
  const [saving, setSaving] = useState(false);
  const [tooLong, setTooLong] = useState<{ strengths?: boolean; gaps?: boolean }>({});

  useEffect(() => {
    if (!open) return;
    setUserId(candidate?.user_id ?? "");
    setReadiness(candidate?.readiness ?? "developing");
    setRiskOfLoss(candidate?.risk_of_loss ?? "low");
    setImpactOfLoss(candidate?.impact_of_loss ?? "medium");
    setStrengths(candidate?.strengths ?? "");
    setGaps(candidate?.gaps ?? "");
    setPosition(String(candidate?.position ?? 0));
    setTooLong({});
  }, [open, candidate]);

  const available = people.filter(
    (p) => p.id === candidate?.user_id || !takenIds.includes(p.id),
  );

  const handleSave = async () => {
    if (saving || !userId) return;
    const invalid = {
      strengths: strengths.trim().length > SUCCESSION_TEXT_MAX,
      gaps: gaps.trim().length > SUCCESSION_TEXT_MAX,
    };
    if (invalid.strengths || invalid.gaps) {
      setTooLong(invalid);
      return;
    }
    setTooLong({});
    setSaving(true);
    try {
      const ok = await onSave(
        planId,
        {
          user_id: userId,
          readiness,
          risk_of_loss: riskOfLoss,
          impact_of_loss: impactOfLoss,
          strengths: strengths.trim() || null,
          gaps: gaps.trim() || null,
          position: Number.isFinite(Number(position)) ? Number(position) : 0,
        },
        candidate?.id,
      );
      if (ok) onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{candidate ? "Editar sucessor" : "Adicionar sucessor"}</DialogTitle>
          <DialogDescription>
            Avalie prontidão, riscos e lacunas de desenvolvimento.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="sc-user">Pessoa</Label>
            <NativeSelect
              id="sc-user"
              value={userId}
              onValueChange={setUserId}
              disabled={!!candidate}
              placeholder="Selecione uma pessoa"
              options={available.map((p) => ({ value: p.id, label: p.full_name }))}
              aria-required="true"
              aria-invalid={!userId}
              aria-describedby="sc-user-help"
            />
            <p id="sc-user-help" className={!userId ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>
              {!userId
                ? "Selecione a pessoa para salvar."
                : available.length === 0
                  ? "Todos os colaboradores disponíveis já foram mapeados neste plano."
                  : `${available.length} pessoa(s) disponível(is) para este plano.`}
            </p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sc-readiness">Prontidão</Label>
            <NativeSelect
              id="sc-readiness"
              value={readiness}
              onValueChange={(v) => setReadiness(v as Readiness)}
              options={READINESS_OPTIONS}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="sc-risk">Risco de perda</Label>
              <NativeSelect
                id="sc-risk"
                value={riskOfLoss}
                onValueChange={(v) => setRiskOfLoss(v as RiskLevel)}
                options={RISK_OPTIONS}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sc-impact">Impacto da perda</Label>
              <NativeSelect
                id="sc-impact"
                value={impactOfLoss}
                onValueChange={(v) => setImpactOfLoss(v as RiskLevel)}
                options={RISK_OPTIONS}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sc-strengths">Pontos fortes</Label>
            <Textarea
              id="sc-strengths"
              rows={2}
              value={strengths}
              onChange={(e) => {
                setStrengths(e.target.value);
                setTooLong((prev) => ({ ...prev, strengths: false }));
              }}
              maxLength={SUCCESSION_TEXT_MAX}
              aria-invalid={tooLong.strengths || undefined}
              aria-describedby={tooLong.strengths ? "sc-strengths-error" : "sc-strengths-help"}
            />
            <p
              id={tooLong.strengths ? "sc-strengths-error" : "sc-strengths-help"}
              role={tooLong.strengths ? "alert" : undefined}
              className={
                tooLong.strengths ? "text-xs text-destructive" : "text-xs text-muted-foreground"
              }
            >
              {tooLong.strengths
                ? SUCCESSION_TEXT_LIMIT_MESSAGE
                : `${strengths.trim().length}/${SUCCESSION_TEXT_MAX} caracteres`}
            </p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sc-gaps">Lacunas de desenvolvimento</Label>
            <Textarea
              id="sc-gaps"
              rows={2}
              value={gaps}
              onChange={(e) => {
                setGaps(e.target.value);
                setTooLong((prev) => ({ ...prev, gaps: false }));
              }}
              maxLength={SUCCESSION_TEXT_MAX}
              aria-invalid={tooLong.gaps || undefined}
              aria-describedby={tooLong.gaps ? "sc-gaps-error" : "sc-gaps-help"}
            />
            <p
              id={tooLong.gaps ? "sc-gaps-error" : "sc-gaps-help"}
              role={tooLong.gaps ? "alert" : undefined}
              className={
                tooLong.gaps ? "text-xs text-destructive" : "text-xs text-muted-foreground"
              }
            >
              {tooLong.gaps
                ? SUCCESSION_TEXT_LIMIT_MESSAGE
                : `${gaps.trim().length}/${SUCCESSION_TEXT_MAX} caracteres`}
            </p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sc-position">Ordem de prioridade</Label>
            <Input
              id="sc-position"
              type="number"
              min={0}
              value={position}
              onChange={(e) => setPosition(e.target.value)}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={handleSave} disabled={saving || !userId}>
            {saving ? "Salvando…" : "Salvar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
