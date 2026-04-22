/**
 * E2E-style: alterna login entre usuário A e B na mesma sessão de teste.
 * Garante que após cada `sendNotification` a live region (role="alert") emite
 * `Nova notificação: <title>` para o usuário logado.
 *
 * Mocks e estado vivem neste arquivo (vitest hoisting). O helper externo
 * (`authSessionSwitch.tsx`) expõe apenas APIs declarativas e o estado é
 * compartilhado através do `vi.hoisted` abaixo.
 */
import { describe, it, beforeEach, afterEach, expect, vi } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { useState, type ReactNode } from "react";
import { LiveAnnouncer } from "@/components/a11y/LiveAnnouncer";

const TEST_USERS = {
  A: { id: "11111111-1111-1111-1111-111111111111", email: "alice@example.com" },
  B: { id: "22222222-2222-2222-2222-222222222222", email: "bob@example.com" },
} as const;

const shared = vi.hoisted(() => ({
  user: null as { id: string; email: string } | null,
  rows: [] as Array<{ id: string; user_id: string; title: string; read: boolean; created_at: string }>,
  configs: [] as Array<{
    userId: string;
    table: string;
    event: string;
    onChange: (p: { new?: Record<string, unknown> }) => void;
  }>,
}));

vi.mock("@/hooks/useAuth", () => ({
  AuthProvider: ({ children }: { children: ReactNode }) => children,
  useAuth: () => {
    const u = shared.user;
    return {
      user: u ? { id: u.id, email: u.email, app_metadata: {}, user_metadata: {}, aud: "authenticated", created_at: new Date().toISOString() } : null,
      session: u ? { user: u, access_token: "x", refresh_token: "x", expires_in: 3600, token_type: "bearer" } : null,
      profile: u ? { id: u.id, full_name: u.email, email: u.email, department: null, job_title: null, avatar_url: null, manager_id: null } : null,
      roles: ["colaborador" as const],
      loading: false,
      signOut: vi.fn(async () => { shared.user = null; }),
      hasRole: () => true,
      refreshProfile: vi.fn(async () => {}),
    };
  },
}));

vi.mock("@/integrations/supabase/client", () => {
  function makeBuilder() {
    let filteredUserId: string | null = null;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let proxy: any;
    proxy = new Proxy({} as Record<string, unknown>, {
      get(target, prop: string) {
        if (prop === "then") {
          const uid = filteredUserId ?? shared.user?.id ?? null;
          const data = shared.rows.filter((r) => r.user_id === uid);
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
    });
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
    configs: Array<{ table: string; event: string; filter?: string; onChange: (p: { new?: Record<string, unknown> }) => void }>,
  ) => {
    for (const cfg of configs) {
      const m = cfg.filter?.match(/user_id=eq\.(.+)/);
      const userId = m?.[1] ?? shared.user?.id ?? "unknown";
      shared.configs.push({ userId, table: cfg.table, event: cfg.event, onChange: cfg.onChange });
    }
    return { __mock: "session-switch" };
  },
}));

import { useNotifications } from "@/hooks/useNotifications";

function NotificationsProbe() {
  const { unreadCount } = useNotifications();
  return <div data-testid="unread">{unreadCount}</div>;
}

// ---------- Helper APIs ----------

function renderSession(ui: ReactNode) {
  let bumpFn: () => void = () => {};
  function Wrapper() {
    const [n, setN] = useState(0);
    bumpFn = () => setN((v) => v + 1);
    return (
      <MemoryRouter>
        <LiveAnnouncer>
          <div key={`session-${shared.user?.id ?? "anon"}-${n}`}>{ui}</div>
        </LiveAnnouncer>
      </MemoryRouter>
    );
  }
  const utils = render(<Wrapper />);
  return { ...utils, rerender: () => bumpFn() };
}

async function loginAs(user: { id: string; email: string }, rerender: () => void) {
  await act(async () => {
    shared.user = user;
    rerender();
    await new Promise((r) => setTimeout(r, 30));
  });
}

async function logout(rerender: () => void) {
  await act(async () => {
    shared.user = null;
    shared.configs = [];
    rerender();
    await new Promise((r) => setTimeout(r, 30));
  });
}

async function sendNotification(targetUserId: string, title: string) {
  const row = {
    id: `n-${Math.random().toString(36).slice(2, 8)}`,
    user_id: targetUserId,
    title,
    read: false,
    created_at: new Date().toISOString(),
  };
  shared.rows = [row, ...shared.rows];
  const entry = shared.configs.find((c) => c.userId === targetUserId && c.table === "notifications" && c.event === "INSERT");
  if (!entry) throw new Error(`Nenhum handler INSERT para ${targetUserId}. Registry: ${JSON.stringify(shared.configs.map((c) => ({ uid: c.userId, t: c.table, e: c.event })))}`);
  await act(async () => {
    entry.onChange({ new: row });
  });
  for (let i = 0; i < 12; i++) {
    await act(async () => { await new Promise((r) => setTimeout(r, 40)); });
    if (document.querySelector('[role="alert"]')?.textContent) break;
  }
}

async function expectAnnouncement(text: string) {
  await waitFor(
    () => { expect(screen.getByRole("alert")).toHaveTextContent(text, { normalizeWhitespace: true }); },
    { timeout: 1500 },
  );
}

// ---------- Tests ----------

beforeEach(() => {
  shared.user = null;
  shared.rows = [];
  shared.configs = [];
});

afterEach(() => { vi.restoreAllMocks(); });

describe("E2E session switch — anúncio aria-live por usuário", () => {
  it("anuncia notificação para A, depois faz logout/login em B e anuncia para B", async () => {
    const { rerender } = renderSession(<NotificationsProbe />);

    await loginAs(TEST_USERS.A, rerender);
    await sendNotification(TEST_USERS.A.id, "Feedback de Alice");
    await expectAnnouncement("Nova notificação: Feedback de Alice");

    await logout(rerender);
    await loginAs(TEST_USERS.B, rerender);

    await sendNotification(TEST_USERS.B.id, "Tarefa atribuída a Bob");
    await expectAnnouncement("Nova notificação: Tarefa atribuída a Bob");
  });

  it("não vaza notificação de A para a sessão de B após troca de usuário", async () => {
    const { rerender } = renderSession(<NotificationsProbe />);

    await loginAs(TEST_USERS.A, rerender);
    await sendNotification(TEST_USERS.A.id, "Mensagem privada de Alice");
    await expectAnnouncement("Nova notificação: Mensagem privada de Alice");

    await logout(rerender);
    await loginAs(TEST_USERS.B, rerender);

    // 3s para o LiveAnnouncer limpar a região anterior.
    await new Promise((r) => setTimeout(r, 3100));

    await sendNotification(TEST_USERS.B.id, "Olá Bob");
    await expectAnnouncement("Nova notificação: Olá Bob");

    const alert = document.querySelector('[role="alert"]');
    expect(alert?.textContent).toContain("Olá Bob");
    expect(alert?.textContent).not.toContain("Alice");
  });
});
