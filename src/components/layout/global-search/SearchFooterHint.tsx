interface Props {
  isCommandMode: boolean;
  shortcut: string;
  shortcutD: string;
  shortcutP: string;
  showPinnedReorderHint: boolean;
  showPinnedClearHint: boolean;
  atLimit: boolean;
}

/**
 * Rodapé fixo do CommandDialog. Mostra dicas contextuais de atalhos —
 * reordenar/limpar só aparecem quando fazem sentido (há ≥2 fixados / há
 * fixados). No modo comando (`>`), simplifica para o essencial.
 */
export function SearchFooterHint({
  isCommandMode,
  shortcut,
  shortcutD,
  shortcutP,
  showPinnedReorderHint,
  showPinnedClearHint,
  atLimit,
}: Props) {
  return (
    <div className="flex items-center justify-between border-t px-3 py-2 text-[11px] text-muted-foreground">
      <span>
        {isCommandMode ? (
          "↑↓ navegar · ↵ executar · esc fechar"
        ) : (
          <>
            {`Dica: digite '>' para comandos · ↑↓ navegar · ↵ abrir · ${shortcutD}/${shortcutP} fixar${
              showPinnedReorderHint ? " · Alt+↑↓ reordenar fixados" : ""
            }${showPinnedClearHint ? " · Shift+Del limpar fixados" : ""}`}
            {atLimit && (
              <span className="ml-1 text-amber-600 dark:text-amber-400">
                {` · ${shortcut.includes("⌘") ? "⌘" : "Ctrl"}+Shift+P gerenciar fixados`}
              </span>
            )}
          </>
        )}
      </span>
      <span className="hidden sm:inline">Atalho: {shortcut}</span>
    </div>
  );
}
