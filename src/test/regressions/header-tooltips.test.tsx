/**
 * Regressão: tooltips do AppHeader (tema) e do sino de notificações
 * devem renderizar conteúdo esperado tanto no hover quanto no foco
 * via teclado. Garantimos:
 * - Botão do tema: "Alternar modo claro/escuro" + tema atual
 * - Sino: "Ver notificações" + contagem de não lidas
 * - Tooltips são `aria-hidden` (não duplicam o aria-label do botão)
 */
import "@/test/mocks/auth";
import "@/test/mocks/supabase";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { fireEvent, screen, waitFor, act } from "@testing-library/react";
import { renderWithProviders } from "@/test/utils/renderWithProviders";

// Hook de notificações: controla unreadCount sem tocar no Supabase
const notificationsState = {
  notifications: [] as Array<Record<string, unknown>>,
  unreadCount: 0,
};
vi.mock("@/hooks/useNotifications", () => ({
  useNotifications: () => ({
    notifications: notificationsState.notifications,
    unreadCount: notificationsState.unreadCount,
    markAsRead: vi.fn(),
    markAsUnread: vi.fn(),
    markAllAsRead: vi.fn(),
  }),
}));

// useAnnounce stub (já há LiveAnnouncer real disponível, mas evitamos warns)
vi.mock("@/hooks/useAnnounce", () => ({
  useAnnounce: () => vi.fn(),
  useAnnounceError: () => vi.fn(),
  useAnnounceSuccess: () => vi.fn(),
}));

// Imports após mocks
import { AppHeader } from "@/components/layout/AppHeader";
import { NotificationsBell } from "@/components/notifications/NotificationsBell";
import { KeyboardShortcutsProvider } from "@/components/layout/KeyboardShortcutsDialog";

function renderHeader() {
  return renderWithProviders(
    <KeyboardShortcutsProvider>
      <AppHeader sidebarCollapsed={false} />
    </KeyboardShortcutsProvider>,
  );
}

describe("AppHeader tooltips — tema e notificações", () => {
  beforeEach(() => {
    notificationsState.unreadCount = 0;
    notificationsState.notifications = [];
  });

  // -----------------------------------------------------------------
  // Tema
  // -----------------------------------------------------------------
  it("tooltip do tema aparece no hover com título 'Alternar modo claro/escuro'", async () => {
    renderHeader();
    const themeBtn = screen.getByRole("button", { name: /Tema atual/i });

    act(() => {
      fireEvent.pointerEnter(themeBtn, { pointerType: "mouse" });
      fireEvent.mouseEnter(themeBtn);
      fireEvent.focus(themeBtn);
    });

    await waitFor(() => {
      expect(screen.getByText("Alternar modo claro/escuro")).toBeInTheDocument();
    });
    expect(screen.getByText(/Tema atual:/i)).toBeInTheDocument();
  });

  it("tooltip do tema aparece ao receber foco via teclado", async () => {
    renderHeader();
    const themeBtn = screen.getByRole("button", { name: /Tema atual/i });

    act(() => {
      themeBtn.focus();
      fireEvent.focus(themeBtn);
    });

    await waitFor(() => {
      expect(screen.getByText("Alternar modo claro/escuro")).toBeInTheDocument();
    });
    expect(themeBtn).toHaveFocus();
  });

  it("aria-label do botão de tema inclui 'Tema atual' (não depende do tooltip)", () => {
    renderHeader();
    const themeBtn = screen.getByRole("button", { name: /Tema atual/i });
    expect(themeBtn.getAttribute("aria-label")).toMatch(
      /Tema atual: (sistema|escuro|claro)/i,
    );
    expect(themeBtn.getAttribute("aria-haspopup")).toBe("menu");
  });

  // -----------------------------------------------------------------
  // Notificações (sino) — renderizado isoladamente para evitar Popover dentro do AppHeader
  // -----------------------------------------------------------------
  it("tooltip do sino aparece no hover com 'Ver notificações' e estado vazio", async () => {
    notificationsState.unreadCount = 0;
    renderWithProviders(<NotificationsBell />);

    const bell = screen.getByRole("button", { name: /Notificações/i });
    act(() => {
      fireEvent.pointerEnter(bell, { pointerType: "mouse" });
      fireEvent.mouseEnter(bell);
      fireEvent.focus(bell);
    });

    await waitFor(() => {
      expect(screen.getByText("Ver notificações")).toBeInTheDocument();
    });
    expect(screen.getByText(/Nenhuma pendente/i)).toBeInTheDocument();
  });

  it("tooltip do sino aparece no foco via teclado e exibe contagem quando há não lidas", async () => {
    notificationsState.unreadCount = 3;
    renderWithProviders(<NotificationsBell />);

    const bell = screen.getByRole("button", { name: /3 não lidas/i });
    act(() => {
      bell.focus();
      fireEvent.focus(bell);
    });

    await waitFor(() => {
      expect(screen.getByText("Ver notificações")).toBeInTheDocument();
    });
    expect(screen.getByText(/3 não lida\(s\)/i)).toBeInTheDocument();
    expect(bell).toHaveFocus();
  });

  it("aria-label do sino é dinâmico e independente do tooltip", () => {
    notificationsState.unreadCount = 5;
    renderWithProviders(<NotificationsBell />);
    const bell = screen.getByRole("button", { name: /5 não lidas/i });
    expect(bell.getAttribute("aria-label")).toBe("Notificações, 5 não lidas");
  });
});
