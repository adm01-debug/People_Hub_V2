import "../mocks/auth";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, act } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { LiveAnnouncer } from "@/components/a11y/LiveAnnouncer";

// --- toast mocks (suppress noise) ---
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

// --- Configurable Supabase mock: forces an error on insert/delete for pdi_actions ---
const ERROR = { message: "RLS denied" };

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
    from: vi.fn((table: string) => ({
      insert: () =>
        thenable(
          table === "pdi_actions"
            ? { data: null, error: ERROR }
            : { data: null, error: null },
        ),
      delete: () =>
        thenable(
          table === "pdi_actions"
            ? { data: null, error: ERROR }
            : { data: null, error: null },
        ),
      update: () => thenable({ data: null, error: null }),
      upsert: () => thenable({ data: null, error: null }),
      select: () => thenable({ data: [], error: null }),
    })),
    rpc: vi.fn(() => Promise.resolve({ data: null, error: null })),
    channel: vi.fn(() => ({ on: vi.fn().mockReturnThis(), subscribe: vi.fn() })),
    removeChannel: vi.fn(),
  },
}));

// Import AFTER mocks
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

function CreateActionTester({ onResult }: { onResult: (ok: boolean) => void }) {
  const { createAction } = usePDIMutations();
  return (
    <button
      onClick={async () => {
        const ok = await createAction({ plan_id: "p1", title: "Falha" });
        onResult(ok);
      }}
    >
      go
    </button>
  );
}

function DeleteActionTester({ onResult }: { onResult: (ok: boolean) => void }) {
  const { deleteAction } = usePDIMutations();
  return (
    <button
      onClick={async () => {
        const ok = await deleteAction("a1");
        onResult(ok);
      }}
    >
      go
    </button>
  );
}

describe("PDI mutations error announces — regression", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("announces 'Erro ao criar ação do PDI' (assertive) when createAction fails", async () => {
    const result = vi.fn();
    render(
      <Wrapper>
        <CreateActionTester onResult={result} />
      </Wrapper>,
    );

    await act(async () => {
      screen.getByText("go").click();
    });

    await waitFor(
      () =>
        expect(screen.getByRole("alert")).toHaveTextContent("Erro ao criar ação do PDI"),
      { timeout: 1000 },
    );
    await waitFor(() => expect(result).toHaveBeenCalledWith(false));
  });

  it("announces 'Erro ao excluir ação do PDI' (assertive) when deleteAction fails", async () => {
    const result = vi.fn();
    render(
      <Wrapper>
        <DeleteActionTester onResult={result} />
      </Wrapper>,
    );

    await act(async () => {
      screen.getByText("go").click();
    });

    await waitFor(
      () =>
        expect(screen.getByRole("alert")).toHaveTextContent("Erro ao excluir ação do PDI"),
      { timeout: 1000 },
    );
    await waitFor(() => expect(result).toHaveBeenCalledWith(false));
  });
});
