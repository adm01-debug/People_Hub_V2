/**
 * E2E-style: alterna login entre usuário A e B na MESMA sessão de teste e
 * garante que após cada `sendNotification` a live region (role="alert")
 * emite `Nova notificação: <title>`.
 *
 * Estratégia simplificada (alinhada ao test util existente em
 * `notifications-bell-unread-and-announce.test.tsx`):
 *   - useAuth devolve sempre o usuário "ativo" (controlado pelo helper).
 *   - O canal realtime é registrado uma vez por sessão; ao alternar de
 *     usuário, recriamos o componente via `key` para reinscrever o canal
 *     com o novo `user.id`.
 */
import { describe, it, beforeEach, afterEach, expect, vi } from "vitest";
import { act, render, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { useState, type ReactNode } from "react";
import { LiveAnnouncer } from "@/components/a11y/LiveAnnouncer";

const TEST_USERS = {
  A: { id: "11111111-1111-1111-1111-111111111111", email: "alice@example.com" },
  B: { id: "22222222-2222-2222-2222-222222222222", email: "bob@example.com" },
} as const;

const shared = vi.hoisted(() => ({
  user: { id: "11111111-1111-1111-1111-111111111111", email: "alice@example.com" } as { id: string; email: string },
  rows: [] as Array<Record<string, unknown>>,
  handlers: new Map<string, (p: { new?: Record<string, unknown> }) => void>(),
}));

// Mock do useAuth — retorna referências ESTÁVEIS para o mesmo user.id.
// Sem isso, cada render produz um novo objeto `user`, o que faz
// `useCallback(load, [user])` do useNotifications virar uma nova função a
// cada render → useEffect(() => load(), [load]) → setState → re-render →
// loop infinito → o teste nunca alcança um estado estável e estoura o timeout.
const authRefs = new Map<string, ReturnType<typeof buildAuthValue>>();
function buildAuthValue(u: { id: string; email: string }) {
  return {
    user: { id: u.id, email: u.email, app_metadata: {}, user_metadata: {}, aud: "authenticated", created_at: new Date(0).toISOString() },
    session: { user: u, access_token: "x", refresh_token: "x", expires_in: 3600, token_type: "bearer" },
    profile: { id: u.id, full_name: u.email, email: u.email, department: null, job_title: null, avatar_url: null, manager_id: null },
    roles: ["colaborador" as const],
    loading: false,
    signOut: vi.fn(async () => {}),
    hasRole: () => true,
    refreshProfile: vi.fn(async () => {}),
  };
}
function getStableAuth() {
  const key = shared.user.id;
  let v = authRefs.get(key);
  if (!v) {
    v = buildAuthValue(shared.user);
    authRefs.set(key, v);
  }
  return v;
}

vi.mock("@/hooks/useAuth", () => ({
  AuthProvider: ({ children }: { children: ReactNode }) => children,
  useAuth: () => getStableAuth(),
}));

vi.mock("@/integrations/supabase/client", () => {
  function makeBuilder() {
    /* eslint-disable @typescript-eslint/no-explicit-any, prefer-const */
    let proxy: any;
    proxy = new Proxy({} as Record<string, unknown>, {
      get(target, prop: string) {
        if (prop === "then") {
          const data = shared.rows.filter((r) => r.user_id === shared.user.id);
          return (resolve: (v: { data: typeof data; error: null }) => unknown) =>
            Promise.resolve({ data, error: null }).then(resolve);
        }
        if (!(prop in target)) target[prop] = (..._args: unknown[]) => proxy;
        return target[prop];
      },
    });
    /* eslint-enable @typescript-eslint/no-explicit-any, prefer-const */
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
      if (cfg.table === "notifications" && cfg.event === "INSERT") {
        const m = cfg.filter?.match(/user_id=eq\.(.+)/);
        const userId = m?.[1] ?? shared.user.id;
        shared.handlers.set(userId, cfg.onChange);
      }
    }
    return { __mock: "session-switch" };
  },
}));

import { useNotifications } from "@/hooks/useNotifications";

import { ROUTER_FUTURE_FLAGS } from "../utils/routerFutureFlags";
function NotificationsProbe() {
  const { unreadCount } = useNotifications();
  return <div data-testid="unread">{unreadCount}</div>;
}

function renderSession() {
  let bumpFn: () => void = () => {};
  function Wrapper() {
    const [n, setN] = useState(0);
    bumpFn = () => setN((v) => v + 1);
    return (
      <MemoryRouter future={ROUTER_FUTURE_FLAGS}>
        <LiveAnnouncer>
          <div key={`session-${shared.user.id}-${n}`}>
            <NotificationsProbe />
          </div>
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
  // simulado: limpamos handlers do usuário anterior
  shared.handlers.clear();
  rerender();
  await new Promise((r) => setTimeout(r, 10));
}

async function flushTimers(ms: number) {
  // Envolve o avanço do tempo real em act() para que os setState disparados
  // por setTimeout/requestAnimationFrame (useNotifications 150ms + LiveAnnouncer rAF)
  // sejam aplicados no commit correto e não gerem warnings de "not wrapped in act".
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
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
  const handler = shared.handlers.get(targetUserId);
  if (!handler) {
    throw new Error(
      `Sem handler para ${targetUserId}. Handlers: ${[...shared.handlers.keys()].join(",")}`,
    );
  }
  await act(async () => {
    handler({ new: row });
  });
  // useNotifications atrasa o announce em 150ms + LiveAnnouncer faz um rAF.
  // Damos folga para o commit assertivo antes das asserções.
  await flushTimers(250);
}

async function expectAnnouncement(text: string) {
  await waitFor(
    () => {
      const alert = document.querySelector('[role="alert"]');
      expect(alert?.textContent ?? "").toContain(text);
    },
    { timeout: 3000, interval: 50 },
  );
}

beforeEach(() => {
  shared.user = TEST_USERS.A;
  shared.rows = [];
  shared.handlers.clear();
});

afterEach(() => { vi.restoreAllMocks(); });

describe("E2E session switch — anúncio aria-live por usuário", () => {
  it("anuncia notificação para A, depois faz logout/login em B e anuncia para B", { timeout: 15000 }, async () => {
    const { rerender } = renderSession();
    // Sessão A já ativa por default
    await act(async () => { await new Promise((r) => setTimeout(r, 50)); });

    await sendNotification(TEST_USERS.A.id, "Feedback de Alice");
    await expectAnnouncement("Nova notificação: Feedback de Alice");

    // Limpa a live region para garantir que o próximo check veja um novo commit
    await act(async () => {
      const alert = document.querySelector('[role="alert"]');
      if (alert) alert.textContent = "";
      await new Promise((r) => setTimeout(r, 50));
    });

    await logout(rerender);
    await loginAs(TEST_USERS.B, rerender);

    await sendNotification(TEST_USERS.B.id, "Tarefa atribuída a Bob");
    await expectAnnouncement("Nova notificação: Tarefa atribuída a Bob");
  });

  it("não vaza notificação de A para a sessão de B após troca de usuário", { timeout: 15000 }, async () => {
    const { rerender } = renderSession();
    await new Promise((r) => setTimeout(r, 30));

    await sendNotification(TEST_USERS.A.id, "Mensagem privada de Alice");
    await expectAnnouncement("Nova notificação: Mensagem privada de Alice");

    await logout(rerender);
    await loginAs(TEST_USERS.B, rerender);

    await new Promise((r) => setTimeout(r, 3100));

    await sendNotification(TEST_USERS.B.id, "Olá Bob");
    await expectAnnouncement("Nova notificação: Olá Bob");

    const alert = document.querySelector('[role="alert"]');
    expect(alert?.textContent).toContain("Olá Bob");
    expect(alert?.textContent).not.toContain("Alice");
  });
});
