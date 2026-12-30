import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { QuestionInput } from "@/components/clima/QuestionInput";
import { OPTION_TYPES, OPTIONAL_TYPES, choicesOf, matrixOf } from "@/lib/survey-config";
import type { Survey, SurveyQuestion } from "@/hooks/useClimate";

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  survey: Survey | null;
  questions: SurveyQuestion[];
  onSubmit: (
    surveyId: string,
    answers: { question_id: string; numeric_value?: number | null; text_value?: string | null; options_value?: string[] | null }[]
  ) => Promise<boolean>;
}

export function SurveyResponseDialog({ open, onOpenChange, survey, questions, onSubmit }: Props) {
  const [answers, setAnswers] = useState<Record<string, { numeric_value?: number; text_value?: string; options_value?: string[] }>>({});
  const [submitting, setSubmitting] = useState(false);

  if (!survey) return null;
  const surveyQuestions = questions.filter((q) => q.survey_id === survey.id).sort((a, b) => a.position - b.position);

  const setAnswer = (qid: string, val: { numeric_value?: number; text_value?: string; options_value?: string[] }) => {
    setAnswers((prev) => ({ ...prev, [qid]: val }));
  };

  // Perguntas textuais sao opcionais; as demais precisam de resposta no
  // campo que o tipo usa (opcoes, numero ou data/booleano em text_value).
  const allAnswered = surveyQuestions.every((q) => {
    if (OPTIONAL_TYPES.includes(q.type)) return true;
    const a = answers[q.id];
    if (q.type === "matrix") return matrixOf(q.options).rows.every((r) =>
      (a?.options_value ?? []).some((v) => v.startsWith(`${r}:`)),
    );
    if (OPTION_TYPES.includes(q.type)) return !!a?.options_value && a.options_value.length > 0;
    if (q.type === "date" || q.type === "boolean") return !!a?.text_value;
    return !!a && a.numeric_value !== undefined;
  });

  const handleSubmit = async () => {
    setSubmitting(true);
    const payload = surveyQuestions.map((q) => ({
      question_id: q.id,
      numeric_value: answers[q.id]?.numeric_value ?? null,
      text_value: answers[q.id]?.text_value ?? null,
      options_value: answers[q.id]?.options_value ?? null,
    }));
    const ok = await onSubmit(survey.id, payload);
    setSubmitting(false);
    if (ok) {
      setAnswers({});
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{survey.name}</DialogTitle>
          <DialogDescription>
            {survey.is_anonymous
              ? "Suas respostas são anônimas e não podem ser vinculadas a você."
              : "Suas respostas serão registradas em seu nome."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-2">
          {surveyQuestions.map((q, i) => (
            <div key={q.id} className="space-y-3">
              <Label className="text-base font-medium">
                {i + 1}. {q.text}
              </Label>

              {q.type === "enps" && (
                <div className="flex flex-wrap gap-2">
                  {Array.from({ length: 11 }, (_, n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setAnswer(q.id, { numeric_value: n })}
                      className={`h-10 w-10 rounded-md border text-sm font-medium transition-colors ${
                        answers[q.id]?.numeric_value === n
                          ? "bg-primary text-primary-foreground border-primary"
                          : "hover:bg-muted"
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              )}

              {q.type === "scale" && (
                <RadioGroup
                  value={answers[q.id]?.numeric_value?.toString() ?? ""}
                  onValueChange={(v) => setAnswer(q.id, { numeric_value: Number(v) })}
                  className="flex gap-4"
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <div key={n} className="flex flex-col items-center gap-1">
                      <RadioGroupItem value={n.toString()} id={`${q.id}-${n}`} />
                      <Label htmlFor={`${q.id}-${n}`} className="text-xs cursor-pointer">{n}</Label>
                    </div>
                  ))}
                </RadioGroup>
              )}

              {q.type === "text" && (
                <Textarea
                  value={answers[q.id]?.text_value ?? ""}
                  onChange={(e) => setAnswer(q.id, { text_value: e.target.value })}
                  placeholder="Sua resposta..."
                  rows={3}
                />
              )}

              {q.type === "multiple_choice" && choicesOf(q.options).length > 0 && (
                <div className="space-y-2">
                  {choicesOf(q.options).map((opt) => {
                    const selected = answers[q.id]?.options_value?.includes(opt) ?? false;
                    return (
                      <div key={opt} className="flex items-center space-x-2">
                        <Checkbox
                          id={`${q.id}-${opt}`}
                          checked={selected}
                          onCheckedChange={(checked) => {
                            const current = answers[q.id]?.options_value ?? [];
                            const next = checked
                              ? [...current, opt]
                              : current.filter((o) => o !== opt);
                            setAnswer(q.id, { options_value: next });
                          }}
                        />
                        <Label
                          htmlFor={`${q.id}-${opt}`}
                          className="text-sm font-normal cursor-pointer"
                        >
                          {opt}
                        </Label>
                      </div>
                    );
                  })}
                </div>
              )}

              {q.type !== "enps" &&
                q.type !== "scale" &&
                q.type !== "text" &&
                q.type !== "multiple_choice" && (
                  <QuestionInput
                    questionId={q.id}
                    type={q.type}
                    options={q.options}
                    value={answers[q.id]}
                    onChange={(val) => setAnswer(q.id, val)}
                  />
                )}
            </div>
          ))}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={handleSubmit} disabled={!allAnswered || submitting}>
            {submitting ? "Enviando..." : "Enviar respostas"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
