import "../mocks/auth";
import "../mocks/supabase";
import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/hooks/useTheme";
import { LiveAnnouncer } from "@/components/a11y/LiveAnnouncer";
import Notificacoes from "@/pages/Notificacoes";
import type { AppNotification } from "@/hooks/useNotifications";

// Snapshot fixo: 2 feedbacks (1 não lida com "alpha" e 1 lida com "alpha"),
// 1 1:1 não lida sem "alpha" e 1 evaluation lida com "alpha".
const FIXTURE: AppNotification[] = [
  {
    id: "n1",
    user_id: "u1",
    type: "feedback",
    title: "Feedback alpha pendente",
    message: "Você recebeu um novo feedback",
    link: null,
    read: false,
    created_at: new Date().toISOString(),
  },
  {
    id: "n2",
    user_id: "u1",
    type: "feedback",
    title: "Feedback alpha visto",
    message: null,
    link: null,
    read: true,
    created_at: new Date().toISOString(),
  },
  {
    id: "n3",
    user_id: "u1",
    type: "one_on_one",
    title: "Reunião agendada",
    message: "Sem palavra aqui",
    link: null,
    read: false,
    created_at: new Date().toISOString(),
  },
  {
    id: "n4",
    user_id: "u1",
    type: "evaluation",
    title: "Avaliação alpha concluída",
    message: null,
    link: null,
    read: true,
    created_at: new Date().toISOString(),
  },
];

vi.mock("@/hooks/useNotifications", () => ({
  useNotifications: () => ({
    notifications: FIXTURE,
    unreadCount: FIXTURE.filter((n) => !n.read).length,
    loading: false,
    markAsRead: vi.fn(),
    markAsUnread: vi.fn(),
    markAllAsRead: vi.fn(),
    reload: vi.fn(),
  }),
}));

function renderPage() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  return render(
    <QueryClientProvider client={qc}>
      <ThemeProvider>
        <TooltipProvider>
          <MemoryRouter initialEntries={["/notificacoes"]}>
            <LiveAnnouncer>
              <Notificacoes />
            </LiveAnnouncer>
          </MemoryRouter>
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>,
  );
}

function tabCount(tabName: RegExp): number {
  const tab = screen.getByRole("tab", { name: tabName });
  // O badge é aria-hidden, mas o número visível faz parte do conteúdo do tab
  const text = tab.textContent ?? "";
  const match = text.match(/(\d+)/);
  return match ? Number(match[1]) : 0;
}

describe("Notificacoes — busca e Switch 'Apenas não lidas' aplicados em conjunto", () => {
  it("aplica busca + unreadOnly nos contadores das tabs e na lista", async () => {
    const user = userEvent.setup();
    renderPage();

    // Estado inicial: todas as 4 visíveis, "Todas" mostra 4
    expect(tabCount(/^Todas/)).toBe(4);
    expect(tabCount(/^Feedback/)).toBe(2);
    expect(tabCount(/^1:1/)).toBe(1);
    expect(tabCount(/^Avaliação/)).toBe(1);

    // Aplica busca "alpha" → 3 itens batem (n1, n2, n4)
    const search = screen.getByLabelText(/Buscar notificações/i);
    await user.type(search, "alpha");

    // eslint-disable-next-line no-console
    console.log("DEBUG tab text:", screen.getByRole("tab", { name: /^Todas/ }).textContent, "aria:", screen.getByRole("tab", { name: /^Todas/ }).getAttribute("aria-label"));
    // eslint-disable-next-line no-console
    console.log("DEBUG input value:", (screen.getByLabelText(/Buscar notificações/i) as HTMLInputElement).value);

    expect(tabCount(/^Todas/)).toBe(3);
    expect(tabCount(/^Feedback/)).toBe(2);
    expect(tabCount(/^1:1/)).toBe(0); // n3 não tem "alpha"
    expect(tabCount(/^Avaliação/)).toBe(1);

    // Liga "Apenas não lidas" → busca + unread aplicados juntos: só n1
    const switchEl = screen.getByRole("switch", { name: /Apenas não lidas/i });
    await user.click(switchEl);

    expect(tabCount(/^Todas/)).toBe(1);
    expect(tabCount(/^Feedback/)).toBe(1);
    expect(tabCount(/^1:1/)).toBe(0);
    expect(tabCount(/^Avaliação/)).toBe(0);

    // Lista mostra apenas n1 (Feedback alpha pendente)
    const list = screen.getByRole("list");
    const items = within(list).getAllByRole("listitem");
    expect(items).toHaveLength(1);
    expect(items[0]).toHaveTextContent(/Feedback alpha pendente/i);
    // n2 (lida) não pode aparecer
    expect(screen.queryByText(/Feedback alpha visto/i)).not.toBeInTheDocument();
    // n3 (sem "alpha") não pode aparecer
    expect(screen.queryByText(/Reunião agendada/i)).not.toBeInTheDocument();
    // n4 (lida) não pode aparecer
    expect(screen.queryByText(/Avaliação alpha concluída/i)).not.toBeInTheDocument();
  });
});
