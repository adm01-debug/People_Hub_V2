import "../mocks/auth";
import "../mocks/supabase";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { LiveAnnouncer } from "@/components/a11y/LiveAnnouncer";
import { NotificationsBell } from "@/components/notifications/NotificationsBell";
import { TooltipProvider } from "@/components/ui/tooltip";

import { ROUTER_FUTURE_FLAGS } from "../utils/routerFutureFlags";
type OnChange = (payload: { new?: Record<string, unknown> }) => void;

vi.mock("@/lib/realtime", () => {
  const handlers = new Map<string, OnChange>();
  (globalThis as unknown as { __triggerNotifInsert: (row: Record<string, unknown>) => void }).__triggerNotifInsert =
    (row) => handlers.get("INSERT")?.({ new: row });
  return {
    createRealtimeChannel: (
      _name: string,
      configs: Array<{ event: string; onChange: OnChange }>,
    ) => {
      configs.forEach((c) => handlers.set(c.event, c.onChange));
      return { __mock: true };
    },
  };
});

function renderTree() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter future={ROUTER_FUTURE_FLAGS}>
        <TooltipProvider>
          <LiveAnnouncer>
            <NotificationsBell />
          </LiveAnnouncer>
        </TooltipProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("notifications announce — regression", () => {
  beforeEach(() => {
    // Ensure handlers map is fresh for each test by re-importing the mock
    // is not needed — the module-level Map persists, but only INSERT/UPDATE/DELETE
    // keys are written to. Re-registering on mount overwrites them.
  });

  afterEach(() => {
    delete (globalThis as unknown as { __triggerNotifInsert?: unknown }).__triggerNotifInsert;
  });

  it("announces 'Nova notificação: <title>' on realtime INSERT (assertive)", async () => {
    renderTree();

    // Initially the assertive live region exists and is empty
    const alertRegion = await screen.findByRole("alert");
    expect(alertRegion).toHaveTextContent("");

    // Trigger a synthetic realtime INSERT
    act(() => {
      (
        globalThis as unknown as {
          __triggerNotifInsert: (row: Record<string, unknown>) => void;
        }
      ).__triggerNotifInsert({
        id: "n1",
        title: "Novo feedback de Ana",
        user_id: "test-user-id",
        type: "feedback",
        message: null,
        link: null,
        read: false,
        created_at: new Date().toISOString(),
      });
    });

    // The hook delays announce by 150ms; LiveAnnouncer also waits a frame before
    // setting the message. Real timers + waitFor cover both.
    await waitFor(
      () => {
        const alert = screen.getByRole("alert");
        expect(alert.textContent).toMatch(/Nova notificação: Novo feedback de Ana/);
      },
      { timeout: 2000 },
    );
  });
});
