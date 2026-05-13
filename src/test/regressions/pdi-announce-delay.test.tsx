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
function CreatePlanTester() {
  const { createPlan } = usePDIMutations();
  return (
    <button
      onClick={() =>
        createPlan({
          title: "Plano",
          start_date: "2025-01-01",
          end_date: "2025-12-31",
        })
      }
    >
      go
    </button>
  );
}
function CompletePlanTester() {
  const { updatePlan } = usePDIMutations();
  return <button onClick={() => updatePlan("p1", { status: "completed" }, 1)}>go</button>;
}
function CancelPlanTester() {
  const { updatePlan } = usePDIMutations();
  return <button onClick={() => updatePlan("p1", { status: "cancelled" }, 1)}>go</button>;
}

function DeletePlanTester() {
  const { deletePlan } = usePDIMutations();
  return <button onClick={() => deletePlan("p1")}>go</button>;
}

/**
 * Helper: confirma que role="alert" está vazio em ~80ms (antes do delay
 * padrão de 120ms) e recebe a mensagem esperada após o delay + flush de rAF.
 */
async function expectDelayedAlert(message: string) {
  const alert = screen.getByRole("alert");
  await new Promise((r) => setTimeout(r, 80));
  expect(alert.textContent ?? "").not.toContain(message);
  await waitFor(() => expect(alert).toHaveTextContent(message), { timeout: 1000 });
}

describe("PDI announces — delay de 120ms (sucesso)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("createAction: role='alert' vazio em ~80ms e preenchido após o delay", async () => {
    render(<Wrapper><CreateTester /></Wrapper>);
    await act(async () => { screen.getByText("go").click(); });
    await expectDelayedAlert("Ação do PDI criada");
  });

  it("deleteAction: role='alert' vazio em ~80ms e preenchido após o delay", async () => {
    render(<Wrapper><DeleteTester /></Wrapper>);
    await act(async () => { screen.getByText("go").click(); });
    await expectDelayedAlert("Ação do PDI excluída");
  });

  it("createPlan: role='alert' vazio em ~80ms e preenchido após o delay", async () => {
    render(<Wrapper><CreatePlanTester /></Wrapper>);
    await act(async () => { screen.getByText("go").click(); });
    await expectDelayedAlert("Plano PDI criado");
  });

  it("updatePlan(status=completed): role='alert' preenchido após o delay", async () => {
    render(<Wrapper><CompletePlanTester /></Wrapper>);
    await act(async () => { screen.getByText("go").click(); });
    await expectDelayedAlert("Plano PDI concluído");
  });

  it("updatePlan(status=cancelled): role='alert' preenchido após o delay", async () => {
    render(<Wrapper><CancelPlanTester /></Wrapper>);
    await act(async () => { screen.getByText("go").click(); });
    await expectDelayedAlert("Plano PDI cancelado");
  });

  it("deletePlan: role='alert' preenchido após o delay", async () => {
    render(<Wrapper><DeletePlanTester /></Wrapper>);
    await act(async () => { screen.getByText("go").click(); });
    await expectDelayedAlert("Plano PDI excluído");
  });
});
