import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { dateFromDb, dateToDb } from "@/lib/dates";
import { compareSurveyDates } from "@/lib/surveyDates";
import { logger } from "@/lib/logger";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { NativeSelect } from "@/components/ui/native-select";
import { DatePicker } from "@/components/ui/date-picker";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";

const surveyFormSchema = z.object({
  name: z.string().min(3, "O título deve ter pelo menos 3 caracteres"),
  description: z.string().optional(),
  start_date: z.date({ required_error: "Data de início é obrigatória" }),
  end_date: z.date({ required_error: "Data de término é obrigatória" }),
  is_anonymous: z.boolean().default(true),
  survey_kind: z.enum(["full", "pulse"]).default("full"),
  recurrence: z.enum(["none", "weekly", "biweekly", "monthly"]).default("none"),
  sample_percent: z.coerce
    .number({ invalid_type_error: "Informe um percentual entre 1 e 100" })
    .int("Use um número inteiro")
    .min(1, "Mínimo de 1%")
    .max(100, "Máximo de 100%")
    .default(100),
  auto_recur: z.boolean().default(false),
}).refine((data) => data.end_date >= data.start_date, {
  message: "A data de término deve ser igual ou posterior ao início.",
  path: ["end_date"],
});


type SurveyFormValues = z.infer<typeof surveyFormSchema>;

interface SurveySeed {
  id: string;
  name: string;
  description: string | null;
  start_date: string;
  end_date: string;
  is_anonymous: boolean;
  survey_kind?: string | null;
  recurrence?: string | null;
  sample_percent?: number | null;
  auto_recur?: boolean | null;
}

interface SurveyPayload {
  name: string;
  description?: string;
  start_date: string;
  end_date: string;
  is_anonymous: boolean;
  survey_kind?: "full" | "pulse";
  recurrence?: "none" | "weekly" | "biweekly" | "monthly";
  sample_percent?: number;
  auto_recur?: boolean;
}

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  survey?: SurveySeed | null;
  onSubmit: (data: SurveyPayload) => Promise<unknown>;
  onUpdate?: (id: string, data: SurveyPayload) => Promise<unknown>;
}

export function SurveyForm({ open, onOpenChange, onSubmit, onUpdate, survey }: Props) {
  const isEdit = !!survey;
  const [saving, setSaving] = useState(false);
  const [seedInvalid, setSeedInvalid] = useState<{ start: boolean; end: boolean }>({
    start: false,
    end: false,
  });

  const form = useForm<SurveyFormValues>({
    resolver: zodResolver(surveyFormSchema),
    defaultValues: {
      name: "",
      description: "",
      start_date: new Date(), // allow-raw-date-parsing
      end_date: new Date(Date.now() + 30 * 86400000), // allow-raw-date-parsing
      is_anonymous: true,
      survey_kind: "full",
      recurrence: "none",
      sample_percent: 100,
      auto_recur: false,
    },
  });

  // Campos de pulso só têm sentido quando o tipo é "pulse".
  const kind = form.watch("survey_kind");
  const recurrence = form.watch("recurrence");
  const isPulse = kind === "pulse";
  const canAutoRecur = isPulse && recurrence !== "none";

  useEffect(() => {
    if (!open) return;
    if (survey) {
      const parsedStart = dateFromDb(survey.start_date);
      const parsedEnd = dateFromDb(survey.end_date);
      
      form.reset({
        name: survey.name ?? "",
        description: survey.description ?? "",
        start_date: parsedStart || new Date(), // allow-raw-date-parsing
        end_date: parsedEnd || new Date(Date.now() + 30 * 86400000), // allow-raw-date-parsing
        is_anonymous: !!survey.is_anonymous,
        survey_kind: survey.survey_kind === "pulse" ? "pulse" : "full",
        recurrence: (["weekly", "biweekly", "monthly"].includes(survey.recurrence ?? "")
          ? survey.recurrence
          : "none") as SurveyFormValues["recurrence"],
        sample_percent:
          typeof survey.sample_percent === "number" && survey.sample_percent >= 1 && survey.sample_percent <= 100
            ? survey.sample_percent
            : 100,
        auto_recur: !!survey.auto_recur,
      });

      setSeedInvalid({
        start: !!survey.start_date && !parsedStart,
        end: !!survey.end_date && !parsedEnd,
      });

      const validation = compareSurveyDates(
        { start_date: survey.start_date, end_date: survey.end_date },
        { startDate: parsedStart, endDate: parsedEnd },
      );
      if (!validation.ok) {
        logger.warn("[clima] survey date drift on edit open", { surveyId: survey.id, diffs: validation.diffs });
      }
    } else {
      form.reset({
        name: "",
        description: "",
        start_date: new Date(), // allow-raw-date-parsing
        end_date: new Date(Date.now() + 30 * 86400000), // allow-raw-date-parsing
        is_anonymous: true,
        survey_kind: "full",
        recurrence: "none",
        sample_percent: 100,
        auto_recur: false,
      });
      setSeedInvalid({ start: false, end: false });
    }
  }, [open, survey, form]);

  const handleSubmit = async (values: SurveyFormValues) => {
    setSaving(true);
    const payload: SurveyPayload = {
      name: values.name.trim(),
      description: values.description?.trim() || undefined,
      start_date: dateToDb(values.start_date)!,
      end_date: dateToDb(values.end_date)!,
      is_anonymous: values.is_anonymous,
      survey_kind: values.survey_kind,
      recurrence: values.recurrence,
      // Normalização defensiva: o servidor também zera esses campos fora do pulso.
      sample_percent: values.survey_kind === "pulse" ? values.sample_percent : 100,
      auto_recur: values.survey_kind === "pulse" && values.recurrence !== "none" ? values.auto_recur : false,
    };


    const res = isEdit && survey && onUpdate
      ? await onUpdate(survey.id, payload)
      : await onSubmit(payload);
    
    setSaving(false);
    if (res) {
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
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nome</FormLabel>
                  <FormControl>
                    <Input placeholder="Pesquisa de Clima Q1 2026" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Descrição</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Contexto e objetivos da pesquisa" rows={3} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="start_date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Início</FormLabel>
                    <FormControl>
                      <DatePicker
                        value={field.value}
                        onChange={(d) => {
                          field.onChange(d);
                          if (seedInvalid.start) setSeedInvalid((s) => ({ ...s, start: false }));
                        }}
                        placeholder="Data de início"
                      />
                    </FormControl>
                    {seedInvalid.start && (
                      <p role="alert" className="text-xs text-destructive">
                        Data de início inválida no banco. Selecione uma nova data.
                      </p>
                    )}
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="end_date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Término</FormLabel>
                    <FormControl>
                      <DatePicker
                        value={field.value}
                        onChange={(d) => {
                          field.onChange(d);
                          if (seedInvalid.end) setSeedInvalid((s) => ({ ...s, end: false }));
                        }}
                        placeholder="Data de término"
                        disabledDates={form.watch("start_date") ? (d) => d < form.watch("start_date") : undefined}
                      />
                    </FormControl>
                    {seedInvalid.end && (
                      <p role="alert" className="text-xs text-destructive">
                        Data de término inválida no banco. Selecione uma nova data.
                      </p>
                    )}
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="survey_kind"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tipo de pesquisa</FormLabel>
                    <FormControl>
                      <NativeSelect
                        aria-label="Tipo de pesquisa"
                        value={field.value}
                        onValueChange={field.onChange}
                        options={[
                          { value: "full", label: "Completa" },
                          { value: "pulse", label: "Pulse (rápida)" },
                        ]}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="recurrence"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Recorrência</FormLabel>
                    <FormControl>
                      <NativeSelect
                        aria-label="Recorrência"
                        value={field.value}
                        onValueChange={field.onChange}
                        options={[
                          { value: "none", label: "Sem recorrência" },
                          { value: "weekly", label: "Semanal" },
                          { value: "biweekly", label: "Quinzenal" },
                          { value: "monthly", label: "Mensal" },
                        ]}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {isPulse && (
              <div className="space-y-4 rounded-lg border border-dashed p-3">
                <FormField
                  control={form.control}
                  name="sample_percent"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Amostragem rotativa (%)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={1}
                          max={100}
                          step={1}
                          inputMode="numeric"
                          value={field.value ?? 100}
                          onChange={(e) => field.onChange(e.target.valueAsNumber)}
                        />
                      </FormControl>
                      <p className="text-xs text-muted-foreground">
                        Percentual da equipe convidada em cada rodada. Quem foi menos convidado entra primeiro.
                      </p>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="auto_recur"
                  render={({ field }) => (
                    <FormItem className="flex items-center justify-between rounded-lg border p-3">
                      <div>
                        <Label className="text-sm font-medium">Gerar rodadas automaticamente</Label>
                        <p className="text-xs text-muted-foreground">
                          {canAutoRecur
                            ? "Ao encerrar a janela, a próxima rodada é criada e ativada sozinha."
                            : "Selecione uma recorrência para habilitar."}
                        </p>
                      </div>
                      <FormControl>
                        <Switch
                          checked={canAutoRecur && field.value}
                          disabled={!canAutoRecur}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>
            )}

            <FormField
              control={form.control}
              name="is_anonymous"
              render={({ field }) => (
                <FormItem className="flex items-center justify-between rounded-lg border p-3">
                  <div>
                    <Label className="text-sm font-medium">Respostas anônimas</Label>
                    <p className="text-xs text-muted-foreground">Aumenta engajamento e sinceridade</p>
                  </div>
                  <FormControl>
                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
              <Button type="submit" disabled={saving || !form.formState.isValid}>
                {saving ? (isEdit ? "Salvando..." : "Criando...") : isEdit ? "Salvar alterações" : "Criar rascunho"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
