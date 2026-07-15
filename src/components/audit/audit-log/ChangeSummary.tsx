import { useMemo } from "react";
import { Badge } from "@/components/ui/badge";
import { diffAuditPayload, formatAuditValue, isKnownLabel, type AuditChange } from "@/lib/auditDiff";

function ChangeRow({ change }: { change: AuditChange }) {
  const labelEl = isKnownLabel(change.key) ? (
    <span className="font-medium">{change.label}</span>
  ) : (
    <span className="font-mono text-xs">{change.label}</span>
  );

  if (change.kind === "added") {
    return (
      <li className="flex items-start gap-2">
        <Badge variant="default" className="shrink-0">+</Badge>
        <div className="min-w-0 flex-1">
          {labelEl}: <code className="text-xs break-all">{formatAuditValue(change.newValue)}</code>
        </div>
      </li>
    );
  }
  if (change.kind === "removed") {
    return (
      <li className="flex items-start gap-2">
        <Badge variant="destructive" className="shrink-0">−</Badge>
        <div className="min-w-0 flex-1">
          {labelEl}: <code className="text-xs break-all">{formatAuditValue(change.oldValue)}</code>
        </div>
      </li>
    );
  }
  return (
    <li className="flex items-start gap-2">
      <Badge variant="secondary" className="shrink-0">~</Badge>
      <div className="min-w-0 flex-1">
        {labelEl}:{" "}
        <code className="text-xs break-all">{formatAuditValue(change.oldValue)}</code>{" "}
        <span className="text-muted-foreground">→</span>{" "}
        <code className="text-xs break-all">{formatAuditValue(change.newValue)}</code>
      </div>
    </li>
  );
}

export function ChangeSummary({ oldData, newData }: { oldData: unknown; newData: unknown }) {
  const changes = useMemo(() => diffAuditPayload(oldData, newData), [oldData, newData]);

  if (changes.length === 0) {
    return (
      <div>
        <p className="text-xs font-medium text-muted-foreground mb-1">Resumo das mudanças</p>
        <p className="text-xs text-muted-foreground">
          Sem alterações de campos detectadas — veja os payloads abaixo.
        </p>
      </div>
    );
  }

  const visible = changes.slice(0, 8);
  const overflow = changes.slice(8);

  return (
    <div>
      <div className="flex items-baseline justify-between mb-2">
        <p className="text-xs font-medium text-muted-foreground">Resumo das mudanças</p>
        <p className="text-xs text-muted-foreground">
          {changes.length} {changes.length === 1 ? "campo alterado" : "campos alterados"}
        </p>
      </div>
      <ul className="space-y-1.5">
        {visible.map((c) => (
          <ChangeRow key={c.key} change={c} />
        ))}
      </ul>
      {overflow.length > 0 && (
        <details className="mt-2">
          <summary className="text-xs text-muted-foreground cursor-pointer hover:text-foreground">
            Ver mais ({overflow.length})
          </summary>
          <ul className="space-y-1.5 mt-2">
            {overflow.map((c) => (
              <ChangeRow key={c.key} change={c} />
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
