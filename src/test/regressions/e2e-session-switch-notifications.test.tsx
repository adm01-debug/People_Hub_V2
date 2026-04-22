/**
 * E2E-style: alterna login entre usuário A e B na mesma sessão de teste.
 * Garante que após cada `sendNotification` a live region (role="alert") emite
 * exatamente `Nova notificação: <title>` para o usuário logado, sem vazar a
 * mensagem para o outro usuário.
 *
 * Os `vi.mock` ficam neste arquivo (não no helper) para que o vitest faça o
 * hoisting correto e os módulos `@/hooks/useAuth`, `@/integrations/supabase/client`
 * e `@/lib/realtime` sejam interceptados antes de qualquer import.
 */
import { describe, it, beforeEach, afterEach, expect, vi } from "vitest";
import {
  TEST_USERS,
  expectAnnouncement,
  loginAs,
  logout,
  realtimeRegistry,
  renderSession,
  resetSessionHelpers,
  sendNotification,
  sessionState,
  supabaseStore,
  type RealtimeConfig,
} from "../utils/authSessionSwitch";

vi.mock("@/hooks/useAuth", async () => {
  const React = await import("react");
  return {
    AuthProvider: ({ children }: { children: React.ReactNode }) => children,
    useAuth: () => {
      const u = sessionState.user;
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
          sessionState.user = null;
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
          const uid = filteredUserId ?? sessionState.user?.id ?? null;
          const data = supabaseStore.rows.filter((r) => r.user_id === uid);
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
    configs: RealtimeConfig[],
    _onStatus?: (s: string) => void,
  ) => {
    for (const cfg of configs) {
      const match = cfg.filter?.match(/user_id=eq\.(.+)/);
      const userId = match?.[1] ?? sessionState.user?.id ?? "unknown";
      realtimeRegistry.configs.push({ userId, cfg });
    }
    return { __mock: "session-switch" };
  },
}));

// Importamos useNotifications APÓS os vi.mock (hoisting do vitest garante a
// ordem correta para os mocks; o import abaixo apenas existe para o probe).
import { useNotifications } from "@/hooks/useNotifications";

function NotificationsProbe() {
  const { unreadCount } = useNotifications();
  return <div data-testid="unread">{unreadCount}</div>;
}

beforeEach(() => {
  resetSessionHelpers();
});

afterEach(() => {
  vi.restoreAllMocks();
});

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

    // Após 3s o LiveAnnouncer limpa a região; aguardamos para garantir
    // que a próxima asserção reflete apenas o anúncio destinado a B.
    await new Promise((r) => setTimeout(r, 3100));

    await sendNotification(TEST_USERS.B.id, "Olá Bob");
    await expectAnnouncement("Nova notificação: Olá Bob");

    const alert = document.querySelector('[role="alert"]');
    expect(alert?.textContent).toContain("Olá Bob");
    expect(alert?.textContent).not.toContain("Alice");
  });
});
