import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { NativeSelect } from "@/components/ui/native-select";
import { cn } from "@/lib/utils";
import { CYCLE_KIND_LABEL, type CycleKind } from "@/hooks/evaluations.types";

export interface CycleConfigValue {
  cycle_kind: CycleKind;
  scale_min: number;
  scale_max: number;
  weight_self: number;
  weight_manager: number;
  weight_peer: number;
  weight_subordinate: number;
  anonymous_peer: boolean;
  anonymous_subordinate: boolean;
  max_peers: number;
}

interface CycleConfigFieldsProps {
  value: CycleConfigValue;
  onChange: (patch: Partial<CycleConfigValue>) => void;
  className?: string;
}

/** Soma dos pesos aplicáveis ao tipo de ciclo selecionado. */
export function activeWeightSum(v: CycleConfigValue): number {
  let sum = v.weight_self + v.weight_manager;
  if (v.cycle_kind !== "90") sum += v.weight_peer;
  if (v.cycle_kind === "360") sum += v.weight_subordinate;
  return Math.round(sum * 100) / 100;
}

const numeric = (raw: string, fallback: number) => {
  const n = Number(raw);
  return Number.isFinite(n) ? n : fallback;
};

/**
 * Campos de configuração 360º de um ciclo: tipo, escala, pesos por avaliador,
 * anonimato e limite de pares. Mantido separado do `CycleForm` para preservar
 * o limite de tamanho de componente e permitir reuso em um futuro wizard.
 */
export function CycleConfigFields({ value, onChange, className }: CycleConfigFieldsProps) {
  const showPeer = value.cycle_kind !== "90";
  const showSub = value.cycle_kind === "360";
  const sum = activeWeightSum(value);
  const sumOk = Math.abs(sum - 100) < 0.01;

  return (
    <div className={cn("space-y-4", className)}>
      <div className="space-y-2">
        <Label htmlFor="cycle-kind">Tipo de avaliação</Label>
        <NativeSelect
          id="cycle-kind"
          value={value.cycle_kind}
          onValueChange={(v) => onChange({ cycle_kind: v as CycleKind })}
          options={(Object.keys(CYCLE_KIND_LABEL) as CycleKind[]).map((k) => ({
            value: k,
            label: CYCLE_KIND_LABEL[k],
          }))}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="scale-min">Nota mínima</Label>
          <Input
            id="scale-min"
            type="number"
            min={0}
            max={9}
            value={value.scale_min}
            onChange={(e) => onChange({ scale_min: numeric(e.target.value, value.scale_min) })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="scale-max">Nota máxima</Label>
          <Input
            id="scale-max"
            type="number"
            min={1}
            max={10}
            value={value.scale_max}
            onChange={(e) => onChange({ scale_max: numeric(e.target.value, value.scale_max) })}
          />
        </div>
      </div>

      <fieldset className="space-y-3 rounded-md border border-border p-3">
        <legend className="px-1 text-sm font-medium">Pesos por avaliador (%)</legend>
        <div className="grid grid-cols-2 gap-3">
          <WeightInput
            id="w-self"
            label="Autoavaliação"
            value={value.weight_self}
            onChange={(n) => onChange({ weight_self: n })}
          />
          <WeightInput
            id="w-manager"
            label="Gestor"
            value={value.weight_manager}
            onChange={(n) => onChange({ weight_manager: n })}
          />
          {showPeer && (
            <WeightInput
              id="w-peer"
              label="Pares"
              value={value.weight_peer}
              onChange={(n) => onChange({ weight_peer: n })}
            />
          )}
          {showSub && (
            <WeightInput
              id="w-sub"
              label="Liderados"
              value={value.weight_subordinate}
              onChange={(n) => onChange({ weight_subordinate: n })}
            />
          )}
        </div>
        <p className={cn("text-xs", sumOk ? "text-muted-foreground" : "text-destructive")}>
          Soma dos pesos ativos: {sum}%{sumOk ? "" : " — o ideal é totalizar 100%"}
        </p>
      </fieldset>

      {showPeer && (
        <>
          <div className="space-y-2">
            <Label htmlFor="max-peers">Máximo de pares por avaliado</Label>
            <Input
              id="max-peers"
              type="number"
              min={0}
              max={20}
              value={value.max_peers}
              onChange={(e) => onChange({ max_peers: numeric(e.target.value, value.max_peers) })}
            />
          </div>
          <ToggleRow
            id="anon-peer"
            label="Avaliação de pares anônima"
            checked={value.anonymous_peer}
            onChange={(c) => onChange({ anonymous_peer: c })}
          />
        </>
      )}
      {showSub && (
        <ToggleRow
          id="anon-sub"
          label="Avaliação de liderados anônima"
          checked={value.anonymous_subordinate}
          onChange={(c) => onChange({ anonymous_subordinate: c })}
        />
      )}
    </div>
  );
}

function WeightInput({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  onChange: (n: number) => void;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-xs text-muted-foreground">
        {label}
      </Label>
      <Input
        id={id}
        type="number"
        min={0}
        max={100}
        value={value}
        onChange={(e) => onChange(numeric(e.target.value, value))}
      />
    </div>
  );
}

function ToggleRow({
  id,
  label,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-md border border-border px-3 py-2">
      <Label htmlFor={id} className="text-sm font-normal">
        {label}
      </Label>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </div>
  );
}
