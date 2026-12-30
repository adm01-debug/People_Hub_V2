import type { PinnableItem } from "./types";

interface Props {
  pinnedItems: PinnableItem[];
  onCancel: () => void;
}

/**
 * Banner destrutivo exibido no topo do CommandDialog quando Shift+Del entra em
 * modo "confirmando". Renderiza preview dos primeiros 3 fixados (+ contador
 * "e mais N") para que o usuário saiba exatamente o que será removido.
 */
export function ClearConfirmingBanner({ pinnedItems, onCancel }: Props) {
  const total = pinnedItems.length;
  const previewCount = Math.min(3, total);
  const previewLabels = pinnedItems.slice(0, previewCount).map((it) => it.label);
  const remaining = total - previewCount;
  const previewText =
    remaining > 0
      ? `${previewLabels.join(", ")} e mais ${remaining}`
      : previewLabels.join(", ");
  const noun = total === 1 ? "fixado" : "fixados";

  return (
    <div
      role="status"
      aria-live="assertive"
      className="flex flex-col gap-1 border-b border-destructive/40 bg-destructive/10 px-3 py-1.5 text-xs text-destructive sm:flex-row sm:items-center sm:justify-between sm:gap-2"
    >
      <div className="flex flex-col gap-0.5 min-w-0">
        <span>
          Pressione{" "}
          <kbd className="rounded border border-destructive/40 bg-background/40 px-1 font-mono text-overline">
            Shift+Del
          </kbd>{" "}
          novamente para limpar{" "}
          <strong className="font-semibold">
            {total} {noun}
          </strong>
        </span>
        {previewLabels.length > 0 && (
          <span className="truncate text-overline opacity-80" title={previewText}>
            Serão removidos: {previewText}
          </span>
        )}
      </div>
      <button
        type="button"
        onClick={onCancel}
        className="shrink-0 self-end rounded px-2 py-0.5 text-overline font-medium hover:bg-destructive/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive sm:self-auto"
      >
        Cancelar
      </button>
    </div>
  );
}
