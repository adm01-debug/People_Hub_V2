/**
 * E2E-style helper para alternar rapidamente entre dois usuários (A e B)
 * dentro da MESMA sessão de teste, sem recarregar provedores.
 *
 * Cenário coberto:
 *   - Login como usuário A → simula INSERT na tabela `notifications` para A →
 *     a live region (`role="alert"`) deve emitir `Nova notificação: <title>`.
 *   - Logout de A + login como B (mesma sessão) → simula INSERT para B →
 *     mesmo comportamento esperado, sem vazamento de mensagens entre usuários.
 *
 * Como não temos um runner E2E real (Playwright/Cypress), modelamos isso em
 * cima do Vitest + React Testing Library. O helper expõe APIs próximas ao
 * que um teste E2E faria: `loginAs`, `logout`, `sendNotification`,
 * `expectAnnouncement`. Cada `loginAs` reconfigura o mock de `useAuth` e
 * troca o usuário emitido pelo realtime mock.
 */
import { ReactNode } from "react";
import { act, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import { LiveAnnouncer } from "@/components/a11y/LiveAnnouncer";

// ----- Mock de auth controlável por sessão -----
type MockUser = { id: string; email: string };

const sessionState: { user: MockUser | null } = { user: null };

vi.mock("@/hooks/useAuth", () => {
  return {
    AuthProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
    useAuth: () => ({
      user: sessionState.user
        ? {
            id: sessionState.user.id,
            email: sessionState.user.email,
            app_metadata: {},
            user_metadata: {},
            aud: "authenticated",
            created_at: new Date().toISOString(),
          }
        : null,
      session: sessionState.user
        ? { user: sessionState.user, access_token: "x", refresh_token: "x", expires_in: 3600, token_type: "bearer" }
        : null,
      profile: sessionState.user
        ? {
            id: sessionState.user.id,
            full_name: sessionState.user.email,
            email: sessionState.user.email,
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
    }),
  };
});

// ----- Mock de Supabase com armazenamento por user_id -----
type Row = {
  id: string;
  user_id: string;
  type: string;
  title: string;
  message: string | null;
  link: string | null;
  read: boolean;
  created_at: string;
};

const supabaseStore: { rows: Row[] } = { rows: [] };

function makeBuilder(currentUserId: () => string | null) {
  let filteredUserId: string | null = null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let proxy: any;
  const handler: ProxyHandler<Record<string, unknown>> = {
    get(target, prop: string) {
      if (prop === "then") {
        const uid = filteredUserId ?? currentUserId();
        const data = supabaseStore.rows.filter((r) => r.user_id === uid);
        return (resolve: (v: { data: Row[]; error: null }) => unknown) =>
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

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: vi.fn(() => makeBuilder(() => sessionState.user?.id ?? null)),
    rpc: vi.fn(() => Promise.resolve({ data: [], error: null })),
    removeChannel: vi.fn(),
  },
}));

// ----- Mock de realtime: registra handlers por user_id -----
type OnChange = (payload: { new?: Partial<Row> }) => void;
type RealtimeConfig = { table: string; event: string; filter?: string; onChange: OnChange };
const realtimeRegistry: { configs: Array<{ userId: string; cfg: RealtimeConfig }> } = { configs: [] };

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

// ----- API pública do helper -----

export const TEST_USERS = {
  A: { id: "11111111-1111-1111-1111-111111111111", email: "alice@example.com" },
  B: { id: "22222222-2222-2222-2222-222222222222", email: "bob@example.com" },
} as const;

export function resetSessionHelpers() {
  sessionState.user = null;
  supabaseStore.rows = [];
  realtimeRegistry.configs = [];
}

export async function loginAs(user: MockUser, rerender: () => void) {
  await act(async () => {
    sessionState.user = user;
    rerender();
  });
}

export async function logout(rerender: () => void) {
  await act(async () => {
    sessionState.user = null;
    realtimeRegistry.configs = [];
    rerender();
  });
}

/**
 * Simula o envio de uma notificação via realtime para o usuário alvo.
 * Insere a row no "banco" mock e dispara o handler INSERT registrado.
 */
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
  supabaseStore.rows = [row, ...supabaseStore.rows];
  const entry = realtimeRegistry.configs.find(
    (c) => c.userId === targetUserId && c.cfg.table === "notifications" && c.cfg.event === "INSERT",
  );
  if (!entry) throw new Error(`Nenhum handler INSERT registrado para ${targetUserId}`);
  await act(async () => {
    entry.cfg.onChange({ new: row });
  });
  await act(async () => {
    await new Promise((r) => setTimeout(r, 200));
  });
  // Pump RAF + microtasks até o LiveAnnouncer commitar o setAssertiveMsg.
  for (let i = 0; i < 10; i++) {
    await act(async () => {
      await new Promise((r) => setTimeout(r, 50));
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

/**
 * Renderiza um componente de teste dentro de LiveAnnouncer + MemoryRouter.
 * O `rerender` retornado **remonta** o subtree do usuário (via `key`),
 * forçando hooks como `useNotifications` a reinscreverem o canal realtime
 * com o novo `user.id` — replicando o que aconteceria após login/logout reais.
 */
import { useState } from "react";
export function renderSession(ui: ReactNode) {
  let bumpFn: () => void = () => {};
  function Wrapper() {
    const [n, setN] = useState(0);
    bumpFn = () => setN((v) => v + 1);
    return (
      <MemoryRouter>
        <LiveAnnouncer>
          <div key={`session-${sessionState.user?.id ?? "anon"}-${n}`}>{ui}</div>
        </LiveAnnouncer>
      </MemoryRouter>
    );
  }
  const utils = render(<Wrapper />);
  return { ...utils, rerender: () => bumpFn() };
}
