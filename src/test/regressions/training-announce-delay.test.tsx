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

// Supabase mock — `training_enrollments` precisa devolver linha com trainings.title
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
    select: () => {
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

import { useTrainingMutations } from "@/hooks/useTrainings";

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

function EnrollTester() {
  const { enroll } = useTrainingMutations();
  return <button onClick={() => enroll("course-1")}>go</button>;
}

function CompleteTester() {
  const { updateProgress } = useTrainingMutations();
  return <button onClick={() => updateProgress("enr1", 100)}>go</button>;
}

async function expectDelayedAlert(message: string) {
  const alert = screen.getByRole("alert");
  // Antes de 120ms: anúncio ainda não foi setado
  await new Promise((r) => setTimeout(r, 80));
  expect(alert.textContent ?? "").not.toContain(message);
  // Após o delay + rAF: mensagem aparece
  await waitFor(() => expect(alert).toHaveTextContent(message), { timeout: 1000 });
}

describe("Treinamento announces — delay de 120ms (sucesso)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("enroll: role='alert' vazio em ~80ms e preenchido após o delay", async () => {
    render(<Wrapper><EnrollTester /></Wrapper>);
    await act(async () => {
      screen.getByText("go").click();
    });
    await expectDelayedAlert("Matrícula no curso realizada");
  });

  it("updateProgress=100: role='alert' vazio em ~80ms e preenchido após o delay", async () => {
    render(<Wrapper><CompleteTester /></Wrapper>);
    await act(async () => {
      screen.getByText("go").click();
    });
    await expectDelayedAlert("Treinamento concluído com sucesso");
  });
});
