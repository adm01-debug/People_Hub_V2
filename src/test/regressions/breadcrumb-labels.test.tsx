/**
 * Regressão (E052 / UI-006): os segmentos das rotas de App.tsx devem ter
 * rótulo em português com acento no breadcrumb, em vez do fallback com
 * hífen ("Plano-carreira", "Sucessao", "Ausencias"...).
 */
import "@/test/mocks/supabase";
import { describe, it, expect, vi } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithProviders } from "@/test/utils/renderWithProviders";

vi.mock("@/hooks/useAnnounce", () => ({
  useAnnounce: () => vi.fn(),
  useAnnounceError: () => vi.fn(),
  useAnnounceSuccess: () => vi.fn(),
}));

vi.mock("@/hooks/useNotifications", () => ({
  useNotifications: () => ({
    notifications: [],
    unreadCount: 0,
    markAsRead: vi.fn(),
    markAsUnread: vi.fn(),
    markAllAsRead: vi.fn(),
  }),
}));

import { AppHeader } from "@/components/layout/AppHeader";
import { KeyboardShortcutsProvider } from "@/components/layout/KeyboardShortcutsDialog";

function renderAt(route: string) {
  return renderWithProviders(
    <KeyboardShortcutsProvider>
      <AppHeader sidebarCollapsed={false} />
    </KeyboardShortcutsProvider>,
    { route },
  );
}

describe("AppHeader breadcrumbs — rótulos das páginas", () => {
  it.each([
    ["/plano-carreira", "Plano de Carreira"],
    ["/ausencias", "Ausências"],
    ["/ponto", "Ponto"],
    ["/meu-perfil", "Meu Perfil"],
    ["/sucessao", "Sucessão"],
  ])("em %s mostra '%s'", (route, expected) => {
    renderAt(route);
    const nav = screen.getByRole("navigation", { name: /Navegação estrutural/i });
    expect(nav.textContent).toContain(expected);
    expect(nav.textContent).not.toContain("-");
  });

  it.each([
    ["/admin/integracoes", ["Administração", "Integrações"]],
    ["/admin/feature-flags", ["Administração", "Feature Flags"]],
    ["/configuracoes/organizacao", ["Configurações", "Organização"]],
    ["/treinamentos/visao-geral", ["Treinamentos", "Visão Geral"]],
    ["/ajuda/realtime", ["Ajuda", "Tempo Real"]],
  ])("em %s mostra os níveis %j", (route, expected) => {
    renderAt(route);
    const nav = screen.getByRole("navigation", { name: /Navegação estrutural/i });
    for (const label of expected) {
      expect(nav.textContent).toContain(label);
    }
  });
});
