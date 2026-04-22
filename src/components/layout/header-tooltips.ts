/**
 * header-tooltips.ts — fonte única para todas as strings e variações
 * de tooltip/aria-label exibidas no AppHeader (busca global, sino de
 * notificações, atalhos de teclado, alto contraste, seletor de tema).
 *
 * Por que centralizar:
 * - Manutenção: ajustar copy em um único lugar.
 * - Tradução (i18n): basta substituir este arquivo por uma versão localizada
 *   ou plugar em uma lib de tradução (i18next, formatjs) sem caçar strings
 *   espalhadas por componentes.
 * - Consistência: garante o mesmo padrão "title + descrição" em todos os
 *   tooltips e mantém aria-keyshortcuts/aria-label sincronizados.
 *
 * Convenção:
 * - `title`     → linha principal do TooltipContent (font-medium).
 * - `description` → linha auxiliar do TooltipContent (text-xs muted).
 * - `ariaLabel` → texto do aria-label do botão (lido por screen readers).
 * - `keyShortcut` → valor do aria-keyshortcuts (formato W3C, ex.: "Alt+Shift+H").
 *
 * IMPORTANTE: textos visuais permanecem em pt-BR. Para introduzir i18n:
 * trocar o objeto exportado por uma função que recebe `t` (translate) e
 * retorna a mesma forma — todos os consumidores já usam acesso por chave.
 */

export interface TooltipCopy {
  title: string;
  description: string;
  ariaLabel: string;
  keyShortcut?: string;
}

/** Detecta plataforma para escolher entre símbolos Mac (⌘/⌥) e PC (Ctrl/Alt). */
export function isMacPlatform(): boolean {
  if (typeof navigator === "undefined") return false;
  return /Mac|iPhone|iPad|iPod/.test(navigator.platform);
}

/** Rótulo de exibição do atalho da busca global (⌘K em Mac, Ctrl K em outros). */
export function getSearchShortcutLabel(): string {
  return isMacPlatform() ? "⌘K" : "Ctrl K";
}

/**
 * Valor do `aria-keyshortcuts` para a busca global. Segue formato W3C
 * (https://www.w3.org/TR/wai-aria-1.2/#aria-keyshortcuts) com `Meta+`
 * em Mac e `Control+` em outras plataformas.
 */
export function getSearchAriaKeyShortcut(): string {
  return isMacPlatform() ? "Meta+K" : "Control+K";
}

// -----------------------------------------------------------------------------
// Copy estático
// -----------------------------------------------------------------------------

export const HEADER_TOOLTIPS = {
  /** Botão de busca global (abre o CommandDialog). */
  search: (shortcut = getSearchShortcutLabel()): TooltipCopy => ({
    title: "Buscar globalmente",
    description: `Colaboradores, objetivos, feedbacks · Atalho: ${shortcut}`,
    ariaLabel: `Abrir busca global (atalho: ${shortcut})`,
    keyShortcut: getSearchAriaKeyShortcut(),
  }),

  /** Sino de notificações. `unreadCount` ajusta a descrição e o aria-label. */
  notifications: (unreadCount: number): TooltipCopy => ({
    title: "Ver notificações",
    description: unreadCount > 0 ? `${unreadCount} não lida(s)` : "Nenhuma pendente",
    ariaLabel:
      unreadCount > 0 ? `Notificações, ${unreadCount} não lidas` : "Notificações",
  }),

  /** Botão que abre o diálogo de atalhos de teclado (?). */
  keyboardShortcuts: (): TooltipCopy => ({
    title: "Atalhos de teclado",
    description: "Atalho: ?",
    ariaLabel: "Abrir atalhos de teclado (atalho: tecla ?)",
    keyShortcut: "?",
  }),

  /** Toggle de alto contraste (Alt+Shift+H). */
  highContrast: (active: boolean): TooltipCopy => ({
    title: active ? "Desativar alto contraste" : "Ativar alto contraste",
    description: "Realça bordas e cores para melhor legibilidade · Atalho: Alt+Shift+H",
    ariaLabel: active
      ? "Alto contraste ativado. Pressione para desativar (atalho: Alt+Shift+H)"
      : "Alto contraste desativado. Pressione para ativar (atalho: Alt+Shift+H)",
    keyShortcut: "Alt+Shift+H",
  }),

  /** Dropdown de tema (claro/escuro/sistema). `themeLabel` em pt-BR. */
  theme: (themeLabel: string): TooltipCopy => ({
    title: "Alternar modo claro/escuro",
    description: `Tema atual: ${themeLabel}`,
    ariaLabel: `Tema atual: ${themeLabel}. Abrir seletor de tema`,
  }),
} as const;

/** Rótulos pt-BR dos temas (usados em aria-label e descrição). */
export const THEME_LABELS = {
  light: "claro",
  dark: "escuro",
  system: "sistema",
} as const;

export type ThemeKey = keyof typeof THEME_LABELS;
