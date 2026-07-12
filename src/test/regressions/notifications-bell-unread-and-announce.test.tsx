/**
 * Teste integrado: ao chegar uma notificação via realtime INSERT, o
 * NotificationsBell deve, simultaneamente:
 *   1. Atualizar o badge de unreadCount (texto visível e aria-label).
 *   2. Atualizar o texto do LiveAnnouncer (region role="alert") com
 *      exatamente "Nova notificação: <title>".
 *   3. Emitir logs de debug em useNotifications para rastreabilidade.
 *
 * O fluxo é:
 *   realtime INSERT → setTimeout(150) → announce(assertive)
 *                  → loadRef() → supabase.from("notifications").select(...)
 *                  → setNotifications → unreadCount recalculado → badge re-renderiza.
 */
import "../mocks/auth";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { LiveAnnouncer } from "@/components/a11y/LiveAnnouncer";
import { NotificationsBell } from "@/components/notifications/NotificationsBell";
import { TooltipProvider } from "@/components/ui/tooltip";
import { logger } from "@/lib/logger";

import { ROUTER_FUTURE_FLAGS } from "../utils/routerFutureFlags";
// --- Supabase mock controlável ---------------------------------------------
// Precisamos que `supabase.from("notifications").select(...).order(...).limit(...)`
// seja "thenable" e retorne uma lista variável (estado externo) para simular
// reload após o INSERT.
const supabaseState: { rows: Array<Record<string, unknown>> } = { rows: [] };

function makeBuilder() {
  const result = () => ({ data: supabaseState.rows, error: null });
  /* eslint-disable @typescript-eslint/no-explicit-any, prefer-const */
  let proxy: any;
  const handler: ProxyHandler<Record<string, unknown>> = {
    get(target, prop: string) {
      if (prop === "then") {
        return (resolve: (v: ReturnType<typeof result>) => unknown) =>
          Promise.resolve(result()).then(resolve);
      }
      if (!(prop in target)) target[prop] = (..._args: unknown[]) => proxy;
      return target[prop];
    },
  };
  proxy = new Proxy({}, handler);
  /* eslint-enable @typescript-eslint/no-explicit-any, prefer-const */
  return proxy;
}

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: vi.fn(() => makeBuilder()),
    rpc: vi.fn(() => Promise.resolve({ data: [], error: null })),
    removeChannel: vi.fn(),
  },
}));

// --- Realtime mock que captura os handlers e expõe trigger ------------------
type OnChange = (payload: { new?: Record<string, unknown> }) => void;
type RealtimeConfig = { table: string; event: string; onChange: OnChange };
const realtimeRegistry: { configs: RealtimeConfig[] } = { configs: [] };

vi.mock("@/lib/realtime", () => ({
  createRealtimeChannel: (
    _name: string,
    configs: RealtimeConfig[],
    _onStatus?: (s: string) => void,
  ) => {
    realtimeRegistry.configs = configs;
    return { __mock: "bell-test" };
  },
}));

function triggerInsert(row: Record<string, unknown>) {
  const cfg = realtimeRegistry.configs.find(
    (c) => c.table === "notifications" && c.event === "INSERT",
  );
  if (!cfg) throw new Error("INSERT handler não registrado");
  cfg.onChange({ new: row });
}

function renderBell() {
  return render(
    <MemoryRouter future={ROUTER_FUTURE_FLAGS}>
      <TooltipProvider>
        <LiveAnnouncer>
          <NotificationsBell />
        </LiveAnnouncer>
      </TooltipProvider>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  supabaseState.rows = [];
  realtimeRegistry.configs = [];
  logger.setLevel("debug");
});

afterEach(() => {
  logger.setLevel(null);
  vi.restoreAllMocks();
});

describe("NotificationsBell — unreadCount + LiveAnnouncer + logs", () => {
  it("atualiza badge unreadCount, anuncia texto correto e emite logs ao receber INSERT", async () => {
    const debugSpy = vi.spyOn(console, "debug").mockImplementation(() => {});
    renderBell();

    // Estado inicial: sem notificações → sem badge visível.
    const bellInitial = await screen.findByRole("button", { name: /notificações/i });
    expect(bellInitial).toHaveAttribute("aria-label", "Notificações");
    expect(within(bellInitial).queryByText(/^\d+\+?$/)).toBeNull();

    const alertRegion = await screen.findByRole("alert");
    expect(alertRegion).toHaveTextContent("");

    // Simula a chegada da notificação no banco antes de disparar o realtime,
    // para que o reload subsequente devolva 1 não lida.
    const newRow = {
      id: "n-1",
      user_id: "test-user-id",
      type: "feedback",
      title: "Novo feedback de Carla",
      message: null,
      link: null,
      read: false,
      created_at: new Date().toISOString(),
    };
    supabaseState.rows = [newRow];

    act(() => {
      triggerInsert(newRow);
    });

    // 1) LiveAnnouncer recebe a frase exata.
    await waitFor(
      () => {
        expect(screen.getByRole("alert")).toHaveTextContent(
          "Nova notificação: Novo feedback de Carla",
          { normalizeWhitespace: true },
        );
      },
      { timeout: 1500 },
    );

    // 2) Badge de unreadCount aparece no botão (e aria-label reflete contagem).
    await waitFor(() => {
      const bell = screen.getByRole("button", { name: /Notificações, 1 não lidas/i });
      expect(within(bell).getByText("1")).toBeInTheDocument();
    });

    // 3) Logs de debug emitidos: chegada do INSERT e momento do announce.
    const calls = debugSpy.mock.calls.map((args) => args.join(" "));
    expect(calls.some((line) => line.includes("[useNotifications] realtime INSERT"))).toBe(true);
    expect(calls.some((line) => line.includes("[useNotifications] announcing"))).toBe(true);
  });

  it("incrementa badge para 2 e re-anuncia em segundo INSERT", async () => {
    renderBell();
    await screen.findByRole("button", { name: /notificações/i });

    const row1 = {
      id: "n-a",
      user_id: "test-user-id",
      type: "objective",
      title: "Meta atualizada",
      read: false,
      created_at: new Date().toISOString(),
    };
    supabaseState.rows = [row1];
    act(() => triggerInsert(row1));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Nova notificação: Meta atualizada");
      expect(screen.getByRole("button", { name: /1 não lidas/i })).toBeInTheDocument();
    });

    const row2 = {
      id: "n-b",
      user_id: "test-user-id",
      type: "training",
      title: "Treinamento liberado",
      read: false,
      created_at: new Date().toISOString(),
    };
    supabaseState.rows = [row2, row1];
    act(() => triggerInsert(row2));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Nova notificação: Treinamento liberado");
      expect(screen.getByRole("button", { name: /2 não lidas/i })).toBeInTheDocument();
    });
  });
});
