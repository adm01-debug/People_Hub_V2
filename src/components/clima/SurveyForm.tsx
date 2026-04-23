import { useEffect, useState } from "react";
import { dateFromDb, dateToDb } from "@/lib/dates";
import { compareSurveyDates } from "@/lib/surveyDates";
import { logger } from "@/lib/logger";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { DatePicker } from "@/components/ui/date-picker";

interface SurveySeed {
  id: string;
  name: string;
  description: string | null;
  start_date: string;
  end_date: string;
  is_anonymous: boolean;
}

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  /**
   * Quando presente, o formulário entra em modo "edição": prefilla os
   * campos com a pesquisa salva e roda `compareSurveyDates` no abrir
   * pra detectar drift de fuso entre o que está no banco e o que o
   * `parseLocalDate`/`toLocalDateString` recalculam. Drift é logado via
   * `logger.warn` (sem bloquear o usuário) e fica visível no console
   * pra investigação.
   */
  survey?: SurveySeed | null;
  onSubmit: (data: {
    name: string;
    description?: string;
    start_date: string;
    end_date: string;
    is_anonymous: boolean;
  }) => Promise<unknown>;
  onUpdate?: (
    id: string,
    data: {
      name: string;
      description?: string;
      start_date: string;
      end_date: string;
      is_anonymous: boolean;
    },
  ) => Promise<unknown>;
}

export function SurveyForm({ open, onOpenChange, onSubmit, onUpdate, survey }: Props) {
  const isEdit = !!survey;
  const today = new Date();
  const in30 = new Date(Date.now() + 30 * 86400000);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [startDate, setStartDate] = useState<Date | undefined>(today);
  const [endDate, setEndDate] = useState<Date | undefined>(in30);
  const [isAnon, setIsAnon] = useState(true);
  const [saving, setSaving] = useState(false);
  // Marca quando o seed do banco trouxe data calendarialmente inválida
  // (ex.: corrupção/migração). parseLocalDate retorna null nesses casos;
  // a UI bloqueia o submit até o usuário escolher uma data válida.
  const [seedInvalid, setSeedInvalid] = useState<{ start: boolean; end: boolean }>({
    start: false,
    end: false,
  });

  // Carrega o seed quando abrir em modo edição. Roda a checagem de drift
  // de datas (silenciosa: só logger.warn) imediatamente após o parse —
  // antes do usuário interagir — pra capturar regressões em
  // parseLocalDate/toLocalDateString sem assustar o usuário.
  useEffect(() => {
    if (!open) return;
    if (survey) {
      setName(survey.name ?? "");
      setDescription(survey.description ?? "");
      // Carga única via dateFromDb — garante que a string YYYY-MM-DD do
      // Postgres vire um Date local à meia-noite, sem shift de fuso.
      // dateFromDb retorna undefined quando parseLocalDate rejeita a
      // string (ex.: "2099-02-30", "2024-02-29" não-bissexto).
      const parsedStart = dateFromDb(survey.start_date);
      const parsedEnd = dateFromDb(survey.end_date);
      setStartDate(parsedStart);
      setEndDate(parsedEnd);
      setIsAnon(!!survey.is_anonymous);
      setSeedInvalid({
        start: !!survey.start_date && !parsedStart,
        end: !!survey.end_date && !parsedEnd,
      });

      const validation = compareSurveyDates(
        { start_date: survey.start_date, end_date: survey.end_date },
        { startDate: parsedStart, endDate: parsedEnd },
      );
      if (!validation.ok) {
        logger.warn(
          "[clima] survey date drift on edit open — round-trip não bateu",
          {
            surveyId: survey.id,
            diffs: validation.diffs,
          },
        );
      }
    } else {
      // Modo criação: zera o estado.
      setName("");
      setDescription("");
      setStartDate(today);
      setEndDate(in30);
      setIsAnon(true);
      setSeedInvalid({ start: false, end: false });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, survey?.id]);

  const dateRangeInvalid = !!(startDate && endDate && endDate < startDate);
  // Qualquer data ausente OU seed corrompido bloqueia o submit. Mantemos
  // os dois sinais separados pra UI poder mostrar mensagens distintas
  // (range inválido vs. data corrompida vinda do banco).
  const startInvalid = seedInvalid.start || !startDate;
  const endInvalid = seedInvalid.end || !endDate;
  const formInvalid = startInvalid || endInvalid || dateRangeInvalid;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || formInvalid) return;
    setSaving(true);
    // Save via dateToDb — única conversão Date → string YYYY-MM-DD,
    // ancorada no dia LOCAL do usuário (mesmo helper usado em todo o app).
    const payload = {
      name: name.trim(),
      description: description.trim() || undefined,
      start_date: dateToDb(startDate)!,
      end_date: dateToDb(endDate)!,
      is_anonymous: isAnon,
    };
    const res = isEdit && survey && onUpdate
      ? await onUpdate(survey.id, payload)
      : await onSubmit(payload);
    setSaving(false);
    if (res) {
      if (!isEdit) {
        setName("");
        setDescription("");
      }
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Editar pesquisa" : "Nova pesquisa de clima"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Ajuste os dados da pesquisa. As datas são preservadas no fuso local."
              : "Crie um rascunho. Adicione perguntas e ative quando estiver pronto."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Nome</Label>
            <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Pesquisa de Clima Q1 2026" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="desc">Descrição</Label>
            <Textarea id="desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Contexto e objetivos da pesquisa" rows={3} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="start">Início</Label>
              <DatePicker
                id="start"
                value={startDate}
                onChange={(d) => {
                  setStartDate(d);
                  if (seedInvalid.start) setSeedInvalid((s) => ({ ...s, start: false }));
                }}
                placeholder="Data de início"
                aria-invalid={seedInvalid.start}
                aria-describedby={seedInvalid.start ? "survey-start-error" : undefined}
              />
              {seedInvalid.start && (
                <p id="survey-start-error" role="alert" className="text-xs text-destructive">
                  Data de início inválida no banco. Selecione uma nova data para continuar.
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="end">Término</Label>
              <DatePicker
                id="end"
                value={endDate}
                onChange={(d) => {
                  setEndDate(d);
                  if (seedInvalid.end) setSeedInvalid((s) => ({ ...s, end: false }));
                }}
                placeholder="Data de término"
                disabledDates={startDate ? (d) => d < startDate : undefined}
                aria-invalid={dateRangeInvalid || seedInvalid.end}
                aria-describedby={(seedInvalid.end || dateRangeInvalid) ? "survey-end-error" : undefined}
              />
              {seedInvalid.end ? (
                <p id="survey-end-error" role="alert" className="text-xs text-destructive">
                  Data de término inválida no banco. Selecione uma nova data para continuar.
                </p>
              ) : dateRangeInvalid ? (
                <p id="survey-end-error" role="alert" className="text-xs text-destructive">
                  A data de término deve ser igual ou posterior ao início.
                </p>
              ) : null}
            </div>
          </div>
          <div className="flex items-center justify-between rounded-lg border p-3">
            <div>
              <Label htmlFor="anon" className="text-sm font-medium">Respostas anônimas</Label>
              <p className="text-xs text-muted-foreground">Aumenta engajamento e sinceridade</p>
            </div>
            <Switch id="anon" checked={isAnon} onCheckedChange={setIsAnon} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="submit" disabled={saving || formInvalid}>
              {saving ? (isEdit ? "Salvando..." : "Criando...") : isEdit ? "Salvar alterações" : "Criar rascunho"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
