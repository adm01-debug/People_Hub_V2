import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { ArrowDown, ArrowUp } from "lucide-react";
import type { QuestionType } from "@/hooks/useClimate";
import {
  choicesOf,
  matrixOf,
  matrixValue,
  matrixAnswerOf,
  sliderOf,
  isTrue,
} from "@/lib/survey-config";

export interface AnswerValue {
  numeric_value?: number;
  text_value?: string;
  options_value?: string[];
}

interface Props {
  questionId: string;
  type: QuestionType;
  options: unknown;
  value: AnswerValue | undefined;
  onChange: (val: AnswerValue) => void;
}

/**
 * Blocos de resposta para os tipos de pergunta que nao existiam quando o
 * dialogo nasceu (`single_choice`, `matrix`, `ranking`, `slider`, `date`,
 * `boolean`, `nps`). `nps` compartilha a escala do `enps`.
 */
export function QuestionInput({ questionId, type, options, value, onChange }: Props) {
  const choices = choicesOf(options);

  if (type === "single_choice") {
    return (
      <RadioGroup
        value={value?.options_value?.[0] ?? ""}
        onValueChange={(v) => onChange({ options_value: [v] })}
        className="space-y-2"
      >
        {choices.map((opt) => (
          <div key={opt} className="flex items-center space-x-2">
            <RadioGroupItem value={opt} id={`${questionId}-${opt}`} />
            <Label htmlFor={`${questionId}-${opt}`} className="text-sm font-normal cursor-pointer">
              {opt}
            </Label>
          </div>
        ))}
      </RadioGroup>
    );
  }

  if (type === "matrix") {
    const { rows, cols } = matrixOf(options);
    return (
      <div className="space-y-3">
        {rows.map((row) => {
          const selected = matrixAnswerOf(value?.options_value, row);
          return (
            <div key={row} className="space-y-1.5">
              <p className="text-sm">{row}</p>
              <RadioGroup
                value={selected ?? ""}
                onValueChange={(v) => {
                  const kept = (value?.options_value ?? []).filter((x) => !x.startsWith(`${row}:`));
                  onChange({ options_value: [...kept, matrixValue(row, v)] });
                }}
                className="flex flex-wrap gap-3"
              >
                {cols.map((col) => (
                  <div key={col} className="flex items-center gap-1.5">
                    <RadioGroupItem value={col} id={`${questionId}-${row}-${col}`} />
                    <Label htmlFor={`${questionId}-${row}-${col}`} className="text-xs font-normal cursor-pointer">
                      {col}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </div>
          );
        })}
      </div>
    );
  }

  if (type === "ranking") return <RankingInput questionId={questionId} choices={choices} value={value} onChange={onChange} />;

  if (type === "slider") {
    const cfg = sliderOf(options);
    const current = value?.numeric_value ?? cfg.min;
    return (
      <div className="space-y-2">
        <Slider
          aria-label="Valor"
          min={cfg.min}
          max={cfg.max}
          step={cfg.step}
          value={[current]}
          onValueChange={(v) => onChange({ numeric_value: v[0] })}
        />
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>{cfg.min}</span>
          <span className="font-medium text-foreground">{value?.numeric_value ?? "—"}</span>
          <span>{cfg.max}</span>
        </div>
      </div>
    );
  }

  if (type === "date") {
    return (
      <Input
        type="date"
        value={value?.text_value ?? ""}
        onChange={(e) => onChange({ text_value: e.target.value })}
        className="w-auto"
      />
    );
  }

  if (type === "boolean") {
    return (
      <RadioGroup
        value={value?.text_value ?? ""}
        onValueChange={(v) => onChange({ text_value: v, numeric_value: isTrue(v) ? 1 : 0 })}
        className="flex gap-4"
      >
        {[
          { v: "true", label: "Sim" },
          { v: "false", label: "Não" },
        ].map((o) => (
          <div key={o.v} className="flex items-center space-x-2">
            <RadioGroupItem value={o.v} id={`${questionId}-${o.v}`} />
            <Label htmlFor={`${questionId}-${o.v}`} className="text-sm font-normal cursor-pointer">
              {o.label}
            </Label>
          </div>
        ))}
      </RadioGroup>
    );
  }

  if (type === "nps") {
    return (
      <div className="flex flex-wrap gap-2">
        {Array.from({ length: 11 }, (_, n) => (
          <Button
            key={n}
            type="button"
            variant={value?.numeric_value === n ? "default" : "outline"}
            size="sm"
            className="h-10 w-10 p-0"
            onClick={() => onChange({ numeric_value: n })}
          >
            {n}
          </Button>
        ))}
      </div>
    );
  }

  return null;
}

interface RankingProps {
  questionId: string;
  choices: string[];
  value: AnswerValue | undefined;
  onChange: (val: AnswerValue) => void;
}

/**
 * Ranking: a ordem final mora em `options_value`, entao o relatorio le a
 * posicao do array. Sem resposta, o array comeca na ordem do cadastro.
 */
function RankingInput({ questionId, choices, value, onChange }: RankingProps) {
  const answered = value?.options_value ?? [];
  const [fallback, setFallback] = useState<string[]>([]);
  const order = answered.length ? answered : fallback.length ? fallback : choices;

  const move = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= order.length) return;
    const next = [...order];
    [next[index], next[target]] = [next[target], next[index]];
    setFallback(next);
    onChange({ options_value: next });
  };

  return (
    <ol className="space-y-2">
      {order.map((opt, i) => (
        <li key={opt} className="flex items-center justify-between gap-2 rounded-md border px-3 py-2">
          <span className="flex items-center gap-2 text-sm">
            <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium">
              {i + 1}
            </span>
            {opt}
          </span>
          <span className="flex gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              aria-label={`Subir ${opt}`}
              disabled={i === 0}
              onClick={() => move(i, -1)}
            >
              <ArrowUp className="h-3.5 w-3.5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              aria-label={`Descer ${opt}`}
              disabled={i === order.length - 1}
              onClick={() => move(i, 1)}
            >
              <ArrowDown className="h-3.5 w-3.5" />
            </Button>
          </span>
        </li>
      ))}
      {order.length === 0 && (
        <li className="text-sm text-muted-foreground" id={`${questionId}-empty`}>
          Nenhuma opção cadastrada para esta pergunta.
        </li>
      )}
    </ol>
  );
}
