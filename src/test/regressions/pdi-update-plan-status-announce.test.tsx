import "../mocks/auth";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, act, waitFor } from "@testing-library/react";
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

// Configurable error switch per test
let updateError: { message: string } | null = null;

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: vi.fn(() => ({
      insert: () => thenable({ data: null, error: null }),
      delete: () => thenable({ data: null, error: null }),
      update: () => thenable({ data: null, error: updateError }),
      upsert: () => thenable({ data: null, error: null }),
      select: () => thenable({ data: [], error: null }),
    })),
    rpc: vi.fn(() => Promise.resolve({ data: null, error: null })),
    channel: vi.fn(() => ({ on: vi.fn().mockReturnThis(), subscribe: vi.fn() })),
    removeChannel: vi.fn(),
  },
}));

import { usePDIMutations } from "@/hooks/usePDIMutations";
import type { PDIPlan } from "@/hooks/pdi.types";

import { ROUTER_FUTURE_FLAGS } from "../utils/routerFutureFlags";
function Wrapper({ children }: { children: React.ReactNode }) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  return (
    <QueryClientProvider client={qc}>
      <MemoryRouter future={ROUTER_FUTURE_FLAGS}>
        <LiveAnnouncer>{children}</LiveAnnouncer>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

function UpdateStatusTester({ status }: { status: PDIPlan["status"] }) {
  const { updatePlan } = usePDIMutations();
  return <button onClick={() => updatePlan("p1", { status }, 1)}>go</button>;
}


describe("PDI updatePlan — announces assertivos por status", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    updateError = null;
  });

  it("status='completed' anuncia 'Plano PDI concluído' em role='alert'", async () => {
    render(
      <Wrapper>
        <UpdateStatusTester status="completed" />
      </Wrapper>,
    );
    await act(async () => {
      screen.getByText("go").click();
    });
    await waitFor(
      () => expect(screen.getByRole("alert")).toHaveTextContent("Plano PDI concluído"),
      { timeout: 1000 },
    );
  });

  it("status='cancelled' anuncia 'Plano PDI cancelado' em role='alert'", async () => {
    render(
      <Wrapper>
        <UpdateStatusTester status="cancelled" />
      </Wrapper>,
    );
    await act(async () => {
      screen.getByText("go").click();
    });
    await waitFor(
      () => expect(screen.getByRole("alert")).toHaveTextContent("Plano PDI cancelado"),
      { timeout: 1000 },
    );
  });

  it("status='active' não dispara announce assertivo (silencioso por design)", async () => {
    render(
      <Wrapper>
        <UpdateStatusTester status="active" />
      </Wrapper>,
    );
    await act(async () => {
      screen.getByText("go").click();
    });
    // dá tempo do delay de 120ms passar
    await new Promise((r) => setTimeout(r, 250));
    const alert = screen.getByRole("alert");
    expect(alert.textContent ?? "").not.toContain("Plano PDI");
  });
});
