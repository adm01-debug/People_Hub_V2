import { useMemo, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { Badge } from "@/components/ui/badge";
import { Trash2, Plus, X } from "lucide-react";
import type { SurveyQuestion, QuestionType } from "@/hooks/useClimate";
import { useEngagementTaxonomy } from "@/hooks/useEngagement";

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  surveyId: string;
  surveyName: string;
  questions: SurveyQuestion[];
  onAdd: (input: {
    survey_id: string;
    text: string;
    type: QuestionType;
    position: number;
    options?: string[] | null;
    dimension?: string | null;
    factor_id?: string | null;
  }) => Promise<void>;
  onRemove: (id: string) => Promise<void>;
}

const TYPE_LABEL: Record<QuestionType, string> = {
  boolean: "Sim / Não",
  date: "Data",
  enps: "eNPS (0-10)",
  matrix: "Matriz",
  multiple_choice: "Múltipla escolha",
  nps: "NPS (0-10)",
  ranking: "Ranking (ordenar)",
  scale: "Escala (1-5)",
  single_choice: "Escolha única",
  slider: "Slider (0-10)",
  text: "Texto livre",
};

const typeOptions = (Object.keys(TYPE_LABEL) as QuestionType[]).map((value) => ({
  value,
  label: TYPE_LABEL[value],
}));

/** Tipos que exigem uma lista de opções cadastradas pelo RH. */
const OPTION_TYPES: QuestionType[] = ["multiple_choice", "single_choice", "ranking", "matrix"];

/** Rótulos das opções por tipo, para o formulário. */
const OPTION_HELP: Partial<Record<QuestionType, string>> = {
  multiple_choice: "Opções de resposta (mínimo 2, o respondente pode marcar várias)",
  single_choice: "Opções de resposta (mínimo 2, o respondente escolhe uma)",
  ranking: "Itens a ordenar (mínimo 2)",
  matrix: "Linhas da matriz (mínimo 2) — as colunas são a escala 1-5",
};

export function QuestionEditor({ open, onOpenChange, surveyId, surveyName, questions, onAdd, onRemove }: Props) {
  const [text, setText] = useState("");
  const [type, setType] = useState<QuestionType>("scale");
  const [options, setOptions] = useState<string[]>(["", ""]);
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [dimension, setDimension] = useState("");
  const [factorId, setFactorId] = useState("");

  const { pillars, factors } = useEngagementTaxonomy();

  /**
   * Opções agrupadas visualmente por pilar. `NativeSelect` recebe uma lista
   * plana, então o nome do pilar entra como prefixo do rótulo — isso mantém a
   * leitura hierárquica sem depender de `optgroup`.
   */
  const factorOptions = useMemo(
    () => [
      { value: "", label: "Sem fator vinculado" },
      ...pillars.flatMap((p) =>
        p.factors.map((f) => ({ value: f.id, label: `${p.name} › ${f.name}` })),
      ),
    ],
    [pillars],
  );

  const factorLabel = useMemo(() => {
    const map = new Map(factors.map((f) => [f.id, f.name]));
    return (id: string | null) => (id ? map.get(id) ?? null : null);
  }, [factors]);

  const surveyQuestions = questions.filter((q) => q.survey_id === surveyId).sort((a, b) => a.position - b.position);

  /** Dimensões já usadas em qualquer pesquisa — sugestões de autocomplete. */
  const knownDimensions = useMemo(
    () =>
      Array.from(
        new Set(
          questions
            .map((q) => q.dimension?.trim())
            .filter((d): d is string => !!d),
        ),
      ).sort((a, b) => a.localeCompare(b, "pt-BR")),
    [questions],
  );

  const cleanOptions = useMemo(
    () => options.map((o) => o.trim()).filter((o) => o.length > 0),
    [options],
  );

  const needsOptions = OPTION_TYPES.includes(type);
  const optionsInvalid = needsOptions && cleanOptions.length < 2;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!text.trim()) return;
    if (needsOptions && cleanOptions.length < 2) {
      setError(`Adicione pelo menos 2 opções para perguntas do tipo "${TYPE_LABEL[type]}".`);
      return;
    }
    setAdding(true);
    await onAdd({
      survey_id: surveyId,
      text: text.trim(),
      type,
      position: surveyQuestions.length,
      options: needsOptions ? cleanOptions : null,
      dimension: dimension.trim() || null,
      factor_id: factorId || null,
    });
    setText("");
    setOptions(["", ""]);
    setAdding(false);
  };

  const updateOption = (i: number, value: string) => {
    setOptions((prev) => prev.map((o, idx) => (idx === i ? value : o)));
    if (error) setError(null);
  };
  const addOption = () => setOptions((prev) => [...prev, ""]);
  const removeOption = (i: number) =>
    setOptions((prev) => (prev.length <= 2 ? prev : prev.filter((_, idx) => idx !== i)));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Perguntas — {surveyName}</DialogTitle>
          <DialogDescription>Adicione perguntas antes de ativar a pesquisa.</DialogDescription>
        </DialogHeader>

        <div className="space-y-2 max-h-[300px] overflow-y-auto">
          {surveyQuestions.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-6">Nenhuma pergunta ainda.</p>
          )}
          {surveyQuestions.map((q, i) => (
            <div key={q.id} className="flex items-start gap-3 rounded-lg border p-3">
              <span className="text-xs text-muted-foreground mt-1">{i + 1}.</span>
              <div className="flex-1">
                <p className="text-sm font-medium">{q.text}</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  <Badge variant="outline" className="text-xs">{TYPE_LABEL[q.type]}</Badge>
                  {factorLabel(q.factor_id) && (
                    <Badge className="text-xs">{factorLabel(q.factor_id)}</Badge>
                  )}
                  {q.dimension && (
                    <Badge variant="secondary" className="text-xs">{q.dimension}</Badge>
                  )}
                </div>
              </div>
              <Button variant="ghost" size="icon" onClick={() => onRemove(q.id)} aria-label={`Remover pergunta ${i + 1}`}>
                <Trash2 className="h-4 w-4 text-destructive" aria-hidden="true" />
              </Button>
            </div>
          ))}
        </div>

        <form onSubmit={handleAdd} className="space-y-3 border-t pt-4">
          <div className="space-y-2">
            <Label htmlFor="question-text">Nova pergunta</Label>
            <Input id="question-text" value={text} onChange={(e) => setText(e.target.value)} placeholder="Ex.: Você se sente reconhecido pelo seu trabalho?" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="question-factor">Fator de engajamento</Label>
            <NativeSelect
              id="question-factor"
              aria-label="Fator de engajamento"
              value={factorId}
              onValueChange={setFactorId}
              options={factorOptions}
            />
            <p className="text-xs text-muted-foreground">
              Vincular a um fator habilita a análise por pilares e a comparação entre ciclos.
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="question-dimension">Dimensão (texto livre, opcional)</Label>
            <Input
              id="question-dimension"
              list="clima-dimension-suggestions"
              value={dimension}
              onChange={(e) => setDimension(e.target.value)}
              placeholder="Ex.: Liderança, Carreira, Reconhecimento"
            />
            <datalist id="clima-dimension-suggestions">
              {knownDimensions.map((d) => (
                <option key={d} value={d} />
              ))}
            </datalist>
          </div>
          <div className="flex gap-2">
            <NativeSelect
              aria-label="Tipo de pergunta"
              className="flex-1"
              value={type}
              onValueChange={(v) => {
                setType(v as QuestionType);
                setError(null);
              }}
              options={typeOptions}
            />
            <Button type="submit" disabled={adding || !text.trim() || optionsInvalid}>
              <Plus className="h-4 w-4 mr-1" />
              Adicionar
            </Button>
          </div>

          {needsOptions && (
            <div className="space-y-2 rounded-lg border p-3 bg-muted/30">
              <Label className="text-xs">{OPTION_HELP[type] ?? "Opções de resposta (mínimo 2)"}</Label>
              {options.map((opt, i) => (
                <div key={i} className="flex gap-2 items-center">
                  <Input
                    value={opt}
                    onChange={(e) => updateOption(i, e.target.value)}
                    placeholder={`Opção ${i + 1}`}
                    aria-label={`Opção ${i + 1}`}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => removeOption(i)}
                    disabled={options.length <= 2}
                    aria-label={`Remover opção ${i + 1}`}
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              ))}
              <Button type="button" variant="outline" size="sm" onClick={addOption}>
                <Plus className="h-3 w-3 mr-1" />
                Adicionar opção
              </Button>
            </div>
          )}

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
        </form>
      </DialogContent>
    </Dialog>
  );
}
