import "../mocks/auth";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor, act } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { LiveAnnouncer } from "@/components/a11y/LiveAnnouncer";

// --- Sonner mock (avoid noise) ---
vi.mock("sonner", () => ({
  toast: Object.assign(vi.fn(), {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
    message: vi.fn(),
  }),
}));

// --- use-toast mock (objectives mutations use this) ---
vi.mock("@/hooks/use-toast", () => ({
  toast: vi.fn(),
  useToast: () => ({ toast: vi.fn(), dismiss: vi.fn(), toasts: [] }),
}));

// --- createNotification mock ---
vi.mock("@/hooks/useNotifications", () => ({
  createNotification: vi.fn().mockResolvedValue(undefined),
  useNotifications: () => ({ notifications: [], unreadCount: 0, markAsRead: vi.fn(), markAllAsRead: vi.fn() }),
}));

// --- Supabase client mock tailored for this suite ---
// We need:
//   - .insert(...) → resolves { error: null }
//   - .update(...).eq(...) → resolves { error: null }
//   - .from("training_enrollments").select("*, trainings(title)").eq("id", ...).maybeSingle()
//       → resolves { data: { id: "enr1", trainings: { title: "Curso X" } }, error: null }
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

function makeFromBuilder(table: string) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const api: any = {
    insert: () => thenable({ data: null, error: null }),
    update: () => thenable({ data: null, error: null }),
    delete: () => thenable({ data: null, error: null }),
    upsert: () => thenable({ data: null, error: null }),
    select: (_cols?: string) => {
      if (table === "training_enrollments") {
        return thenable({
          data: { id: "enr1", trainings: { title: "Curso X" } },
          error: null,
        });
      }
      return thenable({ data: [], error: null });
    },
  };
  return api;
}

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: vi.fn((table: string) => makeFromBuilder(table)),
    rpc: vi.fn(() => Promise.resolve({ data: null, error: null })),
    channel: vi.fn(() => ({ on: vi.fn().mockReturnThis(), subscribe: vi.fn() })),
    removeChannel: vi.fn(),
  },
}));

// Now import hooks AFTER mocks are in place
import { useObjectiveMutations } from "@/hooks/useObjectiveMutations";
import { useOneOnOneMutations } from "@/hooks/useOneOnOneMutations";
import { useTrainingMutations } from "@/hooks/useTrainings";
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

function ObjectiveTester() {
  const { createObjective } = useObjectiveMutations();
  return (
    <button
      onClick={() =>
        createObjective({
          title: "OKR Q1",
          scope: "individual",
          period: "2025-Q1",
        })
      }
    >
      go
    </button>
  );
}

function OneOnOneTester() {
  const { createMeeting } = useOneOnOneMutations();
  return (
    <button
      onClick={() =>
        createMeeting({
          report_id: "user-b",
          scheduled_at: new Date("2025-06-01T10:00:00Z").toISOString(),
          duration_minutes: 30,
        })
      }
    >
      go
    </button>
  );
}

function TrainingTester() {
  const { updateProgress } = useTrainingMutations();
  return <button onClick={() => updateProgress("enr1", 100)}>go</button>;
}

function PDICreateActionTester() {
  const { createAction } = usePDIMutations();
  return (
    <button onClick={() => createAction({ plan_id: "p1", title: "Estudar testes" })}>go</button>
  );
}

function PDIDeleteActionTester() {
  const { deleteAction } = usePDIMutations();
  return <button onClick={() => deleteAction("a1")}>go</button>;
}

describe("mutations announce — regression", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("announces 'Objetivo criado com sucesso' on createObjective (assertive)", async () => {
    render(
      <Wrapper>
        <ObjectiveTester />
      </Wrapper>,
    );
    await act(async () => {
      screen.getByText("go").click();
    });
    await waitFor(
      () => expect(screen.getByRole("alert")).toHaveTextContent("Objetivo criado com sucesso"),
      { timeout: 1000 },
    );
  });

  it("announces 'Reunião 1:1 agendada' on createMeeting (assertive)", async () => {
    render(
      <Wrapper>
        <OneOnOneTester />
      </Wrapper>,
    );
    await act(async () => {
      screen.getByText("go").click();
    });
    await waitFor(
      () => expect(screen.getByRole("alert")).toHaveTextContent("Reunião 1:1 agendada"),
      { timeout: 1000 },
    );
  });

  it("announces 'Treinamento concluído com sucesso' on updateProgress=100 (assertive)", async () => {
    render(
      <Wrapper>
        <TrainingTester />
      </Wrapper>,
    );
    await act(async () => {
      screen.getByText("go").click();
    });
    await waitFor(
      () =>
        expect(screen.getByRole("alert")).toHaveTextContent(
          "Treinamento concluído com sucesso",
        ),
      { timeout: 1500 },
    );
  });

  it("announces 'Ação do PDI criada' on PDI createAction (assertive)", async () => {
    render(
      <Wrapper>
        <PDICreateActionTester />
      </Wrapper>,
    );
    await act(async () => {
      screen.getByText("go").click();
    });
    await waitFor(
      () => expect(screen.getByRole("alert")).toHaveTextContent("Ação do PDI criada"),
      { timeout: 1000 },
    );
  });

  it("announces 'Ação do PDI excluída' on PDI deleteAction (assertive)", async () => {
    render(
      <Wrapper>
        <PDIDeleteActionTester />
      </Wrapper>,
    );
    await act(async () => {
      screen.getByText("go").click();
    });
    await waitFor(
      () => expect(screen.getByRole("alert")).toHaveTextContent("Ação do PDI excluída"),
      { timeout: 1000 },
    );
  });
});
