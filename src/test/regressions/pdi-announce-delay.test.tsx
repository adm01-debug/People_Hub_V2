import "../mocks/auth";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { LiveAnnouncer } from "@/components/a11y/LiveAnnouncer";

// --- toast mocks ---
vi.mock("sonner", () => ({
  toast: Object.assign(vi.fn(), {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
    message: vi.fn(),
  }),
}));
vi.mock("@/hooks/use-toast", () => ({
  toast: vi.fn(),
  useToast: () => ({ toast: vi.fn(), dismiss: vi.fn(), toasts: [] }),
}));
vi.mock("@/hooks/useNotifications", () => ({
  createNotification: vi.fn().mockResolvedValue(undefined),
  useNotifications: () => ({ notifications: [], unreadCount: 0, markAsRead: vi.fn(), markAllAsRead: vi.fn() }),
}));

// Supabase mock — sucesso para pdi_actions
type Result = { data: unknown; error: unknown };
function thenable(result: Result) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const builder: any = {
    then: (resolve: (v: Result) => unknown) => Promise.resolve(result).then(resolve),
    eq: () => thenable(result),
    select: () => thenable(result),
    order: () => thenable(result),
    limit: () => thenable(result),
    maybeSingle: () => Promise.resolve(result),
    single: () => Promise.resolve(result),
  };
  return builder;
}
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: vi.fn(() => ({
      insert: () => thenable({ data: null, error: null }),
      delete: () => thenable({ data: null, error: null }),
      update: () => thenable({ data: null, error: null }),
      upsert: () => thenable({ data: null, error: null }),
      select: () => thenable({ data: [], error: null }),
    })),
    rpc: vi.fn(() => Promise.resolve({ data: null, error: null })),
    channel: vi.fn(() => ({ on: vi.fn().mockReturnThis(), subscribe: vi.fn() })),
    removeChannel: vi.fn(),
  },
}));

import { usePDIMutations } from "@/hooks/usePDIMutations";

function Wrapper({ children }: { children: React.ReactNode }) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  return (
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <LiveAnnouncer>{children}</LiveAnnouncer>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

function CreateTester() {
  const { createAction } = usePDIMutations();
  return (
    <button onClick={() => createAction({ plan_id: "p1", title: "t" })}>go</button>
  );
}
function DeleteTester() {
  const { deleteAction } = usePDIMutations();
  return <button onClick={() => deleteAction("a1")}>go</button>;
}

/**
 * announceSuccess agenda a chamada via setTimeout(..., 120) e depois o
 * LiveAnnouncer agenda o próximo paint via requestAnimationFrame antes de
 * setar o state. Validamos que:
 *  - antes dos 120ms, role="alert" está vazio;
 *  - após 120ms + flush de rAF/microtasks, contém a mensagem esperada.
 */
async function flushPaint() {
  await act(async () => {
    // dispara rAF callbacks pendentes
    await new Promise<void>((r) => requestAnimationFrame(() => r()));
  });
}

describe("PDI announces — delay de 120ms (sucesso)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("createAction: role='alert' vazio antes de 120ms e preenchido depois", async () => {
    render(
      <Wrapper>
        <CreateTester />
      </Wrapper>,
    );
    await act(async () => {
      screen.getByText("go").click();
      // resolve a Promise do supabase mock
      await Promise.resolve();
      await Promise.resolve();
    });

    const alert = screen.getByRole("alert");
    expect(alert.textContent ?? "").not.toContain("Ação adicionada ao plano PDI");

    // avança 119ms — ainda nada
    await act(async () => {
      vi.advanceTimersByTime(119);
    });
    expect(alert.textContent ?? "").not.toContain("Ação adicionada ao plano PDI");

    // cruza os 120ms
    await act(async () => {
      vi.advanceTimersByTime(1);
    });
    await flushPaint();

    expect(alert).toHaveTextContent("Ação adicionada ao plano PDI");
  });

  it("deleteAction: role='alert' vazio antes de 120ms e preenchido depois", async () => {
    render(
      <Wrapper>
        <DeleteTester />
      </Wrapper>,
    );
    await act(async () => {
      screen.getByText("go").click();
      await Promise.resolve();
      await Promise.resolve();
    });

    const alert = screen.getByRole("alert");
    expect(alert.textContent ?? "").not.toContain("Ação excluída");

    await act(async () => {
      vi.advanceTimersByTime(119);
    });
    expect(alert.textContent ?? "").not.toContain("Ação excluída");

    await act(async () => {
      vi.advanceTimersByTime(1);
    });
    await flushPaint();

    expect(alert).toHaveTextContent("Ação excluída");
  });
});
