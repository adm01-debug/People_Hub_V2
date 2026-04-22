/**
 * E2E-style helper para alternar rapidamente entre dois usuários (A e B)
 * dentro da MESMA sessão de teste.
 *
 * Estratégia:
 *   - Os `vi.mock` ficam neste arquivo. Para sobreviver ao hoisting do
 *     vitest, o estado mutável é declarado via `vi.hoisted()`, garantindo
 *     que as factories de `useAuth`, `supabase` e `realtime` compartilhem
 *     a mesma referência de objeto que o helper expõe ao teste.
 *   - O teste só precisa importar este módulo no topo (sem mexer em mocks).
 */
import { ReactNode, useState } from "react";
import { act, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import { LiveAnnouncer } from "@/components/a11y/LiveAnnouncer";

export type MockUser = { id: string; email: string };
export type Row = {
  id: string;
  user_id: string;
  type: string;
  title: string;
  message: string | null;
  link: string | null;
  read: boolean;
  created_at: string;
};
export type RealtimeConfig = {
  table: string;
  event: string;
  filter?: string;
  onChange: (payload: { new?: Partial<Row> }) => void;
};

// `vi.hoisted` é içado para o topo do módulo (antes dos imports), então as
// factories de `vi.mock` abaixo conseguem fechar sobre estes objetos sem
// ReferenceError. As mesmas referências são exportadas para uso no teste.
const state = vi.hoisted(() => {
  return {
    sessionState: { user: null as { id: string; email: string } | null },
    supabaseStore: { rows: [] as Array<Record<string, unknown>> },
    realtimeRegistry: {
      configs: [] as Array<{
        userId: string;
        cfg: {
          table: string;
          event: string;
          filter?: string;
          onChange: (payload: { new?: Record<string, unknown> }) => void;
        };
      }>,
    },
  };
});

export const sessionState = state.sessionState;
export const supabaseStore = state.supabaseStore as { rows: Row[] };
export const realtimeRegistry = state.realtimeRegistry as {
  configs: Array<{ userId: string; cfg: RealtimeConfig }>;
};

vi.mock("@/hooks/useAuth", () => {
  return {
    AuthProvider: ({ children }: { children: ReactNode }) => children,
    useAuth: () => {
      const u = state.sessionState.user;
      return {
        user: u
          ? {
              id: u.id,
              email: u.email,
              app_metadata: {},
              user_metadata: {},
              aud: "authenticated",
              created_at: new Date().toISOString(),
            }
          : null,
        session: u
          ? { user: u, access_token: "x", refresh_token: "x", expires_in: 3600, token_type: "bearer" }
          : null,
        profile: u
          ? {
              id: u.id,
              full_name: u.email,
              email: u.email,
              department: null,
              job_title: null,
              avatar_url: null,
              manager_id: null,
            }
          : null,
        roles: ["colaborador" as const],
        loading: false,
        signOut: vi.fn(async () => {
          state.sessionState.user = null;
        }),
        hasRole: () => true,
        refreshProfile: vi.fn(async () => {}),
      };
    },
  };
});

vi.mock("@/integrations/supabase/client", () => {
  function makeBuilder() {
    let filteredUserId: string | null = null;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let proxy: any;
    const handler: ProxyHandler<Record<string, unknown>> = {
      get(target, prop: string) {
        if (prop === "then") {
          const uid = filteredUserId ?? state.sessionState.user?.id ?? null;
          const data = state.supabaseStore.rows.filter(
            (r) => (r as { user_id: string }).user_id === uid,
          );
          return (resolve: (v: { data: typeof data; error: null }) => unknown) =>
            Promise.resolve({ data, error: null }).then(resolve);
        }
        if (prop === "eq") {
          return (col: string, val: string) => {
            if (col === "user_id") filteredUserId = val;
            return proxy;
          };
        }
        if (!(prop in target)) target[prop] = (..._args: unknown[]) => proxy;
        return target[prop];
      },
    };
    proxy = new Proxy({}, handler);
    return proxy;
  }
  return {
    supabase: {
      from: vi.fn(() => makeBuilder()),
      rpc: vi.fn(() => Promise.resolve({ data: [], error: null })),
      removeChannel: vi.fn(),
    },
  };
});

vi.mock("@/lib/realtime", () => ({
  createRealtimeChannel: (
    _name: string,
    configs: Array<{
      table: string;
      event: string;
      filter?: string;
      onChange: (payload: { new?: Record<string, unknown> }) => void;
    }>,
    _onStatus?: (s: string) => void,
  ) => {
    for (const cfg of configs) {
      const match = cfg.filter?.match(/user_id=eq\.(.+)/);
      const userId = match?.[1] ?? state.sessionState.user?.id ?? "unknown";
      state.realtimeRegistry.configs.push({ userId, cfg });
    }
    return { __mock: "session-switch" };
  },
}));

export const TEST_USERS = {
  A: { id: "11111111-1111-1111-1111-111111111111", email: "alice@example.com" },
  B: { id: "22222222-2222-2222-2222-222222222222", email: "bob@example.com" },
} as const;

export function resetSessionHelpers() {
  state.sessionState.user = null;
  state.supabaseStore.rows = [];
  state.realtimeRegistry.configs = [];
}

export async function loginAs(user: MockUser, rerender: () => void) {
  await act(async () => {
    state.sessionState.user = user;
    rerender();
    await new Promise((r) => setTimeout(r, 30));
  });
}

export async function logout(rerender: () => void) {
  await act(async () => {
    state.sessionState.user = null;
    state.realtimeRegistry.configs = [];
    rerender();
    await new Promise((r) => setTimeout(r, 30));
  });
}

export async function sendNotification(targetUserId: string, title: string) {
  const row: Row = {
    id: `n-${Math.random().toString(36).slice(2, 8)}`,
    user_id: targetUserId,
    type: "feedback",
    title,
    message: null,
    link: null,
    read: false,
    created_at: new Date().toISOString(),
  };
  state.supabaseStore.rows = [row, ...state.supabaseStore.rows];
  const entry = state.realtimeRegistry.configs.find(
    (c) =>
      c.userId === targetUserId && c.cfg.table === "notifications" && c.cfg.event === "INSERT",
  );
  if (!entry) {
    // eslint-disable-next-line no-console
    console.log("[helper] registry contents:", JSON.stringify(state.realtimeRegistry.configs.map((c) => ({ uid: c.userId, t: c.cfg.table, e: c.cfg.event, f: c.cfg.filter }))));
    throw new Error(`Nenhum handler INSERT registrado para ${targetUserId}`);
  }
  await act(async () => {
    entry.cfg.onChange({ new: row });
  });
  // Pump RAF/timers até o LiveAnnouncer commitar o setAssertiveMsg.
  for (let i = 0; i < 12; i++) {
    await act(async () => {
      await new Promise((r) => setTimeout(r, 40));
    });
    if (document.querySelector('[role="alert"]')?.textContent) break;
  }
}

export async function expectAnnouncement(text: string) {
  await waitFor(
    () => {
      expect(screen.getByRole("alert")).toHaveTextContent(text, { normalizeWhitespace: true });
    },
    { timeout: 1500 },
  );
}

export function renderSession(ui: ReactNode) {
  let bumpFn: () => void = () => {};
  function Wrapper() {
    const [n, setN] = useState(0);
    bumpFn = () => setN((v) => v + 1);
    return (
      <MemoryRouter>
        <LiveAnnouncer>
          <div key={`session-${state.sessionState.user?.id ?? "anon"}-${n}`}>{ui}</div>
        </LiveAnnouncer>
      </MemoryRouter>
    );
  }
  const utils = render(<Wrapper />);
  return { ...utils, rerender: () => bumpFn() };
}
