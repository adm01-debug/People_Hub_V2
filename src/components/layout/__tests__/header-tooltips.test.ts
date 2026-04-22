/**
 * Garante que o módulo central de strings de tooltips do AppHeader
 * retorna copy estável e i18n-ready, para evitar regressões silenciosas
 * quando alguém renomear chaves ou alterar formato.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  HEADER_TOOLTIPS,
  THEME_LABELS,
  getSearchShortcutLabel,
  getSearchAriaKeyShortcut,
  isMacPlatform,
} from "@/components/layout/header-tooltips";

describe("header-tooltips: HEADER_TOOLTIPS", () => {
  it("search() inclui atalho na descrição e no aria-label", () => {
    const copy = HEADER_TOOLTIPS.search("Ctrl K");
    expect(copy.title).toBe("Buscar globalmente");
    expect(copy.description).toContain("Ctrl K");
    expect(copy.ariaLabel).toContain("Ctrl K");
    expect(copy.keyShortcut).toMatch(/^(Meta|Control)\+K$/);
  });

  it("notifications(0) usa estado vazio", () => {
    const copy = HEADER_TOOLTIPS.notifications(0);
    expect(copy.title).toBe("Ver notificações");
    expect(copy.description).toBe("Nenhuma pendente");
    expect(copy.ariaLabel).toBe("Notificações");
  });

  it("notifications(n>0) inclui contagem em description e ariaLabel", () => {
    const copy = HEADER_TOOLTIPS.notifications(5);
    expect(copy.description).toBe("5 não lida(s)");
    expect(copy.ariaLabel).toBe("Notificações, 5 não lidas");
  });

  it("keyboardShortcuts() expõe atalho '?'", () => {
    const copy = HEADER_TOOLTIPS.keyboardShortcuts();
    expect(copy.title).toBe("Atalhos de teclado");
    expect(copy.keyShortcut).toBe("?");
    expect(copy.ariaLabel).toContain("?");
  });

  it("highContrast(true) descreve ação de desativar", () => {
    const copy = HEADER_TOOLTIPS.highContrast(true);
    expect(copy.title).toBe("Desativar alto contraste");
    expect(copy.ariaLabel).toContain("ativado");
    expect(copy.keyShortcut).toBe("Alt+Shift+H");
  });

  it("highContrast(false) descreve ação de ativar", () => {
    const copy = HEADER_TOOLTIPS.highContrast(false);
    expect(copy.title).toBe("Ativar alto contraste");
    expect(copy.ariaLabel).toContain("desativado");
  });

  it("theme() injeta label do tema atual", () => {
    const copy = HEADER_TOOLTIPS.theme("escuro");
    expect(copy.title).toBe("Alternar modo claro/escuro");
    expect(copy.description).toBe("Tema atual: escuro");
    expect(copy.ariaLabel).toContain("escuro");
  });
});

describe("header-tooltips: THEME_LABELS", () => {
  it("expõe labels pt-BR para todas as chaves de tema", () => {
    expect(THEME_LABELS.light).toBe("claro");
    expect(THEME_LABELS.dark).toBe("escuro");
    expect(THEME_LABELS.system).toBe("sistema");
  });
});

describe("header-tooltips: detecção de plataforma", () => {
  const originalPlatform = navigator.platform;

  const setPlatform = (value: string) => {
    Object.defineProperty(navigator, "platform", {
      configurable: true,
      value,
    });
  };

  afterEach(() => {
    setPlatform(originalPlatform);
    vi.restoreAllMocks();
  });

  it("getSearchShortcutLabel() retorna ⌘K em Mac", () => {
    setPlatform("MacIntel");
    expect(isMacPlatform()).toBe(true);
    expect(getSearchShortcutLabel()).toBe("⌘K");
    expect(getSearchAriaKeyShortcut()).toBe("Meta+K");
  });

  it("getSearchShortcutLabel() retorna 'Ctrl K' em outras plataformas", () => {
    setPlatform("Win32");
    expect(isMacPlatform()).toBe(false);
    expect(getSearchShortcutLabel()).toBe("Ctrl K");
    expect(getSearchAriaKeyShortcut()).toBe("Control+K");
  });
});
